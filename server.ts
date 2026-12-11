import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';

// ============================================================================
// Express + Vite Dev / Production Static Server (Port 3000 in Dev, $PORT in Prod)
// Online 1v1 multiplayer is synchronized directly via Firebase Realtime Database.
// ============================================================================
async function startServer(): Promise<void> {
  const app = express();
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const hasDistBuild = fs.existsSync(distIndex);
  const isTsxRuntime = process.execArgv.some((arg) => arg.includes('tsx'));
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (hasDistBuild && !isTsxRuntime && process.env.NODE_ENV !== 'development');
  // In AI Studio dev containers, nginx occupies process.env.PORT (8080) and proxies to port 3000.
  const PORT = isProd ? Number(process.env.PORT) || 3000 : 3000;

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  const healthHandler: express.RequestHandler = (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      mode: isProd ? 'production' : 'development',
      multiplayerTransport: 'firebase-firestore',
    });
  };
  app.get('/api/health', healthHandler);
  app.get('/healthz', healthHandler);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasDistBuild) {
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (filePath.includes(`${path.sep}assets${path.sep}glb${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            // Vite content-hashed JS/CSS assets are safe to cache immutably across republishes
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(distIndex);
    });
  } else {
    console.error(
      '[Ajedrez de Stephen 3D] Production mode active but dist/index.html is missing. Run `npm run build` before `npm start`.'
    );
  }

  const server = http.createServer(app);

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close(() => {
      console.log(`[Ajedrez de Stephen 3D] Graceful shutdown complete (${signal})`);
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 3000).unref();
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Ajedrez de Stephen 3D] Server listening on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ajedrez de Stephen server:', err);
  process.exit(1);
});
