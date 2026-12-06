import * as THREE_NS from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getTranslations, subscribeLanguage } from './i18n.ts';
import {
  DEFAULT_AI_DIFFICULTY,
  isValidDifficultyKey,
  computeMatchPerformance,
  saveMatchRecord,
  loadMatchHistory,
  clearMatchHistory,
} from './gameRating.ts';
import {
  chooseAIMoveAsync,
  evaluatePlayerMoveQuality,
  getMaterialDeltaPawns,
  hasInsufficientMaterial,
} from './chessAI.ts';
import { getMultiplayerService } from './multiplayerService.ts';
import {
  DEFAULT_VISUAL_THEME,
  DEFAULT_BOARD_DESIGN,
  getVisualThemeConfig,
  loadSavedVisualTheme,
  saveVisualTheme,
  loadSavedBoardDesign,
  saveBoardDesign,
  normalizeBoardDesignId,
  resolveBoardDesign,
  createThemeProceduralTextures,
} from './visualThemes.ts';
import {
  createSculptedPieceSetPack,
  instantiateSculptedPieceModel,
  buildSculptedBoardArchitecture,
} from './sculptedChessSets.ts';
import { createFatalityFxController } from './fatalityFx.ts';

/** @type {any} */
const THREE = THREE_NS;
const SkeletonUtils = { clone: cloneSkeleton };

export function initStephenChess() {
    // =========================================================================
    // Constants & Board Coordinates
    // =========================================================================
    const PIECE_TYPES = ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king'];
    const PIECE_VALUES = { pawn: 100, knight: 320, bishop: 330, rook: 500, queen: 900, king: 20000 };
    const BOARD_SQ_SIZE = 0.34;
    const BOARD_SURFACE_Y = 0.775;

    function boardToWorld(r, c) {
      return new THREE.Vector3(
        (c - 3.5) * BOARD_SQ_SIZE,
        BOARD_SURFACE_Y,
        (r - 3.5) * BOARD_SQ_SIZE
      );
    }

    function easeInOutCubic(x) {
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    function easeOutCubic(x) {
      return 1 - Math.pow(1 - x, 3);
    }

    // =========================================================================
    // Scene, Camera, Renderer, and Cathedral Lighting
    // =========================================================================
    const container = document.getElementById('canvas-container') || document.getElementById('viewport-container');
    if (container) container.innerHTML = '';
    const isAutomatedTest = Boolean(
      navigator.webdriver || new URLSearchParams(window.location.search).get('autotest') === '1'
    );
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch (e) {
        return false;
      }
    })();
    const isCompactDevice = window.innerWidth <= 768;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: isAutomatedTest
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isCompactDevice ? 1.5 : 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (container) {
      container.appendChild(renderer.domElement);
    }

    let isContextLost = false;
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      isContextLost = true;
      document.getElementById('webgl-lost-overlay')?.classList.add('visible');
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      isContextLost = false;
      document.getElementById('webgl-lost-overlay')?.classList.remove('visible');
      renderer.shadowMap.needsUpdate = true;
      clock.getDelta();
    });

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070a12);
    scene.fog = new THREE.FogExp2(0x080b14, 0.015);

    // Self-contained Cathedral PMREM Environment (inspired by three-gpu-pathtracer & realism-effects)
    function createCathedralPMREMEnvironment(glRenderer) {
      const pmremGen = new THREE.PMREMGenerator(glRenderer);
      pmremGen.compileEquirectangularShader();
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x161412);
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const tempMats = [];
      const addPanel = (colorHex, intensity, pos, scl) => {
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex).multiplyScalar(intensity)
        });
        tempMats.push(mat);
        const m = new THREE.Mesh(boxGeo, mat);
        m.position.fromArray(pos);
        m.scale.fromArray(scl);
        envScene.add(m);
      };
      // Upper Gothic clerestory & Rose Window light panels
      addPanel(0xdce6f7, 2.4, [0, 9.5, -12.0], [10.0, 2.0, 1.5]);
      addPanel(0xffe0b5, 2.2, [0, 9.5, 12.0], [10.0, 2.0, 1.5]);
      addPanel(0xd4deee, 1.8, [-9.0, 6.5, 0.0], [1.2, 4.5, 16.0]);
      addPanel(0xd4deee, 1.8, [9.0, 6.5, 0.0], [1.2, 4.5, 16.0]);
      // Warm twin fire cauldron & limestone floor bounce panels
      addPanel(0xff9438, 3.2, [-4.5, 1.6, 0.0], [2.2, 2.2, 4.0]);
      addPanel(0xff9438, 3.2, [4.5, 1.6, 0.0], [2.2, 2.2, 4.0]);
      addPanel(0x6e5c49, 0.9, [0, -4.0, 0.0], [16.0, 1.0, 24.0]);
      const envTex = pmremGen.fromScene(envScene, 0.04).texture;
      for (let i = 0; i < tempMats.length; i++) {
        tempMats[i].dispose();
      }
      boxGeo.dispose();
      pmremGen.dispose();
      return envTex;
    }

    scene.environment = createCathedralPMREMEnvironment(renderer);
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = 0.24;
    }

    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.22, 65);
    camera.position.set(0, 2.22, 2.72);

    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.enableDamping = !isSoftwareGl;
    orbitControls.dampingFactor = 0.16;
    orbitControls.maxPolarAngle = Math.PI * 0.88;
    orbitControls.minPolarAngle = 0.05;
    orbitControls.minDistance = 0.95;
    orbitControls.maxDistance = 36.0;
    orbitControls.target.set(0, 0.85, -0.15);
    orbitControls.update();

    // =========================================================================
    // Feature 5: Hold Shift + Mouse Drag (Left=Rotate, Right=Pan) Axis Lock (X or Y)
    // =========================================================================
    let isShiftKeyDown = false;
    const shiftDragState = {
      active: false,
      startX: 0,
      startY: 0,
      lockedAxis: null // 'x' | 'y' | null
    };

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Shift') isShiftKeyDown = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'Shift') {
        isShiftKeyDown = false;
        shiftDragState.lockedAxis = null;
      }
    });

    // Capture pointerdown BEFORE OrbitControls so Shift+LeftClick stays ROTATE (instead of OrbitControls' default Shift->PAN swap)
    renderer.domElement.addEventListener(
      'pointerdown',
      (e) => {
        shiftDragState.active = true;
        shiftDragState.startX = e.clientX;
        shiftDragState.startY = e.clientY;
        shiftDragState.lockedAxis = null;
        if (e.shiftKey) {
          isShiftKeyDown = true;
          if (e.button === 0) {
            try {
              Object.defineProperty(e, 'shiftKey', {
                get: () => false,
                configurable: true
              });
            } catch (err) {}
          }
        }
      },
      { capture: true }
    );

    window.addEventListener('pointerup', () => {
      shiftDragState.active = false;
      shiftDragState.lockedAxis = null;
    });

    const origHandleMouseMoveRotate = orbitControls._handleMouseMoveRotate.bind(orbitControls);
    orbitControls._handleMouseMoveRotate = function (event) {
      if (event.shiftKey || isShiftKeyDown) {
        const dx = Math.abs(event.clientX - shiftDragState.startX);
        const dy = Math.abs(event.clientY - shiftDragState.startY);
        if (!shiftDragState.lockedAxis && (dx > 2 || dy > 2)) {
          shiftDragState.lockedAxis = dx >= dy ? 'x' : 'y';
        }
        if (shiftDragState.lockedAxis === 'x') {
          return origHandleMouseMoveRotate({
            clientX: event.clientX,
            clientY: this._rotateStart.y
          });
        } else if (shiftDragState.lockedAxis === 'y') {
          return origHandleMouseMoveRotate({
            clientX: this._rotateStart.x,
            clientY: event.clientY
          });
        }
      } else {
        shiftDragState.lockedAxis = null;
      }
      return origHandleMouseMoveRotate(event);
    };

    const origHandleMouseMovePan = orbitControls._handleMouseMovePan.bind(orbitControls);
    orbitControls._handleMouseMovePan = function (event) {
      if (event.shiftKey || isShiftKeyDown) {
        const dx = Math.abs(event.clientX - shiftDragState.startX);
        const dy = Math.abs(event.clientY - shiftDragState.startY);
        if (!shiftDragState.lockedAxis && (dx > 2 || dy > 2)) {
          shiftDragState.lockedAxis = dx >= dy ? 'x' : 'y';
        }
        if (shiftDragState.lockedAxis === 'x') {
          return origHandleMouseMovePan({
            clientX: event.clientX,
            clientY: this._panStart.y
          });
        } else if (shiftDragState.lockedAxis === 'y') {
          return origHandleMouseMovePan({
            clientX: this._panStart.x,
            clientY: event.clientY
          });
        }
      } else {
        shiftDragState.lockedAxis = null;
      }
      return origHandleMouseMovePan(event);
    };

    // Dramatic Chiaroscuro Cathedral & Board Lighting (restoring original-example 3D stone relief & warm firelight contrast)
    const hemiLight = new THREE.HemisphereLight(0xd8ccb8, 0x261d14, 0.62);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d6, 2.55);
    keyLight.position.set(3.8, 8.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    const shadowRes = isCompactDevice ? 1024 : 2048;
    keyLight.shadow.mapSize.width = shadowRes;
    keyLight.shadow.mapSize.height = shadowRes;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 22.0;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // Subtle directional rim/fill (kept low so opposing directional lights never cancel normal-map mortar shadows)
    const rimLight = new THREE.DirectionalLight(0xd8cbb8, 0.72);
    rimLight.position.set(-4.5, 6.0, -6.5);
    scene.add(rimLight);

    const southFillLight = new THREE.DirectionalLight(0xffe4c0, 0.52);
    southFillLight.position.set(4.2, 5.8, 7.5);
    scene.add(southFillLight);

    // Twin Flickering Brazier Point Lights (centered at x = +/-3.65, z = 0.00; flanking column bounce is evaluated in shader)
    const brazierCoords = [
      { pos: [-3.65, 1.08, 0.00], baseIntensity: 4.35, dist: 18.0 },
      { pos: [3.65, 1.08, 0.00], baseIntensity: 4.35, dist: 18.0 }
    ];
    const brazierLights = [];
    for (const cfg of brazierCoords) {
      const pLight = new THREE.PointLight(0xff8e32, cfg.baseIntensity, cfg.dist, 1.40);
      pLight.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      pLight.userData.baseIntensity = cfg.baseIntensity;
      scene.add(pLight);
      brazierLights.push(pLight);
    }

    // Subtle non-shadow-casting pedestal fill lights illuminating full-height sculpted chess tables
    // (carved castle facades, gilded guardian lions, Colosseum arches) on both White (+Z) and Black (-Z) fronts
    const pedestalFillLights = [];
    for (const zOff of [2.42, -2.42]) {
      const pedLight = new THREE.PointLight(0xffe0b2, 0.0, 6.2, 1.65);
      pedLight.position.set(0, 0.54, zOff);
      scene.add(pedLight);
      pedestalFillLights.push(pedLight);
    }

    // Realistic Gaseous GLSL Brazier Flames & Soft Warm Firelight Glow (zero bouncing shapes)
    const brazierFireUniforms = [];
    const brazierGlowSprites = [];

    function createSoftGlowTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
      grad.addColorStop(0.0, 'rgba(255, 226, 155, 0.88)');
      grad.addColorStop(0.18, 'rgba(255, 154, 52, 0.50)');
      grad.addColorStop(0.45, 'rgba(255, 92, 16, 0.18)');
      grad.addColorStop(0.75, 'rgba(210, 48, 4, 0.04)');
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // Strip the 14 tiny static icosphere spark balls baked above Opt8_Brazier_Flame_Mid (y > 1.26, height < 0.10)
    // while preserving 100% of the sculpted flame tongues (which start at y = 0.59..0.61)
    function stripIcosphereSparksFromFlameGeometry(geometry) {
      if (!geometry || !geometry.attributes || !geometry.attributes.position) return;
      const pos = geometry.attributes.position;
      if (geometry.index) {
        const idx = geometry.index.array;
        for (let i = 0; i < idx.length; i += 3) {
          const i0 = idx[i];
          const i1 = idx[i + 1];
          const i2 = idx[i + 2];
          const y0 = pos.getY(i0);
          const y1 = pos.getY(i1);
          const y2 = pos.getY(i2);
          const minY = Math.min(y0, y1, y2);
          if (minY > 1.25) {
            idx[i] = 0;
            idx[i + 1] = 0;
            idx[i + 2] = 0;
          }
        }
        geometry.index.needsUpdate = true;
      } else {
        for (let i = 0; i < pos.count; i += 3) {
          const y0 = pos.getY(i);
          const y1 = pos.getY(i + 1);
          const y2 = pos.getY(i + 2);
          if (Math.min(y0, y1, y2) > 1.25) {
            pos.setXYZ(i, 0, 0, 0);
            pos.setXYZ(i + 1, 0, 0, 0);
            pos.setXYZ(i + 2, 0, 0, 0);
          }
        }
        pos.needsUpdate = true;
      }
    }

    // =========================================================================
    // Cathedral Room Boundary Clamping (Floor, Ceiling, Side & End Walls)
    // & Solid Cylindrical Column Collision / Circumferential Sliding Solver
    // =========================================================================
    const CATHEDRAL_BOUNDS = {
      minX: -6.65,
      maxX: 6.65,
      minY: 0.34,
      maxY: 8.85,
      minZ: -18.10,
      maxZ: 18.10
    };

    // 12 freestanding columns spread wider across the nave; the 4 columns closest to the chessboard (z = +/-2.20)
    // have been removed to create a grand 13.70m open Atrium around the altar and centered fire braziers
    const CATHEDRAL_COLUMN_ROWS = [
      { z: -16.65, xAbs: 4.25 },
      { z: -11.85, xAbs: 4.25 },
      { z: -6.85,  xAbs: 4.65 },
      { z: 6.85,   xAbs: 4.65 },
      { z: 11.85,  xAbs: 4.25 },
      { z: 16.65,  xAbs: 4.25 }
    ];
    const CATHEDRAL_SOLID_PILLARS = [
      ...CATHEDRAL_COLUMN_ROWS.flatMap(({ z, xAbs }) => [
        { x: -xAbs, z, r: 0.86, maxY: 9.65, isColumn: true },
        { x: xAbs,  z, r: 0.86, maxY: 9.65, isColumn: true }
      ]),
      { x: -3.65, z: 0.00, r: 0.68, maxY: 1.95, isColumn: false },
      { x: 3.65,  z: 0.00, r: 0.68, maxY: 1.95, isColumn: false }
    ];

    function clampPointToCathedralRoom(pt, isTarget = false) {
      const margin = isTarget ? 0.15 : 0.0;
      pt.x = Math.max(CATHEDRAL_BOUNDS.minX - margin, Math.min(CATHEDRAL_BOUNDS.maxX + margin, pt.x));
      pt.z = Math.max(CATHEDRAL_BOUNDS.minZ - margin, Math.min(CATHEDRAL_BOUNDS.maxZ + margin, pt.z));
      // Account for the sloped side-aisle ceiling vault outside x = +/-4.15
      const aisleDrop = Math.max(0, Math.abs(pt.x) - 4.15) * 0.55;
      const localMaxY = Math.min(CATHEDRAL_BOUNDS.maxY, 9.05 - aisleDrop);
      const localMinY = isTarget ? 0.20 : CATHEDRAL_BOUNDS.minY;
      pt.y = Math.max(localMinY, Math.min(localMaxY, pt.y));
    }

    function enforceCathedralBoundsAndSolidColumns(prevPos, curPos, targetPos) {
      clampPointToCathedralRoom(targetPos, true);
      clampPointToCathedralRoom(curPos, false);

      if (isAnimatingMove) {
        if (Math.abs(curPos.x) < 2.48 && Math.abs(curPos.z) < 2.38) {
          curPos.y = Math.max(curPos.y, BOARD_SURFACE_Y + 0.30);
        }
        return;
      }

      const x0 = prevPos ? prevPos.x : curPos.x;
      const z0 = prevPos ? prevPos.z : curPos.z;
      let x1 = curPos.x;
      let z1 = curPos.z;
      const moveDx = x1 - x0;
      const moveDz = z1 - z0;
      const moveLenSq = moveDx * moveDx + moveDz * moveDz;
      const moveLen = Math.sqrt(moveLenSq);
      const isContinuousStep = Boolean(prevPos) && moveLen > 1e-5 && moveLen < 8.0;

      for (const p of CATHEDRAL_SOLID_PILLARS) {
        if (curPos.y > p.maxY) continue;

        let tClosest = 1.0;
        if (isContinuousStep) {
          tClosest = ((p.x - x0) * moveDx + (p.z - z0) * moveDz) / moveLenSq;
          tClosest = Math.max(0.0, Math.min(1.0, tClosest));
        }
        const cxSeg = x0 + moveDx * tClosest;
        const czSeg = z0 + moveDz * tClosest;
        const dSeg = isContinuousStep ? Math.hypot(cxSeg - p.x, czSeg - p.z) : Infinity;
        const dEnd = Math.hypot(x1 - p.x, z1 - p.z);

        if (dSeg < p.r || dEnd < p.r) {
          if (typeof window.__stephenChessTelemetry === 'object' && window.__stephenChessTelemetry && p.isColumn) {
            window.__stephenChessTelemetry.columnDeflections = (window.__stephenChessTelemetry.columnDeflections || 0) + 1;
          }

          if (isContinuousStep) {
            // Smooth tangential circumferential slide around the column
            const startAng = Math.atan2(z0 - p.z, x0 - p.x);
            const endAng = Math.atan2(z1 - p.z, x1 - p.x);
            let deltaAng = endAng - startAng;
            while (deltaAng > Math.PI) deltaAng -= Math.PI * 2;
            while (deltaAng < -Math.PI) deltaAng += Math.PI * 2;

            // Project step onto unit tangent at startAng; if pushing dead-on into column center, bias toward center aisle
            const tanX = -Math.sin(startAng);
            const tanZ = Math.cos(startAng);
            let tangMove = moveDx * tanX + moveDz * tanZ;
            if (Math.abs(tangMove) < moveLen * 0.18) {
              const aisleSign = (p.x >= 0 ? -1 : 1) * Math.sign(moveDz || 1);
              tangMove = (tangMove >= 0 ? 1 : aisleSign || 1) * moveLen * 0.65;
            }
            const arcStep = Math.sign(deltaAng || tangMove || 1) * Math.max(Math.abs(deltaAng), Math.min(Math.PI * 0.35, Math.abs(tangMove) / p.r));
            const newAng = startAng + arcStep;
            x1 = p.x + Math.cos(newAng) * p.r;
            z1 = p.z + Math.sin(newAng) * p.r;
          } else {
            const radX = x1 - p.x;
            const radZ = z1 - p.z;
            const radLen = Math.hypot(radX, radZ);
            if (radLen > 1e-4) {
              x1 = p.x + (radX / radLen) * p.r;
              z1 = p.z + (radZ / radLen) * p.r;
            } else {
              x1 = p.x + (p.x >= 0 ? -p.r : p.r);
              z1 = p.z;
            }
          }
        }
      }

      // Solid Black Marble Altar (4.40m x 4.20m slab + pedestal) & Chessboard collision
      // Prevents the camera from passing down through either the chessboard OR the surrounding black marble altar rim
      const ALTAR_TOP_Y = 0.722;
      const ALTAR_HALF_X = 2.48; // 2.22m black marble slab half-width + 0.26m camera frustum near-clip margin
      const ALTAR_HALF_Z = 2.38; // 2.12m black marble slab half-depth + 0.26m camera frustum near-clip margin
      const BOARD_HALF_XZ = 1.66;
      if (Math.abs(targetPos.x) < 2.36 && Math.abs(targetPos.z) < 2.26) {
        const minTargetY =
          Math.abs(targetPos.x) < 1.56 && Math.abs(targetPos.z) < 1.56
            ? BOARD_SURFACE_Y + 0.05
            : ALTAR_TOP_Y + 0.05;
        if (targetPos.y < minTargetY) {
          targetPos.y = minTargetY;
        }
      }
      if (Math.abs(x1) < ALTAR_HALF_X && Math.abs(z1) < ALTAR_HALF_Z) {
        const isOverChessboard = Math.abs(x1) < BOARD_HALF_XZ && Math.abs(z1) < BOARD_HALF_XZ;
        const solidAltarTopY = isOverChessboard ? (BOARD_SURFACE_Y + 0.25) : (ALTAR_TOP_Y + 0.28); // 1.035m on board, 1.002m on black marble altar
        if (curPos.y < solidAltarTopY) {
          const wasInsideAltarFootprint =
            Boolean(prevPos) &&
            Math.abs(x0) < ALTAR_HALF_X - 0.005 &&
            Math.abs(z0) < ALTAR_HALF_Z - 0.005;
          const wasAboveAltarSlab =
            wasInsideAltarFootprint ||
            (Boolean(prevPos) && prevPos.y >= ALTAR_TOP_Y - 0.04) ||
            curPos.y >= ALTAR_TOP_Y - 0.10;
          if (wasAboveAltarSlab) {
            curPos.y = Math.max(curPos.y, solidAltarTopY);
          } else {
            const penX = ALTAR_HALF_X - Math.abs(x1);
            const penZ = ALTAR_HALF_Z - Math.abs(z1);
            if (penX < penZ) {
              x1 = (x1 >= 0 ? 1 : -1) * ALTAR_HALF_X;
            } else {
              z1 = (z1 >= 0 ? 1 : -1) * ALTAR_HALF_Z;
            }
          }
        }
      }

      // Solid Marble & Obsidian Chess Pieces collision during manual camera movement
      // (Bypassed when isAnimatingMove is true so automated duel/attack camera choreography never gets pinned between statues)
      if (
        !isAnimatingMove &&
        curPos.y < BOARD_SURFACE_Y + 0.85 &&
        typeof boardState === 'object' &&
        Array.isArray(boardState)
      ) {
        const pieceRad = 0.185;
        for (let r = 0; r < 8; r++) {
          const row = boardState[r];
          if (!row) continue;
          for (let c = 0; c < 8; c++) {
            const pc = row[c];
            if (!pc || !pc.mesh || !pc.mesh.parent) continue;
            const px = pc.mesh.position.x;
            const pz = pc.mesh.position.z;
            const pieceH = (typeof PIECE_HEIGHTS === 'object' && PIECE_HEIGHTS[pc.type]) ? PIECE_HEIGHTS[pc.type] : 0.42;
            const pieceTopY = pc.mesh.position.y + pieceH + 0.10;
            if (curPos.y >= pieceTopY) continue;

            let tPiece = 1.0;
            if (isContinuousStep) {
              tPiece = ((px - x0) * moveDx + (pz - z0) * moveDz) / moveLenSq;
              tPiece = Math.max(0.0, Math.min(1.0, tPiece));
            }
            const cxP = x0 + moveDx * tPiece;
            const czP = z0 + moveDz * tPiece;
            const dSegP = isContinuousStep ? Math.hypot(cxP - px, czP - pz) : Infinity;
            const dEndP = Math.hypot(x1 - px, z1 - pz);

            if (dSegP < pieceRad || dEndP < pieceRad) {
              if (
                prevPos &&
                prevPos.y >= pieceTopY - 0.08 &&
                Math.hypot(x0 - px, z0 - pz) < pieceRad * 0.85
              ) {
                curPos.y = Math.max(curPos.y, pieceTopY);
              } else {
                const radX = x1 - px;
                const radZ = z1 - pz;
                const radLen = Math.hypot(radX, radZ);
                if (radLen > 1e-4) {
                  x1 = px + (radX / radLen) * pieceRad;
                  z1 = pz + (radZ / radLen) * pieceRad;
                } else {
                  x1 = px + pieceRad;
                }
              }
            }
          }
        }
      }

      curPos.x = x1;
      curPos.z = z1;
      clampPointToCathedralRoom(curPos, false);

      // Update minimum column clearance telemetry across all 12 freestanding columns
      if (typeof window.__stephenChessTelemetry === 'object' && window.__stephenChessTelemetry) {
        let minClear = Infinity;
        for (const p of CATHEDRAL_SOLID_PILLARS) {
          if (!p.isColumn) continue;
          const d = Math.hypot(curPos.x - p.x, curPos.z - p.z);
          if (d < minClear) minClear = d;
        }
        window.__stephenChessTelemetry.lastColumnClearance = Number(minClear.toFixed(3));
        if (
          window.__stephenChessTelemetry.minColumnClearance === undefined ||
          minClear < window.__stephenChessTelemetry.minColumnClearance
        ) {
          window.__stephenChessTelemetry.minColumnClearance = Number(minClear.toFixed(3));
        }
      }
    }

    function createSculptedFlameTongueShader(cfg) {
      const uniforms = {
        uTime: { value: 0 },
        uZMin: { value: cfg.zMin },
        uZMax: { value: cfg.zMax },
        uLayerSeed: { value: cfg.layerSeed },
        uStrength: { value: cfg.strength },
        uOpacity: { value: cfg.opacity },
        uBaseColor: { value: new THREE.Color(...cfg.baseColor) },
        uMidColor: { value: new THREE.Color(...cfg.midColor) },
        uTipColor: { value: new THREE.Color(...cfg.tipColor) }
      };
      brazierFireUniforms.push(uniforms);

      return new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
          uniform float uTime;
          uniform float uZMin;
          uniform float uZMax;
          uniform float uLayerSeed;
          varying vec3 vLocalPos;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying float vHeightNorm;

          void main() {
            vec3 pos = position;
            float h = clamp((pos.y - uZMin) / max(0.01, uZMax - uZMin), 0.0, 1.0);
            vHeightNorm = h;

            // Each brazier is centered at X = +/- 3.65, Z = 0.65 in local mesh space (world Z = 0.00)
            vec2 bCenter = vec2(sign(pos.x) * 3.65, 0.65);
            vec2 relXZ = vec2(pos.x, pos.z) - bCenter;

            // Distinct phase per sculpted tongue & fire layer so all 27 tongues dance independently
            float tonguePhase = relXZ.x * 14.0 + relXZ.y * 12.0 + uLayerSeed * 1.9;
            float sway = pow(h, 1.05);

            // Multi-frequency upward-propagating lateral flame wave (pinned at h = 0 in the logs)
            float waveX = sin(pos.y * 4.6 - uTime * 6.4 + tonguePhase) * 0.088
                        + cos(pos.y * 8.2 - uTime * 9.8 + tonguePhase * 1.35) * 0.048;
            float waveZ = cos(pos.y * 4.3 - uTime * 5.9 + tonguePhase * 1.15) * 0.088
                        + sin(pos.y * 7.8 - uTime * 9.1 + tonguePhase * 0.85) * 0.048;

            // Swirling thermal vortex twist + radial breathing around each brazier bowl
            float twistAngle = sin(uTime * 4.2 + pos.y * 4.5 + uLayerSeed) * 0.30 * sway;
            float cA = cos(twistAngle);
            float sA = sin(twistAngle);
            vec2 twistedXZ = vec2(relXZ.x * cA - relXZ.y * sA, relXZ.x * sA + relXZ.y * cA);
            float radialPulse = 1.0 + sin(uTime * 5.2 - h * 4.0 + tonguePhase) * 0.14 * sway;

            pos.x = bCenter.x + twistedXZ.x * radialPulse + waveX * sway;
            pos.z = bCenter.y + twistedXZ.y * radialPulse + waveZ * sway;

            // Active vertical flame-tongue licking (base h = 0 stays strictly anchored at uZMin)
            float lickStretch = 1.0 + (
              sin(uTime * 5.8 + tonguePhase * 1.3) * 0.22 +
              cos(uTime * 9.2 - tonguePhase * 0.9) * 0.12
            ) * smoothstep(0.05, 0.85, h);
            pos.y = uZMin + (pos.y - uZMin) * lickStretch;

            vLocalPos = pos;
            vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
            vWorldPos = worldPosition.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uZMin;
          uniform float uZMax;
          uniform float uLayerSeed;
          uniform float uStrength;
          uniform float uOpacity;
          uniform vec3 uBaseColor;
          uniform vec3 uMidColor;
          uniform vec3 uTipColor;
          varying vec3 vLocalPos;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying float vHeightNorm;

          float hash3(vec3 p) {
            p = fract(p * vec3(443.897, 441.423, 437.195));
            p += dot(p, p.yzx + 19.19);
            return fract((p.x + p.y) * p.z);
          }

          float noise3(vec3 p) {
            vec3 i = floor(p);
            vec3 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(
                mix(hash3(i + vec3(0.0, 0.0, 0.0)), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
                mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x),
                f.y
              ),
              mix(
                mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
                mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x),
                f.y
              ),
              f.z
            );
          }

          void main() {
            float h = clamp(vHeightNorm, 0.0, 1.0);
            vec3 V = normalize(cameraPosition - vWorldPos);
            vec3 N = normalize(vWorldNormal);

            // Real-time port of Cycles LayerWeight.Facing^2.4 gaseous feathering
            float facing = clamp(abs(dot(N, V)), 0.0, 1.0);
            float powFacing = pow(facing, 2.25);

            // Fast upward-convecting 3D flame turbulence that actively carves the flame tips
            float n1 = noise3(vec3(vLocalPos.x * 5.4, vLocalPos.y * 4.8 - uTime * 6.8, vLocalPos.z * 5.4 + uLayerSeed));
            float n2 = noise3(vec3(vLocalPos.x * 10.2 + 1.9, vLocalPos.y * 8.5 - uTime * 10.5, vLocalPos.z * 10.2 - uLayerSeed));
            float shimmer = mix(n1, n2, 0.45);

            // Dynamic tip erosion so flame tongues visibly lick up and recede
            float erodedH = clamp(h + (shimmer - 0.48) * 0.42 * smoothstep(0.08, 0.85, h), 0.0, 1.0);

            // Combine eroded height and (1.0 - facing) so grazing edges shift toward fiery orange-crimson
            float heatCoord = clamp(erodedH + (1.0 - facing) * 0.36 + (shimmer - 0.5) * 0.22, 0.0, 1.0);
            vec3 col = mix(uBaseColor, uMidColor, smoothstep(0.0, 0.45, heatCoord));
            col = mix(col, uTipColor, smoothstep(0.45, 0.90, heatCoord));

            float zAlpha = mix(0.96, 0.72, smoothstep(0.0, 0.68, erodedH)) * (1.0 - smoothstep(0.64, 0.98, erodedH));
            float baseSoft = smoothstep(0.0, 0.06, h);
            float flickerPulse = 0.76 + 0.48 * shimmer;
            float alpha = clamp(zAlpha * baseSoft * powFacing * uOpacity * flickerPulse, 0.0, 1.0);
            if (alpha < 0.004) discard;

            gl_FragColor = vec4(col * uStrength, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
    }

    function createCharredEmberLogsShader() {
      const uniforms = {
        uTime: { value: 0 }
      };
      brazierFireUniforms.push(uniforms);

      return new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `
          varying vec3 vLocalPos;
          varying vec3 vWorldNormal;
          void main() {
            vLocalPos = position;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vLocalPos;
          varying vec3 vWorldNormal;

          float hash3(vec3 p) {
            p = fract(p * vec3(443.897, 441.423, 437.195));
            p += dot(p, p.yzx + 19.19);
            return fract((p.x + p.y) * p.z);
          }

          float noise3(vec3 p) {
            vec3 i = floor(p);
            vec3 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(
                mix(hash3(i + vec3(0.0, 0.0, 0.0)), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
                mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x),
                f.y
              ),
              mix(
                mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
                mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x),
                f.y
              ),
              f.z
            );
          }

          void main() {
            // Dark charred timber bark (#0B0807) fissured with glowing incandescent 2200K orange cracks & glowing coal bed base
            float nCrack = noise3(vLocalPos * 18.0);
            float nFine = noise3(vLocalPos * 38.0 + vec3(0.0, uTime * 0.25, 0.0));
            float pulse = 0.88 + 0.12 * sin(uTime * 2.3 + vLocalPos.x * 4.0 + vLocalPos.z * 4.0);

            // Lower coal cone (y < 0.59) vs upper charred logs (y >= 0.59)
            float isCoalBed = 1.0 - smoothstep(0.56, 0.61, vLocalPos.y);
            float crackMask = smoothstep(0.68, 0.88, nCrack * 0.7 + nFine * 0.3);
            float underGlow = clamp(-vWorldNormal.y * 0.45 + 0.35, 0.0, 1.0) * smoothstep(0.72, 0.56, vLocalPos.y);

            vec3 charBark = vec3(0.035, 0.025, 0.020);
            vec3 emberOrange = vec3(1.0, 0.36, 0.04) * 1.45 * pulse;
            vec3 hotCoal = vec3(1.0, 0.58, 0.12) * 1.65 * pulse;

            float emberWeight = clamp(isCoalBed * (0.45 + 0.55 * nFine) + crackMask * 0.85 + underGlow * 0.45, 0.0, 1.0);
            vec3 col = mix(charBark, emberOrange, emberWeight);
            col = mix(col, hotCoal, smoothstep(0.72, 0.96, emberWeight));

            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
    }

    function createBrazierWarmGlowHalos() {
      const glowTex = createSoftGlowTexture();
      const brazierCenters = [
        { x: -3.65, y: 0.56, z: 0.00, seed: 1.3 },
        { x: 3.65, y: 0.56, z: 0.00, seed: 5.8 }
      ];

      for (const b of brazierCenters) {
        // Layer 1: Inner warm hearth core glow halo centered in the flame body
        const coreGlowMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffb866,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const coreSprite = new THREE.Sprite(coreGlowMat);
        coreSprite.position.set(b.x, b.y + 0.28, b.z);
        coreSprite.scale.set(1.15, 1.25, 1.0);
        coreSprite.userData = { baseOpacity: 0.42, seed: b.seed };
        scene.add(coreSprite);
        brazierGlowSprites.push(coreSprite);

        // Layer 2: Wide, soft atmospheric warm glow halo bathing the surrounding air & ironwork
        const haloGlowMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xff8524,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const haloSprite = new THREE.Sprite(haloGlowMat);
        haloSprite.position.set(b.x, b.y + 0.38, b.z);
        haloSprite.scale.set(2.45, 2.30, 1.0);
        haloSprite.userData = { baseOpacity: 0.28, seed: b.seed + 2.1 };
        scene.add(haloSprite);
        brazierGlowSprites.push(haloSprite);
      }
    }

    createBrazierWarmGlowHalos();

    // Consolidated Window Point Lights (4 side-aisle + 2 end-wall lights instead of 22 separate PointLights;
    // fine local window & column raking relief is evaluated analytically in applyCathedralStoneRealismShader)
    for (const wz of [-8.8, 8.2]) {
      for (const sideSign of [-1, 1]) {
        const winLight = new THREE.PointLight(0x90beff, 4.2, 16.5, 1.35);
        winLight.position.set(sideSign * 5.3, 4.1, wz);
        scene.add(winLight);
      }
    }
    const northWinLight = new THREE.PointLight(0x9bc4ff, 6.4, 20.0, 1.30);
    northWinLight.position.set(0, 5.2, -18.2);
    scene.add(northWinLight);

    const southWinLight = new THREE.PointLight(0xffb85c, 6.4, 20.0, 1.30);
    southWinLight.position.set(0, 5.2, 18.2);
    scene.add(southWinLight);

    // Impact Flash Light (kept visible=true with intensity=0 when idle so Three.js never recompiles shaders mid-attack!)
    const impactFlashLight = new THREE.PointLight(0xffb74d, 0, 6.0, 1.5);
    impactFlashLight.visible = true;
    scene.add(impactFlashLight);

    // Pooled shadow-free alert light for threatened Kings in Check (zero runtime allocations)
    const checkAlertLight = new THREE.PointLight(0xe63946, 0, 2.6, 1.8);
    checkAlertLight.castShadow = false;
    checkAlertLight.visible = true;
    scene.add(checkAlertLight);

    // Mortal Kombat-inspired Checkmate Fatality 3D VFX, Audio & Shared Shard Materials
    const fatalityFx = createFatalityFxController(scene);
    const fatalityGoldShardMat = new THREE.MeshStandardMaterial({
      color: 0xf4c64b,
      emissive: 0x6b3e06,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.90
    });
    const fatalityEmberShardMat = new THREE.MeshStandardMaterial({
      color: 0xff5422,
      emissive: 0xe62412,
      emissiveIntensity: 1.65,
      roughness: 0.30,
      metalness: 0.15
    });
    const _fatalityEclipseBg = new THREE.Color(0x0b0205);
    const _fatalityEclipseFog = new THREE.Color(0x160409);
    const _fatalityBaseBg = new THREE.Color();
    const _fatalityBaseFog = new THREE.Color();
    let fatalityEclipseLevel = 0;
    let fatalityKingRef = null;
    let fatalityExecRef = null;
    let fatalityExecHomePos = null;
    let fatalityExecHomeQuat = null;
    let fatalityCalloutMode = 'none';

    // =========================================================================
    // Materials for Cohesive Visual Themes (Shared across all 32 pieces & 64 tiles)
    // =========================================================================
    const whitePieceMat = new THREE.MeshStandardMaterial({
      color: 0xf0eadc,
      roughness: 0.30,
      metalness: 0.08
    });

    const blackPieceMat = new THREE.MeshStandardMaterial({
      color: 0x262b38,
      roughness: 0.24,
      metalness: 0.30
    });

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd9b342,
      roughness: 0.24,
      metalness: 0.88
    });

    const forgedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      roughness: 0.20,
      metalness: 0.88,
      emissive: 0x222832,
      emissiveIntensity: 0.24
    });

    const pieceAccentMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.24,
      metalness: 0.85
    });

    const lightSqMat = new THREE.MeshStandardMaterial({
      color: 0xe2dacb,
      roughness: 0.36,
      metalness: 0.06
    });

    const darkSqMat = new THREE.MeshStandardMaterial({
      color: 0x1a1e28,
      roughness: 0.26,
      metalness: 0.20
    });

    const boardFrameMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.88
    });

    const boardAccentMat = new THREE.MeshStandardMaterial({
      color: 0x161a24,
      roughness: 0.28,
      metalness: 0.35
    });

    // =========================================================================
    // Asset Loading (Cathedral GLB + 12 Rigged Piece GLBs)
    // =========================================================================
    const gltfLoader = new GLTFLoader();
    const pieceTemplates = {};
    const activeMixers = [];
    const shatterDebris = [];
    const clock = new THREE.Clock();

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);
    const themeBoardDecoGroup = new THREE.Group();
    boardGroup.add(themeBoardDecoGroup);
    const squareHighlightsGroup = new THREE.Group();
    scene.add(squareHighlightsGroup);
    const checkAssistGroup = new THREE.Group();
    scene.add(checkAssistGroup);
    const boardSquareMeshes = [];
    const altarBaseMats = [];
    const altarPedestalMeshes = [];

    function syncAltarVisibility(boardCfg) {
      const hideDefaultAltar = Boolean(boardCfg && boardCfg.replacesAltar);
      for (let i = 0; i < altarPedestalMeshes.length; i++) {
        altarPedestalMeshes[i].visible = !hideDefaultAltar;
      }
      const fillIntensity = hideDefaultAltar ? 2.15 : 0.0;
      for (let i = 0; i < pedestalFillLights.length; i++) {
        pedestalFillLights[i].intensity = fillIntensity;
      }
    }

    // Theme GPU resource tracking (strict disposal on every theme switch & teardown)
    let activeVisualTheme = loadSavedVisualTheme();
    let activeBoardDesign = loadSavedBoardDesign();
    let activeThemeTexturePack = null;
    let activeBoardArchResult = null;
    let activeSculptedPiecePack = null;
    let sharedClassicCollarGeo = null;

    function disposeThemeBoardOrnaments() {
      while (themeBoardDecoGroup.children.length > 0) {
        themeBoardDecoGroup.remove(themeBoardDecoGroup.children[0]);
      }
      if (activeBoardArchResult) {
        activeBoardArchResult.dispose();
        activeBoardArchResult = null;
      }
    }

    function rebuildThemeBoardOrnaments(motif) {
      disposeThemeBoardOrnaments();
      const built = buildSculptedBoardArchitecture(
        motif,
        BOARD_SQ_SIZE,
        BOARD_SURFACE_Y,
        {
          frameMat: boardFrameMat,
          accentMat: boardAccentMat,
          goldMat: goldTrimMat,
          steelMat: forgedSteelMat,
          lightSqMat,
          darkSqMat
        }
      );
      activeBoardArchResult = built;
      themeBoardDecoGroup.add(built.group);
    }

    function buildPieceVisualSubtree(type, color) {
      const cfg = getVisualThemeConfig(activeVisualTheme);
      const primaryMat = color === 'w' ? whitePieceMat : blackPieceMat;

      if (cfg.geometrySet !== 'classic_glb' && activeSculptedPiecePack) {
        const sculptedGroup = instantiateSculptedPieceModel(
          activeSculptedPiecePack,
          type,
          {
            primary: primaryMat,
            trim: goldTrimMat,
            steel: forgedSteelMat,
            accent: pieceAccentMat
          }
        );
        return { modelRoot: sculptedGroup, mixer: null, actions: {} };
      }

      const tpl = pieceTemplates[`${type}_${color}`];
      if (tpl && tpl.scene) {
        const glbRoot = SkeletonUtils.clone(tpl.scene);
        glbRoot.traverse((child) => {
          const nm = child.name || '';
          if (nm.includes('Icosphere') || nm.includes('glTF_not_exported')) {
            child.visible = false;
            return;
          }
          if (child.isMesh) {
            const mName = child.material?.name || '';
            if (mName.includes('Gold') || mName.includes('Trim') || mName.includes('Bronze') || mName.includes('Glow')) {
              child.material = goldTrimMat;
            } else if (mName.includes('Steel')) {
              child.material = forgedSteelMat;
            } else {
              child.material = primaryMat;
            }
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        if (!sharedClassicCollarGeo) {
          sharedClassicCollarGeo = new THREE.CylinderGeometry(0.40, 0.435, 0.036, 20);
        }
        const collarMesh = new THREE.Mesh(sharedClassicCollarGeo, goldTrimMat);
        collarMesh.position.set(0, 0.018, 0);
        collarMesh.castShadow = false;
        collarMesh.receiveShadow = true;
        collarMesh.name = 'ThemePieceCollar';
        glbRoot.add(collarMesh);

        const mixer = new THREE.AnimationMixer(glbRoot);
        const actions = {};
        for (const clip of tpl.animations) {
          actions[clip.name] = mixer.clipAction(clip);
        }
        activeMixers.push(mixer);
        return { modelRoot: glbRoot, mixer, actions };
      }

      const fallbackGroup = new THREE.Group();
      const fallbackGeo = new THREE.CylinderGeometry(0.24, 0.34, 1.1, 16);
      fallbackGeo.translate(0, 0.55, 0);
      const fallbackMesh = new THREE.Mesh(fallbackGeo, primaryMat);
      fallbackMesh.castShadow = true;
      fallbackMesh.receiveShadow = true;
      fallbackMesh.userData.ownFallbackGeo = true;
      fallbackGroup.add(fallbackMesh);
      return { modelRoot: fallbackGroup, mixer: null, actions: {} };
    }

    function detachPieceVisualFromRoot(piece) {
      if (!piece) return;
      disposePieceMixer(piece);
      if (piece.modelRoot) {
        piece.modelRoot.traverse((child) => {
          if (child.isMesh && child.userData?.ownFallbackGeo && child.geometry) {
            child.geometry.dispose();
          }
        });
        if (piece.mesh && piece.modelRoot.parent === piece.mesh) {
          piece.mesh.remove(piece.modelRoot);
        }
        piece.modelRoot = null;
      }
      piece.actions = {};
      piece.currentAction = null;
    }

    function attachPieceVisualToRoot(piece) {
      if (!piece || !piece.mesh) return;
      detachPieceVisualFromRoot(piece);
      const built = buildPieceVisualSubtree(piece.type, piece.color);
      piece.modelRoot = built.modelRoot;
      piece.mixer = built.mixer;
      piece.actions = built.actions;
      piece.currentAction = null;
      piece.mesh.add(built.modelRoot);
      piece.mesh.traverse((child) => {
        child.userData.piece = piece;
      });
      if (piece.mixer) {
        playPieceClip(piece, 'Idle', true, 0);
      }
    }

    function applyVisualTheme(themeId, options = {}) {
      const { persist = true, silent = false, boardOnly = false } = options;
      const cfg = getVisualThemeConfig(themeId);
      const boardCfg = resolveBoardDesign(activeBoardDesign, cfg);
      activeVisualTheme = cfg.id;
      if (persist) {
        saveVisualTheme(cfg.id);
      }

      // 1. Dispose prior theme procedural textures before allocating new ones
      const prevPack = activeThemeTexturePack;
      const maxAniso = isSoftwareGl ? 1 : (renderer.capabilities.getMaxAnisotropy() || 8);
      const nextPack = createThemeProceduralTextures(cfg, maxAniso, boardCfg);
      activeThemeTexturePack = nextPack;

      // 2. Apply procedural PBR textures & calibrated contrast scalars to shared materials
      whitePieceMat.color.setHex(cfg.whitePiece.materialColor);
      whitePieceMat.roughness = cfg.whitePiece.roughness;
      whitePieceMat.metalness = cfg.whitePiece.metalness;
      whitePieceMat.map = nextPack.whitePieceMap;
      whitePieceMat.bumpMap = nextPack.whitePieceBump;
      whitePieceMat.bumpScale = cfg.whitePiece.bumpScale;
      whitePieceMat.emissive.setHex(cfg.whitePiece.emissive ?? 0x000000);
      whitePieceMat.emissiveIntensity = cfg.whitePiece.emissiveIntensity ?? 0;
      whitePieceMat.needsUpdate = true;

      blackPieceMat.color.setHex(cfg.blackPiece.materialColor);
      blackPieceMat.roughness = cfg.blackPiece.roughness;
      blackPieceMat.metalness = cfg.blackPiece.metalness;
      blackPieceMat.map = nextPack.blackPieceMap;
      blackPieceMat.bumpMap = nextPack.blackPieceBump;
      blackPieceMat.bumpScale = cfg.blackPiece.bumpScale;
      blackPieceMat.emissive.setHex(cfg.blackPiece.emissive ?? 0x000000);
      blackPieceMat.emissiveIntensity = cfg.blackPiece.emissiveIntensity ?? 0;
      blackPieceMat.needsUpdate = true;

      goldTrimMat.color.setHex(cfg.goldTrim.color);
      goldTrimMat.roughness = cfg.goldTrim.roughness;
      goldTrimMat.metalness = cfg.goldTrim.metalness;
      goldTrimMat.emissive.setHex(cfg.goldTrim.emissive ?? 0x000000);
      goldTrimMat.emissiveIntensity = cfg.goldTrim.emissiveIntensity ?? 0;
      goldTrimMat.needsUpdate = true;

      forgedSteelMat.color.setHex(cfg.steelAccent.color);
      forgedSteelMat.roughness = cfg.steelAccent.roughness;
      forgedSteelMat.metalness = cfg.steelAccent.metalness;
      forgedSteelMat.emissive.setHex(cfg.steelAccent.emissive);
      forgedSteelMat.emissiveIntensity = cfg.steelAccent.emissiveIntensity;
      forgedSteelMat.needsUpdate = true;

      pieceAccentMat.color.setHex(cfg.pieceAccent.color);
      pieceAccentMat.roughness = cfg.pieceAccent.roughness;
      pieceAccentMat.metalness = cfg.pieceAccent.metalness;
      pieceAccentMat.emissive.setHex(cfg.pieceAccent.emissive ?? 0x000000);
      pieceAccentMat.emissiveIntensity = cfg.pieceAccent.emissiveIntensity ?? 0;
      pieceAccentMat.needsUpdate = true;

      lightSqMat.color.setHex(boardCfg.lightSquare.materialColor);
      lightSqMat.roughness = boardCfg.lightSquare.roughness;
      lightSqMat.metalness = boardCfg.lightSquare.metalness;
      lightSqMat.map = nextPack.lightSquareMap;
      lightSqMat.bumpMap = nextPack.lightSquareBump;
      lightSqMat.bumpScale = boardCfg.lightSquare.bumpScale;
      lightSqMat.needsUpdate = true;

      darkSqMat.color.setHex(boardCfg.darkSquare.materialColor);
      darkSqMat.roughness = boardCfg.darkSquare.roughness;
      darkSqMat.metalness = boardCfg.darkSquare.metalness;
      darkSqMat.map = nextPack.darkSquareMap;
      darkSqMat.bumpMap = nextPack.darkSquareBump;
      darkSqMat.bumpScale = boardCfg.darkSquare.bumpScale;
      darkSqMat.needsUpdate = true;

      boardFrameMat.color.setHex(boardCfg.boardFrame.color);
      boardFrameMat.roughness = boardCfg.boardFrame.roughness;
      boardFrameMat.metalness = boardCfg.boardFrame.metalness;
      boardFrameMat.needsUpdate = true;

      boardAccentMat.color.setHex(boardCfg.boardFrame.accentColor);
      boardAccentMat.roughness = boardCfg.boardFrame.accentRoughness;
      boardAccentMat.metalness = boardCfg.boardFrame.accentMetalness;
      boardAccentMat.needsUpdate = true;

      if (prevPack) {
        prevPack.dispose();
      }

      // 3. Rebuild architectural 3D board surround & hot-swap live 3D piece geometries in-place
      rebuildThemeBoardOrnaments(boardCfg.ornamentMotif);

      if (!boardOnly) {
        const prevSculptedPack = activeSculptedPiecePack;
        const nextSculptedPack =
          cfg.geometrySet === 'classic_glb'
            ? null
            : createSculptedPieceSetPack(cfg.geometrySet);
        activeSculptedPiecePack = nextSculptedPack;

        if (Array.isArray(boardState)) {
          const sR = BOARD_SQ_SIZE * cfg.pieceRadiusScale;
          const sH = BOARD_SQ_SIZE * cfg.pieceHeightScale;
          for (let r = 0; r < 8; r++) {
            const row = boardState[r];
            if (!row) continue;
            for (let c = 0; c < 8; c++) {
              const p = row[c];
              if (!p || !p.mesh) continue;
              p.mesh.scale.set(sR, sH, sR);
              attachPieceVisualToRoot(p);
            }
          }
        }

        if (prevSculptedPack) {
          prevSculptedPack.dispose();
        }
      }

      // 4. Harmonize lighting, fog, exposure & cathedral altar tint
      const lt = cfg.lighting;
      if (scene.background && scene.background.isColor) {
        scene.background.setHex(lt.background);
      } else {
        scene.background = new THREE.Color(lt.background);
      }
      if (scene.fog) {
        scene.fog.color.setHex(lt.fogColor);
        if (typeof scene.fog.density === 'number') {
          scene.fog.density = lt.fogDensity;
        }
      }
      renderer.toneMappingExposure = lt.exposure;

      hemiLight.color.setHex(lt.hemiSky);
      hemiLight.groundColor.setHex(lt.hemiGround);
      hemiLight.intensity = lt.hemiIntensity;

      keyLight.color.setHex(lt.keyColor);
      keyLight.intensity = lt.keyIntensity;

      rimLight.color.setHex(lt.rimColor);
      rimLight.intensity = lt.rimIntensity;

      southFillLight.color.setHex(lt.southFillColor);
      southFillLight.intensity = lt.southFillIntensity;

      for (let i = 0; i < brazierLights.length; i++) {
        brazierLights[i].color.setHex(lt.brazierColor);
        brazierLights[i].userData.baseIntensity = lt.brazierIntensity;
      }

      for (let i = 0; i < altarBaseMats.length; i++) {
        altarBaseMats[i].color.setHex(lt.altarTint);
        altarBaseMats[i].needsUpdate = true;
      }

      for (let i = 0; i < pedestalFillLights.length; i++) {
        pedestalFillLights[i].color.setHex(lt.southFillColor);
      }
      syncAltarVisibility(boardCfg);

      renderer.shadowMap.needsUpdate = true;

      if (!silent && typeof emitHudStateSync === 'function') {
        emitHudStateSync();
      }
      return activeVisualTheme;
    }

    function applyBoardDesign(boardDesignId, options = {}) {
      const { persist = true, silent = false } = options;
      activeBoardDesign = normalizeBoardDesignId(boardDesignId ?? DEFAULT_BOARD_DESIGN);
      if (persist) {
        saveBoardDesign(activeBoardDesign);
      }
      applyVisualTheme(activeVisualTheme, { persist: false, silent, boardOnly: true });
      return activeBoardDesign;
    }

    function disposeAllVisualThemeResources() {
      if (activeThemeTexturePack) {
        activeThemeTexturePack.dispose();
        activeThemeTexturePack = null;
      }
      disposeThemeBoardOrnaments();
      if (activeSculptedPiecePack) {
        activeSculptedPiecePack.dispose();
        activeSculptedPiecePack = null;
      }
      if (sharedClassicCollarGeo) {
        sharedClassicCollarGeo.dispose();
        sharedClassicCollarGeo = null;
      }
    }

    function buildChessBoardGrid() {
      const tileH = 0.036;
      const sqGeo = new THREE.BoxGeometry(BOARD_SQ_SIZE * 0.985, tileH, BOARD_SQ_SIZE * 0.985);

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const isLight = (r + c) % 2 === 0;
          const sqMesh = new THREE.Mesh(sqGeo, isLight ? lightSqMat : darkSqMat);
          const pos = boardToWorld(r, c);
          sqMesh.position.set(pos.x, BOARD_SURFACE_Y - tileH * 0.5, pos.z);
          sqMesh.receiveShadow = true;
          sqMesh.userData = { r, c, isSquare: true };
          boardGroup.add(sqMesh);
          boardSquareMeshes.push(sqMesh);
        }
      }

      // Sculpted Border Frame around the 8x8 tiles on top of the Altar
      const halfB = 4.0 * BOARD_SQ_SIZE;
      const rimW = 0.06;
      const rimH = 0.042;
      const horizGeo = new THREE.BoxGeometry(halfB * 2 + rimW * 2, rimH, rimW);
      const vertGeo = new THREE.BoxGeometry(rimW, rimH, halfB * 2);
      for (const s of [-1, 1]) {
        const hBar = new THREE.Mesh(horizGeo, boardFrameMat);
        hBar.position.set(0, BOARD_SURFACE_Y - rimH * 0.45, s * (halfB + rimW * 0.5));
        hBar.receiveShadow = true;
        boardGroup.add(hBar);

        const vBar = new THREE.Mesh(vertGeo, boardFrameMat);
        vBar.position.set(s * (halfB + rimW * 0.5), BOARD_SURFACE_Y - rimH * 0.45, 0);
        vBar.receiveShadow = true;
        boardGroup.add(vBar);
      }

      // Freeze static chessboard matrices to eliminate redundant per-frame matrix updates
      boardGroup.updateMatrixWorld(true);
      boardGroup.traverse((obj) => {
        obj.matrixAutoUpdate = false;
        obj.updateMatrix();
      });
    }

    buildChessBoardGrid();

    // =========================================================================
    // Native Baked Wall/Column Stone (Original Ashlar) & Floor Stone (Abbey Flagstone)
    // =========================================================================
    const WALL_STONE_LOOKS = [
      {
        name: 'Original Ashlar',
        fullName: 'Original Ashlar',
        useOriginalBaked: true,
        roughness: 0.78,
        normalScale: 1.18,
        colNormalScale: 1.06
      }
    ];

    const FLOOR_STONE_LOOKS = [
      {
        name: 'Abbey Flagstone',
        fullName: 'Abbey Flagstone',
        useOriginalBaked: true,
        roughness: 0.80,
        metalness: 0.02,
        normalScale: 1.18
      }
    ];

    let currentWallStoneLookIdx = 0;
    let currentFloorStoneLookIdx = 0;
    const cathedralWallMats = [];
    const cathedralColumnMats = [];
    const cathedralFloorMats = [];

    // Precomputed 128x128 tileable micro-chisel grain DataTexture (replaces 32 per-pixel 3D hashes every frame)
    const stoneMicroGrainTex = (() => {
      const size = 128;
      const data = new Uint8Array(size * size * 4);
      const fract = (v) => v - Math.floor(v);
      const hash2 = (x, y, s) => fract(Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453);
      const smoothNoise = (u, v, period, seed) => {
        const gx = u * period;
        const gy = v * period;
        const x0 = Math.floor(gx) % period;
        const y0 = Math.floor(gy) % period;
        const x1 = (x0 + 1) % period;
        const y1 = (y0 + 1) % period;
        const fx = gx - Math.floor(gx);
        const fy = gy - Math.floor(gy);
        const sx = fx * fx * (3 - 2 * fx);
        const sy = fy * fy * (3 - 2 * fy);
        const n00 = hash2(x0, y0, seed);
        const n10 = hash2(x1, y0, seed);
        const n01 = hash2(x0, y1, seed);
        const n11 = hash2(x1, y1, seed);
        return (n00 + (n10 - n00) * sx) * (1 - sy) + (n01 + (n11 - n01) * sx) * sy;
      };
      for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
          const u = x / size;
          const mG1 = smoothNoise(u, v, 24, 1.7);
          const mG2 = smoothNoise(u, v, 64, 7.3);
          const idx = (y * size + x) * 4;
          data[idx] = Math.max(0, Math.min(255, Math.round(mG1 * 255)));
          data[idx + 1] = Math.max(0, Math.min(255, Math.round(mG2 * 255)));
          data[idx + 2] = Math.max(0, Math.min(255, Math.round((0.5 + (mG1 - mG2) * 0.7) * 255)));
          data[idx + 3] = 255;
        }
      }
      const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      return tex;
    })();

    // =========================================================================
    // Realism Stone Shader Enhancement (inspired by 0beqz/realism-effects HBAO/HBIL
    // & gkjohnson/three-gpu-pathtracer Cavity Micro-Occlusion + Specular Occlusion)
    // =========================================================================
    function applyCathedralStoneRealismShader(mat, isFloor = false) {
      if (!mat || mat.userData.hasRealismStoneShader) return;
      mat.userData.hasRealismStoneShader = true;
      mat.customProgramCacheKey = () => (isFloor ? 'cathedral-floor-realism-v3' : 'cathedral-stone-realism-v3');

      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uCavityStrength = { value: isFloor ? 0.58 : 0.72 };
        shader.uniforms.uMicroDetailStrength = { value: isFloor ? 0.14 : 0.18 };
        shader.uniforms.uFireBounceStrength = { value: isFloor ? 0.16 : 0.24 };
        shader.uniforms.uMicroGrainMap = { value: stoneMicroGrainTex };

        shader.vertexShader = shader.vertexShader.replace(
          '#include <common>',
          `#include <common>
          varying vec3 vStoneWorldPos;`
        );
        shader.vertexShader = shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vStoneWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',
          `#include <common>
          varying vec3 vStoneWorldPos;
          uniform float uCavityStrength;
          uniform float uMicroDetailStrength;
          uniform float uFireBounceStrength;
          uniform sampler2D uMicroGrainMap;`
        );

        // Extract normal-map slope magnitude for Mortar/Crevice Cavity AO & Specular Micro-Occlusion,
        // plus precomputed tileable micro-chisel grain lookup (zero per-pixel 3D hash loops!).
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `float stoneCavityAO = 1.0;
          #include <normal_fragment_maps>
          #ifdef USE_NORMALMAP_TANGENTSPACE
            vec2 rawNrmXY = texture2D(normalMap, vNormalMapUv).xy * 2.0 - 1.0;
            float slopeSq = dot(rawNrmXY, rawNrmXY);
            stoneCavityAO = clamp(1.0 - slopeSq * uCavityStrength, 0.36, 1.0);
          #endif
          vec2 microUv = (vStoneWorldPos.xz + vStoneWorldPos.xy * 0.618) * 0.85;
          vec3 mgSample = texture2D(uMicroGrainMap, microUv).rgb - 0.5;
          float mG1 = mgSample.r;
          float mG2 = mgSample.g;
          vec3 microPerturb = vec3(mG1, mG2, mgSample.b) * uMicroDetailStrength;
          normal = normalize(normal + microPerturb * 0.22);
          diffuseColor.rgb *= mix(0.92, 1.07, clamp(0.5 + (mG1 * 0.65 + mG2 * 0.35), 0.0, 1.0));
          diffuseColor.rgb *= mix(1.0, stoneCavityAO, 0.68);
          roughnessFactor = clamp(roughnessFactor + (1.0 - stoneCavityAO) * 0.34 - mG1 * 0.06, 0.14, 0.99);`
        );

        // Add Horizon-Based Indirect Bounce (HBIL) from the twin fire cauldrons & upper lancet windows,
        // and apply Specular Micro-Occlusion in mortar crevices so grooves never have plastic shine.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          reflectedLight.directDiffuse *= mix(1.0, stoneCavityAO, 0.45);
          reflectedLight.indirectDiffuse *= stoneCavityAO;
          reflectedLight.directSpecular *= stoneCavityAO * stoneCavityAO;
          reflectedLight.indirectSpecular *= stoneCavityAO * stoneCavityAO;

          // Physical multi-bounce warm firelight GI from the twin atrium braziers & flanking columns
          vec3 toBrazierL = vec3(-3.65, 1.35, 0.0) - vStoneWorldPos;
          vec3 toBrazierR = vec3(3.65, 1.35, 0.0) - vStoneWorldPos;
          float distSqL = dot(toBrazierL, toBrazierL) + 2.6;
          float distSqR = dot(toBrazierR, toBrazierR) + 2.6;
          vec3 wNormal = inverseTransformDirection(normal, viewMatrix);
          float bounceL = max(0.0, dot(wNormal, normalize(toBrazierL)) * 0.65 + 0.35) / distSqL;
          float bounceR = max(0.0, dot(wNormal, normalize(toBrazierR)) * 0.65 + 0.35) / distSqR;
          vec3 fireBounceGI = vec3(1.0, 0.54, 0.20) * (bounceL + bounceR) * 5.2 * uFireBounceStrength * stoneCavityAO;

          // Analytic raking window-sill & end-wall grazing light (replaces 14 static PointLights at zero BRDF cost)
          vec3 toSideWin = vec3(sign(vStoneWorldPos.x) * 6.8, 3.8, vStoneWorldPos.z) - vStoneWorldPos;
          float sideWinDistSq = dot(toSideWin, toSideWin) + 3.2;
          float sideWinGraze = max(0.0, dot(wNormal, normalize(toSideWin)) * 0.75 + 0.25) / sideWinDistSq;
          vec3 windowGrazeGI = vec3(0.84, 0.89, 0.96) * sideWinGraze * 0.95 * stoneCavityAO;
          reflectedLight.indirectDiffuse += (fireBounceGI + windowGrazeGI) * diffuseColor.rgb;`
        );
      };
      mat.needsUpdate = true;
    }

    function setWallStoneLook() {
      currentWallStoneLookIdx = 0;
      const cfg = WALL_STONE_LOOKS[0];

      for (const mat of cathedralWallMats) {
        mat.map = mat.userData.origMap || mat.map;
        mat.normalMap = mat.userData.origNormalMap || mat.normalMap;
        mat.roughnessMap = mat.userData.origRoughnessMap || mat.roughnessMap;
        mat.emissiveMap = mat.userData.origEmissiveMap || null;
        mat.emissiveIntensity = 0.08;
        mat.roughness = cfg.roughness;
        mat.metalness = 0.02;
        if ('envMapIntensity' in mat) mat.envMapIntensity = 0.45;
        if (mat.color) mat.color.setRGB(1, 1, 1);
        if (mat.normalScale) mat.normalScale.set(cfg.normalScale, cfg.normalScale);
        mat.needsUpdate = true;
      }

      for (const mat of cathedralColumnMats) {
        mat.map = mat.userData.origMap || mat.map;
        mat.normalMap = mat.userData.origNormalMap || mat.normalMap;
        mat.roughnessMap = mat.userData.origRoughnessMap || mat.roughnessMap;
        mat.emissiveMap = mat.userData.origEmissiveMap || null;
        mat.emissiveIntensity = 0.08;
        mat.roughness = cfg.roughness;
        mat.metalness = 0.02;
        if ('envMapIntensity' in mat) mat.envMapIntensity = 0.48;
        if (mat.color) mat.color.setRGB(1, 1, 1);
        if (mat.normalScale) mat.normalScale.set(cfg.colNormalScale, cfg.colNormalScale);
        mat.needsUpdate = true;
      }

      return { index: 0, name: cfg.name, fullName: cfg.fullName };
    }

    function setFloorStoneLook() {
      currentFloorStoneLookIdx = 0;
      const cfg = FLOOR_STONE_LOOKS[0];

      for (const mat of cathedralFloorMats) {
        mat.map = mat.userData.origMap || mat.map;
        mat.normalMap = mat.userData.origNormalMap || mat.normalMap;
        mat.roughnessMap = mat.userData.origRoughnessMap || mat.roughnessMap;
        mat.emissiveMap = mat.userData.origEmissiveMap || null;
        mat.emissiveIntensity = 0.06;
        mat.roughness = cfg.roughness;
        mat.metalness = cfg.metalness;
        if (mat.color) mat.color.setRGB(1, 1, 1);
        if ('envMapIntensity' in mat) mat.envMapIntensity = 0.36;
        if (mat.normalScale) mat.normalScale.set(cfg.normalScale, cfg.normalScale);
        mat.needsUpdate = true;
      }

      return { index: 0, name: cfg.name, fullName: cfg.fullName };
    }

    function nextWallStoneLook() {
      return setWallStoneLook(0);
    }
    function prevWallStoneLook() {
      return setWallStoneLook(0);
    }
    function nextFloorStoneLook() {
      return setFloorStoneLook(0);
    }
    function prevFloorStoneLook() {
      return setFloorStoneLook(0);
    }

    async function loadAllAssets() {
      const loaderBar = document.getElementById('loader-bar');
      const loaderText = document.getElementById('loader-text');
      const totalItems = PIECE_TYPES.length + 1;

      async function loadGltfModel(baseName) {
        let arrayBuffer = null;
        try {
          const resB64 = await fetch(`./assets/glb/${baseName}.glb.gz.b64`);
          if (resB64.ok) {
            const b64Text = (await resB64.text()).trim();
            if (b64Text.length > 64) {
              const binStr = atob(b64Text);
              const gzBytes = new Uint8Array(binStr.length);
              for (let i = 0; i < binStr.length; i++) {
                gzBytes[i] = binStr.charCodeAt(i);
              }
              const ds = new DecompressionStream('gzip');
              const stream = new Blob([gzBytes]).stream().pipeThrough(ds);
              arrayBuffer = await new Response(stream).arrayBuffer();
            }
          }
        } catch (e) {}

        if (!arrayBuffer) {
          const resGlb = await fetch(`./assets/glb/${baseName}.glb`);
          if (!resGlb.ok) throw new Error(`Failed to fetch ${baseName}`);
          arrayBuffer = await resGlb.arrayBuffer();
        }

        return new Promise((resolve, reject) => {
          gltfLoader.parse(arrayBuffer, './assets/glb/', (gltf) => resolve(gltf), (err) => reject(err));
        });
      }
      let loadedCount = 0;

      function bumpProgress(label) {
        loadedCount++;
        const pct = Math.min(100, Math.round((loadedCount / totalItems) * 100));
        if (loaderBar) loaderBar.style.width = `${pct}%`;
        if (loaderText) loaderText.textContent = label;
      }

      // Instantiate custom GLSL shaders for the 3 sculpted brazier flame layers & charred ember logs
      const flameCoreShader = createSculptedFlameTongueShader({
        baseColor: [1.0, 0.96, 0.72],
        midColor: [1.0, 0.64, 0.12],
        tipColor: [1.0, 0.36, 0.03],
        strength: 1.85,
        opacity: 0.92,
        zMin: 0.60,
        zMax: 1.64,
        layerSeed: 0.0
      });
      const flameMidShader = createSculptedFlameTongueShader({
        baseColor: [1.0, 0.78, 0.25],
        midColor: [1.0, 0.40, 0.04],
        tipColor: [0.92, 0.16, 0.01],
        strength: 1.35,
        opacity: 0.82,
        zMin: 0.60,
        zMax: 1.52,
        layerSeed: 2.1
      });
      const flameOuterShader = createSculptedFlameTongueShader({
        baseColor: [1.0, 0.45, 0.06],
        midColor: [0.88, 0.18, 0.015],
        tipColor: [0.45, 0.03, 0.002],
        strength: 0.95,
        opacity: 0.68,
        zMin: 0.60,
        zMax: 1.36,
        layerSeed: 4.4
      });
      const charredEmberLogsShader = createCharredEmberLogsShader();

      // 1 & 2. Parallel load Cathedral + all 6 Sculpted & Rigged Chess Piece Models simultaneously
      const maxAniso = isSoftwareGl ? 1 : (renderer.capabilities.getMaxAnisotropy() || 8);

      const cathedralPromise = loadGltfModel('option8_cathedral').then(
        (gltf) => {
          const cathedralRoot = gltf.scene;
          cathedralRoot.position.set(0, 0, -0.65);

          cathedralRoot.traverse((child) => {
            if (!child.isMesh) return;
            child.receiveShadow = true;
            const meshName = child.name || '';
            const mNameFirst = (Array.isArray(child.material) ? child.material[0]?.name : child.material?.name) || '';

            if (meshName.includes('Brazier_Flame_Core') || mNameFirst.includes('Flame_Core')) {
              child.material = flameCoreShader;
              child.castShadow = false;
              child.receiveShadow = false;
              child.renderOrder = 12;
              return;
            }
            if (meshName.includes('Brazier_Flame_Mid') || mNameFirst.includes('Flame_Mid')) {
              stripIcosphereSparksFromFlameGeometry(child.geometry);
              child.material = flameMidShader;
              child.castShadow = false;
              child.receiveShadow = false;
              child.renderOrder = 11;
              return;
            }
            if (meshName.includes('Brazier_Flame_Outer') || mNameFirst.includes('Flame_Outer')) {
              child.material = flameOuterShader;
              child.castShadow = false;
              child.receiveShadow = false;
              child.renderOrder = 10;
              return;
            }
            if (meshName.includes('Embers_Logs') || mNameFirst.includes('Ember')) {
              child.material = charredEmberLogsShader;
              child.castShadow = false;
              child.receiveShadow = false;
              return;
            }

            // Only the central Obsidian Altar casts real-time directional shadows;
            // cathedral columns/walls/ceiling and twin braziers use baked 3D Chiaroscuro & BVH ray-traced AO
            const isShadowCasterProp =
              meshName.includes('Obsidian_Altar') ||
              meshName.includes('Altar_Golden_Runes');
            if (isShadowCasterProp && !altarPedestalMeshes.includes(child)) {
              altarPedestalMeshes.push(child);
            }

            const mats = Array.isArray(child.material) ? child.material : [child.material];
            for (const mat of mats) {
              if (!mat) continue;
              const mName = mat.name || '';
              const isAmberGlass =
                mName.includes('Amber') ||
                mName.includes('Narthex_Amber') ||
                meshName.includes('Narthex_Amber');
              const isGlass =
                isAmberGlass ||
                mName.includes('Glass') ||
                mName.includes('Lancet') ||
                mName.includes('Rose') ||
                meshName.includes('Glass') ||
                meshName.includes('Window');
              const isRay = mName.includes('GodRay') || meshName.includes('GodRay');

              for (const texKey of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) {
                if (mat[texKey]) {
                  mat[texKey].anisotropy = maxAniso;
                  mat[texKey].needsUpdate = true;
                }
              }

              // Preserve native 1024x1024 GLB-baked textures before any look switching
              if (!mat.userData.origCaptured) {
                mat.userData.origCaptured = true;
                mat.userData.origMap = mat.map || null;
                mat.userData.origNormalMap = mat.normalMap || null;
                mat.userData.origRoughnessMap = mat.roughnessMap || null;
                mat.userData.origEmissiveMap = mat.emissiveMap || null;
              }

              if (mat.normalMap && mat.normalScale) {
                const isDoorMat = mName.includes('Oak') || mName.includes('Door') || meshName.includes('Door');
                const nScale = isDoorMat ? 1.05 : 1.15;
                mat.normalScale.set(nScale, nScale);
              }

              if (isAmberGlass) {
                mat.vertexColors = false;
                mat.color = new THREE.Color(0xffe6b8);
                mat.emissive = new THREE.Color(0xffa033);
                mat.emissiveIntensity = 2.45;
                mat.roughness = 0.15;
                mat.metalness = 0.0;
                mat.side = THREE.DoubleSide;
                child.castShadow = false;
              } else if (isGlass) {
                mat.vertexColors = false;
                mat.color = new THREE.Color(0xdbeeff);
                mat.emissive = new THREE.Color(0x68a8ff);
                mat.emissiveIntensity = 2.65;
                mat.roughness = 0.15;
                mat.metalness = 0.0;
                mat.side = THREE.DoubleSide;
                child.castShadow = false;
              } else if (isRay) {
                child.visible = false;
                child.castShadow = false;
                child.receiveShadow = false;
              } else {
                if (mat.map) {
                  mat.vertexColors = true;
                }
                child.castShadow = isShadowCasterProp;

                if (meshName.includes('Obsidian_Altar') && !altarBaseMats.includes(mat)) {
                  altarBaseMats.push(mat);
                }

                if (mName.includes('Floor') || mName.includes('Flagstone') || meshName.includes('Floor')) {
                  applyCathedralStoneRealismShader(mat, true);
                  if (!cathedralFloorMats.includes(mat)) cathedralFloorMats.push(mat);
                } else if (
                  mName.includes('Column_Stone') ||
                  mName.includes('Tracery') ||
                  meshName.includes('Plinth') ||
                  meshName.includes('Tracery')
                ) {
                  applyCathedralStoneRealismShader(mat, false);
                  if (!cathedralColumnMats.includes(mat)) cathedralColumnMats.push(mat);
                } else if (
                  mName.includes('Gothic_Ashlar') ||
                  mName.includes('Ashlar') ||
                  mName.includes('Vault') ||
                  meshName.includes('Cathedral_Stone')
                ) {
                  applyCathedralStoneRealismShader(mat, false);
                  if (!cathedralWallMats.includes(mat)) cathedralWallMats.push(mat);
                }
              }
              mat.needsUpdate = true;
            }
          });

          setWallStoneLook(0);
          setFloorStoneLook(0);
          const themeCfgAfterLoad = getVisualThemeConfig(activeVisualTheme);
          const boardCfgAfterLoad = resolveBoardDesign(activeBoardDesign, themeCfgAfterLoad);
          for (let i = 0; i < altarBaseMats.length; i++) {
            altarBaseMats[i].color.setHex(themeCfgAfterLoad.lighting.altarTint);
            altarBaseMats[i].needsUpdate = true;
          }
          syncAltarVisibility(boardCfgAfterLoad);
          scene.add(cathedralRoot);

          // Freeze static cathedral hierarchy matrices to save per-frame CPU traversal cost
          cathedralRoot.updateMatrixWorld(true);
          cathedralRoot.traverse((obj) => {
            obj.matrixAutoUpdate = false;
            obj.updateMatrix();
          });

          bumpProgress(getTranslations().loaderCathedral);
        },
        (err) => {
          console.warn('Cathedral GLB load warning:', err);
          bumpProgress(getTranslations().loaderCathedral);
        }
      );

      const piecePromises = PIECE_TYPES.map((type) =>
        loadGltfModel(`${type}_white`).then(
          (gltf) => {
            const toRemove = [];
            gltf.scene.traverse((child) => {
              const nm = child.name || '';
              if (nm.includes('Icosphere') || nm.includes('glTF_not_exported')) {
                child.visible = false;
                toRemove.push(child);
              }
            });
            for (const rem of toRemove) {
              if (rem.parent) rem.parent.remove(rem);
            }

            const tpl = {
              scene: gltf.scene,
              animations: gltf.animations || []
            };
            pieceTemplates[`${type}_w`] = tpl;
            pieceTemplates[`${type}_b`] = tpl;
            bumpProgress(getTranslations().loaderPiece(type));
          },
          (err) => {
            console.warn(`Piece load warning (${type}):`, err);
            bumpProgress(getTranslations().loaderPiece(type));
          }
        )
      );

      await Promise.all([cathedralPromise, ...piecePromises]);

      document.getElementById('loading-overlay')?.classList.add('hidden');
    }

    // =========================================================================
    // Chess Game State, Complete Move Rules, and AI Engine
    // =========================================================================
    let boardState = Array.from({ length: 8 }, () => Array(8).fill(null));
    let currentTurn = 'w';
    let selectedSquare = null;
    let validMoves = [];
    let isAnimatingMove = false;
    let gameOver = false;
    let capturedByWhite = 0;
    let capturedByBlack = 0;

    // Mode & Player Configuration
    let gameMode = 'single'; // 'single' | 'multi'
    let playerColor = 'w';   // 'w' | 'b' | 'spectator'
    let aiAutoPlay = true;
    let aiTimer = null;
    let aiDifficulty = DEFAULT_AI_DIFFICULTY; // Starts at 'beginner' (ELO ~800)
    let aiSearchToken = 0;
    let isAIThinking = false;
    let playerAccuracySamples = [];
    let lastMatchPerformance = null;

    // Multiplayer State (managed by centralized pluggable transport adapter)
    const mpService = getMultiplayerService();
    let roomCode = null;
    let onlineSession = mpService.getState();
    let appliedMoveSeq = 0;
    let appliedResetCount = 0;
    let remoteMoveQueueTimer = null;
    let onlineResultBannerTimer = null;
    let lastOrientedRoomKey = '';

    // Camera Animation & Telemetry State
    const cameraTelemetry = {
      lastAttackSamples: [],
      attackCount: 0,
      maxStepDelta: 0,
      columnDeflections: 0,
      minColumnClearance: Infinity,
      lastColumnClearance: Infinity
    };
    window.__stephenChessTelemetry = cameraTelemetry;

    let activeCamTransition = null; // { startPos, endPos, startTarget, endTarget, elapsed, duration }

    function flushOrbitControlsDamping() {
      const wasDamping = orbitControls.enableDamping;
      orbitControls.enableDamping = false;
      orbitControls.update();
      enforceCathedralBoundsAndSolidColumns(null, camera.position, orbitControls.target);
      camera.lookAt(orbitControls.target);
      orbitControls.enableDamping = wasDamping;
    }

    function smoothCameraTo(targetPos, targetLookAt, duration = 0.75) {
      flushOrbitControlsDamping();
      const clampedPos = targetPos.clone();
      const clampedLook = targetLookAt.clone();
      enforceCathedralBoundsAndSolidColumns(clampedPos, clampedPos, clampedLook);
      activeCamTransition = {
        startPos: camera.position.clone(),
        endPos: clampedPos,
        startTarget: orbitControls.target.clone(),
        endTarget: clampedLook,
        elapsed: 0,
        duration: Math.max(0.05, duration)
      };
    }

    function setCameraForSide(color, immediate = false) {
      // White sits at +Z looking toward -Z (across the Obsidian Altar down the Cathedral Nave & Rose Window)
      // Black sits at -Z looking toward +Z (across the Obsidian Altar toward the South Narthex Royal Amber Triptych)
      const zSign = color === 'b' ? -1 : 1;
      const desiredPos = new THREE.Vector3(0, 2.22, zSign * 2.72);
      const desiredTarget = new THREE.Vector3(0, 0.85, zSign * -0.15);
      if (immediate) {
        activeCamTransition = null;
        camera.position.copy(desiredPos);
        orbitControls.target.copy(desiredTarget);
        flushOrbitControlsDamping();
      } else {
        smoothCameraTo(desiredPos, desiredTarget, 0.8);
      }
    }

    function instantiatePiece(type, color, r, c) {
      const root = new THREE.Group();
      root.name = `PieceRoot_${type}_${color}`;

      const worldPos = boardToWorld(r, c);
      root.position.copy(worldPos);
      const themeCfg = getVisualThemeConfig(activeVisualTheme);
      const scaleR = BOARD_SQ_SIZE * themeCfg.pieceRadiusScale;
      const scaleH = BOARD_SQ_SIZE * themeCfg.pieceHeightScale;
      root.scale.set(scaleR, scaleH, scaleR);
      // White (at +Z, r=6,7) faces -Z (Math.PI); Black (at -Z, r=0,1) faces +Z (0)
      root.rotation.y = color === 'w' ? Math.PI : 0;

      const pieceObj = {
        type,
        color,
        r,
        c,
        mesh: root,
        modelRoot: null,
        mixer: null,
        actions: {},
        currentAction: null,
        hasMoved: false
      };

      attachPieceVisualToRoot(pieceObj);
      scene.add(root);
      return pieceObj;
    }

    // Exact per-piece Attack keyframe synchronization (24 fps Blender clips, zero overhead suspension freeze):
    // - All 6 pieces wind up smoothly through Frame 8..10 (0.29s..0.38s), launch their weapon strike at Frame 9..10 (0.35s..0.38s),
    //   make physical weapon contact at Frame 15 (0.58s..0.60s), and drive through the opponent at Frame 19.5..20 (0.76s..0.79s) before shatter burst!
    const ATTACK_SYNC_PROFILES = {
      pawn:   { timeScale: 1.15, swingStartClip: 0.36, contactClip: 0.60, blowClip: 0.78, maxLunge: 0.095 },
      king:   { timeScale: 1.10, swingStartClip: 0.34, contactClip: 0.56, blowClip: 0.75, maxLunge: 0.080 },
      queen:  { timeScale: 1.08, swingStartClip: 0.35, contactClip: 0.58, blowClip: 0.77, maxLunge: 0.065 },
      rook:   { timeScale: 1.06, swingStartClip: 0.35, contactClip: 0.58, blowClip: 0.77, maxLunge: 0.055 },
      knight: { timeScale: 1.08, swingStartClip: 0.35, contactClip: 0.58, blowClip: 0.77, maxLunge: 0.060 },
      bishop: { timeScale: 1.08, swingStartClip: 0.35, contactClip: 0.58, blowClip: 0.77, maxLunge: 0.065 }
    };

    function playPieceClip(piece, clipKeyword, loop = true, fadeSeconds = 0.18) {
      if (!piece || !piece.actions) return;
      const lowerKw = clipKeyword.toLowerCase();
      const key = Object.keys(piece.actions).find((k) =>
        k.toLowerCase().includes(lowerKw)
      );
      if (!key) return;
      const nextAction = piece.actions[key];
      const isIdle = lowerKw.includes('idle');
      const isAttack = lowerKw.includes('attack');
      if (piece.currentAction && piece.currentAction !== nextAction) {
        piece.currentAction.fadeOut(fadeSeconds);
      }
      nextAction.reset();
      nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      nextAction.clampWhenFinished = !loop;
      if (isAttack) {
        const prof = ATTACK_SYNC_PROFILES[piece.type] || ATTACK_SYNC_PROFILES.queen;
        nextAction.timeScale = prof.timeScale;
      } else {
        // Deliberate, weighty stone stride and idle breathing (another 10% slower than 0.90)
        nextAction.timeScale = 0.81;
      }
      if (isIdle && (!fadeSeconds || fadeSeconds <= 0.01)) {
        // Stagger initial idle phase per board square so the 32 pieces breathe organically out of lockstep
        nextAction.time = ((piece.r * 5 + piece.c * 3) % 16) * 0.11;
      }
      nextAction.fadeIn(fadeSeconds).play();
      piece.currentAction = nextAction;
      if (piece.mixer) {
        piece.mixer.update(0.016);
      }
      renderer.shadowMap.needsUpdate = true;
    }

    function disposePieceMixer(piece) {
      if (!piece || !piece.mixer) return;
      piece.mixer.stopAllAction();
      if (piece.modelRoot) {
        piece.mixer.uncacheRoot(piece.modelRoot);
      } else if (piece.mesh) {
        piece.mixer.uncacheRoot(piece.mesh);
      }
      const idx = activeMixers.indexOf(piece.mixer);
      if (idx !== -1) {
        activeMixers.splice(idx, 1);
      }
      piece.mixer = null;
      piece.currentAction = null;
    }

    function clearAllPieces() {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = boardState[r][c];
          if (piece && piece.mesh) {
            detachPieceVisualFromRoot(piece);
            scene.remove(piece.mesh);
          }
          boardState[r][c] = null;
        }
      }
      activeMixers.length = 0;
    }

    // Scripted Chess Notation & Step-Through Choreography State (Features 3a, 3b, 3c)
    let scriptedGameActive = false;
    let scriptDeviated = false;
    let scriptMoves = [];
    let scriptCursor = 0;
    let moveHistory = [];
    let lastCaptureReplayData = null;
    let isReplayingCapture = false;
    let replayRestoreBundle = null;
    let preMoveHighlightTask = null;
    let activeDuelSavedCam = null;
    let checkmateState = {
      active: false,
      bannerVisible: false,
      endgameKind: 'checkmate',
      defeatedColor: null,
      winnerColor: null,
      kingFallAngleDeg: 0,
      phase: 'none'
    };

    function cancelActiveAISearch() {
      aiSearchToken += 1;
      isAIThinking = false;
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
    }

    function squareToAlg(r, c) {
      return String.fromCharCode(97 + c) + String(8 - r);
    }

    function getHudSyncPayload() {
      const inCheck = !gameOver && !isReplayingCapture && isKingInCheck(currentTurn, boardState);
      return {
        moves: moveHistory.map((entry, idx) => ({
          index: idx + 1,
          color: entry.move.color,
          pieceType: entry.move.pieceType,
          fromAlg: entry.move.fromAlg || squareToAlg(entry.move.fromR, entry.move.fromC),
          toAlg: entry.move.toAlg || squareToAlg(entry.move.toR, entry.move.toC),
          capture: Boolean(entry.move.capture),
          capturedType: entry.move.capturedType || null,
          castling: entry.move.castling || null,
          promoted: Boolean(entry.move.promoted),
          isCheck: Boolean(entry.move.isCheck),
          isCheckmate: Boolean(entry.move.isCheckmate)
        })),
        canReplayCapture: Boolean(lastCaptureReplayData),
        isReplayingCapture,
        inCheck,
        gameOver,
        aiDifficulty,
        isAIThinking,
        gameMode,
        playerColor,
        roomCode,
        onlineSession,
        visualTheme: activeVisualTheme,
        boardDesign: activeBoardDesign,
        endgameKind: checkmateState.endgameKind || 'checkmate',
        lastMatchPerformance
      };
    }

    function emitHudStateSync() {
      try {
        window.dispatchEvent(
          new CustomEvent('stephen-chess-hud-sync', { detail: getHudSyncPayload() })
        );
      } catch (e) {}
    }

    function applyFatalityEclipse(dimAmount) {
      const clamped = Math.max(0, Math.min(1, dimAmount));
      if (Math.abs(clamped - fatalityEclipseLevel) < 1e-4 && clamped !== 0) return;
      fatalityEclipseLevel = clamped;
      const lt = getVisualThemeConfig(activeVisualTheme).lighting;

      const lightScale = 1 - clamped * 0.78;
      hemiLight.intensity = lt.hemiIntensity * lightScale;
      keyLight.intensity = lt.keyIntensity * (1 - clamped * 0.82);
      rimLight.intensity = lt.rimIntensity * (1 - clamped * 0.68);
      southFillLight.intensity = lt.southFillIntensity * (1 - clamped * 0.74);

      _fatalityBaseBg.setHex(lt.background);
      if (scene.background && scene.background.isColor) {
        scene.background.copy(_fatalityBaseBg).lerp(_fatalityEclipseBg, clamped);
      }
      if (scene.fog) {
        _fatalityBaseFog.setHex(lt.fogColor);
        scene.fog.color.copy(_fatalityBaseFog).lerp(_fatalityEclipseFog, clamped);
      }
    }

    function setFatalityCallout(mode) {
      fatalityCalloutMode = mode;
      const el = document.getElementById('fatality-callout');
      const kickerEl = document.getElementById('fatality-callout-kicker');
      const titleEl = document.getElementById('fatality-callout-title');
      const subEl = document.getElementById('fatality-callout-sub');
      const t = getTranslations();

      if (mode === 'none') {
        if (el) {
          el.classList.remove('visible', 'mode-finish', 'mode-fatality');
        }
        return;
      }

      document.body.classList.add('fatality-active');
      if (el) {
        el.classList.remove('mode-finish', 'mode-fatality');
        if (mode === 'finish_him') {
          if (kickerEl) kickerEl.textContent = t.fatality.kickerFinish;
          if (titleEl) titleEl.textContent = t.fatality.finishHimTitle;
          if (subEl) subEl.textContent = t.fatality.finishHimSub;
          el.classList.add('visible', 'mode-finish');
        } else if (mode === 'fatality') {
          if (kickerEl) kickerEl.textContent = t.fatality.kickerFatality;
          if (titleEl) titleEl.textContent = t.fatality.fatalityTitle;
          if (subEl) subEl.textContent = t.fatality.fatalitySub;
          el.classList.add('visible', 'mode-fatality');
        }
      }
    }

    function restoreFatalityActors() {
      if (fatalityKingRef && fatalityKingRef.mesh) {
        fatalityKingRef.mesh.visible = true;
        fatalityKingRef.mesh.scale.setScalar(1);
        const homePos = boardToWorld(fatalityKingRef.r, fatalityKingRef.c);
        fatalityKingRef.mesh.position.copy(homePos);
        fatalityKingRef.mesh.rotation.set(0, fatalityKingRef.color === 'w' ? Math.PI : 0, 0);
        if (fatalityKingRef.currentAction) {
          fatalityKingRef.currentAction.paused = false;
        }
      }
      if (fatalityExecRef && fatalityExecRef.mesh && fatalityExecHomePos) {
        fatalityExecRef.mesh.position.copy(fatalityExecHomePos);
        if (fatalityExecHomeQuat) {
          fatalityExecRef.mesh.quaternion.copy(fatalityExecHomeQuat);
        }
      }
      fatalityKingRef = null;
      fatalityExecRef = null;
      fatalityExecHomePos = null;
      fatalityExecHomeQuat = null;
    }

    function clearCheckmateSequence() {
      checkmateState.active = false;
      checkmateState.bannerVisible = false;
      checkmateState.endgameKind = 'checkmate';
      checkmateState.defeatedColor = null;
      checkmateState.winnerColor = null;
      checkmateState.kingFallAngleDeg = 0;
      checkmateState.phase = 'none';
      restoreFatalityActors();
      fatalityFx.reset();
      applyFatalityEclipse(0);
      setFatalityCallout('none');
      document.body.classList.remove('fatality-active', 'fatality-impact-flash', 'checkmate-banner-open');
      const overlay = document.getElementById('checkmate-overlay');
      if (overlay) {
        overlay.classList.remove('visible');
      }
    }

    function captureBoardSnapshot() {
      return {
        currentTurn,
        gameOver,
        capturedByWhite,
        capturedByBlack,
        scriptCursor,
        scriptedGameActive,
        scriptDeviated,
        cells: boardState.map((row) =>
          row.map((p) => (p ? { type: p.type, color: p.color, hasMoved: Boolean(p.hasMoved) } : null))
        )
      };
    }

    function restoreBoardSnapshot(snap) {
      if (!snap) return false;
      cancelActiveAISearch();
      resetKingCheckAlert(true);
      preMoveHighlightTask = null;
      activeCamTransition = null;
      activeMoveTweens.length = 0;
      clearCheckmateSequence();
      for (const d of shatterDebris) {
        if (d.mesh) scene.remove(d.mesh);
      }
      shatterDebris.length = 0;
      impactFlashLight.intensity = 0;
      if (activeDuelSavedCam) {
        camera.position.copy(activeDuelSavedCam.pos);
        orbitControls.target.copy(activeDuelSavedCam.target);
        activeDuelSavedCam = null;
      }
      orbitControls.enabled = true;
      orbitControls.update();

      clearAllPieces();
      clearSquareHighlights();
      selectedSquare = null;
      validMoves = [];
      isAnimatingMove = false;
      currentTurn = snap.currentTurn;
      gameOver = snap.gameOver;
      capturedByWhite = snap.capturedByWhite;
      capturedByBlack = snap.capturedByBlack;
      if (typeof snap.scriptCursor === 'number') {
        scriptCursor = snap.scriptCursor;
      }
      if (typeof snap.scriptedGameActive === 'boolean') {
        scriptedGameActive = snap.scriptedGameActive;
      }
      if (typeof snap.scriptDeviated === 'boolean') {
        scriptDeviated = snap.scriptDeviated;
      }

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const cell = snap.cells[r][c];
          if (cell) {
            const inst = instantiatePiece(cell.type, cell.color, r, c);
            inst.hasMoved = Boolean(cell.hasMoved);
            boardState[r][c] = inst;
          }
        }
      }

      renderer.shadowMap.needsUpdate = true;
      if (!isReplayingCapture) {
        updateTurnUI();
      } else {
        hideCheckAssist();
      }
      if (typeof updateScriptBarUI === 'function') updateScriptBarUI();
      return true;
    }

    function resetChessBoard(orientCamera = true, preserveScript = false) {
      cancelActiveAISearch();
      resetKingCheckAlert(true);
      preMoveHighlightTask = null;
      activeCamTransition = null;
      activeMoveTweens.length = 0;
      isReplayingCapture = false;
      replayRestoreBundle = null;
      lastCaptureReplayData = null;
      for (const d of shatterDebris) {
        if (d.mesh) scene.remove(d.mesh);
      }
      shatterDebris.length = 0;
      impactFlashLight.intensity = 0;
      clearCheckmateSequence();
      if (activeDuelSavedCam) {
        camera.position.copy(activeDuelSavedCam.pos);
        orbitControls.target.copy(activeDuelSavedCam.target);
        activeDuelSavedCam = null;
      }
      orbitControls.enabled = true;
      clearAllPieces();
      clearSquareHighlights();
      hideCheckAssist();
      selectedSquare = null;
      validMoves = [];
      currentTurn = 'w';
      isAnimatingMove = false;
      gameOver = false;
      capturedByWhite = 0;
      capturedByBlack = 0;
      moveHistory = [];
      playerAccuracySamples = [];
      lastMatchPerformance = null;
      scriptDeviated = false;
      if (!preserveScript) {
        scriptCursor = 0;
      }

      const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
      for (let c = 0; c < 8; c++) {
        boardState[7][c] = instantiatePiece(backRow[c], 'w', 7, c);
        boardState[6][c] = instantiatePiece('pawn', 'w', 6, c);
        boardState[1][c] = instantiatePiece('pawn', 'b', 1, c);
        boardState[0][c] = instantiatePiece(backRow[c], 'b', 0, c);
      }

      if (orientCamera) {
        const viewSide = playerColor === 'b' ? 'b' : 'w';
        playerCamSide = viewSide;
        setActiveCamButton('btn-cam-player');
        setCameraForSide(viewSide, false);
      }

      renderer.shadowMap.needsUpdate = true;
      updateTurnUI();
      if (typeof updateScriptBarUI === 'function') updateScriptBarUI();
      maybeScheduleAIMove();
    }

    // =========================================================================
    // Legal Chess Move Generation (Including Check Filtering)
    // =========================================================================
    function getPseudoMovesForPiece(r, c, board = boardState) {
      const piece = board[r][c];
      if (!piece) return [];
      const moves = [];
      const { type, color } = piece;
      const dir = color === 'w' ? -1 : 1;

      const inBounds = (nr, nc) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;
      const addMove = (nr, nc) => {
        if (!inBounds(nr, nc)) return false;
        const target = board[nr][nc];
        if (!target) {
          moves.push({ r: nr, c: nc, capture: false });
          return true;
        } else if (target.color !== color) {
          moves.push({ r: nr, c: nc, capture: true });
          return false;
        }
        return false;
      };

      if (type === 'pawn') {
        if (inBounds(r + dir, c) && !board[r + dir][c]) {
          moves.push({ r: r + dir, c, capture: false });
          const startRow = color === 'w' ? 6 : 1;
          if (r === startRow && !board[r + dir * 2][c]) {
            moves.push({ r: r + dir * 2, c, capture: false });
          }
        }
        for (const dc of [-1, 1]) {
          if (inBounds(r + dir, c + dc)) {
            const target = board[r + dir][c + dc];
            if (target && target.color !== color) {
              moves.push({ r: r + dir, c: c + dc, capture: true });
            }
          }
        }
      } else if (type === 'knight') {
        const jumps = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
        for (const [dr, dc] of jumps) addMove(r + dr, c + dc);
      } else if (type === 'king') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr !== 0 || dc !== 0) addMove(r + dr, c + dc);
          }
        }
      } else {
        const dirs = [];
        if (type === 'rook' || type === 'queen') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        if (type === 'bishop' || type === 'queen') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        for (const [dr, dc] of dirs) {
          for (let step = 1; step < 8; step++) {
            if (!addMove(r + dr * step, c + dc * step)) break;
          }
        }
      }
      return moves;
    }

    const KNIGHT_OFFSETS = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    const ORTHO_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const DIAG_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

    // Zero-allocation reverse-ray attack check (~20x faster for move validation & AI search)
    function isKingInCheck(color, board = boardState) {
      let kingR = -1;
      let kingC = -1;
      for (let r = 0; r < 8; r++) {
        const row = board[r];
        for (let c = 0; c < 8; c++) {
          const p = row[c];
          if (p && p.color === color && p.type === 'king') {
            kingR = r;
            kingC = c;
            break;
          }
        }
        if (kingR !== -1) break;
      }
      if (kingR === -1) return true;

      const oppColor = color === 'w' ? 'b' : 'w';

      // 1. Enemy Pawn attacks
      const pawnAttackRow = color === 'w' ? kingR - 1 : kingR + 1;
      if (pawnAttackRow >= 0 && pawnAttackRow < 8) {
        if (kingC > 0) {
          const pL = board[pawnAttackRow][kingC - 1];
          if (pL && pL.color === oppColor && pL.type === 'pawn') return true;
        }
        if (kingC < 7) {
          const pR = board[pawnAttackRow][kingC + 1];
          if (pR && pR.color === oppColor && pR.type === 'pawn') return true;
        }
      }

      // 2. Enemy Knight jumps
      for (let i = 0; i < 8; i++) {
        const nr = kingR + KNIGHT_OFFSETS[i][0];
        const nc = kingC + KNIGHT_OFFSETS[i][1];
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const p = board[nr][nc];
          if (p && p.color === oppColor && p.type === 'knight') return true;
        }
      }

      // 3. Adjacent Enemy King
      for (let dr = -1; dr <= 1; dr++) {
        const nr = kingR + dr;
        if (nr < 0 || nr >= 8) continue;
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nc = kingC + dc;
          if (nc < 0 || nc >= 8) continue;
          const p = board[nr][nc];
          if (p && p.color === oppColor && p.type === 'king') return true;
        }
      }

      // 4. Orthogonal sliding rays (Rook / Queen)
      for (let i = 0; i < 4; i++) {
        const dr = ORTHO_DIRS[i][0];
        const dc = ORTHO_DIRS[i][1];
        let nr = kingR + dr;
        let nc = kingC + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const p = board[nr][nc];
          if (p) {
            if (p.color === oppColor && (p.type === 'rook' || p.type === 'queen')) return true;
            break;
          }
          nr += dr;
          nc += dc;
        }
      }

      // 5. Diagonal sliding rays (Bishop / Queen)
      for (let i = 0; i < 4; i++) {
        const dr = DIAG_DIRS[i][0];
        const dc = DIAG_DIRS[i][1];
        let nr = kingR + dr;
        let nc = kingC + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const p = board[nr][nc];
          if (p) {
            if (p.color === oppColor && (p.type === 'bishop' || p.type === 'queen')) return true;
            break;
          }
          nr += dr;
          nc += dc;
        }
      }

      return false;
    }

    function getLegalMovesForPiece(r, c) {
      const piece = boardState[r][c];
      if (!piece) return [];
      const pseudo = getPseudoMovesForPiece(r, c, boardState);
      const legal = [];
      for (const m of pseudo) {
        const savedTarget = boardState[m.r][m.c];
        boardState[m.r][m.c] = piece;
        boardState[r][c] = null;
        const inCheck = isKingInCheck(piece.color, boardState);
        boardState[r][c] = piece;
        boardState[m.r][m.c] = savedTarget;
        if (!inCheck) legal.push(m);
      }

      // Castling (Kingside O-O to c=6, Queenside O-O-O to c=2)
      const homeRow = piece.color === 'w' ? 7 : 0;
      if (
        piece.type === 'king' &&
        !piece.hasMoved &&
        r === homeRow &&
        c === 4 &&
        !isKingInCheck(piece.color, boardState)
      ) {
        // Kingside (O-O: King e->g [4->6], Rook h->f [7->5])
        const kRook = boardState[homeRow][7];
        if (
          kRook &&
          kRook.type === 'rook' &&
          kRook.color === piece.color &&
          !kRook.hasMoved &&
          !boardState[homeRow][5] &&
          !boardState[homeRow][6]
        ) {
          boardState[homeRow][5] = piece;
          boardState[homeRow][4] = null;
          const checkF = isKingInCheck(piece.color, boardState);
          boardState[homeRow][6] = piece;
          boardState[homeRow][5] = null;
          const checkG = isKingInCheck(piece.color, boardState);
          boardState[homeRow][4] = piece;
          boardState[homeRow][6] = null;
          if (!checkF && !checkG) {
            legal.push({ r: homeRow, c: 6, capture: false, castle: 'k', rookFromC: 7, rookToC: 5 });
          }
        }
        // Queenside (O-O-O: King e->c [4->2], Rook a->d [0->3])
        const qRook = boardState[homeRow][0];
        if (
          qRook &&
          qRook.type === 'rook' &&
          qRook.color === piece.color &&
          !qRook.hasMoved &&
          !boardState[homeRow][1] &&
          !boardState[homeRow][2] &&
          !boardState[homeRow][3]
        ) {
          boardState[homeRow][3] = piece;
          boardState[homeRow][4] = null;
          const checkD = isKingInCheck(piece.color, boardState);
          boardState[homeRow][2] = piece;
          boardState[homeRow][3] = null;
          const checkC = isKingInCheck(piece.color, boardState);
          boardState[homeRow][4] = piece;
          boardState[homeRow][2] = null;
          if (!checkD && !checkC) {
            legal.push({ r: homeRow, c: 2, capture: false, castle: 'q', rookFromC: 0, rookToC: 3 });
          }
        }
      }

      return legal;
    }

    function getAllLegalMoves(color) {
      const all = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = boardState[r][c];
          if (p && p.color === color) {
            const moves = getLegalMovesForPiece(r, c);
            for (const m of moves) {
              all.push({ fromR: r, fromC: c, toR: m.r, toC: m.c, capture: m.capture });
            }
          }
        }
      }
      return all;
    }

    // =========================================================================
    // Square Highlights (Pre-allocated shared geometries & materials — zero GPU leaks)
    // =========================================================================
    const sharedSelGeo = new THREE.RingGeometry(0.115, 0.155, 32);
    sharedSelGeo.rotateX(-Math.PI / 2);
    const sharedSelMat = new THREE.MeshBasicMaterial({ color: 0xf5d76e, side: THREE.DoubleSide });

    const sharedCapGeo = new THREE.RingGeometry(0.12, 0.16, 32);
    sharedCapGeo.rotateX(-Math.PI / 2);
    const sharedCapMat = new THREE.MeshBasicMaterial({ color: 0xe63946, side: THREE.DoubleSide });

    const sharedDotGeo = new THREE.CircleGeometry(0.06, 24);
    sharedDotGeo.rotateX(-Math.PI / 2);
    const sharedDotMat = new THREE.MeshBasicMaterial({
      color: 0x4ea8de,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });

    const sharedCheckmateOuterGeo = new THREE.RingGeometry(0.135, 0.175, 36);
    sharedCheckmateOuterGeo.rotateX(-Math.PI / 2);
    const sharedCheckmateOuterMat = new THREE.MeshBasicMaterial({ color: 0xe63946, side: THREE.DoubleSide });

    const sharedCheckmateInnerGeo = new THREE.RingGeometry(0.10, 0.125, 36);
    sharedCheckmateInnerGeo.rotateX(-Math.PI / 2);
    const sharedCheckmateInnerMat = new THREE.MeshBasicMaterial({ color: 0xf5d76e, side: THREE.DoubleSide });

    // Pre-allocated 3D Check & Legal Check-Response Highlight Pool (zero runtime allocations)
    const sharedCheckHaloGeo = new THREE.RingGeometry(0.055, 0.15, 36);
    sharedCheckHaloGeo.rotateX(-Math.PI / 2);
    const sharedCheckHaloMat = new THREE.MeshBasicMaterial({
      color: 0xe63946,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const sharedCheckResponderGeo = new THREE.RingGeometry(0.112, 0.148, 32);
    sharedCheckResponderGeo.rotateX(-Math.PI / 2);
    const sharedCheckResponderMat = new THREE.MeshBasicMaterial({
      color: 0x56cfe1,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const sharedCheckCrownHaloGeo = new THREE.RingGeometry(0.088, 0.124, 32);
    sharedCheckCrownHaloGeo.rotateX(-Math.PI / 2);
    const sharedCheckCrownHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf5d76e,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const checkKingOuterRing = new THREE.Mesh(sharedCheckmateOuterGeo, sharedCheckmateOuterMat);
    const checkKingInnerRing = new THREE.Mesh(sharedCheckmateInnerGeo, sharedCheckmateInnerMat);
    const checkKingHaloRing = new THREE.Mesh(sharedCheckHaloGeo, sharedCheckHaloMat);
    const checkKingCrownHalo = new THREE.Mesh(sharedCheckCrownHaloGeo, sharedCheckCrownHaloMat);
    checkKingOuterRing.visible = false;
    checkKingInnerRing.visible = false;
    checkKingHaloRing.visible = false;
    checkKingCrownHalo.visible = false;
    checkAssistGroup.add(checkKingOuterRing, checkKingInnerRing, checkKingHaloRing, checkKingCrownHalo);

    const checkResponderPool = [];
    for (let i = 0; i < 16; i++) {
      const respMesh = new THREE.Mesh(sharedCheckResponderGeo, sharedCheckResponderMat);
      respMesh.visible = false;
      checkAssistGroup.add(respMesh);
      checkResponderPool.push(respMesh);
    }

    // Zero-allocation King Check-Alert 3D Kinematics (Recoil + Initial Tremor + Soft Continuous Halo)
    const _kingAlertUp = new THREE.Vector3(0, 1, 0);
    const _kingAlertTiltAxis = new THREE.Vector3();
    const _kingAlertRollAxis = new THREE.Vector3();
    const _kingAlertBaseQ = new THREE.Quaternion();
    const _kingAlertTiltQ = new THREE.Quaternion();
    const _kingAlertRollQ = new THREE.Quaternion();
    const _kingAlertColorCrimson = new THREE.Color(0xe63946);
    const _kingAlertColorGold = new THREE.Color(0xf5d76e);

    const kingCheckAlert = {
      active: false,
      restoring: false,
      piece: null,
      color: null,
      kingR: -1,
      kingC: -1,
      homeX: 0,
      homeZ: 0,
      baseYaw: 0,
      awayX: 0,
      awayZ: 1,
      elapsed: 0,
      currentLean: 0,
      currentRecoil: 0,
      currentRoll: 0,
      lightIntensity: 0
    };

    function applyKingAlertTransform(piece, homeX, homeZ, baseYaw, awayX, awayZ, leanRad, recoilDist, rollRad) {
      if (!piece || !piece.mesh) return;
      const RIM_R = 0.085;
      const liftY = RIM_R * Math.sin(Math.abs(leanRad));
      piece.mesh.position.set(
        homeX + awayX * recoilDist,
        BOARD_SURFACE_Y + liftY,
        homeZ + awayZ * recoilDist
      );
      _kingAlertBaseQ.setFromAxisAngle(_kingAlertUp, baseYaw);
      _kingAlertTiltAxis.set(awayZ, 0, -awayX).normalize();
      _kingAlertTiltQ.setFromAxisAngle(_kingAlertTiltAxis, leanRad);
      if (Math.abs(rollRad) > 1e-4) {
        _kingAlertRollAxis.set(awayX, 0, awayZ).normalize();
        _kingAlertRollQ.setFromAxisAngle(_kingAlertRollAxis, rollRad);
        _kingAlertTiltQ.multiply(_kingAlertRollQ);
      }
      piece.mesh.quaternion.copy(_kingAlertTiltQ).multiply(_kingAlertBaseQ);
    }

    function resetKingCheckAlert(restoreMeshPose = true) {
      const piece = kingCheckAlert.piece;
      if (restoreMeshPose && piece && piece.mesh) {
        const expectedPos =
          piece.r >= 0 && piece.r < 8 && piece.c >= 0 && piece.c < 8
            ? boardToWorld(piece.r, piece.c)
            : null;
        if (expectedPos) {
          piece.mesh.position.set(expectedPos.x, BOARD_SURFACE_Y, expectedPos.z);
        } else {
          piece.mesh.position.set(kingCheckAlert.homeX, BOARD_SURFACE_Y, kingCheckAlert.homeZ);
        }
        const uprightYaw = piece.color === 'w' ? Math.PI : 0;
        _kingAlertBaseQ.setFromAxisAngle(_kingAlertUp, uprightYaw);
        piece.mesh.quaternion.copy(_kingAlertBaseQ);
        if (piece.currentAction) {
          piece.currentAction.paused = false;
        }
      }
      kingCheckAlert.active = false;
      kingCheckAlert.restoring = false;
      kingCheckAlert.piece = null;
      kingCheckAlert.color = null;
      kingCheckAlert.kingR = -1;
      kingCheckAlert.kingC = -1;
      kingCheckAlert.elapsed = 0;
      kingCheckAlert.currentLean = 0;
      kingCheckAlert.currentRecoil = 0;
      kingCheckAlert.currentRoll = 0;
      kingCheckAlert.lightIntensity = 0;
      checkAlertLight.intensity = 0;
      checkKingCrownHalo.visible = false;
    }

    function findCheckingAttackerPos(kingColor, kingR, kingC) {
      const oppColor = kingColor === 'w' ? 'b' : 'w';
      if (moveHistory.length > 0) {
        const lastMv = moveHistory[moveHistory.length - 1].move;
        if (lastMv && lastMv.color === oppColor) {
          const p = boardState[lastMv.toR]?.[lastMv.toC];
          if (p && p.color === oppColor) {
            const pMoves = getPseudoMovesForPiece(lastMv.toR, lastMv.toC, boardState);
            if (pMoves.some((m) => m.r === kingR && m.c === kingC)) {
              return boardToWorld(lastMv.toR, lastMv.toC);
            }
          }
        }
      }
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = boardState[r][c];
          if (p && p.color === oppColor) {
            const pMoves = getPseudoMovesForPiece(r, c, boardState);
            if (pMoves.some((m) => m.r === kingR && m.c === kingC)) {
              return boardToWorld(r, c);
            }
          }
        }
      }
      return null;
    }

    function syncKingCheckAlert() {
      if (gameOver || isAnimatingMove || isReplayingCapture || checkmateState.active) {
        if (kingCheckAlert.active || kingCheckAlert.restoring) {
          resetKingCheckAlert(!checkmateState.active && !isAnimatingMove);
        }
        return;
      }

      if (!isKingInCheck(currentTurn, boardState)) {
        if (kingCheckAlert.active) {
          kingCheckAlert.active = false;
          kingCheckAlert.restoring = true;
          checkKingCrownHalo.visible = false;
        }
        return;
      }

      let kingPiece = null;
      let kingR = -1;
      let kingC = -1;
      for (let r = 0; r < 8; r++) {
        const row = boardState[r];
        for (let c = 0; c < 8; c++) {
          const p = row[c];
          if (p && p.color === currentTurn && p.type === 'king') {
            kingPiece = p;
            kingR = r;
            kingC = c;
            break;
          }
        }
        if (kingPiece) break;
      }

      if (!kingPiece || !kingPiece.mesh) return;

      // Already alerting this exact King on this square — keep continuous animation uninterrupted
      if (
        kingCheckAlert.active &&
        kingCheckAlert.piece === kingPiece &&
        kingCheckAlert.kingR === kingR &&
        kingCheckAlert.kingC === kingC
      ) {
        return;
      }

      // Restore any previous King cleanly first
      if (kingCheckAlert.piece && kingCheckAlert.piece !== kingPiece) {
        resetKingCheckAlert(true);
      }

      const homePos = boardToWorld(kingR, kingC);
      const attackerPos = findCheckingAttackerPos(currentTurn, kingR, kingC);
      let ax = 0;
      let az = currentTurn === 'w' ? 1 : -1;
      if (attackerPos) {
        const dx = homePos.x - attackerPos.x;
        const dz = homePos.z - attackerPos.z;
        const len = Math.hypot(dx, dz);
        if (len > 1e-4) {
          ax = dx / len;
          az = dz / len;
        }
      }

      if (kingPiece.currentAction) {
        kingPiece.currentAction.paused = true;
      }

      kingCheckAlert.active = true;
      kingCheckAlert.restoring = false;
      kingCheckAlert.piece = kingPiece;
      kingCheckAlert.color = currentTurn;
      kingCheckAlert.kingR = kingR;
      kingCheckAlert.kingC = kingC;
      kingCheckAlert.homeX = homePos.x;
      kingCheckAlert.homeZ = homePos.z;
      kingCheckAlert.baseYaw = currentTurn === 'w' ? Math.PI : 0;
      kingCheckAlert.awayX = ax;
      kingCheckAlert.awayZ = az;
      kingCheckAlert.elapsed = 0;
      kingCheckAlert.currentLean = 0;
      kingCheckAlert.currentRecoil = 0;
      kingCheckAlert.currentRoll = 0;
      kingCheckAlert.lightIntensity = 0;

      checkKingCrownHalo.position.set(homePos.x, BOARD_SURFACE_Y + 0.54, homePos.z);
      checkKingCrownHalo.visible = true;
      checkAlertLight.position.set(homePos.x, BOARD_SURFACE_Y + 0.62, homePos.z);
    }

    function stepKingCheckAlert(dt) {
      if (kingCheckAlert.active) {
        if (gameOver || isAnimatingMove || isReplayingCapture || checkmateState.active || !kingCheckAlert.piece?.mesh) {
          resetKingCheckAlert(!checkmateState.active && !isAnimatingMove);
          return;
        }

        kingCheckAlert.elapsed += dt;
        const t = kingCheckAlert.elapsed;

        // Phase 1 (0..0.58s): Defensive recoil/lean away from threat + damped initial tremor
        // Phase 2 (>0.58s): Calm guarded upright breathing + continuous soft crimson/gold halo pulse
        const peakLean = 0.165;   // ~9.5 degrees defensive lean
        const holdLean = 0.036;   // subtle alert tension while Check persists
        const peakRecoil = 0.036; // slight defensive step back inside square
        const holdRecoil = 0.009;

        let targetLean;
        let targetRecoil;
        let roll = 0;

        if (t < 0.16) {
          const u = t / 0.16;
          const easeOut = 1 - (1 - u) * (1 - u);
          targetLean = peakLean * easeOut;
          targetRecoil = peakRecoil * easeOut;
        } else if (t < 0.58) {
          const u = (t - 0.16) / 0.42;
          const ease = easeInOutCubic(u);
          targetLean = peakLean + (holdLean - peakLean) * ease;
          targetRecoil = peakRecoil + (holdRecoil - peakRecoil) * ease;
        } else {
          const breathe = Math.sin((t - 0.58) * 2.8);
          targetLean = holdLean + breathe * 0.011;
          targetRecoil = holdRecoil + breathe * 0.0025;
        }

        if (t < 0.56) {
          const decay = Math.exp(-t * 6.8);
          roll = Math.sin(t * 46) * 0.046 * decay;
        }

        kingCheckAlert.currentLean = targetLean;
        kingCheckAlert.currentRecoil = targetRecoil;
        kingCheckAlert.currentRoll = roll;

        applyKingAlertTransform(
          kingCheckAlert.piece,
          kingCheckAlert.homeX,
          kingCheckAlert.homeZ,
          kingCheckAlert.baseYaw,
          kingCheckAlert.awayX,
          kingCheckAlert.awayZ,
          targetLean,
          targetRecoil,
          roll
        );

        // Continuous soft crimson-to-gold halo & crown light pulse
        const pulse01 = 0.5 + 0.5 * Math.sin(elapsedTotal * 3.8);
        const impactBoost = t < 0.45 ? (1 - t / 0.45) * 1.4 : 0;
        const desiredIntensity = 1.25 + pulse01 * 1.05 + impactBoost;
        kingCheckAlert.lightIntensity = desiredIntensity;

        checkAlertLight.color.lerpColors(_kingAlertColorCrimson, _kingAlertColorGold, pulse01 * 0.45);
        checkAlertLight.intensity = desiredIntensity;
        checkAlertLight.position.set(
          kingCheckAlert.homeX + kingCheckAlert.awayX * targetRecoil,
          BOARD_SURFACE_Y + 0.62,
          kingCheckAlert.homeZ + kingCheckAlert.awayZ * targetRecoil
        );

        checkKingCrownHalo.visible = true;
        checkKingCrownHalo.position.set(
          kingCheckAlert.homeX + kingCheckAlert.awayX * (targetRecoil + Math.sin(targetLean) * 0.48),
          BOARD_SURFACE_Y + 0.54 + Math.sin(elapsedTotal * 3.2) * 0.014,
          kingCheckAlert.homeZ + kingCheckAlert.awayZ * (targetRecoil + Math.sin(targetLean) * 0.48)
        );
        const haloScale = 0.96 + pulse01 * 0.12;
        checkKingCrownHalo.scale.set(haloScale, 1, haloScale);
        sharedCheckCrownHaloMat.color.lerpColors(_kingAlertColorCrimson, _kingAlertColorGold, 0.35 + pulse01 * 0.45);
        sharedCheckCrownHaloMat.opacity = 0.28 + pulse01 * 0.34;
        return;
      }

      if (kingCheckAlert.restoring) {
        const piece = kingCheckAlert.piece;
        if (!piece || !piece.mesh) {
          resetKingCheckAlert(false);
          return;
        }
        const damp = Math.exp(-Math.max(0.001, dt) * 14);
        kingCheckAlert.currentLean *= damp;
        kingCheckAlert.currentRecoil *= damp;
        kingCheckAlert.currentRoll *= damp;
        kingCheckAlert.lightIntensity *= damp;

        checkAlertLight.intensity = kingCheckAlert.lightIntensity;
        applyKingAlertTransform(
          piece,
          kingCheckAlert.homeX,
          kingCheckAlert.homeZ,
          kingCheckAlert.baseYaw,
          kingCheckAlert.awayX,
          kingCheckAlert.awayZ,
          kingCheckAlert.currentLean,
          kingCheckAlert.currentRecoil,
          kingCheckAlert.currentRoll
        );

        if (
          Math.abs(kingCheckAlert.currentLean) < 0.0015 &&
          Math.abs(kingCheckAlert.currentRecoil) < 0.0008 &&
          kingCheckAlert.lightIntensity < 0.02
        ) {
          resetKingCheckAlert(true);
        }
      }
    }

    function hideCheckAssist() {
      checkKingOuterRing.visible = false;
      checkKingInnerRing.visible = false;
      checkKingHaloRing.visible = false;
      checkKingCrownHalo.visible = false;
      for (let i = 0; i < checkResponderPool.length; i++) {
        checkResponderPool[i].visible = false;
      }
    }

    function updateCheckAssistIndicators(hideResponders = false) {
      hideCheckAssist();
      if (gameOver || isAnimatingMove || isReplayingCapture) return;
      if (!isKingInCheck(currentTurn, boardState)) return;

      let kingR = -1;
      let kingC = -1;
      for (let r = 0; r < 8; r++) {
        const row = boardState[r];
        for (let c = 0; c < 8; c++) {
          const p = row[c];
          if (p && p.color === currentTurn && p.type === 'king') {
            kingR = r;
            kingC = c;
            break;
          }
        }
        if (kingR !== -1) break;
      }
      if (kingR === -1) return;

      const kingPos = boardToWorld(kingR, kingC);
      checkKingHaloRing.position.set(kingPos.x, BOARD_SURFACE_Y + 0.009, kingPos.z);
      checkKingOuterRing.position.set(kingPos.x, BOARD_SURFACE_Y + 0.011, kingPos.z);
      checkKingInnerRing.position.set(kingPos.x, BOARD_SURFACE_Y + 0.013, kingPos.z);
      checkKingHaloRing.visible = true;
      checkKingOuterRing.visible = true;
      checkKingInnerRing.visible = true;
      if (kingCheckAlert.active) {
        checkKingCrownHalo.visible = true;
      }

      if (hideResponders) return;

      let poolIdx = 0;
      for (let r = 0; r < 8; r++) {
        const row = boardState[r];
        for (let c = 0; c < 8; c++) {
          if (r === kingR && c === kingC) continue;
          const p = row[c];
          if (p && p.color === currentTurn && poolIdx < checkResponderPool.length) {
            const moves = getLegalMovesForPiece(r, c);
            if (moves.length > 0) {
              const pos = boardToWorld(r, c);
              const ring = checkResponderPool[poolIdx++];
              ring.position.set(pos.x, BOARD_SURFACE_Y + 0.010, pos.z);
              ring.visible = true;
            }
          }
        }
      }
    }

    function clearSquareHighlights() {
      while (squareHighlightsGroup.children.length > 0) {
        squareHighlightsGroup.remove(squareHighlightsGroup.children[0]);
      }
      if (!isAnimatingMove && !gameOver && !isReplayingCapture) {
        updateCheckAssistIndicators(false);
      }
    }

    function showSquareHighlights(r, c, moves) {
      while (squareHighlightsGroup.children.length > 0) {
        squareHighlightsGroup.remove(squareHighlightsGroup.children[0]);
      }
      // Keep the King's crimson-gold Check indicator visible, hide responder rings so legal destinations stay crystal clear
      updateCheckAssistIndicators(true);

      const selMesh = new THREE.Mesh(sharedSelGeo, sharedSelMat);
      const selPos = boardToWorld(r, c);
      selMesh.position.set(selPos.x, BOARD_SURFACE_Y + 0.01, selPos.z);
      squareHighlightsGroup.add(selMesh);

      for (const m of moves) {
        const pos = boardToWorld(m.r, m.c);
        if (m.capture) {
          const capMesh = new THREE.Mesh(sharedCapGeo, sharedCapMat);
          capMesh.position.set(pos.x, BOARD_SURFACE_Y + 0.012, pos.z);
          squareHighlightsGroup.add(capMesh);
        } else {
          const dotMesh = new THREE.Mesh(sharedDotGeo, sharedDotMat);
          dotMesh.position.set(pos.x, BOARD_SURFACE_Y + 0.01, pos.z);
          squareHighlightsGroup.add(dotMesh);
        }
      }
    }

    // =========================================================================
    // Stone Shatter Debris Physics (Shared VBO to avoid mid-attack GPU buffer allocation)
    // =========================================================================
    const sharedShardGeo = new THREE.DodecahedronGeometry(1, 0);

    function spawnStoneShatter(worldPos, color) {
      const mat = color === 'w' ? whitePieceMat : blackPieceMat;
      for (let i = 0; i < 32; i++) {
        const sz = 0.024 + Math.random() * 0.048;
        const frag = new THREE.Mesh(sharedShardGeo, mat);
        frag.scale.setScalar(sz);
        frag.position.set(
          worldPos.x + (Math.random() - 0.5) * 0.16,
          worldPos.y + 0.10 + Math.random() * 0.28,
          worldPos.z + (Math.random() - 0.5) * 0.16
        );
        frag.castShadow = true;
        scene.add(frag);
        shatterDebris.push({
          mesh: frag,
          baseScale: sz,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 2.2,
            1.2 + Math.random() * 2.0,
            (Math.random() - 0.5) * 2.2
          ),
          rotVel: new THREE.Vector3(
            Math.random() * 9,
            Math.random() * 9,
            Math.random() * 9
          ),
          life: 2.2
        });
      }
      impactFlashLight.position.set(worldPos.x, worldPos.y + 0.4, worldPos.z);
      impactFlashLight.intensity = 7.5;
    }

    // =========================================================================
    // Concrete 3D Piece Dimensions & Anti-Clipping Collision Constants
    // =========================================================================
    const PIECE_HEIGHTS = {
      pawn: 0.36,
      rook: 0.46,
      knight: 0.50,
      bishop: 0.51,
      queen: 0.55,
      king: 0.59
    };
    const MIN_PIECE_SEP = 0.318; // Stone pedestal diameter is ~0.29m; 0.318m enforces a solid concrete gap
    const MELEE_STANDOFF = 0.36; // Optimal melee standoff (1.06 squares) so sword blades visibly bridge the gap and cleave into defender before burst

    // =========================================================================
    // Smooth Attack Camera & Move Execution Choreography
    // =========================================================================
    function executeChessMove(fromR, fromC, toR, toC, options = {}) {
      const piece = boardState[fromR]?.[fromC];
      if (!piece || isAnimatingMove) return false;
      if (gameOver && !options.isReplay) return false;
      if (isReplayingCapture && !options.isReplay) return false;
      if (piece.color !== currentTurn) return false;

      const targetOnDest = boardState[toR]?.[toC];
      // Strictly forbid friendly fire (a piece can never move onto or attack a piece of the same color)
      if (targetOnDest && targetOnDest.color === piece.color) {
        return false;
      }

      if (!options.fromRemote && !options.isReplay) {
        const legalForPiece = getLegalMovesForPiece(fromR, fromC);
        if (!legalForPiece.some((m) => m.r === toR && m.c === toC)) {
          return false;
        }
      }

      if (preMoveHighlightTask) {
        preMoveHighlightTask = null;
      }

      // Cancel any pending async AI search and cleanly restore any King check-alert pose before moving
      cancelActiveAISearch();
      resetKingCheckAlert(true);

      // Measure human player's tactical accuracy before mutating boardState
      if (
        !options.isReplay &&
        !options.fromRemote &&
        !options.fromScript &&
        !options.fromAI &&
        (gameMode === 'single' || gameMode === 'multi') &&
        piece.color === playerColor
      ) {
        try {
          const quality = evaluatePlayerMoveQuality(
            boardState,
            { fromR, fromC, toR, toC },
            piece.color
          );
          playerAccuracySamples.push(quality);
        } catch (e) {}
      }

      if (!options.isReplay) {
        const preMoveSnapshot = captureBoardSnapshot();
        if (targetOnDest) {
          lastCaptureReplayData = {
            snapshotBefore: preMoveSnapshot,
            fromR,
            fromC,
            toR,
            toC
          };
        }

        // Save board state snapshot (including algebraic metadata) for move history & step-back
        moveHistory.push({
          snapshot: preMoveSnapshot,
          move: {
            color: piece.color,
            pieceType: piece.type,
            fromR,
            fromC,
            toR,
            toC,
            fromAlg: squareToAlg(fromR, fromC),
            toAlg: squareToAlg(toR, toC),
            capture: Boolean(targetOnDest),
            capturedType: targetOnDest ? targetOnDest.type : null,
            castling:
              piece.type === 'king' && fromR === toR && Math.abs(toC - fromC) === 2
                ? (toC > fromC ? 'kingside' : 'queenside')
                : null,
            promoted: piece.type === 'pawn' && (toR === 0 || toR === 7),
            isCheck: false,
            isCheckmate: false,
            promotion: options.promotion || 'queen'
          }
        });

        // Advance scriptCursor if executing a scripted move or a manual move matching the script;
        // otherwise mark scriptDeviated = true and exit scriptedGameActive so the user takes over cleanly
        if (options.fromScript) {
          scriptCursor = Math.min(scriptMoves.length, scriptCursor + 1);
        } else if (!scriptDeviated && scriptCursor < scriptMoves.length) {
          const expected = scriptMoves[scriptCursor];
          if (
            expected &&
            expected.fromR === fromR &&
            expected.fromC === fromC &&
            expected.toR === toR &&
            expected.toC === toC
          ) {
            scriptCursor = Math.min(scriptMoves.length, scriptCursor + 1);
          } else {
            scriptDeviated = true;
            scriptedGameActive = false;
          }
        } else if (scriptMoves.length > 0) {
          scriptDeviated = true;
          scriptedGameActive = false;
        }
        if (typeof updateScriptBarUI === 'function') updateScriptBarUI();
      }

      const captured = targetOnDest;
      const isCapture = Boolean(captured);
      isAnimatingMove = true;
      activeCamTransition = null;
      clearSquareHighlights();
      hideCheckAssist();
      selectedSquare = null;
      validMoves = [];

      // Send minimal validated move coordinates to authoritative multiplayer room
      if (gameMode === 'multi' && roomCode && !options.fromRemote && !options.isReplay) {
        appliedMoveSeq += 1;
        mpService.sendMove({
          fromR,
          fromC,
          toR,
          toC,
          promotion: 'queen'
        });
      }

      const startPos = boardToWorld(fromR, fromC);
      const endPos = boardToWorld(toR, toC);
      const dx = endPos.x - startPos.x;
      const dz = endPos.z - startPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const moveHeading = Math.atan2(dx, dz);
      piece.mesh.rotation.y = moveHeading;
      playPieceClip(piece, 'Move', true, 0.10);

      // Detect Castling (King moves 2 files horizontally: e1->g1/c1 or e8->g8/c8) and animate the Rook simultaneously
      const isCastling = piece.type === 'king' && fromR === toR && Math.abs(toC - fromC) === 2;
      const castleRookFromC = isCastling ? (toC > fromC ? 7 : 0) : -1;
      const castleRookToC = isCastling ? (toC > fromC ? 5 : 3) : -1;
      const castleRook = isCastling ? boardState[fromR][castleRookFromC] : null;
      const castleRookStartPos = castleRook ? boardToWorld(fromR, castleRookFromC) : null;
      const castleRookEndPos = castleRook ? boardToWorld(fromR, castleRookToC) : null;
      if (castleRook && castleRook.mesh) {
        const rDx = castleRookEndPos.x - castleRookStartPos.x;
        const rDz = castleRookEndPos.z - castleRookStartPos.z;
        castleRook.mesh.rotation.y = Math.atan2(rDx, rDz);
        playPieceClip(castleRook, 'Move', true, 0.10);
      }

      // Defending enemy statue turns to face the incoming attacker shield-to-shield
      if (isCapture && captured && captured.mesh) {
        captured.mesh.rotation.y = Math.atan2(-dx, -dz);
      }

      // Full Concrete Standoff Distance for Melee Strike (0.36m for multi-square captures, scaled to 0.76*dist for 1-square captures so attacker always steps forward)
      const stopOffset = isCapture ? Math.min(MELEE_STANDOFF, dist * 0.76) : 0;
      const strikePos = new THREE.Vector3(
        endPos.x - dirX * stopOffset,
        BOARD_SURFACE_Y,
        endPos.z - dirZ * stopOffset
      );

      // Collect all bystander pieces (both friendly and enemy) on the board for concrete collision avoidance
      const bystanders = [];
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const other = boardState[r][c];
          if (other && other !== piece && other !== captured && other.mesh) {
            bystanders.push({
              piece: other,
              homePos: boardToWorld(r, c),
              height: PIECE_HEIGHTS[other.type] || 0.45
            });
          }
        }
      }

      // Pre-analyze Knight path vs bystanders so Knights cleanly skirt single blockers or vault high over walls
      const segDx = (isCapture ? strikePos.x : endPos.x) - startPos.x;
      const segDz = (isCapture ? strikePos.z : endPos.z) - startPos.z;
      const segLen = Math.hypot(segDx, segDz) || 0.001;
      const segUx = segDx / segLen;
      const segUz = segDz / segLen;
      const segPerpX = -segUz;
      const segPerpZ = segUx;

      let knightLateralSign = 0;
      let knightVaultPeak = 0;
      if (piece.type === 'knight') {
        let blockedPosSide = false;
        let blockedNegSide = false;
        let maxBlockerHeight = 0;
        for (const b of bystanders) {
          const relX = b.homePos.x - startPos.x;
          const relZ = b.homePos.z - startPos.z;
          const proj = relX * segUx + relZ * segUz;
          if (proj > 0.04 && proj < segLen - 0.04) {
            const signedPerp = relX * segPerpX + relZ * segPerpZ;
            if (Math.abs(signedPerp) < MIN_PIECE_SEP) {
              if (signedPerp >= 0) blockedPosSide = true;
              if (signedPerp <= 0) blockedNegSide = true;
              if (b.height > maxBlockerHeight) maxBlockerHeight = b.height;
            }
          }
        }
        if (blockedPosSide && !blockedNegSide) {
          knightLateralSign = -1; // Skirt cleanly around the open -perp channel
        } else if (blockedNegSide && !blockedPosSide) {
          knightLateralSign = 1;  // Skirt cleanly around the open +perp channel
        } else if (blockedPosSide && blockedNegSide) {
          // Solid wall of pieces across both L-channels: vault high above the tallest blocker's crown/helmet
          knightVaultPeak = maxBlockerHeight + 0.09;
        }
      }

      function resetBystandersToHome() {
        for (const b of bystanders) {
          b.piece.mesh.position.copy(b.homePos);
        }
      }

      // Concrete 3D Trajectory Solver: enforces zero mesh intersection against all friendly & enemy bystanders
      const isDiagonalSlide =
        Math.abs(toR - fromR) === Math.abs(toC - fromC) &&
        Math.abs(toR - fromR) >= 1 &&
        piece.type !== 'knight';

      function applyConcreteTrajectory(u, fromVec, toVec) {
        const ease = isCapture ? (0.28 * u + 0.72 * easeInOutCubic(u)) : easeInOutCubic(u);
        let bx = fromVec.x + (toVec.x - fromVec.x) * ease;
        let bz = fromVec.z + (toVec.z - fromVec.z) * ease;
        let by = BOARD_SURFACE_Y;

        const archSin = Math.sin(u * Math.PI);

        if (piece.type === 'knight') {
          if (knightLateralSign !== 0) {
            // Curve horizontally through the open L-corridor
            bx += segPerpX * knightLateralSign * 0.165 * archSin;
            bz += segPerpZ * knightLateralSign * 0.165 * archSin;
            by = BOARD_SURFACE_Y + archSin * 0.06;
          } else if (knightVaultPeak > 0) {
            // Broad, high stone-steed vault that clears the full height of blocking pieces
            by = BOARD_SURFACE_Y + Math.pow(archSin, 0.65) * knightVaultPeak;
          } else {
            by = BOARD_SURFACE_Y + archSin * 0.06;
          }
        }

        // Check every bystander (friendly or enemy) for concrete 3D non-penetration
        const effectiveMinSep = isDiagonalSlide ? 0.262 : MIN_PIECE_SEP;
        for (const b of bystanders) {
          const hx = b.homePos.x;
          const hz = b.homePos.z;
          const dHomeX = bx - hx;
          const dHomeZ = bz - hz;
          const dHome = Math.hypot(dHomeX, dHomeZ);

          // If the moving piece is already vertically above this bystander's top + 2.5cm margin, no horizontal push needed
          if (by >= BOARD_SURFACE_Y + b.height + 0.025) {
            b.piece.mesh.position.copy(b.homePos);
            continue;
          }

          // When squeezing diagonally between adjacent pieces, bystanders subtly yield outward within their square
          if (dHome < 0.36 && dHome > 0.001 && knightVaultPeak === 0) {
            const yieldProx = Math.max(0, (0.36 - dHome) / 0.36) * archSin;
            const yieldDist = Math.min(0.068, yieldProx * 0.082);
            b.piece.mesh.position.set(
              hx - (dHomeX / dHome) * yieldDist,
              BOARD_SURFACE_Y,
              hz - (dHomeZ / dHome) * yieldDist
            );
          } else {
            b.piece.mesh.position.copy(b.homePos);
          }

          // Hard concrete cylinder separation against bystander's instantaneous position
          const curBx = b.piece.mesh.position.x;
          const curBz = b.piece.mesh.position.z;
          const sepX = bx - curBx;
          const sepZ = bz - curBz;
          const sepDist = Math.hypot(sepX, sepZ);

          if (sepDist < effectiveMinSep) {
            if (piece.type === 'knight' && knightVaultPeak > 0) {
              // Ensure Knight pedestal bottom clears the blocker's crown/helmet
              by = Math.max(by, BOARD_SURFACE_Y + b.height + 0.03);
            } else if (sepDist > 0.0001) {
              const push = effectiveMinSep - sepDist;
              bx += (sepX / sepDist) * push;
              bz += (sepZ / sepDist) * push;
            } else {
              bx += segPerpX * effectiveMinSep;
              bz += segPerpZ * effectiveMinSep;
            }
          }
        }

        piece.mesh.position.set(bx, by, bz);
      }

      // Save Player Camera State for Smooth Eased Entry & Return
      const savedCamPos = camera.position.clone();
      const savedTarget = orbitControls.target.clone();

      // Calculate Optimal Unobstructed 3/4 Duel Camera Angle
      const midPoint = new THREE.Vector3(
        (strikePos.x + endPos.x) * 0.5,
        BOARD_SURFACE_Y + 0.32,
        (strikePos.z + endPos.z) * 0.5
      );

      // Score both perpendicular sides for foreground bystander occlusion across both mid and close camera poses
      const perpA = new THREE.Vector3(-dirZ, 0, dirX);
      const perpB = new THREE.Vector3(dirZ, 0, -dirX);
      const camFromMid = new THREE.Vector3().subVectors(savedCamPos, midPoint);
      const prefPerp = camFromMid.dot(perpA) >= 0 ? perpA : perpB;
      const altPerp = prefPerp === perpA ? perpB : perpA;

      function scoreDuelPerpOcclusion(perpVec) {
        let penalty = 0;
        const probes = [
          { perpMul: 1.24, dirMul: -0.34 },
          { perpMul: 0.92, dirMul: 0.14 }
        ];
        for (const pr of probes) {
          const camX = midPoint.x + perpVec.x * pr.perpMul + dirX * pr.dirMul;
          const camZ = midPoint.z + perpVec.z * pr.perpMul + dirZ * pr.dirMul;
          const rayX = midPoint.x - camX;
          const rayZ = midPoint.z - camZ;
          const rayLenSq = Math.max(0.0001, rayX * rayX + rayZ * rayZ);
          for (const b of bystanders) {
            const bPos = b.piece && b.piece.mesh ? b.piece.mesh.position : b.homePos;
            if (!bPos) continue;
            const px = bPos.x - camX;
            const pz = bPos.z - camZ;
            const t = (px * rayX + pz * rayZ) / rayLenSq;
            if (t > 0.10 && t < 0.98) {
              const cx = camX + rayX * t;
              const cz = camZ + rayZ * t;
              const distB = Math.hypot(bPos.x - cx, bPos.z - cz);
              if (distB < 0.44) {
                penalty += (0.44 - distB) * 12.0;
              }
            }
          }
        }
        return penalty;
      }

      const chosenPerp =
        scoreDuelPerpOcclusion(prefPerp) > scoreDuelPerpOcclusion(altPerp) + 0.25 ? altPerp : prefPerp;

      // Continuous Quadratic Bezier 3/4 orbit-and-dolly arc (savedCamPos -> duelCamMid -> duelCamClose)
      // so the attack camera glides in a single unbroken C-infinity sweep across approach + strike without ever stalling at tApproach
      const duelCamMid = new THREE.Vector3(
        midPoint.x + chosenPerp.x * 1.34 - dirX * 0.44,
        BOARD_SURFACE_Y + 0.96,
        midPoint.z + chosenPerp.z * 1.34 - dirZ * 0.44
      );
      const duelCamClose = new THREE.Vector3(
        midPoint.x + chosenPerp.x * 0.92 + dirX * 0.18,
        BOARD_SURFACE_Y + 0.74,
        midPoint.z + chosenPerp.z * 0.92 + dirZ * 0.18
      );
      const duelTargetStart = new THREE.Vector3(
        strikePos.x + dirX * 0.10,
        BOARD_SURFACE_Y + 0.34,
        strikePos.z + dirZ * 0.10
      );
      const duelTargetEnd = new THREE.Vector3(
        endPos.x - dirX * 0.05,
        BOARD_SURFACE_Y + 0.30,
        endPos.z - dirZ * 0.05
      );

      function evalQuadraticBezier(outVec, p0, p1, p2, t) {
        const inv = 1 - t;
        const c0 = inv * inv;
        const c1 = 2 * inv * t;
        const c2 = t * t;
        outVec.set(
          c0 * p0.x + c1 * p1.x + c2 * p2.x,
          c0 * p0.y + c1 * p1.y + c2 * p2.y,
          c0 * p0.z + c1 * p1.z + c2 * p2.z
        );
      }

      if (isCapture) {
        activeDuelSavedCam = {
          pos: savedCamPos.clone(),
          target: savedTarget.clone()
        };
        orbitControls.enabled = false;
        cameraTelemetry.lastAttackSamples = [];
        cameraTelemetry.attackCount += 1;
        cameraTelemetry.maxStepDelta = 0;
        cameraTelemetry.minCombatSeparation = Infinity;
      } else {
        cameraTelemetry.lastSpaceMoveSamples = [];
      }

      // Distance-scaled piece movement duration (slowed by ~12-18% + scaled per square so 4-5 space Bishop/Rook/Queen glides feel weighty and unhurried):
      // - 1 square move: 0.64s
      // - 4-5 square move: 1.10s - 1.29s
      const squaresMoved = Math.max(1, Math.hypot(toR - fromR, toC - fromC));
      const stdMoveDuration = Number((0.64 + Math.max(0, squaresMoved - 1) * 0.14).toFixed(3));
      const atkProfile = ATTACK_SYNC_PROFILES[piece.type] || ATTACK_SYNC_PROFILES.queen;
      const SWING_START_CLIP_TIME = atkProfile.swingStartClip;
      const CONTACT_CLIP_TIME = atkProfile.contactClip; // Weapon physically strikes defender, triggering flash & flinch
      const BLOW_CLIP_TIME = atkProfile.blowClip;       // After visible weapon impact, defender explodes into stone shards
      const tApproach = isCapture
        ? Number((0.66 + Math.max(0, squaresMoved - 1) * 0.125).toFixed(3))
        : stdMoveDuration;
      const tContact = isCapture ? (tApproach + CONTACT_CLIP_TIME / atkProfile.timeScale) : stdMoveDuration;
      const tImpact = isCapture ? (tApproach + BLOW_CLIP_TIME / atkProfile.timeScale) : stdMoveDuration;
      const tStrikeDone = isCapture ? (tImpact + 0.48) : stdMoveDuration;
      // Slower, distance-aware post-attack camera return (~1.30s - 1.60s instead of 0.64s)
      const camReturnDist = savedCamPos.distanceTo(duelCamClose);
      const returnDuration = isCapture ? Number((1.18 + Math.min(0.42, camReturnDist * 0.10)).toFixed(3)) : 0;
      const totalDuration = isCapture ? (tStrikeDone + returnDuration) : stdMoveDuration;

      if (!isCapture) {
        cameraTelemetry.lastSpaceMoveDuration = stdMoveDuration;
        cameraTelemetry.lastSquaresMoved = Number(squaresMoved.toFixed(3));
      } else {
        cameraTelemetry.lastCaptureTiming = {
          pieceType: piece.type,
          squaresMoved: Number(squaresMoved.toFixed(3)),
          tApproach: Number(tApproach.toFixed(3)),
          tContact: Number(tContact.toFixed(3)),
          tImpact: Number(tImpact.toFixed(3)),
          tStrikeDone: Number(tStrikeDone.toFixed(3)),
          returnDuration: Number(returnDuration.toFixed(3)),
          totalDuration: Number(totalDuration.toFixed(3))
        };
      }

      let elapsed = 0;
      let attackAnimStarted = false;
      let defenderFlinchTriggered = false;
      let shatterTriggered = false;
      let impactActualTime = tImpact;
      const postShatterPiecePos = strikePos.clone();
      const postStrikePiecePos = strikePos.clone();
      let prevCamPos = camera.position.clone();
      let prevPiecePos = piece.mesh.position.clone();

      function finishMove() {
        resetBystandersToHome();
        boardState[fromR][fromC] = null;
        boardState[toR][toC] = piece;
        piece.r = toR;
        piece.c = toC;
        piece.hasMoved = true;

        if (isCastling && castleRook) {
          boardState[fromR][castleRookFromC] = null;
          boardState[fromR][castleRookToC] = castleRook;
          castleRook.r = fromR;
          castleRook.c = castleRookToC;
          castleRook.hasMoved = true;
          if (castleRook.mesh) {
            castleRook.mesh.position.copy(castleRookEndPos);
            castleRook.mesh.rotation.y = castleRook.color === 'w' ? Math.PI : 0;
          }
          playPieceClip(castleRook, 'Idle', true, 0.18);
        }

        // Pawn Promotion to Queen
        if (piece.type === 'pawn' && (toR === 0 || toR === 7)) {
          disposePieceMixer(piece);
          scene.remove(piece.mesh);
          const promoted = instantiatePiece('queen', piece.color, toR, toC);
          promoted.hasMoved = true;
          boardState[toR][toC] = promoted;
        } else {
          piece.mesh.position.copy(endPos);
          piece.mesh.rotation.y = piece.color === 'w' ? Math.PI : 0;
          playPieceClip(piece, 'Idle', true, 0.18);
        }

        if (options.isReplay) {
          activeDuelSavedCam = null;
          camera.position.copy(savedCamPos);
          orbitControls.target.copy(savedTarget);
          orbitControls.enabled = true;
          orbitControls.update();
          isAnimatingMove = false;
          const bundle = replayRestoreBundle;
          replayRestoreBundle = null;
          isReplayingCapture = false;
          if (bundle) {
            moveHistory = bundle.moveHistory;
            lastCaptureReplayData = bundle.lastCaptureReplayData;
            lastMatchPerformance = bundle.lastMatchPerformance || null;
            restoreBoardSnapshot(bundle.snapshot);
            if (bundle.checkmateWasActive || bundle.checkmateBannerWasVisible) {
              checkmateState.active = Boolean(bundle.checkmateWasActive);
              checkmateState.endgameKind = bundle.endgameKind || 'checkmate';
              checkmateState.winnerColor = bundle.checkmateWinner;
              checkmateState.defeatedColor = bundle.checkmateDefeated;
              if (bundle.checkmateBannerWasVisible) {
                showEndgameBanner(
                  bundle.endgameKind || 'checkmate',
                  bundle.checkmateWinner,
                  bundle.checkmateDefeated
                );
              }
            }
          }
          emitHudStateSync();
          if (!gameOver) {
            maybeScheduleAIMove();
          }
          return;
        }

        if (isCapture) {
          if (piece.color === 'w') capturedByWhite += 1;
          else capturedByBlack += 1;
          activeDuelSavedCam = null;
          camera.position.copy(savedCamPos);
          orbitControls.target.copy(savedTarget);
          orbitControls.enabled = true;
          orbitControls.update();
        }

        currentTurn = currentTurn === 'w' ? 'b' : 'w';
        isAnimatingMove = false;

        if (moveHistory.length > 0) {
          const oppInCheck = isKingInCheck(currentTurn, boardState);
          const oppLegalCount = getAllLegalMoves(currentTurn).length;
          const latest = moveHistory[moveHistory.length - 1].move;
          latest.isCheck = oppInCheck;
          latest.isCheckmate = oppInCheck && oppLegalCount === 0;
        }

        updateTurnUI();
        maybeScheduleAIMove();
      }

      function stepMove(dt) {
        elapsed += dt;

        if (!isCapture) {
          const u = Math.min(1, elapsed / totalDuration);
          applyConcreteTrajectory(u, startPos, endPos);
          if (isCastling && castleRook && castleRook.mesh) {
            const rEase = easeInOutCubic(u);
            castleRook.mesh.position.set(
              castleRookStartPos.x + (castleRookEndPos.x - castleRookStartPos.x) * rEase,
              BOARD_SURFACE_Y + Math.sin(u * Math.PI) * 0.05,
              castleRookStartPos.z + (castleRookEndPos.z - castleRookStartPos.z) * rEase
            );
          }
          const pDelta = piece.mesh.position.distanceTo(prevPiecePos);
          prevPiecePos.copy(piece.mesh.position);
          cameraTelemetry.lastSpaceMoveSamples.push({
            t: Number(elapsed.toFixed(3)),
            u: Number(u.toFixed(3)),
            piecePos: [
              Number(piece.mesh.position.x.toFixed(3)),
              Number(piece.mesh.position.y.toFixed(3)),
              Number(piece.mesh.position.z.toFixed(3))
            ],
            pieceStep: Number(pDelta.toFixed(4))
          });
          if (u >= 1) {
            finishMove();
            return true;
          }
          return false;
        }

        // Capture Sequence with Continuous C-infinity Quadratic Bezier Camera & Zero-Freeze Piece Choreography
        let phaseName = 'approach';
        if (elapsed <= tStrikeDone) {
          // Single unbroken C-infinity camera arc across both approach and strike (never stops at tApproach!)
          const uActive = Math.min(1, elapsed / tStrikeDone);
          const sActive = 0.38 * uActive + 0.62 * easeInOutCubic(uActive);
          evalQuadraticBezier(camera.position, savedCamPos, duelCamMid, duelCamClose, sActive);
          evalQuadraticBezier(orbitControls.target, savedTarget, duelTargetStart, duelTargetEnd, sActive);

          if (elapsed <= tApproach) {
            // Phase 1: Smooth Glide-In to Concrete Standoff Position
            phaseName = 'approach';
            const u = Math.min(1, elapsed / tApproach);
            applyConcreteTrajectory(u, startPos, strikePos);
          } else {
            // Phase 2: Rigged Attack (Continuous Stalk -> Physical Weapon Impact -> Shatter Burst -> Follow-Through Advance)
            phaseName = 'strike';
            if (!attackAnimStarted) {
              attackAnimStarted = true;
              playPieceClip(piece, 'Attack', false, 0.08);
            }

            // Keep any bystanders immediately adjacent to strikePos yielded slightly outward during the weapon swing
            for (const b of bystanders) {
              const dxB = strikePos.x - b.homePos.x;
              const dzB = strikePos.z - b.homePos.z;
              const dB = Math.hypot(dxB, dzB);
              if (dB < 0.42 && dB > 0.001) {
                const yieldDist = ((0.42 - dB) / 0.42) * 0.068;
                b.piece.mesh.position.set(
                  b.homePos.x - (dxB / dB) * yieldDist,
                  BOARD_SURFACE_Y,
                  b.homePos.z - (dzB / dB) * yieldDist
                );
              } else {
                b.piece.mesh.position.copy(b.homePos);
              }
            }

            const atkClipTime = (elapsed - tApproach) * atkProfile.timeScale;

            // Keep attacker continuously moving forward during wind-up stalk, downward strike, and post-shatter follow-through
            if (!shatterTriggered && captured && captured.mesh) {
              const stalkLead = 0.028;
              let lungeOffset = 0;
              if (atkClipTime < SWING_START_CLIP_TIME) {
                const windupProgress = Math.min(1, atkClipTime / Math.max(0.05, SWING_START_CLIP_TIME));
                lungeOffset = windupProgress * stalkLead;
              } else {
                const slashPhase = Math.min(
                  1,
                  (atkClipTime - SWING_START_CLIP_TIME) / Math.max(0.05, BLOW_CLIP_TIME - SWING_START_CLIP_TIME)
                );
                lungeOffset =
                  stalkLead + Math.sin(slashPhase * Math.PI * 0.85) * Math.max(0.018, atkProfile.maxLunge - stalkLead);
              }
              piece.mesh.position.set(
                strikePos.x + dirX * lungeOffset,
                BOARD_SURFACE_Y,
                strikePos.z + dirZ * lungeOffset
              );
              if (atkClipTime < CONTACT_CLIP_TIME) {
                captured.mesh.position.copy(endPos);
              } else {
                // Weapon makes physical impact on defender before defender bursts
                const shoveProgress = Math.min(
                  1,
                  (atkClipTime - CONTACT_CLIP_TIME) / Math.max(0.04, BLOW_CLIP_TIME - CONTACT_CLIP_TIME)
                );
                const shoveDist = shoveProgress * 0.045;
                captured.mesh.position.set(
                  endPos.x + dirX * shoveDist,
                  BOARD_SURFACE_Y,
                  endPos.z + dirZ * shoveDist
                );
              }

              const curSep = piece.mesh.position.distanceTo(captured.mesh.position);
              if (curSep < (cameraTelemetry.minCombatSeparation ?? Infinity)) {
                cameraTelemetry.minCombatSeparation = Number(curSep.toFixed(3));
              }
            }

            // Contact: weapon physically strikes defender
            if (
              !defenderFlinchTriggered &&
              (atkClipTime >= CONTACT_CLIP_TIME || elapsed >= tContact + 0.06)
            ) {
              defenderFlinchTriggered = true;
              if (captured) {
                playPieceClip(captured, 'Shatter', false, 0.04);
                impactFlashLight.position.set(
                  endPos.x - dirX * 0.08,
                  BOARD_SURFACE_Y + 0.28,
                  endPos.z - dirZ * 0.08
                );
                impactFlashLight.intensity = 4.5;
              }
            }

            // Blow Burst: after visible weapon impact & follow-through, defender explodes into stone shards!
            if (!shatterTriggered && (atkClipTime >= BLOW_CLIP_TIME || elapsed >= tImpact + 0.06)) {
              shatterTriggered = true;
              impactActualTime = elapsed;
              postShatterPiecePos.copy(piece.mesh.position);
              if (captured && captured.mesh) {
                const shatterOrigin = captured.mesh.position.clone();
                disposePieceMixer(captured);
                scene.remove(captured.mesh);
                spawnStoneShatter(shatterOrigin, captured.color);
              }
            }

            // Immediately after shattering defender, attacker smoothly begins advancing toward endPos (no post-impact freeze!)
            if (shatterTriggered) {
              const postStrikeSpan = Math.max(0.08, tStrikeDone - impactActualTime);
              const uFollow = Math.min(1, Math.max(0, (elapsed - impactActualTime) / postStrikeSpan));
              piece.mesh.position.lerpVectors(postShatterPiecePos, endPos, uFollow * 0.38);
              postStrikePiecePos.copy(piece.mesh.position);
            }

            // Subtle damped perpendicular impact vibration right when the blow shatters the defender
            if (shatterTriggered && elapsed >= impactActualTime && elapsed <= impactActualTime + 0.26) {
              const shakeProgress = (elapsed - impactActualTime) / 0.26;
              const decay = (1 - shakeProgress) * (1 - shakeProgress);
              const amp = 0.024 * decay;
              camera.position.y += Math.sin(shakeProgress * Math.PI * 8) * amp;
            }
          }
        } else {
          // Phase 3: Complete Advance onto Captured Square & Smooth Unhurried Camera Ease-Back
          phaseName = 'return';
          const uReturn = Math.min(1, (elapsed - tStrikeDone) / Math.max(0.1, totalDuration - tStrikeDone));
          const easeRet = easeInOutCubic(uReturn);
          const pieceAdvanceBlend = 0.35 * uReturn + 0.65 * easeRet;

          piece.mesh.position.lerpVectors(postStrikePiecePos, endPos, pieceAdvanceBlend);
          camera.position.lerpVectors(duelCamClose, savedCamPos, easeRet);
          orbitControls.target.lerpVectors(duelTargetEnd, savedTarget, easeRet);
        }

        camera.lookAt(orbitControls.target);

        const stepDelta = camera.position.distanceTo(prevCamPos);
        const pieceStepDelta = piece.mesh.position.distanceTo(prevPiecePos);
        if (stepDelta > cameraTelemetry.maxStepDelta) {
          cameraTelemetry.maxStepDelta = stepDelta;
        }
        prevCamPos.copy(camera.position);
        prevPiecePos.copy(piece.mesh.position);

        cameraTelemetry.lastAttackSamples.push({
          t: Number(elapsed.toFixed(3)),
          phase: phaseName,
          camStep: Number(stepDelta.toFixed(4)),
          pieceStep: Number(pieceStepDelta.toFixed(4)),
          pos: [
            Number(camera.position.x.toFixed(3)),
            Number(camera.position.y.toFixed(3)),
            Number(camera.position.z.toFixed(3))
          ],
          target: [
            Number(orbitControls.target.x.toFixed(3)),
            Number(orbitControls.target.y.toFixed(3)),
            Number(orbitControls.target.z.toFixed(3))
          ],
          piecePos: [
            Number(piece.mesh.position.x.toFixed(3)),
            Number(piece.mesh.position.y.toFixed(3)),
            Number(piece.mesh.position.z.toFixed(3))
          ]
        });

        if (elapsed >= totalDuration) {
          finishMove();
          return true;
        }
        return false;
      }

      activeMoveTweens.push(stepMove);
      return true;
    }

    const activeMoveTweens = [];

    // =========================================================================
    // Single-Player Tactical AI (Auto-Plays Opponent Turn + Manual AI Button)
    // =========================================================================
    function chooseSmartAIMove(color) {
      const legalMoves = getAllLegalMoves(color);
      if (legalMoves.length === 0) return null;

      let bestScore = -Infinity;
      let bestCandidates = [];

      for (const m of legalMoves) {
        const piece = boardState[m.fromR][m.fromC];
        const target = boardState[m.toR][m.toC];
        let score = 0;

        // Material gain on capture
        if (target) {
          score += PIECE_VALUES[target.type] * 1.15 - PIECE_VALUES[piece.type] * 0.08;
        }

        // Center control bonus
        const centerDist = Math.abs(3.5 - m.toR) + Math.abs(3.5 - m.toC);
        score += (7 - centerDist) * 8;

        // Pawn advancement bonus
        if (piece.type === 'pawn') {
          const advance = color === 'w' ? (6 - m.toR) : (m.toR - 1);
          score += advance * 12;
        }

        // Simulate move to check if destination is hanging or gives check
        boardState[m.toR][m.toC] = piece;
        boardState[m.fromR][m.fromC] = null;
        const oppColor = color === 'w' ? 'b' : 'w';
        if (isKingInCheck(oppColor, boardState)) {
          score += 45;
        }
        // Check if opponent can recapture on destination square
        for (let rr = 0; rr < 8; rr++) {
          for (let cc = 0; cc < 8; cc++) {
            const opp = boardState[rr][cc];
            if (opp && opp.color === oppColor) {
              const oppMoves = getPseudoMovesForPiece(rr, cc, boardState);
              if (oppMoves.some((om) => om.r === m.toR && om.c === m.toC)) {
                score -= PIECE_VALUES[piece.type] * 0.75;
                break;
              }
            }
          }
        }
        boardState[m.fromR][m.fromC] = piece;
        boardState[m.toR][m.toC] = target;

        // Small jitter so AI varies openings
        score += (Math.random() - 0.5) * 14;

        if (score > bestScore + 1) {
          bestScore = score;
          bestCandidates = [m];
        } else if (Math.abs(score - bestScore) <= 1) {
          bestCandidates.push(m);
        }
      }

      return bestCandidates[Math.floor(Math.random() * bestCandidates.length)] || legalMoves[0];
    }

    function setAIDifficulty(nextKey) {
      if (!isValidDifficultyKey(nextKey)) return aiDifficulty;
      if (aiDifficulty === nextKey) return aiDifficulty;
      const wasThinkingOrPending = isAIThinking || aiTimer !== null;
      aiDifficulty = nextKey;
      cancelActiveAISearch();
      emitHudStateSync();
      if (wasThinkingOrPending && !gameOver && !isAnimatingMove && !isReplayingCapture) {
        maybeScheduleAIMove();
      }
      return aiDifficulty;
    }

    function triggerAIMoveNow() {
      if (isAnimatingMove || isReplayingCapture || gameOver) return false;
      cancelActiveAISearch();
      const myToken = ++aiSearchToken;
      const turnColor = currentTurn;
      isAIThinking = true;

      // Update turn text cleanly while higher AI tiers compute asynchronously
      const t = getTranslations();
      const turnTextEl = document.getElementById('turn-text');
      if (turnTextEl) {
        const turnLabel = turnColor === 'w' ? t.turnWhite : t.turnBlack;
        turnTextEl.textContent = `${turnLabel} ${t.aiThinkingSuffix}`;
      }
      emitHudStateSync();

      chooseAIMoveAsync(
        boardState,
        turnColor,
        aiDifficulty,
        () => myToken !== aiSearchToken || gameOver || isAnimatingMove || isReplayingCapture
      )
        .then((chosen) => {
          if (myToken !== aiSearchToken) return;
          isAIThinking = false;
          if (!chosen || gameOver || isAnimatingMove || isReplayingCapture || currentTurn !== turnColor) {
            emitHudStateSync();
            return;
          }
          executeChessMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, { fromAI: true });
        })
        .catch(() => {
          if (myToken === aiSearchToken) {
            isAIThinking = false;
            emitHudStateSync();
          }
        });

      return true;
    }

    function maybeScheduleAIMove() {
      cancelActiveAISearch();
      if (gameOver || isAnimatingMove || isReplayingCapture || preMoveHighlightTask) return;
      if (scriptedGameActive) return;
      if (gameMode !== 'single' || !aiAutoPlay) return;

      const aiColor = playerColor === 'w' ? 'b' : 'w';
      if (currentTurn === aiColor) {
        aiTimer = setTimeout(() => {
          aiTimer = null;
          if (
            !scriptedGameActive &&
            gameMode === 'single' &&
            currentTurn === aiColor &&
            !isAnimatingMove &&
            !isReplayingCapture &&
            !gameOver
          ) {
            triggerAIMoveNow();
          }
        }, 420);
      }
    }

    // =========================================================================
    // Feature 3 (3a, 3b, 3c): Chess Notation Parser & Step-Through Choreography
    // =========================================================================
    function createInitialVirtualBoard() {
      const b = Array.from({ length: 8 }, () => Array(8).fill(null));
      const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
      for (let c = 0; c < 8; c++) {
        b[7][c] = { type: backRow[c], color: 'w', hasMoved: false };
        b[6][c] = { type: 'pawn', color: 'w', hasMoved: false };
        b[1][c] = { type: 'pawn', color: 'b', hasMoved: false };
        b[0][c] = { type: backRow[c], color: 'b', hasMoved: false };
      }
      return b;
    }

    function getVirtualLegalMovesForSquare(r, c, vBoard) {
      const piece = vBoard[r][c];
      if (!piece) return [];
      const pseudo = getPseudoMovesForPiece(r, c, vBoard);
      const legal = [];
      for (const m of pseudo) {
        const savedTarget = vBoard[m.r][m.c];
        vBoard[m.r][m.c] = piece;
        vBoard[r][c] = null;
        const inCheck = isKingInCheck(piece.color, vBoard);
        vBoard[r][c] = piece;
        vBoard[m.r][m.c] = savedTarget;
        if (!inCheck) legal.push(m);
      }
      return legal;
    }

    function parseNotationToMoves(notationText) {
      const cleaned = String(notationText || '')
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\{[^}]*\}/g, ' ')
        .replace(/;[^\n]*/g, ' ')
        .replace(/\([^)]*\)/g, ' ');

      const rawTokens = cleaned
        .split(/\s+/)
        .map((t) => t.replace(/^\d+\.+/g, '').trim())
        .filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*|\d+\.?)$/.test(t));

      const vBoard = createInitialVirtualBoard();
      let turn = 'w';
      const parsedMoves = [];
      const promoMap = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' };
      const sanPieceMap = { N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king', P: 'pawn' };

      for (const rawTok of rawTokens) {
        let tok = rawTok.replace(/[+#!?]+$/g, '');
        if (!tok) continue;

        let matched = null;

        // 1. Castling (O-O / 0-0 / O-O-O / 0-0-0)
        if (/^(O-O-O|0-0-0|O-O|0-0)$/i.test(tok)) {
          const isQueenside = tok.length >= 5;
          const kr = turn === 'w' ? 7 : 0;
          const fromC = 4;
          const toC = isQueenside ? 2 : 6;
          if (vBoard[kr][fromC] && vBoard[kr][fromC].type === 'king') {
            matched = {
              fromR: kr,
              fromC,
              toR: kr,
              toC,
              pieceType: 'king',
              capture: false,
              promotion: null,
              castling: isQueenside ? 'q' : 'k'
            };
          }
        }

        // 2. Coordinate / UCI notation (e.g. e2e4, e2-e4, e4xd5, g1f3, e7e8q)
        if (!matched) {
          const uciMatch = tok.match(/^([a-h])([1-8])[-x]?([a-h])([1-8])(?:=?([qrbnQRBN]))?$/);
          if (uciMatch) {
            const fromC = uciMatch[1].charCodeAt(0) - 97;
            const fromR = 8 - parseInt(uciMatch[2], 10);
            const toC = uciMatch[3].charCodeAt(0) - 97;
            const toR = 8 - parseInt(uciMatch[4], 10);
            const promoChar = uciMatch[5] ? uciMatch[5].toLowerCase() : null;
            const p = vBoard[fromR]?.[fromC];
            if (p && p.color === turn) {
              matched = {
                fromR,
                fromC,
                toR,
                toC,
                pieceType: p.type,
                capture: Boolean(vBoard[toR]?.[toC]),
                promotion: promoChar ? promoMap[promoChar] : null
              };
            }
          }
        }

        // 3. Standard Algebraic Notation (SAN: e4, exd5, Nf3, Nc6, Bc4, Qxd5, Nbd7, R1e2, e8=Q)
        if (!matched) {
          let promotion = null;
          const promoEq = tok.match(/=([QRBNqrbn])$/);
          if (promoEq) {
            promotion = promoMap[promoEq[1].toLowerCase()] || 'queen';
            tok = tok.slice(0, -2);
          }

          let pieceType = 'pawn';
          let rest = tok;
          if (/^[NBRQK]/.test(rest)) {
            pieceType = sanPieceMap[rest[0]];
            rest = rest.slice(1);
          } else if (/^P/.test(rest)) {
            pieceType = 'pawn';
            rest = rest.slice(1);
          }

          const destMatch = rest.match(/([a-h])([1-8])$/);
          if (destMatch) {
            const toC = destMatch[1].charCodeAt(0) - 97;
            const toR = 8 - parseInt(destMatch[2], 10);
            const prefix = rest.slice(0, rest.length - 2).replace(/x/g, '');

            let disambigC = null;
            let disambigR = null;
            for (const ch of prefix) {
              if (ch >= 'a' && ch <= 'h') disambigC = ch.charCodeAt(0) - 97;
              else if (ch >= '1' && ch <= '8') disambigR = 8 - parseInt(ch, 10);
            }

            const candidates = [];
            for (let r = 0; r < 8; r++) {
              for (let c = 0; c < 8; c++) {
                const p = vBoard[r][c];
                if (!p || p.color !== turn || p.type !== pieceType) continue;
                if (disambigC !== null && c !== disambigC) continue;
                if (disambigR !== null && r !== disambigR) continue;
                const legals = getVirtualLegalMovesForSquare(r, c, vBoard);
                const hit = legals.find((m) => m.r === toR && m.c === toC);
                if (hit) {
                  candidates.push({
                    fromR: r,
                    fromC: c,
                    toR,
                    toC,
                    pieceType,
                    capture: Boolean(hit.capture || vBoard[toR][toC]),
                    promotion
                  });
                }
              }
            }
            if (candidates.length > 0) {
              matched = candidates[0];
            }
          }
        }

        if (!matched) {
          console.warn('Could not parse notation token:', rawTok);
          break;
        }

        const movingPiece = vBoard[matched.fromR][matched.fromC];
        vBoard[matched.fromR][matched.fromC] = null;
        if (matched.castling) {
          const kr = matched.fromR;
          if (matched.castling === 'k') {
            vBoard[kr][5] = vBoard[kr][7];
            vBoard[kr][7] = null;
          } else {
            vBoard[kr][3] = vBoard[kr][0];
            vBoard[kr][0] = null;
          }
        }
        const finalType =
          matched.promotion ||
          (movingPiece.type === 'pawn' && (matched.toR === 0 || matched.toR === 7)
            ? 'queen'
            : movingPiece.type);
        vBoard[matched.toR][matched.toC] = {
          type: finalType,
          color: turn,
          hasMoved: true
        };

        parsedMoves.push({
          index: parsedMoves.length,
          ply: parsedMoves.length + 1,
          moveNumber: Math.floor(parsedMoves.length / 2) + 1,
          color: turn,
          san: rawTok,
          fromR: matched.fromR,
          fromC: matched.fromC,
          toR: matched.toR,
          toC: matched.toC,
          pieceType: matched.pieceType,
          capture: matched.capture,
          promotion: matched.promotion || 'queen'
        });

        turn = turn === 'w' ? 'b' : 'w';
      }

      return parsedMoves;
    }

    function updateScriptBarUI() {
      const label = document.getElementById('script-step-label');
      const statusMsg = document.getElementById('script-status-msg');
      const prevBtn = document.getElementById('btn-script-prev');
      const nextBtn = document.getElementById('btn-script-next');

      const total = scriptMoves.length;
      if (label) {
        if (total === 0) {
          label.textContent = `Move ${moveHistory.length}`;
        } else if (scriptDeviated) {
          label.textContent = `Move ${moveHistory.length} • Custom Takeover`;
        } else if (scriptCursor < total) {
          const nextSan = scriptMoves[scriptCursor].san;
          label.textContent = `Step ${scriptCursor}/${total} • Next: ${nextSan}`;
        } else {
          label.textContent = `Step ${total}/${total} (Done)`;
        }
      }
      if (prevBtn) {
        prevBtn.disabled = moveHistory.length === 0 && !preMoveHighlightTask && !isAnimatingMove;
      }
      if (nextBtn) {
        nextBtn.disabled = gameOver || (!scriptDeviated && total > 0 && scriptCursor >= total && !preMoveHighlightTask);
      }
      if (statusMsg && total > 0) {
        if (scriptDeviated) {
          statusMsg.textContent = `Custom takeover active at Move ${moveHistory.length} (Use [ to step back or ] for AI move).`;
        } else {
          statusMsg.textContent = `Loaded ${total} half-moves. Step ${scriptCursor}/${total} ready (Use [ and ] to step, Arrow keys to rotate cam).`;
        }
      }
    }

    const DEFAULT_DIRECTOR_NOTATION =
      '1. e4 d5 2. exd5 Qxd5 3. Nc3 Qd8 4. d4 c6 5. Bc4 h6 6. Nf3 Bg4 7. Bxf7+ Kxf7 8. Ne5+ Ke8 9. Qxg4 Nf6 10. Qg6#';

    function loadNotationScript(notationStr, options = {}) {
      const parsed = parseNotationToMoves(notationStr);
      scriptMoves = parsed;
      scriptCursor = 0;
      scriptDeviated = false;
      scriptedGameActive = parsed.length > 0;
      const inputEl = document.getElementById('input-notation');
      if (inputEl && notationStr) {
        inputEl.value = notationStr;
      }
      resetChessBoard(Boolean(options.orientCamera), true);
      updateScriptBarUI();
      return {
        ok: parsed.length > 0,
        count: parsed.length,
        moves: parsed
      };
    }

    function completeCurrentMoveImmediately() {
      if (preMoveHighlightTask) {
        const mv = preMoveHighlightTask.move;
        const fromScriptFlag = Boolean(preMoveHighlightTask.fromScript);
        preMoveHighlightTask = null;
        executeChessMove(mv.fromR, mv.fromC, mv.toR, mv.toC, { fromScript: fromScriptFlag });
      }
      let safety = 0;
      while (activeMoveTweens.length > 0 && safety < 200) {
        safety++;
        for (let i = activeMoveTweens.length - 1; i >= 0; i--) {
          const done = activeMoveTweens[i](0.05);
          if (done) activeMoveTweens.splice(i, 1);
        }
      }
    }

    function isScriptMoveLegalOnCurrentBoard(mv) {
      if (!mv) return false;
      const piece = boardState[mv.fromR]?.[mv.fromC];
      if (!piece || piece.color !== currentTurn) return false;
      const destPiece = boardState[mv.toR]?.[mv.toC];
      if (destPiece && destPiece.color === piece.color) return false;
      const legals = getLegalMovesForPiece(mv.fromR, mv.fromC);
      return legals.some((m) => m.r === mv.toR && m.c === mv.toC);
    }

    function stepScriptForward() {
      if (gameOver) return false;

      // If a move animation or pre-move highlight is currently running, finish it cleanly before advancing
      if (isAnimatingMove || preMoveHighlightTask) {
        completeCurrentMoveImmediately();
        if (gameOver) return false;
        if (!scriptDeviated && scriptMoves.length > 0 && scriptCursor >= scriptMoves.length) return false;
      }

      // If no notation script has been loaded yet and no moves have been played, parse the default script in #input-notation
      if (scriptMoves.length === 0 && moveHistory.length === 0) {
        const defaultPgn =
          document.getElementById('input-notation')?.value || DEFAULT_DIRECTOR_NOTATION;
        loadNotationScript(defaultPgn, { orientCamera: false });
      }

      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }

      // Determine whether the next scripted move is still valid on the current board
      let nextMove = null;
      let isFromScript = false;
      if (!scriptDeviated && scriptCursor < scriptMoves.length) {
        const candidate = scriptMoves[scriptCursor];
        if (isScriptMoveLegalOnCurrentBoard(candidate)) {
          nextMove = candidate;
          isFromScript = true;
          scriptedGameActive = true;
        } else {
          scriptDeviated = true;
          scriptedGameActive = false;
        }
      }

      // If the user took over and deviated from the script, Next ] cleanly executes a smart legal move for currentTurn
      if (!nextMove) {
        if (!scriptDeviated && scriptMoves.length > 0 && scriptCursor >= scriptMoves.length) {
          return false;
        }
        const aiFallback = chooseSmartAIMove(currentTurn);
        if (!aiFallback) return false;
        nextMove = {
          fromR: aiFallback.fromR,
          fromC: aiFallback.fromC,
          toR: aiFallback.toR,
          toC: aiFallback.toC,
          color: currentTurn
        };
        isFromScript = false;
      }

      const chkHighlight = document.getElementById('chk-premove-highlight');
      const chkBoth = document.getElementById('chk-premove-both');
      const showPreHighlight = chkHighlight ? chkHighlight.checked : true;
      const highlightBothSides = chkBoth ? chkBoth.checked : false;

      // Feature 3c: When triggering moves for the player's side (or both sides if toggled),
      // first show selecting the piece and its legal destination squares before executing the move!
      if (showPreHighlight && (nextMove.color === playerColor || highlightBothSides)) {
        selectedSquare = { r: nextMove.fromR, c: nextMove.fromC };
        validMoves = getLegalMovesForPiece(nextMove.fromR, nextMove.fromC);
        showSquareHighlights(nextMove.fromR, nextMove.fromC, validMoves);
        preMoveHighlightTask = {
          move: nextMove,
          fromScript: isFromScript,
          elapsedSim: 0,
          startWallMs: performance.now(),
          duration: 0.62
        };
        updateScriptBarUI();
        return true;
      }

      return executeChessMove(nextMove.fromR, nextMove.fromC, nextMove.toR, nextMove.toC, {
        fromScript: isFromScript
      });
    }

    function stepScriptBackward() {
      if (preMoveHighlightTask) {
        preMoveHighlightTask = null;
        clearSquareHighlights();
        selectedSquare = null;
        validMoves = [];
        updateScriptBarUI();
        return true;
      }

      if (moveHistory.length === 0) {
        return false;
      }

      const lastEntry = moveHistory.pop();
      restoreBoardSnapshot(lastEntry.snapshot);
      return true;
    }

    // =========================================================================
    // Feature 1: Toggle All On-Screen UI Off/On for Clean Cinematic Recording
    // =========================================================================
    function toggleUI(forceHidden) {
      const shouldHide =
        typeof forceHidden === 'boolean'
          ? forceHidden
          : !document.body.classList.contains('cinematic-ui-hidden');
      document.body.classList.toggle('cinematic-ui-hidden', shouldHide);
      const btnHide = document.getElementById('btn-hide-ui');
      if (btnHide) {
        const t = getTranslations();
        btnHide.textContent = shouldHide ? t.showUI : t.hideUI;
      }
      return shouldHide;
    }

    // =========================================================================
    // Feature 4: Video-Game Style WASD + R/F Translation & Arrow-Key Rotation
    // with Configurable Speed (Default 10%) & Smooth Ease-In / Ease-Out
    // =========================================================================
    const heldCameraKeys = new Set();
    const CAM_MOVE_KEY_CODES = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'KeyR',
      'KeyF',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight'
    ]);
    let cameraKeySpeedPct = 35;
    let cameraRotSpeedPct = 35;
    const keyMoveVelocity = new THREE.Vector3(0, 0, 0);
    const keyRotVelocity = { yaw: 0, pitch: 0 };

    function setCameraKeySpeedPercent(pct) {
      const clamped = Math.max(1, Math.min(200, Math.round(Number(pct) || 10)));
      cameraKeySpeedPct = clamped;
      const sliderEl = document.getElementById('input-cam-speed');
      const valEl = document.getElementById('cam-speed-val');
      if (sliderEl && Number(sliderEl.value) !== clamped) {
        sliderEl.value = String(clamped);
      }
      if (valEl) {
        valEl.textContent = `${clamped}%`;
      }
      return cameraKeySpeedPct;
    }

    function setCameraRotSpeedPercent(pct) {
      const clamped = Math.max(1, Math.min(200, Math.round(Number(pct) || 10)));
      cameraRotSpeedPct = clamped;
      const sliderEl = document.getElementById('input-rot-speed');
      const valEl = document.getElementById('rot-speed-val');
      if (sliderEl && Number(sliderEl.value) !== clamped) {
        sliderEl.value = String(clamped);
      }
      if (valEl) {
        valEl.textContent = `${clamped}%`;
      }
      return cameraRotSpeedPct;
    }

    const camSpeedSliderEl = document.getElementById('input-cam-speed');
    if (camSpeedSliderEl) {
      camSpeedSliderEl.addEventListener('input', (e) => {
        setCameraKeySpeedPercent(e.target.value);
      });
      camSpeedSliderEl.addEventListener('change', (e) => {
        setCameraKeySpeedPercent(e.target.value);
      });
    }

    const rotSpeedSliderEl = document.getElementById('input-rot-speed');
    if (rotSpeedSliderEl) {
      rotSpeedSliderEl.addEventListener('input', (e) => {
        setCameraRotSpeedPercent(e.target.value);
      });
      rotSpeedSliderEl.addEventListener('change', (e) => {
        setCameraRotSpeedPercent(e.target.value);
      });
    }

    function isTypingInInput(el) {
      if (!el) return false;
      const tag = (el.tagName || '').toUpperCase();
      if (tag === 'TEXTAREA' || el.isContentEditable) return true;
      if (tag === 'INPUT') {
        const type = (el.type || '').toLowerCase();
        return type !== 'range' && type !== 'checkbox' && type !== 'button';
      }
      return false;
    }

    window.addEventListener('keydown', (e) => {
      if (isTypingInInput(document.activeElement)) return;
      if (document.getElementById('manual-modal')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (CAM_MOVE_KEY_CODES.has(e.code)) {
        e.preventDefault();
        heldCameraKeys.add(e.code);
        return;
      }

      if (e.code === 'KeyH' || e.code === 'KeyU') {
        e.preventDefault();
        toggleUI();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (CAM_MOVE_KEY_CODES.has(e.code)) {
        heldCameraKeys.delete(e.code);
      }
    });

    window.addEventListener('blur', () => {
      heldCameraKeys.clear();
    });

    // =========================================================================
    // Feature 7: Mortal Kombat-Inspired Checkmate Fatality Sequence & Overlay
    // 5-Act Choreography: FINISH HIM -> Executioner Dash & Spectral Greatsword
    // -> Slow-Mo Hitstop Cleave -> King Statue Decimation & Crown Launch -> FATALITY!
    // =========================================================================
    function spawnFatalityKingExplosion(worldPos, color, dirX, dirZ, count = 56, speedScale = 1.0) {
      const stoneMat = color === 'w' ? whitePieceMat : blackPieceMat;
      for (let i = 0; i < count; i++) {
        const roll = i % 7;
        const mat =
          roll === 0 || roll === 4
            ? fatalityGoldShardMat
            : roll === 2
              ? fatalityEmberShardMat
              : stoneMat;
        const sz =
          mat === fatalityEmberShardMat
            ? 0.014 + Math.random() * 0.022
            : 0.022 + Math.random() * 0.044;
        const frag = new THREE.Mesh(sharedShardGeo, mat);
        frag.scale.setScalar(sz);
        frag.position.set(
          worldPos.x + (Math.random() - 0.5) * 0.22,
          BOARD_SURFACE_Y + 0.08 + Math.random() * 0.44,
          worldPos.z + (Math.random() - 0.5) * 0.22
        );
        frag.castShadow = !isSoftwareGl && i < 20;
        scene.add(frag);

        const spreadAng = Math.random() * Math.PI * 2;
        const radialSpd = (0.75 + Math.random() * 2.15) * speedScale;
        shatterDebris.push({
          mesh: frag,
          baseScale: sz,
          vel: new THREE.Vector3(
            Math.cos(spreadAng) * radialSpd + dirX * 0.72 * speedScale,
            (1.35 + Math.random() * 2.65) * speedScale,
            Math.sin(spreadAng) * radialSpd + dirZ * 0.72 * speedScale
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 18,
            (Math.random() - 0.5) * 18,
            (Math.random() - 0.5) * 18
          ),
          life: 2.35 + Math.random() * 1.1,
          slowMoTimer: 0.42
        });
      }
      impactFlashLight.color.setHex(0xff6b28);
      impactFlashLight.position.set(worldPos.x, BOARD_SURFACE_Y + 0.48, worldPos.z);
      impactFlashLight.intensity = 11.5;
    }

    function finalizeMatchPerformance(outcome, winnerColor) {
      if (lastMatchPerformance) return lastMatchPerformance;
      const pColor = playerColor === 'b' ? 'b' : 'w';
      const playerMovesCount = moveHistory.filter((e) => e.move && e.move.color === pColor).length;
      const materialDeltaPawns = getMaterialDeltaPawns(boardState, pColor);
      const record = computeMatchPerformance({
        outcome,
        playerColor: pColor,
        winnerColor,
        difficultyKey: aiDifficulty,
        matchMode: gameMode === 'multi' ? 'online' : 'ai',
        roomCode: gameMode === 'multi' ? roomCode : null,
        movesCount: Math.max(1, moveHistory.length),
        playerMovesCount,
        materialDeltaPawns,
        accuracySamples: playerAccuracySamples
      });
      lastMatchPerformance = record;
      saveMatchRecord(record);
      return record;
    }

    function showEndgameBanner(kind, winnerColor = null, defeatedColor = null) {
      const t = getTranslations();
      const overlay = document.getElementById('checkmate-overlay');
      const crownEl = document.getElementById('checkmate-crown');
      const titleEl = document.getElementById('checkmate-title');
      const subEl = document.getElementById('checkmate-subtitle');
      const replayBtn = document.getElementById('btn-checkmate-replay');

      hideCheckAssist();
      resetKingCheckAlert(false);
      checkmateState.endgameKind = kind;
      checkmateState.winnerColor = winnerColor;
      checkmateState.defeatedColor = defeatedColor;

      if (kind === 'checkmate' && winnerColor && defeatedColor) {
        if (crownEl) crownEl.textContent = winnerColor === 'w' ? '♔' : '♚';
        if (titleEl) titleEl.textContent = t.checkmateTitle;
        if (subEl) subEl.textContent = t.checkmateSubtitle(winnerColor, defeatedColor);
        if (replayBtn) replayBtn.style.display = '';
      } else if (kind === 'resignation' && winnerColor && defeatedColor) {
        if (crownEl) crownEl.textContent = winnerColor === 'w' ? '♔' : '♚';
        if (titleEl) titleEl.textContent = t.resignationTitle;
        if (subEl) subEl.textContent = t.resignationSubtitle(winnerColor, defeatedColor);
        if (replayBtn) replayBtn.style.display = 'none';
      } else if (kind === 'abandonment' && winnerColor && defeatedColor) {
        if (crownEl) crownEl.textContent = winnerColor === 'w' ? '♔' : '♚';
        if (titleEl) titleEl.textContent = t.abandonmentTitle;
        if (subEl) subEl.textContent = t.abandonmentSubtitle(winnerColor, defeatedColor);
        if (replayBtn) replayBtn.style.display = 'none';
      } else if (kind === 'stalemate') {
        if (crownEl) crownEl.textContent = '⚖';
        if (titleEl) titleEl.textContent = t.stalemateTitle;
        if (subEl) subEl.textContent = t.stalemateSubtitle;
        if (replayBtn) replayBtn.style.display = 'none';
      } else {
        if (crownEl) crownEl.textContent = '⚖';
        if (titleEl) titleEl.textContent = t.drawTitle;
        if (subEl) subEl.textContent = t.drawSubtitle;
        if (replayBtn) replayBtn.style.display = 'none';
      }

      if (overlay) {
        overlay.classList.add('visible');
      }
      document.body.classList.add('checkmate-banner-open');
      checkmateState.bannerVisible = true;
      emitHudStateSync();
    }

    function showCheckmateBanner(winnerColor, defeatedColor) {
      showEndgameBanner('checkmate', winnerColor, defeatedColor);
    }

    function triggerCheckmateSequence(defeatedColor = currentTurn, winnerColor = null) {
      if (isAnimatingMove || isReplayingCapture) return false;
      cancelActiveAISearch();
      resetKingCheckAlert(false);
      activeMoveTweens.length = 0;

      // Cleanly restore previous actors & hide modal if replaying the Fatality!
      restoreFatalityActors();
      fatalityFx.reset();
      applyFatalityEclipse(0);
      setFatalityCallout('none');
      const existingOverlay = document.getElementById('checkmate-overlay');
      if (existingOverlay) existingOverlay.classList.remove('visible');
      document.body.classList.remove('checkmate-banner-open');
      checkmateState.bannerVisible = false;

      const actualWinner = winnerColor || (defeatedColor === 'w' ? 'b' : 'w');

      // 1. Locate the defeated King on the board
      let kingPiece = null;
      let kingR = -1;
      let kingC = -1;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = boardState[r][c];
          if (p && p.type === 'king' && p.color === defeatedColor) {
            kingPiece = p;
            kingR = r;
            kingC = c;
            break;
          }
        }
      }

      checkmateState.active = true;
      checkmateState.defeatedColor = defeatedColor;
      checkmateState.winnerColor = actualWinner;
      checkmateState.kingFallAngleDeg = 0;
      checkmateState.phase = 'finish_him';

      if (!kingPiece || !kingPiece.mesh) {
        showCheckmateBanner(actualWinner, defeatedColor);
        return false;
      }

      // 2. Locate the Executioner piece (the winning piece delivering checkmate)
      let execPiece = null;
      let attackerPos = null;
      if (moveHistory.length > 0) {
        const lastMv = moveHistory[moveHistory.length - 1].move;
        if (lastMv) {
          const cand = boardState[lastMv.toR]?.[lastMv.toC];
          if (cand && cand.color === actualWinner && cand.mesh) {
            execPiece = cand;
            attackerPos = boardToWorld(lastMv.toR, lastMv.toC);
          }
        }
      }
      if (!execPiece) {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = boardState[r][c];
            if (p && p.color === actualWinner && p.mesh) {
              const moves = getPseudoMovesForPiece(r, c, boardState);
              if (moves.some((m) => m.r === kingR && m.c === kingC)) {
                execPiece = p;
                attackerPos = boardToWorld(r, c);
                break;
              }
            }
          }
          if (execPiece) break;
        }
      }
      if (!execPiece) {
        // Fallback: pick any surviving high-value winning piece as Executioner
        let bestVal = -1;
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = boardState[r][c];
            if (p && p.color === actualWinner && p.mesh && (PIECE_VALUES[p.type] || 0) > bestVal) {
              bestVal = PIECE_VALUES[p.type] || 0;
              execPiece = p;
              attackerPos = boardToWorld(r, c);
            }
          }
        }
      }

      const homePos = boardToWorld(kingR, kingC);
      const forwardDirZ = defeatedColor === 'b' ? 1 : -1;

      // Evaluate 16 candidate blast directions so the crown & debris launch across open board squares
      let bestDirX = 0.24;
      let bestDirZ = forwardDirZ * 0.97;
      let bestScore = -Infinity;

      const awayFromAttacker = attackerPos
        ? new THREE.Vector2(homePos.x - attackerPos.x, homePos.z - attackerPos.z).normalize()
        : new THREE.Vector2(0.25, forwardDirZ).normalize();

      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const dx = Math.cos(ang);
        const dz = Math.sin(ang);

        const tipWorldX = homePos.x + dx * 0.44;
        const tipWorldZ = homePos.z + dz * 0.44;
        const tipC = Math.round(tipWorldX / BOARD_SQ_SIZE + 3.5);
        const tipR = Math.round(tipWorldZ / BOARD_SQ_SIZE + 3.5);

        let score = 0;
        if (tipR >= 0 && tipR < 8 && tipC >= 0 && tipC < 8) {
          score += 40;
          const occ = boardState[tipR]?.[tipC];
          if (!occ) {
            score += 65;
          } else if (occ !== kingPiece) {
            score -= 50;
          }
        } else {
          score -= 35;
        }

        score += (dx * awayFromAttacker.x + dz * awayFromAttacker.y) * 24;
        score += dz * forwardDirZ * 12;

        if (score > bestScore) {
          bestScore = score;
          bestDirX = dx;
          bestDirZ = dz;
        }
      }

      const fallLen = Math.hypot(bestDirX, bestDirZ) || 1;
      const fallDirX = bestDirX / fallLen;
      const fallDirZ = bestDirZ / fallLen;

      // Save references for deterministic Replay / Reset restoration
      fatalityKingRef = kingPiece;
      kingPiece.mesh.visible = true;
      kingPiece.mesh.scale.setScalar(1);
      kingPiece.mesh.position.copy(homePos);
      if (kingPiece.currentAction) {
        kingPiece.currentAction.paused = true;
      }

      const execStartPos = execPiece ? boardToWorld(execPiece.r, execPiece.c) : null;
      const execStartQuat = execPiece ? execPiece.mesh.quaternion.clone() : null;
      if (execPiece && execStartPos) {
        fatalityExecRef = execPiece;
        fatalityExecHomePos = execStartPos.clone();
        fatalityExecHomeQuat = execStartQuat.clone();
      }

      // Compute Executioner melee strike standoff (0.37m in front of the doomed King)
      const execStrikePos = new THREE.Vector3();
      const execFaceQuat = new THREE.Quaternion();
      const _qTmp = new THREE.Quaternion();
      const _yAxis = new THREE.Vector3(0, 1, 0);
      const _xAxis = new THREE.Vector3(1, 0, 0);
      const _zAxis = new THREE.Vector3(0, 0, 1);

      if (execPiece && execStartPos) {
        const toKingX = homePos.x - execStartPos.x;
        const toKingZ = homePos.z - execStartPos.z;
        const dist = Math.hypot(toKingX, toKingZ) || 1;
        const ux = toKingX / dist;
        const uz = toKingZ / dist;
        const standoff = Math.min(dist * 0.85, 0.38);
        execStrikePos.set(
          THREE.MathUtils.clamp(homePos.x - ux * standoff, -1.25, 1.25),
          BOARD_SURFACE_Y,
          THREE.MathUtils.clamp(homePos.z - uz * standoff, -1.25, 1.25)
        );
        const execYaw = Math.atan2(ux, uz);
        execFaceQuat.setFromAxisAngle(_yAxis, execYaw);
      }

      // Highlight the doomed King's square with the crimson-gold seal rings
      clearSquareHighlights();
      const outerRing = new THREE.Mesh(sharedCheckmateOuterGeo, sharedCheckmateOuterMat);
      outerRing.position.set(homePos.x, BOARD_SURFACE_Y + 0.012, homePos.z);
      squareHighlightsGroup.add(outerRing);

      const innerRing = new THREE.Mesh(sharedCheckmateInnerGeo, sharedCheckmateInnerMat);
      innerRing.position.set(homePos.x, BOARD_SURFACE_Y + 0.014, homePos.z);
      squareHighlightsGroup.add(innerRing);

      // Base facing & topple axis for the doomed King
      const baseYaw = attackerPos
        ? Math.atan2(attackerPos.x - homePos.x, attackerPos.z - homePos.z)
        : (defeatedColor === 'w' ? Math.PI : 0);
      const qBaseFacing = new THREE.Quaternion().setFromAxisAngle(_yAxis, baseYaw);
      const tiltAxis = new THREE.Vector3(fallDirZ, 0, -fallDirX).normalize();
      const qTilt = new THREE.Quaternion();
      const qShudder = new THREE.Quaternion();
      const fallDirVec = new THREE.Vector3(fallDirX, 0, fallDirZ);

      // Compute dramatic MK cinematic camera viewpoints
      const camAnchorStart = camera.position.clone();
      const camTargetStart = orbitControls.target.clone();
      const sideSign = homePos.x >= 0 ? -1 : 1;
      const duelDirX = execStartPos ? homePos.x - execStartPos.x : -fallDirX;
      const duelDirZ = execStartPos ? homePos.z - execStartPos.z : -fallDirZ;
      const duelLen = Math.hypot(duelDirX, duelDirZ) || 1;
      const perpX = (-duelDirZ / duelLen) * sideSign;
      const perpZ = (duelDirX / duelLen) * sideSign;

      const camAct1Pos = new THREE.Vector3(
        THREE.MathUtils.clamp(homePos.x + perpX * 1.42 + fallDirX * 0.45, -3.4, 3.4),
        BOARD_SURFACE_Y + 0.86,
        THREE.MathUtils.clamp(homePos.z + perpZ * 1.42 + fallDirZ * 0.45, -3.4, 3.4)
      );
      const camImpactPos = new THREE.Vector3(
        THREE.MathUtils.clamp(homePos.x + perpX * 1.08 + fallDirX * 0.30, -3.2, 3.2),
        BOARD_SURFACE_Y + 0.66,
        THREE.MathUtils.clamp(homePos.z + perpZ * 1.08 + fallDirZ * 0.30, -3.2, 3.2)
      );
      const camFinalePos = new THREE.Vector3(
        THREE.MathUtils.clamp(homePos.x + perpX * 1.78 - fallDirX * 0.55, -3.5, 3.5),
        BOARD_SURFACE_Y + 1.18,
        THREE.MathUtils.clamp(homePos.z + perpZ * 1.78 - fallDirZ * 0.55, -3.5, 3.5)
      );
      const camFocusKing = new THREE.Vector3(homePos.x, BOARD_SURFACE_Y + 0.34, homePos.z);
      const camFocusCleave = new THREE.Vector3(
        homePos.x + fallDirX * 0.12,
        BOARD_SURFACE_Y + 0.24,
        homePos.z + fallDirZ * 0.12
      );
      const camFocusFinale = new THREE.Vector3(
        homePos.x + fallDirX * 0.20,
        BOARD_SURFACE_Y + 0.18,
        homePos.z + fallDirZ * 0.20
      );
      const _camPrev = new THREE.Vector3();
      const execToKingDir = execStrikePos
        ? new THREE.Vector3(homePos.x - execStrikePos.x, 0, homePos.z - execStrikePos.z).normalize()
        : new THREE.Vector3(fallDirX, 0, fallDirZ);

      // Ignite Act I VFX, Audio & "FINISH HIM!" Callout!
      activeCamTransition = null;
      document.body.classList.add('fatality-active');
      fatalityFx.begin(homePos, BOARD_SURFACE_Y, fallDirX, fallDirZ);
      fatalityFx.audio.playFinishHim();
      setFatalityCallout('finish_him');

      // 5-Act Mortal Kombat Fatality Timing (seconds)
      const T_FINISH_END = 1.05;
      const T_CHARGE_END = 2.10;
      const T_HITSTOP_END = 2.34;
      const T_SHATTER_END = 3.55;
      const T_TOTAL = 4.55;

      let elapsed = 0;
      let chargeAudioPlayed = false;
      let attackClipPlayed = false;
      let hitstopTriggered = false;
      let obliterateTriggered = false;
      let fatalityProclaimed = false;
      let bannerShown = false;

      function applyDizzyKingPose(leanRad, swayRoll, jitterY = 0) {
        const clamped = Math.max(-0.22, Math.min(1.55, leanRad));
        checkmateState.kingFallAngleDeg = Number(((Math.abs(clamped) * 180) / Math.PI).toFixed(1));
        kingPiece.mesh.position.set(homePos.x, BOARD_SURFACE_Y + jitterY, homePos.z);
        qTilt.setFromAxisAngle(tiltAxis, clamped);
        if (Math.abs(swayRoll) > 1e-4) {
          qShudder.setFromAxisAngle(fallDirVec, swayRoll);
          qTilt.multiply(qShudder);
        }
        kingPiece.mesh.quaternion.copy(qTilt).multiply(qBaseFacing);
      }

      function stepFatality(dt) {
        if (!checkmateState.active || !kingPiece.mesh) return true;
        elapsed += dt;
        const userFlying = heldCameraKeys.size > 0;
        _camPrev.copy(camera.position);

        if (elapsed <= T_FINISH_END) {
          // ACT I: "FINISH HIM!" — Cathedral eclipses, dizzy King staggers, dramatic low close-up
          const u = Math.min(1, elapsed / T_FINISH_END);
          checkmateState.phase = 'finish_him';
          applyFatalityEclipse(easeInOutCubic(Math.min(1, u * 1.45)) * 0.88);
          fatalityFx.update(dt, 'finish_him', u, elapsedTotal);

          // Dizzy MK fighter sway + shudder
          const dizzyPitch = Math.sin(u * Math.PI * 3.0) * 0.14;
          const dizzyRoll = Math.cos(u * Math.PI * 5.0) * 0.11;
          applyDizzyKingPose(dizzyPitch, dizzyRoll, 0);

          // Executioner locks eyes on the doomed King and coils
          if (execPiece && execStartPos) {
            execPiece.mesh.quaternion.slerpQuaternions(execStartQuat, execFaceQuat, easeInOutCubic(u));
            const coil = Math.sin(u * Math.PI) * 0.08;
            _qTmp.setFromAxisAngle(_xAxis, -coil);
            execPiece.mesh.quaternion.multiply(_qTmp);
          }

          if (!userFlying) {
            const eCam = easeInOutCubic(u);
            camera.position.lerpVectors(camAnchorStart, camAct1Pos, eCam);
            orbitControls.target.lerpVectors(camTargetStart, camFocusKing, eCam);
          }
        } else if (elapsed <= T_CHARGE_END) {
          // ACT II: EXECUTIONER DASH, LEAP & SPECTRAL GREATSWORD PLUNGE!
          const u = Math.min(1, (elapsed - T_FINISH_END) / (T_CHARGE_END - T_FINISH_END));
          checkmateState.phase = 'charge';

          if (!chargeAudioPlayed) {
            chargeAudioPlayed = true;
            setFatalityCallout('none');
            fatalityFx.audio.playChargeWhoosh();
          }

          applyFatalityEclipse(0.88 + u * 0.08);
          fatalityFx.update(dt, 'charge', u, elapsedTotal);

          // King cowers backward trembling as the spectral blade descends
          const terrorShudder = Math.sin(u * Math.PI * 18) * 0.075;
          applyDizzyKingPose(0.14 + u * 0.16, terrorShudder, 0);

          // Executioner charges to standoff, leaps high, and unleashes lethal cleave!
          if (execPiece && execStartPos) {
            if (u < 0.48) {
              const dashU = easeInOutCubic(u / 0.48);
              execPiece.mesh.position.lerpVectors(execStartPos, execStrikePos, dashU);
              execPiece.mesh.position.y = BOARD_SURFACE_Y + Math.sin(dashU * Math.PI) * 0.09;
              execPiece.mesh.quaternion.copy(execFaceQuat);
              _qTmp.setFromAxisAngle(_xAxis, 0.22 * dashU);
              execPiece.mesh.quaternion.multiply(_qTmp);
            } else {
              if (!attackClipPlayed) {
                attackClipPlayed = true;
                playPieceClip(execPiece, 'Attack', false, 0.04);
              }
              const leapU = (u - 0.48) / 0.52;
              const jumpArc = Math.sin(leapU * Math.PI) * 0.26;
              const lungeFwd = leapU > 0.65 ? ((leapU - 0.65) / 0.35) * 0.09 : 0;
              execPiece.mesh.position.set(
                execStrikePos.x + execToKingDir.x * lungeFwd,
                BOARD_SURFACE_Y + jumpArc,
                execStrikePos.z + execToKingDir.z * lungeFwd
              );
              execPiece.mesh.quaternion.copy(execFaceQuat);
              const pitch = leapU < 0.68 ? -0.34 * (leapU / 0.68) : -0.34 + ((leapU - 0.68) / 0.32) * 0.72;
              _qTmp.setFromAxisAngle(_xAxis, pitch);
              execPiece.mesh.quaternion.multiply(_qTmp);
            }
          }

          if (!userFlying) {
            const eCam = easeInOutCubic(u);
            camera.position.lerpVectors(camAct1Pos, camImpactPos, eCam);
            orbitControls.target.lerpVectors(camFocusKing, camFocusCleave, eCam);
          }
        } else if (elapsed <= T_HITSTOP_END) {
          // ACT III: 240ms MORTAL KOMBAT HITSTOP FREEZE-FRAME & CLEAVE FLASH!
          const u = Math.min(1, (elapsed - T_CHARGE_END) / (T_HITSTOP_END - T_CHARGE_END));
          checkmateState.phase = 'hitstop';

          if (!hitstopTriggered) {
            hitstopTriggered = true;
            document.body.classList.add('fatality-impact-flash');
            fatalityFx.triggerCleaveImpact();
            spawnFatalityKingExplosion(homePos, defeatedColor, fallDirX, fallDirZ, 54, 1.0);
          }

          fatalityFx.update(dt, 'hitstop', u, elapsedTotal);

          // King violently recoils and cracks on the freeze frame
          applyDizzyKingPose(0.45 + u * 0.28, Math.sin(u * Math.PI * 10) * 0.14, 0.02);

          // Violent multi-axis MK impact camera shake
          if (!userFlying) {
            const shakeDecay = 1 - u * 0.4;
            camera.position.copy(camImpactPos);
            camera.position.x += Math.sin(u * Math.PI * 12) * 0.048 * shakeDecay;
            camera.position.y += Math.cos(u * Math.PI * 16) * 0.042 * shakeDecay;
            orbitControls.target.copy(camFocusCleave);
          }
        } else if (elapsed <= T_SHATTER_END) {
          // ACT IV: BRUTAL STATUE OBLITERATION, FLYING GOLDEN CROWN & EXECUTIONER RETURN
          const u = Math.min(1, (elapsed - T_HITSTOP_END) / (T_SHATTER_END - T_HITSTOP_END));
          checkmateState.phase = 'shatter';

          if (!obliterateTriggered) {
            obliterateTriggered = true;
            document.body.classList.remove('fatality-impact-flash');
            // Obliterate the defeated King statue into a second wave of flying stone & gold rubble!
            kingPiece.mesh.visible = false;
            checkmateState.kingFallAngleDeg = 90;
            spawnFatalityKingExplosion(homePos, defeatedColor, fallDirX, fallDirZ, 28, 1.28);
          }

          // Smoothly lift Cathedral eclipse from total blackout to rich dramatic dusk
          applyFatalityEclipse(0.94 - easeInOutCubic(u) * 0.48);
          fatalityFx.update(dt, 'shatter', u, elapsedTotal);

          // Executioner holds victorious follow-through briefly, then glides cleanly back to mating square
          if (execPiece && execStartPos) {
            if (u < 0.34) {
              const settleU = u / 0.34;
              execPiece.mesh.position.y = BOARD_SURFACE_Y;
              execPiece.mesh.quaternion.copy(execFaceQuat);
              _qTmp.setFromAxisAngle(_xAxis, 0.38 * (1 - settleU));
              execPiece.mesh.quaternion.multiply(_qTmp);
            } else {
              const retU = easeInOutCubic((u - 0.34) / 0.66);
              if (u >= 0.34 && u < 0.40) {
                playPieceClip(execPiece, 'Idle', true, 0.16);
              }
              execPiece.mesh.position.lerpVectors(execStrikePos, execStartPos, retU);
              execPiece.mesh.position.y = BOARD_SURFACE_Y + Math.sin(retU * Math.PI) * 0.06;
              execPiece.mesh.quaternion.slerpQuaternions(execFaceQuat, execStartQuat, retU);
            }
          }

          if (!userFlying) {
            const eCam = easeInOutCubic(u);
            camera.position.lerpVectors(camImpactPos, camFinalePos, eCam);
            orbitControls.target.lerpVectors(camFocusCleave, camFocusFinale, eCam);
          }
        } else {
          // ACT V: "FATALITY · JAQUE MATE" PROCLAMATION & HEROIC VICTORY DRIFT
          const u = Math.min(1, (elapsed - T_SHATTER_END) / (T_TOTAL - T_SHATTER_END));
          checkmateState.phase = 'fatality_proclaim';

          if (!fatalityProclaimed) {
            fatalityProclaimed = true;
            fatalityFx.audio.playFatalityGong();
            setFatalityCallout('fatality');
            if (execPiece && execStartPos) {
              execPiece.mesh.position.copy(execStartPos);
              execPiece.mesh.quaternion.copy(execStartQuat);
            }
          }

          applyFatalityEclipse(0.46 - u * 0.14);
          fatalityFx.update(dt, 'fatality_proclaim', u, elapsedTotal);

          if (!userFlying) {
            // Subtle heroic victory drift around the scorched crater & fallen Golden Crown
            const orbitAng = u * 0.22 * sideSign;
            const dx = camFinalePos.x - camFocusFinale.x;
            const dz = camFinalePos.z - camFocusFinale.z;
            const cosA = Math.cos(orbitAng);
            const sinA = Math.sin(orbitAng);
            camera.position.set(
              camFocusFinale.x + dx * cosA - dz * sinA,
              camFinalePos.y + u * 0.08,
              camFocusFinale.z + dx * sinA + dz * cosA
            );
            orbitControls.target.copy(camFocusFinale);
          }
        }

        if (!userFlying) {
          enforceCathedralBoundsAndSolidColumns(_camPrev, camera.position, orbitControls.target);
          camera.lookAt(orbitControls.target);
        }

        if (elapsed >= T_TOTAL) {
          checkmateState.phase = 'fallen';
          setFatalityCallout('none');
          document.body.classList.remove('fatality-active', 'fatality-impact-flash');
          applyFatalityEclipse(0.26);
          if (!bannerShown) {
            bannerShown = true;
            showCheckmateBanner(actualWinner, defeatedColor);
          }
          return true;
        }
        return false;
      }

      activeMoveTweens.push(stepFatality);
      return true;
    }

    // =========================================================================
    // UI & Turn Status Updates
    // =========================================================================
    function updateTurnUI() {
      const t = getTranslations();
      const turnDot = document.getElementById('turn-dot');
      const turnText = document.getElementById('turn-text');
      const modeBadge = document.getElementById('mode-badge');
      const btnAiMove = document.getElementById('btn-ai-move');
      const btnSideToggle = document.getElementById('btn-side-toggle');
      const capturedTray = document.getElementById('captured-tray');

      if (turnDot) {
        turnDot.className = 'turn-dot' + (currentTurn === 'b' ? ' black' : '');
      }

      const legalMoves = getAllLegalMoves(currentTurn);
      const inCheck = isKingInCheck(currentTurn, boardState);

      if (legalMoves.length === 0) {
        gameOver = true;
        cancelActiveAISearch();
        if (inCheck) {
          const winnerColor = currentTurn === 'w' ? 'b' : 'w';
          const outcome = winnerColor === (playerColor === 'b' ? 'b' : 'w') ? 'win' : 'loss';
          finalizeMatchPerformance(outcome, winnerColor);
          if (turnText) turnText.textContent = t.checkmateTurn(winnerColor);
          if (!checkmateState.active) {
            triggerCheckmateSequence(currentTurn, winnerColor);
          }
        } else {
          finalizeMatchPerformance('stalemate', null);
          if (turnText) turnText.textContent = t.stalemateTurn;
          if (!checkmateState.bannerVisible) {
            showEndgameBanner('stalemate', null, null);
          }
        }
      } else if (moveHistory.length > 0 && hasInsufficientMaterial(boardState)) {
        gameOver = true;
        cancelActiveAISearch();
        finalizeMatchPerformance('draw', null);
        if (turnText) turnText.textContent = t.drawTurn;
        if (!checkmateState.bannerVisible) {
          showEndgameBanner('draw', null, null);
        }
      } else {
        const turnLabel = currentTurn === 'w' ? t.turnWhite : t.turnBlack;
        const aiColor = playerColor === 'w' ? 'b' : 'w';
        const isAiTurn = !scriptedGameActive && gameMode === 'single' && currentTurn === aiColor;
        if (turnText) {
          if (gameMode === 'multi') {
            if (onlineSession.roomStatus === 'waiting') {
              turnText.textContent = t.online.statusWaitingTurn;
            } else if (onlineSession.connectionState === 'reconnecting') {
              turnText.textContent = t.online.statusReconnecting;
            } else if (onlineSession.roomStatus === 'playing' && !onlineSession.opponentConnected) {
              turnText.textContent = t.online.statusOpponentDisconnected;
            } else if (inCheck) {
              turnText.textContent = `${turnLabel} ${t.checkSuffix}`;
            } else {
              const turnTag =
                currentTurn === playerColor ? t.online.statusYourTurn : t.online.statusOpponentTurn;
              turnText.textContent = `${turnLabel} · ${turnTag}`;
            }
          } else if (inCheck) {
            turnText.textContent = `${turnLabel} ${t.checkSuffix}`;
          } else if (isAIThinking) {
            turnText.textContent = `${turnLabel} ${t.aiThinkingSuffix}`;
          } else if (isAiTurn) {
            turnText.textContent = `${turnLabel} ${t.aiSuffix}`;
          } else {
            turnText.textContent = turnLabel;
          }
        }
      }

      if (modeBadge) {
        if (gameMode === 'multi' && roomCode) {
          modeBadge.textContent = t.online.modeBadgeOnline(roomCode, playerColor === 'b' ? 'b' : 'w');
        } else {
          modeBadge.textContent = t.playingAs(playerColor === 'b' ? 'b' : 'w');
        }
      }
      if (btnAiMove) {
        btnAiMove.style.display = gameMode === 'multi' ? 'none' : 'inline-flex';
      }
      if (btnSideToggle) {
        btnSideToggle.style.display = gameMode === 'multi' ? 'none' : 'inline-flex';
        btnSideToggle.textContent = t.playAs(playerColor === 'w' ? 'b' : 'w');
      }

      const statusPill = document.getElementById('status-pill');
      if (statusPill) {
        statusPill.classList.toggle('in-check', !gameOver && inCheck);
      }

      if (capturedTray) {
        if (capturedByWhite > 0 || capturedByBlack > 0) {
          capturedTray.textContent = t.capturedSummary(capturedByWhite, capturedByBlack);
        } else {
          capturedTray.textContent = '';
        }
      }
      syncKingCheckAlert();
      updateCheckAssistIndicators(Boolean(selectedSquare));
      emitHudStateSync();
      if (typeof updateScriptBarUI === 'function') updateScriptBarUI();
    }

    // Live-sync all engine-controlled HUD strings whenever the user switches language (ES / CA / EN)
    subscribeLanguage(() => {
      updateTurnUI();
      const btnHide = document.getElementById('btn-hide-ui');
      if (btnHide) {
        const t = getTranslations();
        const isHidden = document.body.classList.contains('cinematic-ui-hidden');
        btnHide.textContent = isHidden ? t.showUI : t.hideUI;
      }
      if (fatalityCalloutMode !== 'none') {
        setFatalityCallout(fatalityCalloutMode);
      }
      if (checkmateState.bannerVisible) {
        showEndgameBanner(
          checkmateState.endgameKind || 'checkmate',
          checkmateState.winnerColor,
          checkmateState.defeatedColor
        );
      }
    });

    // =========================================================================
    // Raycasting & Board Interaction
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const raycastTargets = [];
    let pointerDownPos = { x: 0, y: 0 };

    renderer.domElement.addEventListener('pointerdown', (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    renderer.domElement.addEventListener('pointerup', (e) => {
      if (
        document.getElementById('manual-modal') ||
        document.getElementById('online-room-modal') ||
        document.getElementById('visual-theme-modal')
      ) return;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 6) return;
      if (isAnimatingMove || isReplayingCapture || gameOver) return;

      // Enforce strict turn & active-room ownership in Multiplayer (camera & history remain completely free)
      if (gameMode === 'multi') {
        if (
          onlineSession.roomStatus !== 'playing' ||
          onlineSession.connectionState !== 'connected' ||
          currentTurn !== playerColor
        ) {
          return;
        }
      }
      if (!scriptedGameActive && gameMode === 'single' && currentTurn !== playerColor && (aiTimer !== null || isAIThinking)) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);

      raycastTargets.length = 0;
      for (let r = 0; r < 8; r++) {
        const row = boardState[r];
        for (let c = 0; c < 8; c++) {
          if (row[c] && row[c].mesh) {
            raycastTargets.push(row[c].mesh);
          }
        }
      }
      for (let i = 0; i < boardSquareMeshes.length; i++) {
        raycastTargets.push(boardSquareMeshes[i]);
      }

      const hits = raycaster.intersectObjects(raycastTargets, true);
      if (hits.length === 0) {
        if (preMoveHighlightTask) preMoveHighlightTask = null;
        clearSquareHighlights();
        selectedSquare = null;
        validMoves = [];
        return;
      }

      let clickedR = -1;
      let clickedC = -1;
      let obj = hits[0].object;
      while (obj) {
        if (obj.userData && obj.userData.piece) {
          clickedR = obj.userData.piece.r;
          clickedC = obj.userData.piece.c;
          break;
        }
        if (obj.userData && obj.userData.isSquare) {
          clickedR = obj.userData.r;
          clickedC = obj.userData.c;
          break;
        }
        obj = obj.parent;
      }

      if (clickedR === -1) return;

      // Cancel any pending scripted pre-move highlight timer when the user manually interacts with the board
      if (preMoveHighlightTask) {
        preMoveHighlightTask = null;
      }

      if (selectedSquare) {
        const move = validMoves.find(
          (m) =>
            (m.r === clickedR && m.c === clickedC) ||
            (m.castle && m.r === clickedR && m.rookFromC === clickedC)
        );
        if (move) {
          executeChessMove(selectedSquare.r, selectedSquare.c, move.r, move.c);
          return;
        }
      }

      const clickedPiece = boardState[clickedR][clickedC];
      if (clickedPiece && clickedPiece.color === currentTurn) {
        selectedSquare = { r: clickedR, c: clickedC };
        validMoves = getLegalMovesForPiece(clickedR, clickedC);
        showSquareHighlights(clickedR, clickedC, validMoves);
      } else {
        clearSquareHighlights();
        selectedSquare = null;
        validMoves = [];
      }
    });

    // =========================================================================
    // Online 1v1 Private Rooms Synchronization (Centralized Transport Adapter)
    // =========================================================================
    function clearOnlineSyncTimers() {
      if (remoteMoveQueueTimer) {
        clearTimeout(remoteMoveQueueTimer);
        remoteMoveQueueTimer = null;
      }
      if (onlineResultBannerTimer) {
        clearTimeout(onlineResultBannerTimer);
        onlineResultBannerTimer = null;
      }
    }

    function stopMultiplayerSync() {
      clearOnlineSyncTimers();
      mpService.leaveRoom();
      roomCode = null;
      appliedMoveSeq = 0;
      appliedResetCount = 0;
      lastOrientedRoomKey = '';
      onlineSession = mpService.getState();
    }

    /**
     * Fast-applies a validated sequence of moves directly onto boardState without
     * 3D animation (used when reconnecting mid-match or reconciling state).
     */
    function applyMoveInstantlyForSync(mv) {
      const piece = boardState[mv.fromR]?.[mv.fromC];
      if (!piece || piece.color !== currentTurn) return false;
      const legal = getLegalMovesForPiece(mv.fromR, mv.fromC);
      const matched = legal.find((m) => m.r === mv.toR && m.c === mv.toC);
      if (!matched) return false;

      const preMoveSnapshot = captureBoardSnapshot();
      const target = boardState[mv.toR][mv.toC];
      const isCastling = piece.type === 'king' && mv.fromR === mv.toR && Math.abs(mv.toC - mv.fromC) === 2;

      if (target) {
        if (piece.color === 'w') capturedByWhite += 1;
        else capturedByBlack += 1;
        disposePieceMixer(target);
        if (target.mesh) scene.remove(target.mesh);
      }

      boardState[mv.fromR][mv.fromC] = null;
      boardState[mv.toR][mv.toC] = piece;
      piece.r = mv.toR;
      piece.c = mv.toC;
      piece.hasMoved = true;

      if (piece.mesh) {
        piece.mesh.position.copy(boardToWorld(mv.toR, mv.toC));
        piece.mesh.rotation.y = piece.color === 'w' ? Math.PI : 0;
      }

      const promoted = piece.type === 'pawn' && (mv.toR === 0 || mv.toR === 7);
      if (promoted) {
        disposePieceMixer(piece);
        if (piece.mesh) scene.remove(piece.mesh);
        const q = instantiatePiece('queen', piece.color, mv.toR, mv.toC);
        q.hasMoved = true;
        boardState[mv.toR][mv.toC] = q;
      }

      if (isCastling) {
        const rookFromC = mv.toC > mv.fromC ? 7 : 0;
        const rookToC = mv.toC > mv.fromC ? 5 : 3;
        const rook = boardState[mv.fromR][rookFromC];
        if (rook) {
          boardState[mv.fromR][rookFromC] = null;
          boardState[mv.fromR][rookToC] = rook;
          rook.r = mv.fromR;
          rook.c = rookToC;
          rook.hasMoved = true;
          if (rook.mesh) {
            rook.mesh.position.copy(boardToWorld(mv.fromR, rookToC));
            rook.mesh.rotation.y = rook.color === 'w' ? Math.PI : 0;
          }
        }
      }

      currentTurn = currentTurn === 'w' ? 'b' : 'w';
      const gaveCheck = isKingInCheck(currentTurn, boardState);
      const gaveMate = gaveCheck && getAllLegalMoves(currentTurn).length === 0;

      moveHistory.push({
        snapshot: preMoveSnapshot,
        move: {
          color: piece.color,
          pieceType: piece.type,
          fromR: mv.fromR,
          fromC: mv.fromC,
          toR: mv.toR,
          toC: mv.toC,
          fromAlg: squareToAlg(mv.fromR, mv.fromC),
          toAlg: squareToAlg(mv.toR, mv.toC),
          capture: Boolean(target),
          capturedType: target ? target.type : null,
          castling: isCastling ? (mv.toC > mv.fromC ? 'kingside' : 'queenside') : null,
          promoted,
          isCheck: gaveCheck,
          isCheckmate: gaveMate,
          promotion: mv.promotion || 'queen'
        }
      });

      return true;
    }

    function reconcileBoardFromAuthoritativeMoves(moves) {
      clearOnlineSyncTimers();
      resetChessBoard(false, false);
      appliedMoveSeq = 0;
      for (let i = 0; i < moves.length; i++) {
        if (!applyMoveInstantlyForSync(moves[i])) break;
        appliedMoveSeq = moves[i].seq || i + 1;
      }
      renderer.shadowMap.needsUpdate = true;
      updateTurnUI();
    }

    function drainRemoteMoves(moves, result) {
      if (gameMode !== 'multi' || !roomCode) return;
      if (isAnimatingMove || isReplayingCapture) {
        clearOnlineSyncTimers();
        remoteMoveQueueTimer = setTimeout(() => {
          remoteMoveQueueTimer = null;
          const latest = mpService.getState();
          if (latest.active && latest.room) {
            drainRemoteMoves(latest.room.moves || [], latest.room.result || null);
          }
        }, 120);
        return;
      }

      // If client is behind by multiple moves (reconnect / late join), snap prior moves and animate the latest
      if (moves.length - appliedMoveSeq > 1) {
        const snapEnd = moves.length - 1;
        for (let i = appliedMoveSeq; i < snapEnd; i++) {
          applyMoveInstantlyForSync(moves[i]);
          appliedMoveSeq = moves[i].seq || i + 1;
        }
        renderer.shadowMap.needsUpdate = true;
        updateTurnUI();
      }

      if (appliedMoveSeq < moves.length) {
        const nextMove = moves[appliedMoveSeq];
        const pieceAtFrom = boardState[nextMove.fromR]?.[nextMove.fromC];
        const legal = pieceAtFrom ? getLegalMovesForPiece(nextMove.fromR, nextMove.fromC) : [];
        const isLegalLocally =
          pieceAtFrom &&
          pieceAtFrom.color === currentTurn &&
          legal.some((m) => m.r === nextMove.toR && m.c === nextMove.toC);

        if (isLegalLocally) {
          appliedMoveSeq = nextMove.seq || appliedMoveSeq + 1;
          executeChessMove(
            nextMove.fromR,
            nextMove.fromC,
            nextMove.toR,
            nextMove.toC,
            { fromRemote: true, promotion: nextMove.promotion || 'queen' }
          );
        } else {
          // Reconcile board cleanly if optimistic state diverged
          reconcileBoardFromAuthoritativeMoves(moves);
        }
      }

      if (result) {
        applyAuthoritativeOnlineResult(result);
      }
    }

    function applyAuthoritativeOnlineResult(result) {
      if (!result || gameMode !== 'multi') return;
      if (isAnimatingMove || isReplayingCapture) {
        if (onlineResultBannerTimer) clearTimeout(onlineResultBannerTimer);
        onlineResultBannerTimer = setTimeout(() => {
          onlineResultBannerTimer = null;
          applyAuthoritativeOnlineResult(result);
        }, 160);
        return;
      }

      if (result.reason === 'resignation' || result.reason === 'abandonment') {
        if (!gameOver || !checkmateState.bannerVisible) {
          gameOver = true;
          cancelActiveAISearch();
          clearSquareHighlights();
          hideCheckAssist();
          resetKingCheckAlert(true);
          selectedSquare = null;
          validMoves = [];
          const pColor = playerColor === 'b' ? 'b' : 'w';
          const outcome = result.winnerColor === pColor ? 'win' : 'loss';
          finalizeMatchPerformance(outcome, result.winnerColor);
          showEndgameBanner(result.reason, result.winnerColor, result.defeatedColor);
        }
      } else if (result.reason === 'checkmate' && !checkmateState.active && !checkmateState.bannerVisible) {
        gameOver = true;
        const pColor = playerColor === 'b' ? 'b' : 'w';
        const outcome = result.winnerColor === pColor ? 'win' : 'loss';
        finalizeMatchPerformance(outcome, result.winnerColor);
        triggerCheckmateSequence(result.defeatedColor || currentTurn, result.winnerColor);
      } else if ((result.reason === 'stalemate' || result.reason === 'draw') && !checkmateState.bannerVisible) {
        gameOver = true;
        finalizeMatchPerformance(result.reason, null);
        showEndgameBanner(result.reason, null, null);
      }
    }

    function handleOnlineSessionUpdate(nextSession) {
      onlineSession = nextSession;

      if (!nextSession.active || !nextSession.room || !nextSession.localColor) {
        if (gameMode === 'multi') {
          clearOnlineSyncTimers();
          gameMode = 'single';
          roomCode = null;
          appliedMoveSeq = 0;
          appliedResetCount = 0;
          lastOrientedRoomKey = '';
          updateTurnUI();
        } else {
          emitHudStateSync();
        }
        return;
      }

      const room = nextSession.room;
      const roomChanged = roomCode !== room.code;
      const resetAdvanced = room.resetCount > appliedResetCount;
      const sessionKey = `${room.code}:${nextSession.localColor}`;

      scriptedGameActive = false;
      gameMode = 'multi';
      roomCode = room.code;
      playerColor = nextSession.localColor;
      cancelActiveAISearch();

      if (roomChanged || resetAdvanced) {
        clearOnlineSyncTimers();
        appliedResetCount = room.resetCount || 0;
        appliedMoveSeq = 0;
        const shouldOrient = lastOrientedRoomKey !== sessionKey;
        lastOrientedRoomKey = sessionKey;
        resetChessBoard(shouldOrient, false);
        try {
          window.history.replaceState({}, '', `?room=${encodeURIComponent(room.code)}`);
        } catch (e) {}
      }

      const moves = Array.isArray(room.moves) ? room.moves : [];
      if (moves.length < appliedMoveSeq) {
        reconcileBoardFromAuthoritativeMoves(moves);
      } else if (moves.length > appliedMoveSeq) {
        drainRemoteMoves(moves, room.result || null);
      } else if (room.result) {
        applyAuthoritativeOnlineResult(room.result);
      }

      updateTurnUI();
    }

    mpService.subscribe(handleOnlineSessionUpdate);

    async function createOnlineRoom(preferredSide = 'auto') {
      cancelActiveAISearch();
      return mpService.createRoom(preferredSide);
    }

    async function joinOnlineRoom(codeInput) {
      cancelActiveAISearch();
      return mpService.joinRoom(String(codeInput || ''));
    }

    function leaveOnlineRoom() {
      stopMultiplayerSync();
      scriptedGameActive = false;
      gameMode = 'single';
      playerColor = 'w';
      try {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      } catch (e) {}
      resetChessBoard(true, false);
    }

    function resignOnlineMatch() {
      if (gameMode !== 'multi' || !roomCode) return false;
      return mpService.resign();
    }

    function requestOnlineRematch() {
      if (gameMode !== 'multi' || !roomCode) return false;
      return mpService.requestRematch();
    }

    // =========================================================================
    // Camera Presets & HUD Controls
    // =========================================================================
    const camButtons = [
      'btn-cam-player',
      'btn-cam-top',
      'btn-cam-side',
      'btn-cam-wide'
    ];

    function setActiveCamButton(activeId) {
      for (const id of camButtons) {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('active', id === activeId);
      }
    }

    let playerCamSide = 'w';     // toggles 'w' (White) <-> 'b' (Black) on repeat click of Player Cam
    let overheadCamSide = 'w';   // toggles 'w' (White) <-> 'b' (Black) on repeat click of Overhead
    let sideCamSide = 'east';    // toggles 'east' (+X) <-> 'west' (-X) on repeat click of Side
    let cathedralWideSide = 'north'; // toggles 'north' (Rose Window) <-> 'south' (Narthex Triptych) on repeat click of Cathedral

    function setCameraPose(posArr, targetArr) {
      activeCamTransition = null;
      if (Array.isArray(posArr) && posArr.length === 3) {
        camera.position.set(posArr[0], posArr[1], posArr[2]);
      }
      if (Array.isArray(targetArr) && targetArr.length === 3) {
        orbitControls.target.set(targetArr[0], targetArr[1], targetArr[2]);
      }
      enforceCathedralBoundsAndSolidColumns(null, camera.position, orbitControls.target);
      flushOrbitControlsDamping();
    }

    function setCameraPreset(preset) {
      if (preset === 'player') {
        const wasPlayerActive = document.getElementById('btn-cam-player')?.classList.contains('active');
        if (wasPlayerActive) {
          playerCamSide = playerCamSide === 'w' ? 'b' : 'w';
        } else {
          playerCamSide = playerColor === 'b' ? 'b' : 'w';
        }
        setActiveCamButton('btn-cam-player');
        setCameraForSide(playerCamSide, false);
      } else if (preset === 'top') {
        const wasTopActive = document.getElementById('btn-cam-top')?.classList.contains('active');
        if (wasTopActive) {
          overheadCamSide = overheadCamSide === 'w' ? 'b' : 'w';
        } else {
          overheadCamSide = playerColor === 'b' ? 'b' : 'w';
        }
        setActiveCamButton('btn-cam-top');
        const zSign = overheadCamSide === 'b' ? -1 : 1;
        smoothCameraTo(new THREE.Vector3(0, 6.85, zSign * 3.65), new THREE.Vector3(0, 0.78, 0), 0.75);
      } else if (preset === 'side') {
        const wasSideActive = document.getElementById('btn-cam-side')?.classList.contains('active');
        if (wasSideActive) {
          sideCamSide = sideCamSide === 'east' ? 'west' : 'east';
        } else {
          sideCamSide = 'east';
        }
        setActiveCamButton('btn-cam-side');
        const xSign = sideCamSide === 'west' ? -1 : 1;
        smoothCameraTo(new THREE.Vector3(xSign * 2.85, 1.85, 0), new THREE.Vector3(0, 0.84, 0), 0.75);
      } else if (preset === 'wide') {
        const wasWideActive = document.getElementById('btn-cam-wide')?.classList.contains('active');
        if (wasWideActive) {
          cathedralWideSide = cathedralWideSide === 'north' ? 'south' : 'north';
        } else {
          cathedralWideSide = playerColor === 'b' ? 'south' : 'north';
        }
        setActiveCamButton('btn-cam-wide');
        if (cathedralWideSide === 'south') {
          // Black's wide Cathedral perspective looking South toward the Narthex Triptych (chessboard centered in frame)
          smoothCameraTo(new THREE.Vector3(0, 2.55, -6.65), new THREE.Vector3(0, 1.95, 2.50), 0.85);
        } else {
          // White's wide Cathedral perspective looking North toward the Rose Window (chessboard centered in frame)
          smoothCameraTo(new THREE.Vector3(0, 2.55, 6.65), new THREE.Vector3(0, 1.95, -2.50), 0.85);
        }
      } else if (preset === 'white_backdrop') {
        smoothCameraTo(new THREE.Vector3(0, 2.35, -3.10), new THREE.Vector3(0, 2.20, 8.50), 0.85);
      } else if (preset === 'vaults') {
        smoothCameraTo(new THREE.Vector3(-1.60, 2.65, 3.20), new THREE.Vector3(2.20, 7.60, -9.50), 0.85);
      } else if (preset === 'side_windows') {
        smoothCameraTo(new THREE.Vector3(-1.40, 2.30, 0.60), new THREE.Vector3(5.20, 4.10, -5.80), 0.85);
      } else if (preset === 'back_windows') {
        smoothCameraTo(new THREE.Vector3(0, 3.40, -7.80), new THREE.Vector3(0, 4.60, -18.10), 0.85);
      } else if (preset === 'rear_windows') {
        smoothCameraTo(new THREE.Vector3(0, 3.40, 7.80), new THREE.Vector3(0, 4.60, 18.10), 0.85);
      }
    }

    document.getElementById('btn-cam-player')?.addEventListener('click', () => setCameraPreset('player'));
    document.getElementById('btn-cam-top')?.addEventListener('click', () => setCameraPreset('top'));
    document.getElementById('btn-cam-side')?.addEventListener('click', () => setCameraPreset('side'));
    document.getElementById('btn-cam-wide')?.addEventListener('click', () => setCameraPreset('wide'));
    document.getElementById('btn-hide-ui')?.addEventListener('click', () => toggleUI());

    document.getElementById('btn-ai-move')?.addEventListener('click', () => {
      if (gameMode !== 'single') return;
      triggerAIMoveNow();
    });

    document.getElementById('btn-side-toggle')?.addEventListener('click', () => {
      if (gameMode !== 'single') return;
      playerColor = playerColor === 'w' ? 'b' : 'w';
      resetChessBoard(true, scriptedGameActive);
    });

    document.getElementById('btn-reset')?.addEventListener('click', () => {
      if (gameMode === 'multi' && roomCode) {
        requestOnlineRematch();
      } else {
        resetChessBoard(true, false);
      }
    });

    document.getElementById('btn-checkmate-replay')?.addEventListener('click', () => {
      if (isAnimatingMove || isReplayingCapture) return;
      const defCol = checkmateState.defeatedColor || currentTurn;
      const winCol = checkmateState.winnerColor || (defCol === 'w' ? 'b' : 'w');
      triggerCheckmateSequence(defCol, winCol);
    });
    document.getElementById('btn-checkmate-newgame')?.addEventListener('click', () => {
      if (gameMode === 'multi' && roomCode) {
        requestOnlineRematch();
      } else {
        resetChessBoard(true, false);
      }
    });
    document.getElementById('btn-checkmate-dismiss')?.addEventListener('click', () => {
      const overlay = document.getElementById('checkmate-overlay');
      if (overlay) overlay.classList.remove('visible');
      document.body.classList.remove('checkmate-banner-open');
      checkmateState.bannerVisible = false;
    });

    function replayLastCapture() {
      if (!lastCaptureReplayData || isAnimatingMove || isReplayingCapture || activeMoveTweens.length > 0) {
        return false;
      }
      cancelActiveAISearch();
      resetKingCheckAlert(true);
      const captureRecord = lastCaptureReplayData;
      replayRestoreBundle = {
        snapshot: captureBoardSnapshot(),
        moveHistory: moveHistory.slice(),
        lastCaptureReplayData: captureRecord,
        lastMatchPerformance,
        endgameKind: checkmateState.endgameKind || 'checkmate',
        checkmateWasActive: checkmateState.active,
        checkmateBannerWasVisible: checkmateState.bannerVisible,
        checkmateWinner: checkmateState.winnerColor,
        checkmateDefeated: checkmateState.defeatedColor
      };
      isReplayingCapture = true;
      emitHudStateSync();

      restoreBoardSnapshot(captureRecord.snapshotBefore);
      const started = executeChessMove(
        captureRecord.fromR,
        captureRecord.fromC,
        captureRecord.toR,
        captureRecord.toC,
        { isReplay: true, fromRemote: true }
      );
      if (!started) {
        const bundle = replayRestoreBundle;
        replayRestoreBundle = null;
        isReplayingCapture = false;
        if (bundle) {
          moveHistory = bundle.moveHistory;
          lastCaptureReplayData = bundle.lastCaptureReplayData;
          restoreBoardSnapshot(bundle.snapshot);
        }
        emitHudStateSync();
        return false;
      }
      return true;
    }

    // =========================================================================
    // Programmatic API for Automated Verification & Camera Inspection
    // =========================================================================
    window.stephenChess = {
      setCameraPreset,
      setCameraPose,
      setCameraLook: setCameraPose,
      setCameraKeySpeedPercent,
      setCameraRotSpeedPercent,
      setWallStoneLook,
      nextWallStoneLook,
      prevWallStoneLook,
      setFloorStoneLook,
      nextFloorStoneLook,
      prevFloorStoneLook,
      WALL_STONE_LOOKS,
      FLOOR_STONE_LOOKS,
      holdCameraKey: (code, down = true) => {
        if (down) heldCameraKeys.add(code);
        else heldCameraKeys.delete(code);
      },
      executeChessMove,
      replayLastCapture,
      getHudState: getHudSyncPayload,
      setAIDifficulty,
      getAIDifficulty: () => aiDifficulty,
      setVisualTheme: (themeId) => applyVisualTheme(themeId, { persist: true }),
      getVisualTheme: () => activeVisualTheme,
      setBoardDesign: (boardDesignId) => applyBoardDesign(boardDesignId, { persist: true }),
      getBoardDesign: () => activeBoardDesign,
      getMatchHistory: loadMatchHistory,
      clearMatchHistory,
      triggerAIMoveNow,
      resetChessBoard,
      createOnlineRoom,
      joinOnlineRoom,
      leaveOnlineRoom,
      resignOnlineMatch,
      requestOnlineRematch,
      getOnlineState: () => mpService.getState(),
      toggleUI,
      loadNotation: (pgn, opts) => loadNotationScript(pgn, opts),
      stepScriptForward,
      stepScriptBackward,
      triggerCheckmateSequence,
      testColumnCollisionSlide: (startArr, endArr, steps = 20) => {
        activeCamTransition = null;
        camera.position.set(startArr[0], startArr[1], startArr[2]);
        const path = [];
        for (let i = 1; i <= steps; i++) {
          const u = i / steps;
          const prev = camera.position.clone();
          camera.position.set(
            startArr[0] + (endArr[0] - startArr[0]) * u,
            startArr[1] + (endArr[1] - startArr[1]) * u,
            startArr[2] + (endArr[2] - startArr[2]) * u
          );
          enforceCathedralBoundsAndSolidColumns(prev, camera.position, orbitControls.target);
          path.push(camera.position.toArray().map((v) => Number(v.toFixed(3))));
        }
        renderer.render(scene, camera);
        return path;
      },
      setSinglePlayerSide: (color) => {
        stopMultiplayerSync();
        scriptedGameActive = false;
        gameMode = 'single';
        playerColor = color === 'b' ? 'b' : 'w';
        resetChessBoard(true);
      },
      setupCustomScenario: (pieces, turn = 'w') => {
        stopMultiplayerSync();
        cancelActiveAISearch();
        resetKingCheckAlert(true);
        activeMoveTweens.length = 0;
        isAnimatingMove = false;
        isReplayingCapture = false;
        replayRestoreBundle = null;
        lastCaptureReplayData = null;
        moveHistory = [];
        playerAccuracySamples = [];
        lastMatchPerformance = null;
        gameOver = false;
        scriptedGameActive = false;
        scriptDeviated = false;
        preMoveHighlightTask = null;
        for (const d of shatterDebris) {
          if (d.mesh) scene.remove(d.mesh);
        }
        shatterDebris.length = 0;
        impactFlashLight.intensity = 0;
        clearCheckmateSequence();
        clearSquareHighlights();
        hideCheckAssist();
        clearAllPieces();
        for (const p of pieces) {
          const inst = instantiatePiece(p.type, p.color, p.r, p.c);
          inst.hasMoved = Boolean(p.hasMoved);
          boardState[p.r][p.c] = inst;
        }
        currentTurn = turn;
        updateTurnUI();
        renderer.render(scene, camera);
      },
      triggerDemoCapture: () => {
        // Set up an immediate pawn capture (e4 x d5) and execute it
        resetChessBoard(true);
        // Move White e2->e4 and Black d7->d5 immediately on boardState, then animate White e4xd5
        const wp = boardState[6][4];
        boardState[6][4] = null;
        boardState[4][4] = wp;
        wp.r = 4; wp.c = 4;
        wp.mesh.position.copy(boardToWorld(4, 4));

        const bp = boardState[1][3];
        boardState[1][3] = null;
        boardState[3][3] = bp;
        bp.r = 3; bp.c = 3;
        bp.mesh.position.copy(boardToWorld(3, 3));

        currentTurn = 'w';
        return executeChessMove(4, 4, 3, 3);
      },
      getState: () => ({
        gameMode,
        scriptedGameActive,
        scriptDeviated,
        scriptMovesCount: scriptMoves.length,
        scriptCursor,
        moveHistoryCount: moveHistory.length,
        preMoveHighlightActive: Boolean(preMoveHighlightTask),
        selectedSquare,
        validMovesCount: validMoves.length,
        highlightMeshCount: squareHighlightsGroup.children.length,
        uiHidden: document.body.classList.contains('cinematic-ui-hidden'),
        playerColor,
        currentTurn,
        roomCode,
        isAnimatingMove,
        gameOver,
        aiDifficulty,
        isAIThinking,
        kingCheckAlertActive: kingCheckAlert.active,
        checkmateState: { ...checkmateState },
        capturedByWhite,
        capturedByBlack,
        cameraPos: camera.position.toArray(),
        cameraTarget: orbitControls.target.toArray(),
        playerCamSide,
        overheadCamSide,
        sideCamSide,
        cathedralWideSide,
        cameraKeySpeedPct,
        cameraRotSpeedPct,
        wallStoneLookIndex: currentWallStoneLookIdx,
        wallStoneLookName: WALL_STONE_LOOKS[currentWallStoneLookIdx]?.name || '',
        floorStoneLookIndex: currentFloorStoneLookIdx,
        floorStoneLookName: FLOOR_STONE_LOOKS[currentFloorStoneLookIdx]?.name || '',
        floorMaterialRoughness: cathedralFloorMats[0]?.roughness ?? null,
        floorMaterialMetalness: cathedralFloorMats[0]?.metalness ?? null,
        keyMoveVelocity: keyMoveVelocity.toArray().map((v) => Number(v.toFixed(4))),
        keyRotVelocity: {
          yaw: Number(keyRotVelocity.yaw.toFixed(4)),
          pitch: Number(keyRotVelocity.pitch.toFixed(4))
        },
        cathedralBounds: CATHEDRAL_BOUNDS,
        solidColumnsCount: CATHEDRAL_SOLID_PILLARS.filter((p) => p.isColumn).length,
        brazierPillars: CATHEDRAL_SOLID_PILLARS.filter((p) => !p.isColumn),
        telemetry: cameraTelemetry
      }),
      captureScreenshot: async (filename) => {
        renderer.render(scene, camera);
        const outCanvas = document.createElement('canvas');
        outCanvas.width = renderer.domElement.width;
        outCanvas.height = renderer.domElement.height;
        const ctx = outCanvas.getContext('2d');
        ctx.drawImage(renderer.domElement, 0, 0);

        const scale = outCanvas.width / window.innerWidth;

        // Draw Gothic Cathedral Checkmate Banner if active
        if (checkmateState.bannerVisible) {
          ctx.save();
          ctx.scale(scale, scale);
          const bw = 560;
          const bh = 168;
          const bx = (window.innerWidth - bw) / 2;
          const by = 84;

          ctx.fillStyle = 'rgba(10, 12, 20, 0.94)';
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.88)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 6);
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(212, 175, 55, 0.38)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx + 6, by + 6, bw - 12, bh - 12, 4);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(212, 175, 55, 0.88)';
          ctx.font = '600 12px Georgia, serif';
          ctx.fillText('✦   SANCTUM JUDGMENT   ✦', window.innerWidth / 2, by + 28);

          ctx.fillStyle = '#f5d76e';
          ctx.font = '26px serif';
          const crownChar = checkmateState.winnerColor === 'b' ? '♚' : '♔';
          ctx.fillText(crownChar, window.innerWidth / 2, by + 56);

          ctx.fillStyle = '#f7e299';
          ctx.font = 'bold 40px Georgia, serif';
          ctx.fillText('C H E C K M A T E', window.innerWidth / 2, by + 102);

          ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
          ctx.beginPath();
          ctx.moveTo(bx + 90, by + 116);
          ctx.lineTo(bx + bw - 90, by + 116);
          ctx.stroke();

          const subTxt =
            document.getElementById('checkmate-subtitle')?.textContent ||
            'WHITE TRIUMPHS • THE BLACK KING HAS FALLEN';
          ctx.fillStyle = '#f0ece1';
          ctx.font = 'bold 14px Georgia, serif';
          ctx.fillText(subTxt.toUpperCase(), window.innerWidth / 2, by + 142);
          ctx.restore();
        }

        // Only draw HUD summary bar if UI is NOT hidden by cinematic mode
        if (!document.body.classList.contains('cinematic-ui-hidden')) {
          ctx.save();
          ctx.scale(scale, scale);
          ctx.fillStyle = 'rgba(12, 15, 22, 0.82)';
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(16, 16, 520, 42, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#d4af37';
          ctx.font = 'bold 13px Inter, sans-serif';
          ctx.fillText(getTranslations().brandTitle.toUpperCase(), 30, 42);

          const turnStr = document.getElementById('turn-text')?.textContent || '';
          const modeStr = document.getElementById('mode-badge')?.textContent || '';
          ctx.fillStyle = '#f0ece1';
          ctx.font = '600 13px Inter, sans-serif';
          ctx.fillText(`${turnStr}   |   ${modeStr}`, 155, 42);

          if (lobbyModal?.classList.contains('open')) {
            ctx.fillStyle = 'rgba(6, 8, 14, 0.72)';
            ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
            const cw = 440;
            const ch = 290;
            const cx = (window.innerWidth - cw) / 2;
            const cy = (window.innerHeight - ch) / 2;
            ctx.fillStyle = 'rgba(14, 17, 26, 0.96)';
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(cx, cy, cw, ch, 16);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#d4af37';
            ctx.font = 'bold 18px Inter, sans-serif';
            ctx.fillText('MULTIPLAYER LOBBY • ROOM CODE', cx + 28, cy + 42);

            ctx.fillStyle = '#9aa0a6';
            ctx.font = '13px Inter, sans-serif';
            ctx.fillText('Share this 4-character Room Code with Player 2:', cx + 28, cy + 82);

            ctx.fillStyle = '#f5d76e';
            ctx.font = 'bold 38px monospace';
            ctx.fillText(roomCode || '----', cx + 150, cy + 138);

            ctx.fillStyle = '#4ea8de';
            ctx.font = '600 14px Inter, sans-serif';
            ctx.fillText('Create Room  •  Join Room by Code  •  Live Move Sync', cx + 42, cy + 195);

            ctx.fillStyle = '#f0ece1';
            ctx.font = '13px Inter, sans-serif';
            ctx.fillText(`Host Assigned: ${playerColor === 'w' ? 'White' : 'Black'}  |  Status: Waiting for Opponent`, cx + 48, cy + 240);
          }
          ctx.restore();
        }

        const dataUrl = outCanvas.toDataURL('image/png');
        const res = await fetch('/api/upload-screenshot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: dataUrl, filename })
        });
        return res.json();
      }
    };

    window.stephenChess.stepBy = (seconds, steps = 24) => {
      const subDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepScene(subDt, false);
      }
      renderer.render(scene, camera);
    };

    // =========================================================================
    // Main Animation Loop (Zero-GC scratch vectors + visibility pause + software-GL pacing)
    // =========================================================================
    let elapsedTotal = 0;
    const _prevCamPos = new THREE.Vector3();
    const _camForward = new THREE.Vector3();
    const _camRight = new THREE.Vector3();
    const _camHorizDir = new THREE.Vector3();
    const _camDesiredMoveVel = new THREE.Vector3();
    const _camMoveDelta = new THREE.Vector3();
    const _beforeMovePos = new THREE.Vector3();
    const _actualMoveDelta = new THREE.Vector3();
    const _lookOffset = new THREE.Vector3();
    const _newOffset = new THREE.Vector3();

    function stepScene(dt, doRender = true) {
      elapsedTotal += dt;
      _prevCamPos.copy(camera.position);

      for (let i = 0; i < activeMixers.length; i++) {
        activeMixers[i].update(dt);
      }

      // Feature 3c: Advance pre-move piece selection & valid-squares highlight beat before executing scripted move
      if (preMoveHighlightTask && !isAnimatingMove) {
        preMoveHighlightTask.elapsedSim += dt;
        const wallElapsed = (performance.now() - preMoveHighlightTask.startWallMs) / 1000;
        if (
          preMoveHighlightTask.elapsedSim >= preMoveHighlightTask.duration ||
          wallElapsed >= preMoveHighlightTask.duration
        ) {
          const mv = preMoveHighlightTask.move;
          const fromScriptFlag = Boolean(preMoveHighlightTask.fromScript);
          preMoveHighlightTask = null;
          executeChessMove(mv.fromR, mv.fromC, mv.toR, mv.toC, { fromScript: fromScriptFlag });
        }
      }

      for (let i = activeMoveTweens.length - 1; i >= 0; i--) {
        const done = activeMoveTweens[i](dt);
        if (done) activeMoveTweens.splice(i, 1);
      }

      // Feature 4: Video-game style WASD + R/F camera translation AND Arrow-key camera rotation
      if (!isAnimatingMove) {
        const hasHeldOrVelocity =
          heldCameraKeys.size > 0 ||
          keyMoveVelocity.lengthSq() > 0 ||
          keyRotVelocity.yaw !== 0 ||
          keyRotVelocity.pitch !== 0;

        if (hasHeldOrVelocity) {
          const moveSpeedScale = cameraKeySpeedPct / 100;
          const rotSpeedScale = cameraRotSpeedPct / 100;
          const maxMoveSpeed = 3.2 * moveSpeedScale;
          const maxVertSpeed = 2.6 * moveSpeedScale;
          const maxRotSpeed = 1.2 * rotSpeedScale;

          _camForward.subVectors(orbitControls.target, camera.position);
          _camForward.y = 0;
          if (_camForward.lengthSq() < 1e-6) {
            camera.getWorldDirection(_camForward);
            _camForward.y = 0;
          }
          _camForward.normalize();
          _camRight.set(-_camForward.z, 0, _camForward.x).normalize();

          _camHorizDir.set(0, 0, 0);
          if (heldCameraKeys.has('KeyW')) _camHorizDir.add(_camForward);
          if (heldCameraKeys.has('KeyS')) _camHorizDir.sub(_camForward);
          if (heldCameraKeys.has('KeyD')) _camHorizDir.add(_camRight);
          if (heldCameraKeys.has('KeyA')) _camHorizDir.sub(_camRight);
          if (_camHorizDir.lengthSq() > 1e-6) _camHorizDir.normalize();

          _camDesiredMoveVel.copy(_camHorizDir).multiplyScalar(maxMoveSpeed);
          if (heldCameraKeys.has('KeyR')) _camDesiredMoveVel.y += maxVertSpeed;
          if (heldCameraKeys.has('KeyF')) _camDesiredMoveVel.y -= maxVertSpeed;

          let desiredYawVel = 0;
          let desiredPitchVel = 0;
          if (heldCameraKeys.has('ArrowLeft')) desiredYawVel += maxRotSpeed;
          if (heldCameraKeys.has('ArrowRight')) desiredYawVel -= maxRotSpeed;
          if (heldCameraKeys.has('ArrowUp')) desiredPitchVel += maxRotSpeed;
          if (heldCameraKeys.has('ArrowDown')) desiredPitchVel -= maxRotSpeed;

          const easeAlpha = 1 - Math.exp(-Math.max(0.001, dt) * 7.5);
          keyMoveVelocity.lerp(_camDesiredMoveVel, easeAlpha);
          keyRotVelocity.yaw += (desiredYawVel - keyRotVelocity.yaw) * easeAlpha;
          keyRotVelocity.pitch += (desiredPitchVel - keyRotVelocity.pitch) * easeAlpha;

          if (keyMoveVelocity.lengthSq() < 1e-8 && _camDesiredMoveVel.lengthSq() === 0) {
            keyMoveVelocity.set(0, 0, 0);
          }
          if (Math.abs(keyRotVelocity.yaw) < 1e-5 && desiredYawVel === 0) keyRotVelocity.yaw = 0;
          if (Math.abs(keyRotVelocity.pitch) < 1e-5 && desiredPitchVel === 0) keyRotVelocity.pitch = 0;

          const hasActiveMove = keyMoveVelocity.lengthSq() > 0;
          const hasActiveRot = keyRotVelocity.yaw !== 0 || keyRotVelocity.pitch !== 0;

          if (hasActiveMove || hasActiveRot) {
            activeCamTransition = null;

            if (hasActiveMove) {
              _camMoveDelta.copy(keyMoveVelocity).multiplyScalar(dt);
              _beforeMovePos.copy(camera.position);
              camera.position.add(_camMoveDelta);
              enforceCathedralBoundsAndSolidColumns(_beforeMovePos, camera.position, orbitControls.target);
              _actualMoveDelta.copy(camera.position).sub(_beforeMovePos);
              orbitControls.target.add(_actualMoveDelta);
            }

            if (hasActiveRot) {
              _lookOffset.subVectors(orbitControls.target, camera.position);
              const dist = Math.max(0.5, _lookOffset.length());
              _lookOffset.divideScalar(dist);
              let yaw = Math.atan2(_lookOffset.x, _lookOffset.z);
              let pitch = Math.asin(Math.max(-0.98, Math.min(0.98, _lookOffset.y)));

              yaw += keyRotVelocity.yaw * dt;
              pitch = Math.max(-1.35, Math.min(1.35, pitch + keyRotVelocity.pitch * dt));

              const cosP = Math.cos(pitch);
              _newOffset.set(
                Math.sin(yaw) * cosP * dist,
                Math.sin(pitch) * dist,
                Math.cos(yaw) * cosP * dist
              );
              orbitControls.target.copy(camera.position).add(_newOffset);
            }

            if (heldCameraKeys.size > 0) {
              for (let i = 0; i < camButtons.length; i++) {
                document.getElementById(camButtons[i])?.classList.remove('active');
              }
            }
          }
        }
      }

      if (activeCamTransition && !isAnimatingMove) {
        activeCamTransition.elapsed += dt;
        const u = Math.min(1, activeCamTransition.elapsed / activeCamTransition.duration);
        const ease = easeInOutCubic(u);
        camera.position.lerpVectors(activeCamTransition.startPos, activeCamTransition.endPos, ease);
        orbitControls.target.lerpVectors(activeCamTransition.startTarget, activeCamTransition.endTarget, ease);
        enforceCathedralBoundsAndSolidColumns(_prevCamPos, camera.position, orbitControls.target);
        camera.lookAt(orbitControls.target);
        if (u >= 1) {
          activeCamTransition = null;
          flushOrbitControlsDamping();
        }
      } else if (orbitControls.enabled && !isAnimatingMove) {
        orbitControls.update();
        enforceCathedralBoundsAndSolidColumns(_prevCamPos, camera.position, orbitControls.target);
        camera.lookAt(orbitControls.target);
      } else if (isAnimatingMove) {
        enforceCathedralBoundsAndSolidColumns(_prevCamPos, camera.position, orbitControls.target);
        camera.lookAt(orbitControls.target);
      }

      if (impactFlashLight.intensity > 0) {
        impactFlashLight.intensity = Math.max(0, impactFlashLight.intensity - dt * 28);
      }

      for (let i = shatterDebris.length - 1; i >= 0; i--) {
        const d = shatterDebris[i];
        let effDt = dt;
        if (d.slowMoTimer && d.slowMoTimer > 0) {
          d.slowMoTimer = Math.max(0, d.slowMoTimer - dt);
          effDt = dt * 0.34;
        }
        d.life -= effDt;
        if (d.life <= 0) {
          scene.remove(d.mesh);
          shatterDebris.splice(i, 1);
          continue;
        }
        d.vel.y -= 9.8 * effDt;
        d.mesh.position.addScaledVector(d.vel, effDt);
        if (d.mesh.position.y < BOARD_SURFACE_Y + 0.03) {
          d.mesh.position.y = BOARD_SURFACE_Y + 0.03;
          d.vel.y *= -0.35;
          d.vel.x *= 0.72;
          d.vel.z *= 0.72;
        }
        if (d.mesh.position.y < BOARD_SURFACE_Y + 0.48) {
          for (let r = 0; r < 8; r++) {
            const row = boardState[r];
            for (let c = 0; c < 8; c++) {
              const p = row[c];
              if (p && p.mesh && p.mesh.visible) {
                const rx = d.mesh.position.x - p.mesh.position.x;
                const rz = d.mesh.position.z - p.mesh.position.z;
                const rDistSq = rx * rx + rz * rz;
                if (rDistSq < 0.027225 && rDistSq > 1e-8) {
                  const rDist = Math.sqrt(rDistSq);
                  const nx = rx / rDist;
                  const nz = rz / rDist;
                  d.mesh.position.x = p.mesh.position.x + nx * 0.165;
                  d.mesh.position.z = p.mesh.position.z + nz * 0.165;
                  const vn = d.vel.x * nx + d.vel.z * nz;
                  if (vn < 0) {
                    d.vel.x -= 1.55 * vn * nx;
                    d.vel.z -= 1.55 * vn * nz;
                  }
                }
              }
            }
          }
        }
        d.mesh.rotation.x += d.rotVel.x * effDt;
        d.mesh.rotation.y += d.rotVel.y * effDt;
        d.mesh.rotation.z += d.rotVel.z * effDt;
        if (d.life < 0.5) {
          const s = Math.max(0.01, d.life * 2);
          d.mesh.scale.setScalar((d.baseScale || 0.036) * s);
        }
      }

      // Keep lingering smoldering crater, fallen Golden Crown & embers alive after Fatality finishes
      if (checkmateState.active && checkmateState.phase === 'fallen') {
        fatalityFx.update(dt, 'finished', 1, elapsedTotal);
      }

      // Advance volumetric GLSL brazier flames & active warm firelight flicker
      for (let i = 0; i < brazierFireUniforms.length; i++) {
        brazierFireUniforms[i].uTime.value = elapsedTotal;
      }
      for (let i = 0; i < brazierGlowSprites.length; i++) {
        const sp = brazierGlowSprites[i];
        const baseOp = sp.userData.baseOpacity || 0.4;
        const seed = sp.userData.seed || 0;
        sp.material.opacity =
          baseOp +
          Math.sin(elapsedTotal * 5.2 + seed) * 0.045 +
          Math.cos(elapsedTotal * 8.4 + seed * 1.3) * 0.025;
      }
      for (let i = 0; i < brazierLights.length; i++) {
        const baseInt = brazierLights[i].userData.baseIntensity || 3.2;
        brazierLights[i].intensity =
          baseInt +
          Math.sin(elapsedTotal * 5.6 + i * 1.7) * 0.28 +
          Math.cos(elapsedTotal * 9.1 + i) * 0.16;
      }

      // Advance King Check-Alert 3D recoil, tremor & soft halo pulse
      stepKingCheckAlert(dt);

      // Subtle breathing highlight on the threatened King's 3D board ring while in Check
      if (checkKingHaloRing.visible) {
        sharedCheckHaloMat.opacity = 0.22 + 0.14 * Math.sin(elapsedTotal * 4.6);
      }

      if (
        isAnimatingMove ||
        activeMoveTweens.length > 0 ||
        shatterDebris.length > 0 ||
        checkmateState.active ||
        (kingCheckAlert.active && kingCheckAlert.elapsed < 0.72) ||
        kingCheckAlert.restoring
      ) {
        renderer.shadowMap.needsUpdate = true;
      }

      if (doRender && !isContextLost) {
        renderer.render(scene, camera);
      }
    }

    let manualStepMode = false;
    window.stephenChess.setManualStepMode = (v) => {
      manualStepMode = Boolean(v);
    };

    let animFrameId = 0;
    let isPageHidden = document.hidden;

    function afterDraw(cb) {
      const gl = renderer.getContext();
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            animFrameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            animFrameId = window.setTimeout(cb, 80);
          }
        };
        animFrameId = window.setTimeout(poll, 5);
      } else {
        animFrameId = window.setTimeout(cb, 80);
      }
    }

    function animate() {
      if (manualStepMode || isPageHidden) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      stepScene(dt || 0.016, true);
      if (!navigator.webdriver && !manualStepMode && !isPageHidden) {
        if (isSoftwareGl) {
          afterDraw(animate);
        } else {
          animFrameId = requestAnimationFrame(animate);
        }
      }
    }

    document.addEventListener('visibilitychange', () => {
      isPageHidden = document.hidden;
      if (isPageHidden) {
        cancelAnimationFrame(animFrameId);
        clearTimeout(animFrameId);
      } else if (!navigator.webdriver && !manualStepMode) {
        clock.getDelta();
        animate();
      }
    });

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.setPixelRatio(
          isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, w <= 768 ? 1.5 : 2)
        );
      });
    });

    window.addEventListener('beforeunload', () => {
      disposeAllVisualThemeResources();
      fatalityFx.dispose();
      fatalityGoldShardMat.dispose();
      fatalityEmberShardMat.dispose();
    });

    // Apply initial saved or default cohesive 3D visual theme cleanly on boot
    applyVisualTheme(activeVisualTheme || DEFAULT_VISUAL_THEME, { persist: false, silent: true });

    // Startup sequence (Standalone Single-Player AI Studio Applet)
    (async () => {
      await loadAllAssets();
      const params = new URLSearchParams(window.location.search);
      const urlSide = params.get('side');
      if (urlSide === 'b' || urlSide === 'black') {
        playerColor = 'b';
      }
      resetChessBoard(true, true);
      emitHudStateSync();
      if (!isSoftwareGl && !isContextLost) {
        renderer.compile(scene, camera);
      }
      if (navigator.webdriver) {
        window.stephenChess.stepBy(0.9, 15);
      } else {
        animate();
      }
    })();
}
