import * as THREE from 'three';

export type ChessPieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

export type SculptedSetId =
  | 'lion_throne'
  | 'citadel_cascades'
  | 'royal_court_sculpture'
  | 'imperial_marble_ruby'
  | 'clockwork_lapis_royal';

export type PieceMaterialRole = 'primary' | 'trim' | 'steel' | 'accent';

export interface PiecePartSpec {
  geometry: THREE.BufferGeometry;
  role: PieceMaterialRole;
  pos?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number];
}

export interface SculptedPieceSetPack {
  setId: SculptedSetId;
  partsByType: Record<ChessPieceType, PiecePartSpec[]>;
  dispose: () => void;
}

export interface BoardMaterialBundle {
  frameMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  lightSqMat: THREE.MeshStandardMaterial;
  darkSqMat: THREE.MeshStandardMaterial;
}

export interface BoardArchitectureBuildResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Target local heights matching PIECE_HEIGHTS / BOARD_SQ_SIZE (0.34m) so every
 * sculpted set aligns with camera collision, shadows, and combat choreography:
 *   pawn: 1.06, rook: 1.35, knight: 1.47, bishop: 1.50, queen: 1.62, king: 1.74
 * Every geometry rests strictly at y = 0 in local space and fits within radius <= 0.43.
 */

function createGeoTracker() {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  return {
    trackGeo<T extends THREE.BufferGeometry>(g: T): T {
      geos.push(g);
      return g;
    },
    trackMat<T extends THREE.Material>(m: T): T {
      mats.push(m);
      return m;
    },
    dispose() {
      for (let i = 0; i < geos.length; i++) geos[i].dispose();
      for (let i = 0; i < mats.length; i++) mats[i].dispose();
      geos.length = 0;
      mats.length = 0;
    },
  };
}

function makeLathe(
  pts: [number, number][],
  segments = 24
): THREE.LatheGeometry {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

function makeCogwheelGeo(
  innerR: number,
  outerR: number,
  teeth: number,
  height: number,
  bevel = 0.008
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  // Rotate from XY extrusion into XZ horizontal disk sitting at y = 0..height
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeExtrudedProfileFacingZ(
  pts: [number, number][],
  thickness: number,
  bevelSize = 0.025,
  bevelThickness = 0.025
): THREE.ExtrudeGeometry {
  // pts are in (zForward, yUp) coordinates so the silhouette faces +Z after rotateY(-PI/2)
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Center extrusion depth on Z, then rotate so +X becomes +Z (facing opponent)
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeMalteseCrossGeo(size = 0.14, depth = 0.042): THREE.ExtrudeGeometry {
  const s = size;
  const w = s * 0.28;
  const f = s * 0.42;
  const shape = new THREE.Shape();
  shape.moveTo(-w, -s);
  shape.lineTo(w, -s);
  shape.lineTo(w * 0.72, -w * 0.72);
  shape.lineTo(s, -f);
  shape.lineTo(s, f);
  shape.lineTo(w * 0.72, w * 0.72);
  shape.lineTo(f, s);
  shape.lineTo(-f, s);
  shape.lineTo(-w * 0.72, w * 0.72);
  shape.lineTo(-s, f);
  shape.lineTo(-s, -f);
  shape.lineTo(-w * 0.72, -w * 0.72);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function addRadialRingParts(
  target: PiecePartSpec[],
  geometry: THREE.BufferGeometry,
  role: PieceMaterialRole,
  count: number,
  radius: number,
  y: number,
  tiltOut = 0,
  extraRotY = 0
) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + extraRotY;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    target.push({
      geometry,
      role,
      pos: [x, y, z],
      rot: [tiltOut, angle, 0],
    });
  }
}

// ============================================================================
// 1. TRONO DE LOS LEONES (Heraldic Noble Profiles, Fluted Plinths & Shields)
// ============================================================================
function buildLionThroneSet(): SculptedPieceSetPack {
  const tracker = createGeoTracker();
  const G = <T extends THREE.BufferGeometry>(g: T) => tracker.trackGeo(g);

  const collarRing = G(new THREE.TorusGeometry(0.32, 0.028, 10, 24));
  const neckRing = G(new THREE.TorusGeometry(0.18, 0.022, 10, 22));
  const shieldPlate = G(new THREE.CylinderGeometry(0.085, 0.065, 0.036, 6));
  const crownPoint = G(new THREE.ConeGeometry(0.044, 0.16, 6));
  const pearlOrb = G(new THREE.SphereGeometry(0.034, 12, 10));
  const merlonGeo = G(new THREE.BoxGeometry(0.095, 0.13, 0.09));
  const crossGeo = G(makeMalteseCrossGeo(0.125, 0.038));

  // PAWN (h = 1.06)
  const pawnBody = G(
    makeLathe([
      [0, 0], [0.36, 0], [0.37, 0.07], [0.32, 0.13], [0.27, 0.24],
      [0.20, 0.42], [0.15, 0.62], [0.21, 0.69], [0.14, 0.74],
      [0.21, 0.86], [0.20, 0.96], [0.11, 1.04], [0, 1.06],
    ], 20)
  );
  const pawn: PiecePartSpec[] = [
    { geometry: pawnBody, role: 'primary' },
    { geometry: collarRing, role: 'trim', pos: [0, 0.14, 0], rot: [Math.PI / 2, 0, 0], scale: [0.98, 0.98, 1] },
    { geometry: neckRing, role: 'trim', pos: [0, 0.69, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 1.08, 1] },
    { geometry: shieldPlate, role: 'trim', pos: [0, 0.44, 0.19], rot: [Math.PI / 2, 0, 0] },
  ];

  // ROOK (h = 1.35)
  const rookBody = G(
    makeLathe([
      [0, 0], [0.39, 0], [0.40, 0.08], [0.34, 0.16], [0.30, 0.28],
      [0.25, 0.56], [0.24, 0.96], [0.31, 1.06], [0.32, 1.22],
      [0.22, 1.22], [0.21, 1.15], [0, 1.15],
    ], 16)
  );
  const rook: PiecePartSpec[] = [
    { geometry: rookBody, role: 'primary' },
    { geometry: collarRing, role: 'trim', pos: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 1.08, 1] },
    { geometry: collarRing, role: 'trim', pos: [0, 1.04, 0], rot: [Math.PI / 2, 0, 0], scale: [0.96, 0.96, 1] },
  ];
  addRadialRingParts(rook, merlonGeo, 'trim', 6, 0.265, 1.28);

  // KNIGHT (h = 1.47) — Broad heraldic charger facing +Z
  const knightBase = G(
    makeLathe([
      [0, 0], [0.39, 0], [0.40, 0.09], [0.34, 0.17], [0.29, 0.30],
      [0.26, 0.48], [0.29, 0.56], [0.24, 0.60], [0, 0.60],
    ], 18)
  );
  const knightHead = G(
    makeExtrudedProfileFacingZ([
      [-0.19, 0.54], [0.21, 0.54], [0.24, 0.78], [0.16, 0.95],
      [0.31, 1.02], [0.34, 1.12], [0.22, 1.24], [0.09, 1.33],
      [0.08, 1.47], [-0.04, 1.37], [-0.17, 1.32], [-0.26, 1.12],
      [-0.27, 0.86], [-0.21, 0.66],
    ], 0.19, 0.032, 0.032)
  );
  const knightMane = G(
    makeExtrudedProfileFacingZ([
      [-0.22, 0.64], [-0.15, 0.66], [-0.22, 0.94], [-0.16, 1.22],
      [-0.06, 1.36], [-0.16, 1.35], [-0.28, 1.16], [-0.30, 0.86],
    ], 0.07, 0.015, 0.015)
  );
  const knight: PiecePartSpec[] = [
    { geometry: knightBase, role: 'primary' },
    { geometry: knightHead, role: 'primary' },
    { geometry: knightMane, role: 'trim' },
    { geometry: collarRing, role: 'trim', pos: [0, 0.17, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 1.08, 1] },
    { geometry: shieldPlate, role: 'trim', pos: [0, 0.72, 0.24], rot: [Math.PI / 2 - 0.15, 0, 0], scale: [1.15, 1, 1.2] },
  ];

  // BISHOP (h = 1.50)
  const bishopBody = G(
    makeLathe([
      [0, 0], [0.38, 0], [0.39, 0.08], [0.32, 0.17], [0.25, 0.34],
      [0.19, 0.62], [0.16, 0.86], [0.23, 0.94], [0.15, 1.00],
      [0.24, 1.15], [0.21, 1.30], [0.10, 1.42], [0, 1.44],
    ], 22)
  );
  const bishopSash = G(new THREE.BoxGeometry(0.045, 0.24, 0.28));
  const bishop: PiecePartSpec[] = [
    { geometry: bishopBody, role: 'primary' },
    { geometry: collarRing, role: 'trim', pos: [0, 0.17, 0], rot: [Math.PI / 2, 0, 0], scale: [1.04, 1.04, 1] },
    { geometry: neckRing, role: 'trim', pos: [0, 0.94, 0], rot: [Math.PI / 2, 0, 0], scale: [1.16, 1.16, 1] },
    { geometry: bishopSash, role: 'trim', pos: [0, 1.24, 0.04], rot: [0.28, 0, 0] },
    { geometry: pearlOrb, role: 'trim', pos: [0, 1.47, 0], scale: [1.3, 1.3, 1.3] },
  ];

  // QUEEN (h = 1.62)
  const queenBody = G(
    makeLathe([
      [0, 0], [0.40, 0], [0.41, 0.09], [0.35, 0.18], [0.28, 0.36],
      [0.21, 0.72], [0.17, 1.04], [0.25, 1.13], [0.18, 1.20],
      [0.27, 1.36], [0.24, 1.44], [0.14, 1.50], [0, 1.54],
    ], 24)
  );
  const queen: PiecePartSpec[] = [
    { geometry: queenBody, role: 'primary' },
    { geometry: collarRing, role: 'trim', pos: [0, 0.18, 0], rot: [Math.PI / 2, 0, 0], scale: [1.1, 1.1, 1] },
    { geometry: neckRing, role: 'trim', pos: [0, 1.13, 0], rot: [Math.PI / 2, 0, 0], scale: [1.26, 1.26, 1] },
    { geometry: pearlOrb, role: 'trim', pos: [0, 1.58, 0], scale: [1.4, 1.4, 1.4] },
  ];
  addRadialRingParts(queen, crownPoint, 'trim', 6, 0.22, 1.46, 0.22);

  // KING (h = 1.74)
  const kingBody = G(
    makeLathe([
      [0, 0], [0.42, 0], [0.43, 0.10], [0.36, 0.20], [0.30, 0.40],
      [0.23, 0.78], [0.20, 1.10], [0.28, 1.19], [0.20, 1.26],
      [0.31, 1.45], [0.27, 1.52], [0.16, 1.56], [0, 1.58],
    ], 24)
  );
  const king: PiecePartSpec[] = [
    { geometry: kingBody, role: 'primary' },
    { geometry: collarRing, role: 'trim', pos: [0, 0.20, 0], rot: [Math.PI / 2, 0, 0], scale: [1.14, 1.14, 1] },
    { geometry: neckRing, role: 'trim', pos: [0, 1.19, 0], rot: [Math.PI / 2, 0, 0], scale: [1.38, 1.38, 1] },
    { geometry: shieldPlate, role: 'trim', pos: [0, 0.72, 0.24], rot: [Math.PI / 2, 0, 0], scale: [1.25, 1, 1.35] },
    { geometry: crossGeo, role: 'trim', pos: [0, 1.65, 0] },
  ];
  addRadialRingParts(king, crownPoint, 'trim', 4, 0.24, 1.50, 0.18, Math.PI / 4);

  return {
    setId: 'lion_throne',
    partsByType: { king, queen, rook, bishop, knight, pawn },
    dispose: tracker.dispose,
  };
}

// ============================================================================
// 2. CIUDADELA Y CASCADAS (Monumental Octagonal Fortress & Bastion Silhouettes)
// ============================================================================
function buildCitadelCascadesSet(): SculptedPieceSetPack {
  const tracker = createGeoTracker();
  const G = <T extends THREE.BufferGeometry>(g: T) => tracker.trackGeo(g);

  const octBand = G(new THREE.CylinderGeometry(0.35, 0.37, 0.06, 8));
  const merlon = G(new THREE.BoxGeometry(0.088, 0.125, 0.082));
  const spireCone = G(new THREE.ConeGeometry(0.14, 0.26, 8));
  const finialCross = G(makeMalteseCrossGeo(0.115, 0.036));
  const buttress = G(new THREE.BoxGeometry(0.065, 0.42, 0.08));

  // PAWN (h = 1.06) — Squat octagonal bastion sentinel
  const pawnBody = G(
    makeLathe([
      [0, 0], [0.37, 0], [0.37, 0.12], [0.30, 0.18], [0.27, 0.56],
      [0.31, 0.66], [0.23, 0.72], [0.24, 0.90], [0.16, 1.02], [0, 1.06],
    ], 8)
  );
  const pawn: PiecePartSpec[] = [
    { geometry: pawnBody, role: 'primary' },
    { geometry: octBand, role: 'trim', pos: [0, 0.12, 0], scale: [0.96, 1, 0.96] },
    { geometry: octBand, role: 'trim', pos: [0, 0.68, 0], scale: [0.80, 0.85, 0.80] },
  ];

  // ROOK (h = 1.35) — Monumental fortified keep with 8 merlons & buttresses
  const rookBody = G(
    makeLathe([
      [0, 0], [0.41, 0], [0.41, 0.14], [0.34, 0.22], [0.31, 0.96],
      [0.36, 1.04], [0.36, 1.22], [0.24, 1.22], [0.24, 1.12], [0, 1.12],
    ], 8)
  );
  const rook: PiecePartSpec[] = [
    { geometry: rookBody, role: 'primary' },
    { geometry: octBand, role: 'trim', pos: [0, 0.14, 0], scale: [1.08, 1.1, 1.08] },
    { geometry: octBand, role: 'trim', pos: [0, 1.04, 0], scale: [1.0, 0.95, 1.0] },
  ];
  addRadialRingParts(rook, merlon, 'primary', 8, 0.30, 1.28);
  addRadialRingParts(rook, buttress, 'trim', 4, 0.29, 0.56, 0, Math.PI / 4);

  // KNIGHT (h = 1.47) — Armored fortress warhorse facing +Z
  const knightBase = G(
    makeLathe([
      [0, 0], [0.40, 0], [0.40, 0.14], [0.33, 0.24], [0.29, 0.56], [0, 0.56],
    ], 8)
  );
  const knightHead = G(
    makeExtrudedProfileFacingZ([
      [-0.21, 0.52], [0.23, 0.52], [0.27, 0.80], [0.20, 0.96],
      [0.34, 1.03], [0.34, 1.16], [0.19, 1.28], [0.06, 1.46],
      [-0.08, 1.36], [-0.22, 1.24], [-0.28, 0.96], [-0.24, 0.68],
    ], 0.20, 0.025, 0.025)
  );
  const chamfron = G(
    makeExtrudedProfileFacingZ([
      [0.12, 1.28], [0.33, 1.14], [0.31, 1.04], [0.10, 1.20],
    ], 0.14, 0.015, 0.015)
  );
  const knight: PiecePartSpec[] = [
    { geometry: knightBase, role: 'primary' },
    { geometry: knightHead, role: 'primary' },
    { geometry: chamfron, role: 'trim' },
    { geometry: octBand, role: 'trim', pos: [0, 0.14, 0], scale: [1.05, 1, 1.05] },
    { geometry: octBand, role: 'trim', pos: [0, 0.55, 0], scale: [0.85, 0.85, 0.85] },
  ];

  // BISHOP (h = 1.50) — Pointed Gothic chapel spire mitre
  const bishopBody = G(
    makeLathe([
      [0, 0], [0.39, 0], [0.39, 0.13], [0.31, 0.22], [0.25, 0.64],
      [0.22, 0.88], [0.29, 0.96], [0.22, 1.02], [0.25, 1.22], [0, 1.48],
    ], 8)
  );
  const archFrame = G(new THREE.BoxGeometry(0.11, 0.34, 0.05));
  const bishop: PiecePartSpec[] = [
    { geometry: bishopBody, role: 'primary' },
    { geometry: octBand, role: 'trim', pos: [0, 0.13, 0], scale: [1.02, 1, 1.02] },
    { geometry: octBand, role: 'trim', pos: [0, 0.96, 0], scale: [0.84, 0.9, 0.84] },
    { geometry: archFrame, role: 'trim', pos: [0, 0.62, 0.22] },
    { geometry: spireCone, role: 'trim', pos: [0, 1.38, 0], scale: [0.68, 0.86, 0.68] },
  ];

  // QUEEN (h = 1.62) — Citadel sovereign turret with 6 watch-pinnacles
  const queenBody = G(
    makeLathe([
      [0, 0], [0.41, 0], [0.41, 0.14], [0.34, 0.24], [0.27, 0.62],
      [0.23, 1.04], [0.31, 1.14], [0.25, 1.22], [0.31, 1.38], [0.22, 1.44], [0, 1.46],
    ], 8)
  );
  const pinnacle = G(new THREE.ConeGeometry(0.048, 0.20, 6));
  const queen: PiecePartSpec[] = [
    { geometry: queenBody, role: 'primary' },
    { geometry: octBand, role: 'trim', pos: [0, 0.14, 0], scale: [1.08, 1.05, 1.08] },
    { geometry: octBand, role: 'trim', pos: [0, 1.14, 0], scale: [0.9, 0.95, 0.9] },
    { geometry: spireCone, role: 'trim', pos: [0, 1.50, 0], scale: [0.92, 0.95, 0.92] },
  ];
  addRadialRingParts(queen, pinnacle, 'trim', 6, 0.25, 1.46, 0.12);

  // KING (h = 1.74) — Grand Citadel Keep Sovereign with crenelated crown & spire cross
  const kingBody = G(
    makeLathe([
      [0, 0], [0.42, 0], [0.42, 0.15], [0.36, 0.26], [0.29, 0.70],
      [0.25, 1.10], [0.34, 1.20], [0.27, 1.28], [0.34, 1.46], [0.24, 1.54], [0, 1.58],
    ], 8)
  );
  const king: PiecePartSpec[] = [
    { geometry: kingBody, role: 'primary' },
    { geometry: octBand, role: 'trim', pos: [0, 0.15, 0], scale: [1.12, 1.1, 1.12] },
    { geometry: octBand, role: 'trim', pos: [0, 1.20, 0], scale: [0.98, 1.0, 0.98] },
    { geometry: finialCross, role: 'trim', pos: [0, 1.65, 0] },
  ];
  addRadialRingParts(king, merlon, 'trim', 6, 0.27, 1.51);
  addRadialRingParts(king, buttress, 'trim', 4, 0.27, 0.66);

  return {
    setId: 'citadel_cascades',
    partsByType: { king, queen, rook, bishop, knight, pawn },
    dispose: tracker.dispose,
  };
}

// ============================================================================
// 3. CORTE REAL Y ESCULTURA (Renaissance Figurines, Mantles, Crosier & Spire)
// ============================================================================
function buildRoyalCourtSculptureSet(): SculptedPieceSetPack {
  const tracker = createGeoTracker();
  const G = <T extends THREE.BufferGeometry>(g: T) => tracker.trackGeo(g);

  const flutedFoot = G(new THREE.CylinderGeometry(0.24, 0.40, 0.24, 12));
  const waistBand = G(new THREE.TorusGeometry(0.18, 0.022, 10, 24));
  const crownArch = G(new THREE.TorusGeometry(0.14, 0.022, 8, 18, Math.PI));
  const crownSpike = G(new THREE.ConeGeometry(0.036, 0.17, 5));
  const orbGeo = G(new THREE.SphereGeometry(0.042, 12, 10));
  const crossGeo = G(makeMalteseCrossGeo(0.125, 0.036));
  const capePanel = G(new THREE.BoxGeometry(0.30, 0.56, 0.055));

  // PAWN (h = 1.06) — Sculpted page bust on fluted plinth
  const pawnBody = G(
    makeLathe([
      [0, 0.20], [0.24, 0.20], [0.21, 0.34], [0.27, 0.54],
      [0.24, 0.72], [0.12, 0.78], [0.16, 0.90], [0.14, 1.01], [0, 1.06],
    ], 22)
  );
  const pawnShoulder = G(new THREE.BoxGeometry(0.36, 0.15, 0.22));
  const pawn: PiecePartSpec[] = [
    { geometry: flutedFoot, role: 'trim', pos: [0, 0.12, 0], scale: [0.92, 1, 0.92] },
    { geometry: pawnBody, role: 'primary' },
    { geometry: pawnShoulder, role: 'primary', pos: [0, 0.66, 0] },
    { geometry: waistBand, role: 'trim', pos: [0, 0.76, 0], rot: [Math.PI / 2, 0, 0], scale: [0.85, 0.85, 1] },
  ];

  // ROOK (h = 1.35) — Ornate two-tier Renaissance watchtower with spire (image #2!)
  const rookBody = G(
    makeLathe([
      [0, 0.22], [0.26, 0.22], [0.23, 0.54], [0.28, 0.62],
      [0.21, 0.68], [0.20, 0.98], [0.28, 1.06], [0.26, 1.15],
      [0.16, 1.16], [0.12, 1.24], [0, 1.35],
    ], 16)
  );
  const rookMerlon = G(new THREE.BoxGeometry(0.072, 0.10, 0.068));
  const rook: PiecePartSpec[] = [
    { geometry: flutedFoot, role: 'trim', pos: [0, 0.12, 0], scale: [1.02, 1.05, 1.02] },
    { geometry: rookBody, role: 'primary' },
    { geometry: waistBand, role: 'trim', pos: [0, 0.62, 0], rot: [Math.PI / 2, 0, 0], scale: [1.45, 1.45, 1] },
    { geometry: waistBand, role: 'trim', pos: [0, 1.05, 0], rot: [Math.PI / 2, 0, 0], scale: [1.42, 1.42, 1] },
  ];
  addRadialRingParts(rook, rookMerlon, 'trim', 6, 0.235, 1.17);

  // KNIGHT (h = 1.47) — Sculpted rearing Renaissance steed with flowing mane (image #1 & #2)
  const knightTorso = G(
    makeExtrudedProfileFacingZ([
      [-0.22, 0.24], [0.24, 0.24], [0.28, 0.56], [0.22, 0.82],
      [0.35, 0.96], [0.35, 1.09], [0.22, 1.24], [0.10, 1.36],
      [0.06, 1.47], [-0.05, 1.38], [-0.18, 1.34], [-0.28, 1.14],
      [-0.31, 0.82], [-0.25, 0.46],
    ], 0.18, 0.036, 0.036)
  );
  const maneScroll = G(
    makeExtrudedProfileFacingZ([
      [-0.25, 0.42], [-0.16, 0.46], [-0.22, 0.82], [-0.15, 1.18],
      [-0.04, 1.38], [-0.18, 1.36], [-0.31, 1.12], [-0.34, 0.78],
    ], 0.08, 0.018, 0.018)
  );
  const knight: PiecePartSpec[] = [
    { geometry: flutedFoot, role: 'trim', pos: [0, 0.12, 0], scale: [1.02, 1.05, 1.02] },
    { geometry: knightTorso, role: 'primary' },
    { geometry: maneScroll, role: 'trim' },
  ];

  // BISHOP (h = 1.50) — Sculpted mitred cleric with curved golden crosier staff (image #1!)
  const bishopRobe = G(
    makeLathe([
      [0, 0.22], [0.27, 0.22], [0.25, 0.54], [0.29, 0.78],
      [0.16, 0.88], [0.17, 1.02], [0.22, 1.14], [0.20, 1.32],
      [0.10, 1.44], [0, 1.50],
    ], 22)
  );
  const crosierCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.24, 0.08),
    new THREE.Vector3(0.25, 0.78, 0.09),
    new THREE.Vector3(0.25, 1.24, 0.09),
    new THREE.Vector3(0.27, 1.38, 0.12),
    new THREE.Vector3(0.22, 1.44, 0.15),
    new THREE.Vector3(0.16, 1.38, 0.13),
    new THREE.Vector3(0.19, 1.31, 0.11),
  ]);
  const crosierGeo = G(new THREE.TubeGeometry(crosierCurve, 26, 0.024, 8, false));
  const bishop: PiecePartSpec[] = [
    { geometry: flutedFoot, role: 'trim', pos: [0, 0.12, 0], scale: [1.0, 1.04, 1.0] },
    { geometry: bishopRobe, role: 'primary' },
    { geometry: waistBand, role: 'trim', pos: [0, 0.88, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 1.06, 1] },
    { geometry: crosierGeo, role: 'trim' },
  ];

  // QUEEN (h = 1.62) — Sculpted regal robed Queen with flowing gilded mantle & arched diadem (image #6!)
  const queenGown = G(
    makeLathe([
      [0, 0.22], [0.33, 0.22], [0.28, 0.56], [0.19, 0.86],
      [0.24, 1.04], [0.15, 1.14], [0.18, 1.28], [0.19, 1.40], [0, 1.44],
    ], 24)
  );
  const queen: PiecePartSpec[] = [
    { geometry: flutedFoot, role: 'trim', pos: [0, 0.12, 0], scale: [1.05, 1.06, 1.05] },
    { geometry: queenGown, role: 'primary' },
    { geometry: capePanel, role: 'trim', pos: [0, 0.62, -0.22], rot: [0.16, 0, 0], scale: [1.05, 1.18, 1] },
    { geometry: waistBand, role: 'trim', pos: [0, 0.86, 0], rot: [Math.PI / 2, 0, 0], scale: [1.14, 1.14, 1] },
    { geometry: crownArch, role: 'trim', pos: [0, 1.38, 0] },
    { geometry: crownArch, role: 'trim', pos: [0, 1.38, 0], rot: [0, Math.PI / 2, 0] },
    { geometry: orbGeo, role: 'trim', pos: [0, 1.56, 0] },
  ];
  addRadialRingParts(queen, crownSpike, 'trim', 5, 0.18, 1.45, 0.18);

  // KING (h = 1.74) — Sculpted robed Sovereign holding vertical sword/scepter & imperial crown (image #1 & #6!)
  const kingRobe = G(
    makeLathe([
      [0, 0.23], [0.35, 0.23], [0.30, 0.62], [0.24, 0.94],
      [0.31, 1.10], [0.17, 1.20], [0.20, 1.36], [0.24, 1.48], [0, 1.52],
    ], 24)
  );
  const scepterShaft = G(new THREE.CylinderGeometry(0.024, 0.024, 0.86, 8));
  const scepterGuard = G(new THREE.BoxGeometry(0.22, 0.04, 0.045));
  const king: PiecePartSpec[] = [
    { geometry: flutedFoot, role: 'trim', pos: [0, 0.12, 0], scale: [1.08, 1.1, 1.08] },
    { geometry: kingRobe, role: 'primary' },
    { geometry: capePanel, role: 'trim', pos: [0, 0.68, -0.25], rot: [0.14, 0, 0], scale: [1.22, 1.32, 1] },
    { geometry: waistBand, role: 'trim', pos: [0, 0.94, 0], rot: [Math.PI / 2, 0, 0], scale: [1.38, 1.38, 1] },
    { geometry: scepterShaft, role: 'steel', pos: [0, 0.68, 0.28] },
    { geometry: scepterGuard, role: 'trim', pos: [0, 0.92, 0.28] },
    { geometry: crossGeo, role: 'trim', pos: [0, 1.64, 0] },
  ];
  addRadialRingParts(king, crownSpike, 'trim', 6, 0.22, 1.52, 0.22);

  return {
    setId: 'royal_court_sculpture',
    partsByType: { king, queen, rook, bishop, knight, pawn },
    dispose: tracker.dispose,
  };
}

// ============================================================================
// 4. MÁRMOL IMPERIAL Y RUBÍ (High-Contrast Rings, Jeweled Crowns & Luxury Profiles)
// ============================================================================
function buildImperialMarbleRubySet(): SculptedPieceSetPack {
  const tracker = createGeoTracker();
  const G = <T extends THREE.BufferGeometry>(g: T) => tracker.trackGeo(g);

  const ringA = G(new THREE.TorusGeometry(0.33, 0.032, 12, 28));
  const ringB = G(new THREE.TorusGeometry(0.21, 0.026, 12, 24));
  const crownLeaf = G(new THREE.ConeGeometry(0.052, 0.22, 5));
  const jewelDome = G(new THREE.SphereGeometry(0.16, 18, 14));
  const finialOrb = G(new THREE.SphereGeometry(0.045, 14, 12));
  const crossGeo = G(makeMalteseCrossGeo(0.13, 0.038));

  // PAWN (h = 1.06) — Luxury double-ringed orb silhouette (image #8 & #9!)
  const pawnBody = G(
    makeLathe([
      [0, 0], [0.36, 0], [0.36, 0.08], [0.30, 0.16], [0.22, 0.34],
      [0.14, 0.60], [0.21, 0.66], [0.12, 0.72], [0.20, 0.85],
      [0.20, 0.94], [0.12, 1.02], [0, 1.04],
    ], 26)
  );
  const pawn: PiecePartSpec[] = [
    { geometry: pawnBody, role: 'primary' },
    { geometry: ringA, role: 'trim', pos: [0, 0.09, 0], rot: [Math.PI / 2, 0, 0], scale: [1.02, 1.02, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 0.66, 0], rot: [Math.PI / 2, 0, 0], scale: [0.95, 0.95, 1] },
    { geometry: finialOrb, role: 'trim', pos: [0, 1.04, 0], scale: [0.75, 0.75, 0.75] },
  ];

  // ROOK (h = 1.35) — Sleek flared luxury chalice Rook with gilded parapet rim (image #2 & #9!)
  const rookBody = G(
    makeLathe([
      [0, 0], [0.38, 0], [0.38, 0.09], [0.31, 0.18], [0.24, 0.40],
      [0.21, 0.88], [0.29, 1.02], [0.32, 1.24], [0.25, 1.26],
      [0.22, 1.14], [0, 1.14],
    ], 26)
  );
  const rookNotch = G(new THREE.BoxGeometry(0.082, 0.11, 0.072));
  const rook: PiecePartSpec[] = [
    { geometry: rookBody, role: 'primary' },
    { geometry: ringA, role: 'trim', pos: [0, 0.10, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 1.08, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 0.96, 0], rot: [Math.PI / 2, 0, 0], scale: [1.26, 1.26, 1] },
    { geometry: ringA, role: 'trim', pos: [0, 1.23, 0], rot: [Math.PI / 2, 0, 0], scale: [0.88, 0.88, 0.9] },
  ];
  addRadialRingParts(rook, rookNotch, 'trim', 6, 0.275, 1.29);

  // KNIGHT (h = 1.47) — Smooth sweeping marble/ruby steed with double gold collar & bridle (image #8!)
  const knightBase = G(
    makeLathe([
      [0, 0], [0.39, 0], [0.39, 0.10], [0.32, 0.20], [0.27, 0.44],
      [0.30, 0.52], [0.24, 0.57], [0, 0.57],
    ], 24)
  );
  const knightHead = G(
    makeExtrudedProfileFacingZ([
      [-0.18, 0.52], [0.20, 0.52], [0.24, 0.78], [0.17, 0.96],
      [0.32, 1.02], [0.33, 1.14], [0.20, 1.28], [0.06, 1.46],
      [-0.06, 1.38], [-0.19, 1.28], [-0.26, 1.04], [-0.23, 0.72],
    ], 0.19, 0.04, 0.04)
  );
  const bridleRing = G(new THREE.TorusGeometry(0.11, 0.018, 8, 18));
  const knight: PiecePartSpec[] = [
    { geometry: knightBase, role: 'primary' },
    { geometry: knightHead, role: 'primary' },
    { geometry: ringA, role: 'trim', pos: [0, 0.11, 0], rot: [Math.PI / 2, 0, 0], scale: [1.1, 1.1, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 0.52, 0], rot: [Math.PI / 2, 0, 0], scale: [1.34, 1.34, 1] },
    { geometry: bridleRing, role: 'trim', pos: [0, 1.10, 0.20], rot: [0.35, 0, 0] },
  ];

  // BISHOP (h = 1.50) — Tall slender mitre with gilded diagonal band & finial orb (image #8 & #9!)
  const bishopBody = G(
    makeLathe([
      [0, 0], [0.38, 0], [0.38, 0.09], [0.30, 0.19], [0.21, 0.44],
      [0.15, 0.84], [0.23, 0.92], [0.14, 0.98], [0.23, 1.18],
      [0.19, 1.34], [0.08, 1.44], [0, 1.46],
    ], 26)
  );
  const mitreBand = G(new THREE.TorusGeometry(0.18, 0.02, 8, 22));
  const bishop: PiecePartSpec[] = [
    { geometry: bishopBody, role: 'primary' },
    { geometry: ringA, role: 'trim', pos: [0, 0.10, 0], rot: [Math.PI / 2, 0, 0], scale: [1.06, 1.06, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 0.92, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 1.08, 1] },
    { geometry: mitreBand, role: 'trim', pos: [0, 1.22, 0.01], rot: [0.55, 0, 0] },
    { geometry: finialOrb, role: 'trim', pos: [0, 1.48, 0], scale: [1.0, 1.0, 1.0] },
  ];

  // QUEEN (h = 1.62) — Imperial domed jeweled crown with flared gold filigree petals (image #8!)
  const queenBody = G(
    makeLathe([
      [0, 0], [0.40, 0], [0.40, 0.10], [0.33, 0.22], [0.23, 0.48],
      [0.16, 0.96], [0.25, 1.05], [0.17, 1.12], [0.26, 1.26], [0.20, 1.34], [0, 1.36],
    ], 28)
  );
  const queen: PiecePartSpec[] = [
    { geometry: queenBody, role: 'primary' },
    { geometry: ringA, role: 'trim', pos: [0, 0.11, 0], rot: [Math.PI / 2, 0, 0], scale: [1.14, 1.14, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 1.05, 0], rot: [Math.PI / 2, 0, 0], scale: [1.22, 1.22, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 1.14, 0], rot: [Math.PI / 2, 0, 0], scale: [0.96, 0.96, 1] },
    { geometry: jewelDome, role: 'accent', pos: [0, 1.39, 0], scale: [1.15, 1.05, 1.15] },
    { geometry: finialOrb, role: 'trim', pos: [0, 1.59, 0], scale: [1.05, 1.05, 1.05] },
  ];
  addRadialRingParts(queen, crownLeaf, 'trim', 6, 0.21, 1.38, 0.30);

  // KING (h = 1.74) — Towering imperial crown with triple rings, jewel dome & Maltese cross (image #8 & #9!)
  const kingBody = G(
    makeLathe([
      [0, 0], [0.41, 0], [0.42, 0.11], [0.34, 0.24], [0.24, 0.54],
      [0.18, 1.04], [0.28, 1.14], [0.19, 1.22], [0.29, 1.38], [0.23, 1.46], [0, 1.48],
    ], 28)
  );
  const king: PiecePartSpec[] = [
    { geometry: kingBody, role: 'primary' },
    { geometry: ringA, role: 'trim', pos: [0, 0.12, 0], rot: [Math.PI / 2, 0, 0], scale: [1.18, 1.18, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 1.13, 0], rot: [Math.PI / 2, 0, 0], scale: [1.34, 1.34, 1] },
    { geometry: ringB, role: 'trim', pos: [0, 1.22, 0], rot: [Math.PI / 2, 0, 0], scale: [1.08, 1.08, 1] },
    { geometry: jewelDome, role: 'accent', pos: [0, 1.48, 0], scale: [1.22, 0.95, 1.22] },
    { geometry: crossGeo, role: 'trim', pos: [0, 1.66, 0] },
  ];
  addRadialRingParts(king, crownLeaf, 'trim', 8, 0.23, 1.46, 0.26);

  return {
    setId: 'imperial_marble_ruby',
    partsByType: { king, queen, rook, bishop, knight, pawn },
    dispose: tracker.dispose,
  };
}

// ============================================================================
// 5. RELOJERÍA Y LAPISLÁZULI REAL (Cogwheels, Turbine Ribs, Astrolabe & Automaton)
// ============================================================================
function buildClockworkLapisRoyalSet(): SculptedPieceSetPack {
  const tracker = createGeoTracker();
  const G = <T extends THREE.BufferGeometry>(g: T) => tracker.trackGeo(g);

  const baseGear = G(makeCogwheelGeo(0.34, 0.40, 14, 0.085, 0.01));
  const midGear = G(makeCogwheelGeo(0.20, 0.255, 12, 0.055, 0.008));
  const smallDialGear = G(makeCogwheelGeo(0.085, 0.115, 10, 0.036, 0.006));
  const ribBar = G(new THREE.BoxGeometry(0.048, 0.48, 0.068));
  const ringMeridian = G(new THREE.TorusGeometry(0.18, 0.022, 10, 24));
  const rivetDot = G(new THREE.SphereGeometry(0.028, 10, 8));
  const spireFinial = G(new THREE.ConeGeometry(0.075, 0.24, 8));

  // PAWN (h = 1.06) — Automaton orb Pawn with side goggle rings (image #4!)
  const pawnBody = G(
    makeLathe([
      [0, 0.07], [0.32, 0.07], [0.27, 0.20], [0.19, 0.46],
      [0.24, 0.56], [0.14, 0.62], [0.22, 0.80], [0.22, 0.92],
      [0.13, 1.03], [0, 1.06],
    ], 22)
  );
  const goggleRing = G(new THREE.TorusGeometry(0.078, 0.022, 8, 18));
  const pawn: PiecePartSpec[] = [
    { geometry: baseGear, role: 'trim', pos: [0, 0, 0], scale: [0.92, 1, 0.92] },
    { geometry: pawnBody, role: 'primary' },
    { geometry: midGear, role: 'trim', pos: [0, 0.54, 0], scale: [0.92, 0.9, 0.92] },
    { geometry: goggleRing, role: 'trim', pos: [-0.085, 0.86, 0.17] },
    { geometry: goggleRing, role: 'trim', pos: [0.085, 0.86, 0.17] },
  ];

  // ROOK (h = 1.35) — Turbine-ribbed horological tower with riveted battlements (image #4!)
  const rookCore = G(
    makeLathe([
      [0, 0.08], [0.35, 0.08], [0.30, 0.24], [0.23, 0.36],
      [0.22, 0.92], [0.31, 1.02], [0.31, 1.24], [0.22, 1.24],
      [0.22, 1.12], [0, 1.12],
    ], 20)
  );
  const rookTooth = G(new THREE.BoxGeometry(0.086, 0.11, 0.076));
  const rook: PiecePartSpec[] = [
    { geometry: baseGear, role: 'trim', pos: [0, 0, 0], scale: [1.02, 1.05, 1.02] },
    { geometry: rookCore, role: 'primary' },
    { geometry: midGear, role: 'trim', pos: [0, 0.98, 0], scale: [1.22, 1.0, 1.22] },
  ];
  addRadialRingParts(rook, ribBar, 'trim', 6, 0.25, 0.62);
  addRadialRingParts(rook, rookTooth, 'trim', 6, 0.27, 1.29);
  addRadialRingParts(rook, rivetDot, 'steel', 8, 0.315, 1.13);

  // KNIGHT (h = 1.47) — Mechanical plated steed with saw-tooth crest & shoulder gear (image #4 & #10!)
  const knightPedestal = G(
    makeLathe([
      [0, 0.08], [0.34, 0.08], [0.28, 0.26], [0.25, 0.54], [0, 0.54],
    ], 18)
  );
  const knightHead = G(
    makeExtrudedProfileFacingZ([
      [-0.20, 0.50], [0.22, 0.50], [0.26, 0.78], [0.19, 0.96],
      [0.34, 1.01], [0.34, 1.15], [0.20, 1.28], [0.06, 1.46],
      [-0.07, 1.38], [-0.21, 1.28], [-0.27, 1.02], [-0.23, 0.68],
    ], 0.19, 0.026, 0.026)
  );
  const crestComb = G(
    makeExtrudedProfileFacingZ([
      [-0.24, 0.66], [-0.17, 0.68], [-0.22, 1.02], [-0.14, 1.28],
      [-0.06, 1.38], [-0.18, 1.36], [-0.30, 1.10], [-0.31, 0.78],
    ], 0.06, 0.012, 0.012)
  );
  const knight: PiecePartSpec[] = [
    { geometry: baseGear, role: 'trim', pos: [0, 0, 0], scale: [1.0, 1.05, 1.0] },
    { geometry: knightPedestal, role: 'primary' },
    { geometry: knightHead, role: 'primary' },
    { geometry: crestComb, role: 'trim' },
    { geometry: smallDialGear, role: 'trim', pos: [0.12, 0.76, 0.04], rot: [0, 0, -Math.PI / 2] },
    { geometry: smallDialGear, role: 'trim', pos: [-0.12, 0.76, 0.04], rot: [0, 0, Math.PI / 2] },
  ];

  // BISHOP (h = 1.50) — Astrolabe dome Bishop with crossed meridian rings (image #4!)
  const bishopBody = G(
    makeLathe([
      [0, 0.08], [0.33, 0.08], [0.26, 0.26], [0.18, 0.76],
      [0.25, 0.88], [0.15, 0.96], [0.21, 1.16], [0.19, 1.30],
      [0.08, 1.38], [0, 1.40],
    ], 22)
  );
  const bishop: PiecePartSpec[] = [
    { geometry: baseGear, role: 'trim', pos: [0, 0, 0], scale: [0.98, 1, 0.98] },
    { geometry: bishopBody, role: 'primary' },
    { geometry: midGear, role: 'trim', pos: [0, 0.86, 0], scale: [1.05, 0.95, 1.05] },
    { geometry: ringMeridian, role: 'trim', pos: [0, 1.21, 0] },
    { geometry: ringMeridian, role: 'trim', pos: [0, 1.21, 0], rot: [0, Math.PI / 2, 0] },
    { geometry: rivetDot, role: 'trim', pos: [0, 1.46, 0], scale: [1.4, 1.4, 1.4] },
  ];

  // QUEEN (h = 1.62) — Crown-gear horological Queen with flared petals & orb finial (image #4 & #10!)
  const queenBody = G(
    makeLathe([
      [0, 0.08], [0.35, 0.08], [0.28, 0.28], [0.20, 0.82],
      [0.27, 0.96], [0.19, 1.06], [0.28, 1.26], [0.25, 1.40],
      [0.14, 1.46], [0, 1.48],
    ], 24)
  );
  const crownSpire = G(new THREE.ConeGeometry(0.044, 0.19, 6));
  const queen: PiecePartSpec[] = [
    { geometry: baseGear, role: 'trim', pos: [0, 0, 0], scale: [1.04, 1.05, 1.04] },
    { geometry: queenBody, role: 'primary' },
    { geometry: midGear, role: 'trim', pos: [0, 0.95, 0], scale: [1.14, 1, 1.14] },
    { geometry: midGear, role: 'trim', pos: [0, 1.34, 0], scale: [1.12, 0.9, 1.12] },
    { geometry: rivetDot, role: 'trim', pos: [0, 1.56, 0], scale: [1.8, 1.8, 1.8] },
  ];
  addRadialRingParts(queen, crownSpire, 'trim', 6, 0.22, 1.44, 0.22);

  // KING (h = 1.74) — Escapement-dial Sovereign with twin chest gears, turrets & precision spire (image #4 & #10!)
  const kingBody = G(
    makeLathe([
      [0, 0.08], [0.37, 0.08], [0.30, 0.30], [0.22, 0.86],
      [0.30, 1.02], [0.22, 1.12], [0.30, 1.38], [0.26, 1.48], [0, 1.50],
    ], 24)
  );
  const king: PiecePartSpec[] = [
    { geometry: baseGear, role: 'trim', pos: [0, 0, 0], scale: [1.08, 1.1, 1.08] },
    { geometry: kingBody, role: 'primary' },
    { geometry: midGear, role: 'trim', pos: [0, 1.00, 0], scale: [1.26, 1.05, 1.26] },
    { geometry: smallDialGear, role: 'trim', pos: [0, 0.64, 0.24], rot: [Math.PI / 2, 0, 0] },
    { geometry: smallDialGear, role: 'trim', pos: [0, 1.28, 0.26], rot: [Math.PI / 2, 0, 0] },
    { geometry: spireFinial, role: 'trim', pos: [0, 1.62, 0] },
  ];
  addRadialRingParts(king, crownSpire, 'trim', 4, 0.25, 1.52, 0.10, Math.PI / 4);

  return {
    setId: 'clockwork_lapis_royal',
    partsByType: { king, queen, rook, bishop, knight, pawn },
    dispose: tracker.dispose,
  };
}

export function createSculptedPieceSetPack(setId: SculptedSetId): SculptedPieceSetPack {
  switch (setId) {
    case 'lion_throne':
      return buildLionThroneSet();
    case 'citadel_cascades':
      return buildCitadelCascadesSet();
    case 'royal_court_sculpture':
      return buildRoyalCourtSculptureSet();
    case 'imperial_marble_ruby':
      return buildImperialMarbleRubySet();
    case 'clockwork_lapis_royal':
      return buildClockworkLapisRoyalSet();
  }
}

export function instantiateSculptedPieceModel(
  pack: SculptedPieceSetPack,
  type: ChessPieceType,
  materials: {
    primary: THREE.Material;
    trim: THREE.Material;
    steel: THREE.Material;
    accent: THREE.Material;
  }
): THREE.Group {
  const modelGroup = new THREE.Group();
  modelGroup.name = `SculptedPiece_${pack.setId}_${type}`;
  const specs = pack.partsByType[type] || [];

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const mat =
      spec.role === 'trim'
        ? materials.trim
        : spec.role === 'steel'
          ? materials.steel
          : spec.role === 'accent'
            ? materials.accent
            : materials.primary;
    const mesh = new THREE.Mesh(spec.geometry, mat);
    if (spec.pos) mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    if (spec.rot) mesh.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
    if (spec.scale) mesh.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    modelGroup.add(mesh);
  }

  return modelGroup;
}

// ============================================================================
// MONUMENTAL FULL-HEIGHT SCULPTED 3D CHESS TABLES & ARCHITECTURAL FRAMES
// Classic `gothic_sanctum` rests atop the Cathedral's Obsidian Altar (y=0.722..0.775).
// All 11 custom & sculpted boards replace the default altar with true full-height
// sculpted 3D chess tables grounded flush on the Cathedral floor (y=0.000..0.775),
// with zero obstruction over the 8x8 playing surface from any camera angle!
// ============================================================================
export type BoardArchitectureMotif =
  | 'gothic_sanctum'
  | 'lion_throne'
  | 'citadel_cascades'
  | 'colosseum_carved'
  | 'royal_court_sculpture'
  | 'imperial_marble_ruby'
  | 'clockwork_lapis_royal'
  | 'emerald_malachite'
  | 'glacial_crystal'
  | 'jade_dynasty'
  | 'volcanic_obsidian'
  | 'celestial_orrery';

/** Helper to populate an InstancedMesh cleanly and compute bounding sphere so nothing frustum-culls away */
function buildInstancedMeshes(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  transforms: {
    pos: [number, number, number];
    rot?: [number, number, number];
    scale?: [number, number, number];
    color?: number;
  }[],
  castShadow = false,
  receiveShadow = true
): THREE.InstancedMesh {
  const inst = new THREE.InstancedMesh(geometry, material, transforms.length);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let hasColor = false;
  for (let i = 0; i < transforms.length; i++) {
    const t = transforms[i];
    dummy.position.set(t.pos[0], t.pos[1], t.pos[2]);
    if (t.rot) dummy.rotation.set(t.rot[0], t.rot[1], t.rot[2]);
    else dummy.rotation.set(0, 0, 0);
    if (t.scale) dummy.scale.set(t.scale[0], t.scale[1], t.scale[2]);
    else dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    if (t.color !== undefined) {
      tmpColor.setHex(t.color);
      inst.setColorAt(i, tmpColor);
      hasColor = true;
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (hasColor && inst.instanceColor) {
    inst.instanceColor.needsUpdate = true;
  }
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  inst.computeBoundingSphere();
  return inst;
}

/** Shared helper: builds a sculpted gilded lion head medallion facing +Z */
function buildLionMedallionGroup(
  goldMat: THREE.Material,
  deepGoldMat: THREE.Material,
  backingMat: THREE.Material,
  geos: {
    wreathOuter: THREE.BufferGeometry;
    wreathInner: THREE.BufferGeometry;
    backDisc: THREE.BufferGeometry;
    maneRay: THREE.BufferGeometry;
    cranium: THREE.BufferGeometry;
    snout: THREE.BufferGeometry;
    brow: THREE.BufferGeometry;
    cheek: THREE.BufferGeometry;
  }
): THREE.Group {
  const g = new THREE.Group();

  const back = new THREE.Mesh(geos.backDisc, backingMat);
  back.rotation.x = Math.PI / 2;
  back.position.z = 0.008;
  g.add(back);

  const outer = new THREE.Mesh(geos.wreathOuter, goldMat);
  outer.position.z = 0.022;
  g.add(outer);

  const inner = new THREE.Mesh(geos.wreathInner, deepGoldMat);
  inner.position.z = 0.028;
  g.add(inner);

  // Radiant sculpted lion mane locks (14 rays)
  const rayCount = 14;
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2;
    const ray = new THREE.Mesh(geos.maneRay, deepGoldMat);
    ray.position.set(Math.cos(a) * 0.092, Math.sin(a) * 0.092, 0.032);
    ray.rotation.z = a - Math.PI / 2;
    ray.rotation.x = 0.22;
    g.add(ray);
  }

  // Regal lion face relief
  const head = new THREE.Mesh(geos.cranium, goldMat);
  head.scale.set(1.0, 1.08, 0.72);
  head.position.set(0, 0.012, 0.044);
  g.add(head);

  const brow = new THREE.Mesh(geos.brow, goldMat);
  brow.position.set(0, 0.038, 0.078);
  g.add(brow);

  const snout = new THREE.Mesh(geos.snout, goldMat);
  snout.scale.set(1.05, 0.82, 1.0);
  snout.position.set(0, -0.014, 0.088);
  g.add(snout);

  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(geos.cheek, goldMat);
    cheek.position.set(sx * 0.034, -0.026, 0.084);
    g.add(cheek);
  }

  return g;
}

/** Shared helper: builds a monumental seated gilded guardian lion (facing +Z, grounded at y=0, height ~0.46m) */
function buildSculptedGuardianLionGroup(
  goldMat: THREE.Material,
  deepGoldMat: THREE.Material,
  geos: {
    haunch: THREE.BufferGeometry;
    chest: THREE.BufferGeometry;
    maneLock: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    snout: THREE.BufferGeometry;
    brow: THREE.BufferGeometry;
    ear: THREE.BufferGeometry;
    foreleg: THREE.BufferGeometry;
    paw: THREE.BufferGeometry;
    toe: THREE.BufferGeometry;
  }
): THREE.Group {
  const lion = new THREE.Group();

  // Seated muscular hindquarters & sweeping chest
  const haunch = new THREE.Mesh(geos.haunch, deepGoldMat);
  haunch.position.set(0, 0.135, -0.04);
  haunch.scale.set(1.05, 1.15, 1.2);
  haunch.receiveShadow = true;
  lion.add(haunch);

  const chest = new THREE.Mesh(geos.chest, goldMat);
  chest.position.set(0, 0.255, 0.035);
  chest.rotation.x = 0.24;
  chest.scale.set(1.08, 1.18, 0.96);
  chest.receiveShadow = true;
  lion.add(chest);

  // Lush double-tier sculpted baroque mane framing the proud head
  const outerManeCount = 12;
  for (let i = 0; i < outerManeCount; i++) {
    const a = (i / outerManeCount) * Math.PI * 2;
    const lock = new THREE.Mesh(geos.maneLock, deepGoldMat);
    lock.position.set(
      Math.cos(a) * 0.118,
      0.345 + Math.sin(a) * 0.105,
      0.035 - Math.abs(Math.cos(a)) * 0.035
    );
    lock.rotation.set(-0.35 + Math.sin(a) * 0.25, Math.cos(a) * 0.4, a - Math.PI / 2);
    lock.scale.set(1.15, 1.35, 0.95);
    lion.add(lock);
  }
  const innerManeCount = 10;
  for (let i = 0; i < innerManeCount; i++) {
    const a = (i / innerManeCount) * Math.PI * 2 + 0.18;
    const lock = new THREE.Mesh(geos.maneLock, goldMat);
    lock.position.set(
      Math.cos(a) * 0.082,
      0.355 + Math.sin(a) * 0.078,
      0.078
    );
    lock.rotation.set(-0.22, Math.cos(a) * 0.3, a - Math.PI / 2);
    lock.scale.set(0.85, 1.0, 0.8);
    lion.add(lock);
  }

  // Proud sculpted lion head, brow, muzzle & ears
  const head = new THREE.Mesh(geos.head, goldMat);
  head.position.set(0, 0.365, 0.115);
  head.scale.set(0.96, 1.04, 1.05);
  lion.add(head);

  const brow = new THREE.Mesh(geos.brow, goldMat);
  brow.position.set(0, 0.398, 0.172);
  lion.add(brow);

  const snout = new THREE.Mesh(geos.snout, goldMat);
  snout.position.set(0, 0.348, 0.195);
  snout.rotation.x = 0.12;
  lion.add(snout);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(geos.ear, deepGoldMat);
    ear.position.set(sx * 0.068, 0.432, 0.095);
    ear.rotation.z = -sx * 0.35;
    lion.add(ear);

    // Muscular forelegs descending onto the baroque plinth
    const leg = new THREE.Mesh(geos.foreleg, goldMat);
    leg.position.set(sx * 0.084, 0.132, 0.125);
    leg.rotation.x = 0.28;
    leg.receiveShadow = true;
    lion.add(leg);

    // Sculpted lion paws resting firmly on y = 0
    const paw = new THREE.Mesh(geos.paw, goldMat);
    paw.position.set(sx * 0.088, 0.032, 0.205);
    paw.scale.set(1.05, 0.65, 1.45);
    paw.receiveShadow = true;
    lion.add(paw);

    for (let k = -1; k <= 1; k++) {
      const toe = new THREE.Mesh(geos.toe, deepGoldMat);
      toe.position.set(sx * 0.088 + k * 0.022, 0.022, 0.258);
      lion.add(toe);
    }
  }

  return lion;
}

export function buildSculptedBoardArchitecture(
  motif: BoardArchitectureMotif,
  boardSqSize: number,
  boardSurfaceY: number,
  mats: BoardMaterialBundle
): BoardArchitectureBuildResult {
  const tracker = createGeoTracker();
  const G = <T extends THREE.BufferGeometry>(g: T) => tracker.trackGeo(g);
  const M = <T extends THREE.Material>(m: T) => tracker.trackMat(m);
  const group = new THREE.Group();
  group.name = `BoardArch_${motif}`;

  const halfB = 4.0 * boardSqSize; // 1.36m
  const rimW = 0.06;
  const floorY = 0.0;

  // Common hairline accent inlay separating the 8x8 tiles from outer trim
  const inlayW = 0.018;
  const inlayH = 0.044;
  const inlayHGeo = G(new THREE.BoxGeometry(halfB * 2 + inlayW * 2, inlayH, inlayW));
  const inlayVGeo = G(new THREE.BoxGeometry(inlayW, inlayH, halfB * 2));
  for (const s of [-1, 1]) {
    const ih = new THREE.Mesh(inlayHGeo, mats.accentMat);
    ih.position.set(0, boardSurfaceY - inlayH * 0.45, s * (halfB + inlayW * 0.48));
    ih.receiveShadow = true;
    group.add(ih);

    const iv = new THREE.Mesh(inlayVGeo, mats.accentMat);
    iv.position.set(s * (halfB + inlayW * 0.48), boardSurfaceY - inlayH * 0.45, 0);
    iv.receiveShadow = true;
    group.add(iv);
  }

  // Helper: solid structural sub-deck directly beneath the 8x8 grid so tile seams never show floor below
  const addSolidUnderDeck = (deckMat: THREE.Material, halfSpan = halfB + 0.10, thickness = 0.055) => {
    const deckGeo = G(new THREE.BoxGeometry(halfSpan * 2, thickness, halfSpan * 2));
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(0, boardSurfaceY - 0.036 - thickness * 0.5, 0);
    deck.receiveShadow = true;
    group.add(deck);
  };

  // Helper: subtle radial grounding shadow disc on the Cathedral floor at y = 0.003
  const addFloorBasePlinth = (
    halfW: number,
    height: number,
    plinthMat: THREE.Material,
    trimMat?: THREE.Material,
    octagonal = false
  ) => {
    const geo = octagonal
      ? G(new THREE.CylinderGeometry(halfW * 0.96, halfW * 1.04, height, 8))
      : G(new THREE.BoxGeometry(halfW * 2, height, halfW * 2));
    const base = new THREE.Mesh(geo, plinthMat);
    if (octagonal) base.rotation.y = Math.PI / 8;
    base.position.set(0, floorY + height * 0.5, 0);
    base.receiveShadow = true;
    group.add(base);

    if (trimMat) {
      const capGeo = octagonal
        ? G(new THREE.CylinderGeometry(halfW * 0.99, halfW * 0.99, 0.018, 8))
        : G(new THREE.BoxGeometry(halfW * 2 + 0.03, 0.018, halfW * 2 + 0.03));
      const cap = new THREE.Mesh(capGeo, trimMat);
      if (octagonal) cap.rotation.y = Math.PI / 8;
      cap.position.set(0, floorY + height + 0.008, 0);
      cap.receiveShadow = true;
      group.add(cap);
    }
  };

  const corners: [number, number][] = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  // =========================================================================
  // 1. CITADEL & CASCADES — MONUMENTAL CARVED WOOD CASTLE & WATERFALLS TABLE
  // Full-height floor-to-board cliff fortress (y = 0.000..0.775)
  // =========================================================================
  if (motif === 'citadel_cascades') {
    const carvedOakMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x93693c,
        roughness: 0.60,
        metalness: 0.06,
      })
    );
    const agedWalnutMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x5c3e22,
        roughness: 0.72,
        metalness: 0.05,
      })
    );
    const cliffRockMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x6f4d2c,
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const deepTimberMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x26170c,
        roughness: 0.84,
        metalness: 0.04,
      })
    );
    const waterMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x9ce3f5,
        emissive: 0x24627a,
        emissiveIntensity: 0.42,
        roughness: 0.14,
        metalness: 0.14,
        transparent: true,
        opacity: 0.86,
      })
    );
    const foamMat = M(
      new THREE.MeshStandardMaterial({
        color: 0xe6f8ff,
        emissive: 0x3b7288,
        emissiveIntensity: 0.30,
        roughness: 0.34,
        metalness: 0.05,
        transparent: true,
        opacity: 0.82,
      })
    );

    addSolidUnderDeck(deepTimberMat, halfB + 0.24, 0.06);

    // 1A. Overhanging Multi-Tiered Carved Wooden Tabletop Cornice (y = 0.655..0.773)
    const outerHalf = halfB + 0.30; // 1.66m
    const topLipH = 0.044;
    const topHGeo = G(new THREE.BoxGeometry(outerHalf * 2, topLipH, 0.26));
    const topVGeo = G(new THREE.BoxGeometry(0.26, topLipH, (outerHalf - 0.26) * 2));
    const friezeGeo = G(new THREE.BoxGeometry(outerHalf * 2 - 0.10, 0.048, outerHalf * 2 - 0.10));
    const soffitGeo = G(new THREE.BoxGeometry(outerHalf * 2 - 0.18, 0.032, outerHalf * 2 - 0.18));

    for (const s of [-1, 1]) {
      const th = new THREE.Mesh(topHGeo, carvedOakMat);
      th.position.set(0, boardSurfaceY - topLipH * 0.5 - 0.002, s * (outerHalf - 0.13));
      th.receiveShadow = true;
      group.add(th);

      const tv = new THREE.Mesh(topVGeo, carvedOakMat);
      tv.position.set(s * (outerHalf - 0.13), boardSurfaceY - topLipH * 0.5 - 0.002, 0);
      tv.receiveShadow = true;
      group.add(tv);
    }

    const frieze = new THREE.Mesh(friezeGeo, agedWalnutMat);
    frieze.position.set(0, boardSurfaceY - 0.068, 0);
    frieze.receiveShadow = true;
    group.add(frieze);

    const soffit = new THREE.Mesh(soffitGeo, carvedOakMat);
    soffit.position.set(0, boardSurfaceY - 0.104, 0);
    soffit.receiveShadow = true;
    group.add(soffit);

    // Carved Wooden Dentil Corbels lining all 4 sides under the overhanging cornice (InstancedMesh)
    const dentilGeo = G(new THREE.BoxGeometry(0.055, 0.036, 0.045));
    const dentilList: { pos: [number, number, number]; rot?: [number, number, number] }[] = [];
    for (let i = -10; i <= 10; i++) {
      const off = i * 0.145;
      for (const s of [-1, 1]) {
        dentilList.push({ pos: [off, boardSurfaceY - 0.072, s * (outerHalf - 0.035)] });
        dentilList.push({
          pos: [s * (outerHalf - 0.035), boardSurfaceY - 0.072, off],
          rot: [0, Math.PI / 2, 0],
        });
      }
    }
    group.add(buildInstancedMeshes(dentilGeo, carvedOakMat, dentilList));

    // 1B. Sculpted Craggy Mountain Cliff Core rising from floor (y = 0.0..0.66)
    const coreGeo = G(new THREE.CylinderGeometry(1.74, 1.92, 0.655, 4));
    coreGeo.rotateY(Math.PI / 4);
    const core = new THREE.Mesh(coreGeo, cliffRockMat);
    core.position.set(0, 0.328, 0);
    core.receiveShadow = true;
    group.add(core);

    // Upper craggy cliff ribs & rocky overhangs directly under the cornice (y = 0.38..0.66)
    const cragRibGeo = G(new THREE.DodecahedronGeometry(0.145, 0));
    const cragTransforms: {
      pos: [number, number, number];
      rot: [number, number, number];
      scale: [number, number, number];
    }[] = [];
    for (let i = -5; i <= 5; i++) {
      const off = i * 0.25;
      const jitter = Math.sin(i * 2.7) * 0.04;
      for (const s of [-1, 1]) {
        cragTransforms.push({
          pos: [off, 0.54 + jitter, s * (1.36 + Math.abs(Math.cos(i * 1.9)) * 0.08)],
          rot: [i * 0.4, i * 0.7, 0.2],
          scale: [1.15, 1.55, 0.72],
        });
        cragTransforms.push({
          pos: [s * (1.36 + Math.abs(Math.sin(i * 1.7)) * 0.08), 0.54 - jitter, off],
          rot: [0.2, i * 0.6, i * 0.4],
          scale: [0.72, 1.55, 1.15],
        });
      }
    }
    group.add(buildInstancedMeshes(cragRibGeo, cliffRockMat, cragTransforms));

    // 1C. Crenellated Curtain Fortress Walls & Battlement Merlons (y = 0.06..0.44)
    const wallDist = 1.44;
    const curtainGeo = G(new THREE.BoxGeometry(2.88, 0.34, 0.16));
    const curtainSideGeo = G(new THREE.BoxGeometry(0.16, 0.34, 2.88));
    for (const s of [-1, 1]) {
      const cwH = new THREE.Mesh(curtainGeo, carvedOakMat);
      cwH.position.set(0, 0.24, s * wallDist);
      cwH.receiveShadow = true;
      group.add(cwH);

      const cwV = new THREE.Mesh(curtainSideGeo, carvedOakMat);
      cwV.position.set(s * wallDist, 0.24, 0);
      cwV.receiveShadow = true;
      group.add(cwV);
    }

    // Battlement merlons along the 4 fortress curtain walls + upper keep parapet
    const merlonGeo = G(new THREE.BoxGeometry(0.072, 0.068, 0.068));
    const merlonList: { pos: [number, number, number]; rot?: [number, number, number] }[] = [];
    for (let i = -9; i <= 9; i++) {
      const off = i * 0.145;
      if (Math.abs(off) < 0.26) continue; // Gatehouse arch space
      for (const s of [-1, 1]) {
        merlonList.push({ pos: [off, 0.438, s * (wallDist + 0.055)] });
        merlonList.push({
          pos: [s * (wallDist + 0.055), 0.438, off],
          rot: [0, Math.PI / 2, 0],
        });
      }
    }
    group.add(buildInstancedMeshes(merlonGeo, carvedOakMat, merlonList));

    // 1D. 4 Tall Cylindrical Corner Watchtowers (LatheGeometry, y = 0.0..0.855, at ±1.58m)
    const mainTowerProfile = G(
      makeLathe(
        [
          [0, 0.0],
          [0.20, 0.0],
          [0.18, 0.14],
          [0.148, 0.20],
          [0.142, 0.38],
          [0.156, 0.40],
          [0.140, 0.42],
          [0.136, 0.56],
          [0.172, 0.60],
          [0.176, 0.655],
          [0.145, 0.655],
          [0, 0.655],
        ],
        16
      )
    );
    const mainRoofGeo = G(new THREE.ConeGeometry(0.205, 0.185, 16));
    const flagPoleGeo = G(new THREE.CylinderGeometry(0.007, 0.009, 0.072, 6));
    const flagClothGeo = G(new THREE.BoxGeometry(0.062, 0.026, 0.008));
    const slitGeo = G(new THREE.BoxGeometry(0.026, 0.085, 0.04));

    const cornerDist = 1.58;
    for (const [sx, sz] of corners) {
      const cx = sx * cornerDist;
      const cz = sz * cornerDist;

      const tower = new THREE.Mesh(mainTowerProfile, carvedOakMat);
      tower.position.set(cx, floorY, cz);
      tower.receiveShadow = true;
      group.add(tower);

      const roof = new THREE.Mesh(mainRoofGeo, agedWalnutMat);
      roof.position.set(cx, 0.742, cz);
      roof.receiveShadow = true;
      group.add(roof);

      const pole = new THREE.Mesh(flagPoleGeo, mats.goldMat);
      pole.position.set(cx, 0.845, cz);
      group.add(pole);

      const cloth = new THREE.Mesh(flagClothGeo, mats.goldMat);
      cloth.position.set(cx + sx * 0.032, 0.864, cz);
      group.add(cloth);

      // Recessed arrow-slit windows facing outward
      const diag = Math.atan2(sz, sx);
      for (const ySlit of [0.30, 0.50]) {
        const slit = new THREE.Mesh(slitGeo, deepTimberMat);
        slit.position.set(cx + Math.cos(diag) * 0.136, ySlit, cz + Math.sin(diag) * 0.136);
        slit.rotation.y = -diag + Math.PI / 2;
        group.add(slit);
      }
    }

    // 1E. 8 Flanking Gatehouse Turrets (y = 0.04..0.67) + 8 Secondary Cliff Turrets (y = 0.34..0.64)
    const gateTurretBody = G(
      makeLathe(
        [
          [0, 0],
          [0.135, 0],
          [0.115, 0.14],
          [0.108, 0.42],
          [0.132, 0.46],
          [0.132, 0.51],
          [0, 0.51],
        ],
        14
      )
    );
    const gateTurretRoof = G(new THREE.ConeGeometry(0.148, 0.145, 14));
    const miniTurretBody = G(new THREE.CylinderGeometry(0.072, 0.084, 0.21, 10));
    const miniTurretRoof = G(new THREE.ConeGeometry(0.095, 0.105, 10));

    const faceOrientations: { x: number; z: number; ry: number }[] = [
      { x: 0, z: wallDist + 0.06, ry: 0 },
      { x: 0, z: -(wallDist + 0.06), ry: Math.PI },
      { x: wallDist + 0.06, z: 0, ry: Math.PI / 2 },
      { x: -(wallDist + 0.06), z: 0, ry: -Math.PI / 2 },
    ];

    // 1F. 4 Centered Arched Fortress Gateways & Wide 7-Step Wooden Staircases descending to Cathedral floor
    const gateDoorGeo = G(new THREE.BoxGeometry(0.32, 0.24, 0.07));
    const gateArchRingGeo = G(new THREE.TorusGeometry(0.175, 0.036, 8, 16, Math.PI));
    const gateJambGeo = G(new THREE.BoxGeometry(0.065, 0.25, 0.11));
    const stairRailGeo = G(new THREE.BoxGeometry(0.058, 0.095, 0.36));
    const stairSteps = Array.from({ length: 7 }, (_, idx) =>
      G(new THREE.BoxGeometry(0.38 + idx * 0.022, 0.034, 0.068))
    );

    for (const f of faceOrientations) {
      const fg = new THREE.Group();
      fg.position.set(f.x, floorY, f.z);
      fg.rotation.y = f.ry;

      // Twin Gatehouse Turrets flanking the grand entrance
      for (const sideX of [-0.42, 0.42]) {
        const gt = new THREE.Mesh(gateTurretBody, carvedOakMat);
        gt.position.set(sideX, 0.03, 0.02);
        gt.receiveShadow = true;
        fg.add(gt);

        const gr = new THREE.Mesh(gateTurretRoof, agedWalnutMat);
        gr.position.set(sideX, 0.605, 0.02);
        gr.receiveShadow = true;
        fg.add(gr);
      }

      // Twin Upper Keep Turrets tucked along the cliffside between gatehouse & corners
      for (const sideX of [-0.88, 0.88]) {
        const mt = new THREE.Mesh(miniTurretBody, carvedOakMat);
        mt.position.set(sideX, 0.45, -0.05);
        fg.add(mt);

        const mr = new THREE.Mesh(miniTurretRoof, agedWalnutMat);
        mr.position.set(sideX, 0.60, -0.05);
        fg.add(mr);
      }

      // Recessed Dark Oak Arched Fortress Portal
      const door = new THREE.Mesh(gateDoorGeo, deepTimberMat);
      door.position.set(0, 0.31, -0.01);
      fg.add(door);

      const arch = new THREE.Mesh(gateArchRingGeo, agedWalnutMat);
      arch.position.set(0, 0.34, 0.03);
      fg.add(arch);

      for (const sx of [-1, 1]) {
        const jamb = new THREE.Mesh(gateJambGeo, agedWalnutMat);
        jamb.position.set(sx * 0.175, 0.25, 0.03);
        fg.add(jamb);

        const rail = new THREE.Mesh(stairRailGeo, cliffRockMat);
        rail.position.set(sx * 0.255, 0.135, 0.205);
        rail.rotation.x = 0.42;
        rail.receiveShadow = true;
        fg.add(rail);
      }

      // 7-Step Wide Carved Wooden Staircase descending cleanly down to y = 0.000
      for (let st = 0; st < stairSteps.length; st++) {
        const stepMesh = new THREE.Mesh(stairSteps[st], carvedOakMat);
        stepMesh.position.set(0, 0.228 - st * 0.035, 0.065 + st * 0.054);
        stepMesh.receiveShadow = true;
        fg.add(stepMesh);
      }

      group.add(fg);
    }

    // 1G. Craggy Carved Rock Outcrops & 8 Shimmering Waterfalls + Reflective Base Moat Pools
    const boulderGeo = G(new THREE.DodecahedronGeometry(0.115, 0));
    const boulderList: {
      pos: [number, number, number];
      rot: [number, number, number];
      scale: [number, number, number];
    }[] = [];
    const cascadeGeo = G(new THREE.BoxGeometry(0.11, 0.29, 0.032));
    const foamGeo = G(new THREE.SphereGeometry(0.075, 10, 8));
    const poolGeo = G(new THREE.CylinderGeometry(0.18, 0.20, 0.012, 16));

    for (const [sx, sz] of corners) {
      const cx = sx * cornerDist;
      const cz = sz * cornerDist;
      const diag = Math.atan2(sz, sx);

      // Cluster of rugged boulders grounding every corner watchtower (yaw-rotated so bottoms stay >= y=0)
      const offsets: [number, number, number, number, number][] = [
        [0.0, 0.088, 0.0, 1.38, 0.76],
        [Math.cos(diag) * 0.15, 0.072, Math.sin(diag) * 0.15, 1.18, 0.62],
        [Math.cos(diag + 0.58) * 0.20, 0.085, Math.sin(diag + 0.58) * 0.20, 1.22, 0.72],
        [Math.cos(diag - 0.58) * 0.20, 0.085, Math.sin(diag - 0.58) * 0.20, 1.22, 0.72],
        [Math.cos(diag + 0.98) * 0.30, 0.075, Math.sin(diag + 0.98) * 0.30, 1.12, 0.64],
        [Math.cos(diag - 0.98) * 0.30, 0.075, Math.sin(diag - 0.98) * 0.30, 1.12, 0.64],
      ];
      for (let b = 0; b < offsets.length; b++) {
        const [ox, oy, oz, scXZ, scY] = offsets[b];
        boulderList.push({
          pos: [cx + ox, oy, cz + oz],
          rot: [0, diag + b * 0.7, 0],
          scale: [scXZ, scY, scXZ * 0.92],
        });
      }

      // Twin Waterfalls flanking each corner watchtower spilling from rocky clefts into moat pools
      for (const deltaA of [-0.66, 0.66]) {
        const a = diag + deltaA;
        const wx = cx + Math.cos(a) * 0.24;
        const wz = cz + Math.sin(a) * 0.24;

        const cascade = new THREE.Mesh(cascadeGeo, waterMat);
        cascade.position.set(wx, 0.165, wz);
        cascade.rotation.y = -a + Math.PI / 2;
        cascade.rotation.x = 0.22;
        group.add(cascade);

        const foam = new THREE.Mesh(foamGeo, foamMat);
        foam.scale.set(1.2, 0.46, 1.0);
        foam.position.set(wx + Math.cos(a) * 0.05, 0.036, wz + Math.sin(a) * 0.05);
        group.add(foam);

        const pool = new THREE.Mesh(poolGeo, waterMat);
        pool.position.set(wx + Math.cos(a) * 0.07, 0.008, wz + Math.sin(a) * 0.07);
        group.add(pool);
      }
    }
    group.add(buildInstancedMeshes(boulderGeo, cliffRockMat, boulderList));

    // =========================================================================
    // 2. LION THRONE — MONUMENTAL BAROQUE X-PEDESTAL & GUARDIAN LIONS TABLE
    // Full-height floor-to-board museum marquetry chess table (y = 0.000..0.775)
    // =========================================================================
  } else if (motif === 'lion_throne') {
    const royalWalnutMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x28150d,
        roughness: 0.28,
        metalness: 0.18,
      })
    );
    const crimsonEnamelMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x76121b,
        emissive: 0x1e0306,
        emissiveIntensity: 0.20,
        roughness: 0.24,
        metalness: 0.22,
      })
    );
    const baroqueGoldMat = M(
      new THREE.MeshStandardMaterial({
        color: 0xe8bc48,
        emissive: 0x261904,
        emissiveIntensity: 0.12,
        roughness: 0.22,
        metalness: 0.88,
      })
    );
    const antiqueGoldMat = M(
      new THREE.MeshStandardMaterial({
        color: 0xc8972c,
        emissive: 0x1c1203,
        emissiveIntensity: 0.10,
        roughness: 0.30,
        metalness: 0.82,
      })
    );

    addSolidUnderDeck(royalWalnutMat, halfB + 0.26, 0.068);

    // 2A. Thick Ornate Marquetry Tabletop with Crimson Scroll Panels & Gilded Moldings (y = 0.668..0.773)
    const outerHalf = halfB + 0.30; // 1.66m
    const panelW = 0.20;
    const panelH = 0.044;
    const hPanelGeo = G(new THREE.BoxGeometry(outerHalf * 2 - 0.06, panelH, panelW));
    const vPanelGeo = G(new THREE.BoxGeometry(panelW, panelH, (outerHalf - panelW - 0.03) * 2));
    const lipW = 0.048;
    const hLipGeo = G(new THREE.BoxGeometry(outerHalf * 2 + lipW * 2, 0.064, lipW));
    const vLipGeo = G(new THREE.BoxGeometry(lipW, 0.064, outerHalf * 2));

    for (const s of [-1, 1]) {
      const hp = new THREE.Mesh(hPanelGeo, crimsonEnamelMat);
      hp.position.set(0, boardSurfaceY - 0.026, s * (halfB + rimW + panelW * 0.5));
      hp.receiveShadow = true;
      group.add(hp);

      const vp = new THREE.Mesh(vPanelGeo, crimsonEnamelMat);
      vp.position.set(s * (halfB + rimW + panelW * 0.5), boardSurfaceY - 0.026, 0);
      vp.receiveShadow = true;
      group.add(vp);

      const hl = new THREE.Mesh(hLipGeo, royalWalnutMat);
      hl.position.set(0, boardSurfaceY - 0.034, s * (outerHalf + lipW * 0.35));
      hl.receiveShadow = true;
      group.add(hl);

      const vl = new THREE.Mesh(vLipGeo, royalWalnutMat);
      vl.position.set(s * (outerHalf + lipW * 0.35), boardSurfaceY - 0.034, 0);
      vl.receiveShadow = true;
      group.add(vl);
    }

    // Double gilded tabletop cornice moldings + under-bevel beading
    const topTrimGeo = G(new THREE.BoxGeometry(outerHalf * 2 + 0.11, 0.016, outerHalf * 2 + 0.11));
    const topTrim = new THREE.Mesh(topTrimGeo, baroqueGoldMat);
    topTrim.position.set(0, boardSurfaceY - 0.068, 0);
    group.add(topTrim);

    const subCorniceGeo = G(new THREE.BoxGeometry(outerHalf * 2 - 0.08, 0.036, outerHalf * 2 - 0.08));
    const subCornice = new THREE.Mesh(subCorniceGeo, royalWalnutMat);
    subCornice.position.set(0, boardSurfaceY - 0.092, 0);
    group.add(subCornice);

    // Golden marquetry scrollwork beads along tabletop perimeter
    const beadGeo = G(new THREE.SphereGeometry(0.015, 8, 6));
    const beadList: { pos: [number, number, number] }[] = [];
    for (let i = -9; i <= 9; i++) {
      const off = i * 0.165;
      for (const s of [-1, 1]) {
        beadList.push({ pos: [off, boardSurfaceY - 0.056, s * (outerHalf + 0.044)] });
        beadList.push({ pos: [s * (outerHalf + 0.044), boardSurfaceY - 0.056, off] });
      }
    }
    group.add(buildInstancedMeshes(beadGeo, baroqueGoldMat, beadList));

    // 4 Side Oval Heraldic Lion Medallions on Tabletop Rails
    const medRimGeo = G(new THREE.CylinderGeometry(0.098, 0.108, 0.022, 18));
    const medBossGeo = G(new THREE.SphereGeometry(0.056, 14, 10));
    const medHaloGeo = G(new THREE.TorusGeometry(0.078, 0.013, 8, 20));
    const medDist = halfB + rimW + panelW * 0.5;
    for (const [mx, mz] of [
      [0, -medDist],
      [0, medDist],
      [-medDist, 0],
      [medDist, 0],
    ]) {
      const rim = new THREE.Mesh(medRimGeo, royalWalnutMat);
      rim.position.set(mx, boardSurfaceY - 0.002, mz);
      group.add(rim);

      const halo = new THREE.Mesh(medHaloGeo, baroqueGoldMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(mx, boardSurfaceY + 0.011, mz);
      group.add(halo);

      const boss = new THREE.Mesh(medBossGeo, baroqueGoldMat);
      boss.scale.set(1, 0.5, 1);
      boss.position.set(mx, boardSurfaceY + 0.009, mz);
      group.add(boss);
    }

    // 4 Prominent Sculpted Gilded Corner Lion-Paw Acanthus Clasps
    const pawPlinthGeo = G(new THREE.CylinderGeometry(0.098, 0.128, 0.088, 10));
    const clawGeo = G(new THREE.SphereGeometry(0.052, 12, 10));
    const cornerD = outerHalf + 0.025;
    for (const [sx, sz] of corners) {
      const cx = sx * cornerD;
      const cz = sz * cornerD;
      const plinth = new THREE.Mesh(pawPlinthGeo, baroqueGoldMat);
      plinth.position.set(cx, boardSurfaceY - 0.028, cz);
      plinth.receiveShadow = true;
      group.add(plinth);

      for (let k = -1; k <= 1; k++) {
        const angle = Math.atan2(sz, sx) + k * 0.36;
        const claw = new THREE.Mesh(clawGeo, baroqueGoldMat);
        claw.scale.set(1.25, 0.82, 0.92);
        claw.position.set(
          cx + Math.cos(angle) * 0.074,
          boardSurfaceY - 0.002,
          cz + Math.sin(angle) * 0.074
        );
        group.add(claw);
      }
    }

    // 2B. Stepped Molded Royal Baroque Base Plinth on Cathedral Floor (y = 0.000..0.115)
    addFloorBasePlinth(1.26, 0.055, royalWalnutMat, baroqueGoldMat, false);
    const upperPlinthGeo = G(new THREE.BoxGeometry(2.30, 0.052, 2.30));
    const upperPlinth = new THREE.Mesh(upperPlinthGeo, royalWalnutMat);
    upperPlinth.position.set(0, 0.082, 0);
    upperPlinth.receiveShadow = true;
    group.add(upperPlinth);

    const upperPlinthTrimGeo = G(new THREE.BoxGeometry(2.34, 0.016, 2.34));
    const upperPlinthTrim = new THREE.Mesh(upperPlinthTrimGeo, baroqueGoldMat);
    upperPlinthTrim.position.set(0, 0.112, 0);
    group.add(upperPlinthTrim);

    // 4 Flared Gilded Baroque Scroll Corner Feet on the Floor Plinth
    const footGeo = G(new THREE.BoxGeometry(0.28, 0.105, 0.28));
    const footScrollGeo = G(new THREE.TorusGeometry(0.052, 0.018, 8, 14));
    for (const [sx, sz] of corners) {
      const ft = new THREE.Mesh(footGeo, royalWalnutMat);
      ft.position.set(sx * 1.24, 0.0525, sz * 1.24);
      ft.rotation.y = Math.PI / 4;
      ft.receiveShadow = true;
      group.add(ft);

      const sc = new THREE.Mesh(footScrollGeo, baroqueGoldMat);
      sc.position.set(sx * 1.32, 0.072, sz * 1.32);
      sc.rotation.y = Math.atan2(sx, sz);
      group.add(sc);
    }

    // 2C. Dramatic Baroque X-Frame Hourglass Pedestal (y = 0.115..0.668)
    // Solid recessed dark central hourglass spine so there is rich sculptural shadow depth
    const spineGeo = G(
      makeLathe(
        [
          [0, 0.11],
          [0.86, 0.11],
          [0.64, 0.24],
          [0.48, 0.39],
          [0.66, 0.54],
          [0.92, 0.67],
          [0, 0.67],
        ],
        8
      )
    );
    const spine = new THREE.Mesh(spineGeo, royalWalnutMat);
    spine.rotation.y = Math.PI / 8;
    spine.receiveShadow = true;
    group.add(spine);

    // Sculpted X-Facade Wings (all 4 cardinal faces: N, S, E, W)
    const xBeamGeo = G(new THREE.BoxGeometry(0.145, 0.96, 0.18));
    const xBeamGoldGeo = G(new THREE.BoxGeometry(0.168, 0.96, 0.036));
    const triPanelShape = new THREE.Shape();
    triPanelShape.moveTo(-0.46, 0);
    triPanelShape.lineTo(0.46, 0);
    triPanelShape.lineTo(0, 0.255);
    triPanelShape.closePath();
    const triPanelGeo = G(
      new THREE.ExtrudeGeometry(triPanelShape, {
        depth: 0.06,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      })
    );
    triPanelGeo.center();

    const scrollFiligreeGeo = G(new THREE.TorusGeometry(0.062, 0.012, 8, 16));

    // Shared Lion Medallion Geometries
    const lionMedGeos = {
      wreathOuter: G(new THREE.TorusGeometry(0.165, 0.024, 10, 24)),
      wreathInner: G(new THREE.TorusGeometry(0.132, 0.014, 8, 20)),
      backDisc: G(new THREE.CylinderGeometry(0.155, 0.155, 0.024, 20)),
      maneRay: G(new THREE.ConeGeometry(0.026, 0.068, 5)),
      cranium: G(new THREE.SphereGeometry(0.072, 14, 12)),
      snout: G(new THREE.BoxGeometry(0.056, 0.048, 0.052)),
      brow: G(new THREE.BoxGeometry(0.088, 0.024, 0.036)),
      cheek: G(new THREE.SphereGeometry(0.026, 10, 8)),
    };

    const xFacings: { x: number; z: number; ry: number }[] = [
      { x: 0, z: 0.86, ry: 0 },
      { x: 0, z: -0.86, ry: Math.PI },
      { x: 0.86, z: 0, ry: Math.PI / 2 },
      { x: -0.86, z: 0, ry: -Math.PI / 2 },
    ];

    for (const f of xFacings) {
      const xg = new THREE.Group();
      xg.position.set(f.x, 0, f.z);
      xg.rotation.y = f.ry;

      // Crossed baroque X-frame beams + gilded face strips
      for (const tilt of [-0.76, 0.76]) {
        const beam = new THREE.Mesh(xBeamGeo, royalWalnutMat);
        beam.position.set(0, 0.39, 0);
        beam.rotation.z = tilt;
        beam.receiveShadow = true;
        xg.add(beam);

        const goldStrip = new THREE.Mesh(xBeamGoldGeo, baroqueGoldMat);
        goldStrip.position.set(0, 0.39, 0.082);
        goldStrip.rotation.z = tilt;
        xg.add(goldStrip);
      }

      // Lower Crimson Enamel Relief Triangle + Gilded Scrollwork
      const lowerTri = new THREE.Mesh(triPanelGeo, crimsonEnamelMat);
      lowerTri.position.set(0, 0.225, 0.025);
      xg.add(lowerTri);

      const lowerScroll = new THREE.Mesh(scrollFiligreeGeo, baroqueGoldMat);
      lowerScroll.position.set(0, 0.205, 0.068);
      xg.add(lowerScroll);

      // Upper Crimson Enamel Relief Triangle (inverted)
      const upperTri = new THREE.Mesh(triPanelGeo, crimsonEnamelMat);
      upperTri.position.set(0, 0.565, 0.025);
      upperTri.rotation.z = Math.PI;
      xg.add(upperTri);

      const upperScroll = new THREE.Mesh(scrollFiligreeGeo, baroqueGoldMat);
      upperScroll.position.set(0, 0.585, 0.068);
      xg.add(upperScroll);

      // Central Framed Circular Gilded Lion-Head Medallion right at the X-intersection
      const med = buildLionMedallionGroup(
        baroqueGoldMat,
        antiqueGoldMat,
        royalWalnutMat,
        lionMedGeos
      );
      med.position.set(0, 0.39, 0.095);
      xg.add(med);

      group.add(xg);
    }

    // 2D. 4 Monumental Sculpted Gilded Guardian Lions Nestled in the 4 Diagonal X-Cradles
    // (Visible as a pair flanking the central lion medallion from EVERY cardinal viewpoint!)
    const guardianLionGeos = {
      haunch: G(new THREE.SphereGeometry(0.125, 14, 12)),
      chest: G(new THREE.SphereGeometry(0.118, 14, 12)),
      maneLock: G(new THREE.ConeGeometry(0.036, 0.095, 6)),
      head: G(new THREE.SphereGeometry(0.092, 14, 12)),
      snout: G(new THREE.BoxGeometry(0.072, 0.058, 0.078)),
      brow: G(new THREE.BoxGeometry(0.105, 0.028, 0.044)),
      ear: G(new THREE.ConeGeometry(0.026, 0.044, 6)),
      foreleg: G(new THREE.CylinderGeometry(0.038, 0.048, 0.22, 10)),
      paw: G(new THREE.SphereGeometry(0.048, 12, 10)),
      toe: G(new THREE.SphereGeometry(0.018, 8, 6)),
    };

    for (const [sx, sz] of corners) {
      const lion = buildSculptedGuardianLionGroup(
        baroqueGoldMat,
        antiqueGoldMat,
        guardianLionGeos
      );
      lion.position.set(sx * 0.78, 0.118, sz * 0.78);
      lion.rotation.y = Math.atan2(sx, sz);
      lion.scale.setScalar(1.06);
      group.add(lion);
    }

    // =========================================================================
    // 3. COLOSSEUM CARVED (NEW!) — MONUMENTAL CARVED WOOD ROMAN COLOSSEUM TABLE
    // 3 stacked tiers of arched Roman colonnades + 4 grand portals & stairs (y = 0..0.775)
    // =========================================================================
  } else if (motif === 'colosseum_carved') {
    const oakLightMat = M(
      new THREE.MeshStandardMaterial({
        color: 0xa47846,
        roughness: 0.56,
        metalness: 0.06,
      })
    );
    const walnutMidMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x6a4929,
        roughness: 0.66,
        metalness: 0.06,
      })
    );
    const deepArchMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x1e130a,
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    const cobbleMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x785636,
        roughness: 0.80,
        metalness: 0.05,
      })
    );

    addSolidUnderDeck(deepArchMat, halfB + 0.24, 0.06);

    // 3A. Square Overhanging Carved Oak Cornice (y = 0.675..0.773, ±1.64m)
    const outerHalf = halfB + 0.28; // 1.64m
    const hCorniceGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.046, 0.24));
    const vCorniceGeo = G(new THREE.BoxGeometry(0.24, 0.046, (outerHalf - 0.24) * 2));
    for (const s of [-1, 1]) {
      const hc = new THREE.Mesh(hCorniceGeo, oakLightMat);
      hc.position.set(0, boardSurfaceY - 0.025, s * (outerHalf - 0.12));
      hc.receiveShadow = true;
      group.add(hc);

      const vc = new THREE.Mesh(vCorniceGeo, oakLightMat);
      vc.position.set(s * (outerHalf - 0.12), boardSurfaceY - 0.025, 0);
      vc.receiveShadow = true;
      group.add(vc);
    }

    const underFriezeGeo = G(new THREE.BoxGeometry(outerHalf * 2 - 0.14, 0.052, outerHalf * 2 - 0.14));
    const underFrieze = new THREE.Mesh(underFriezeGeo, walnutMidMat);
    underFrieze.position.set(0, boardSurfaceY - 0.072, 0);
    underFrieze.receiveShadow = true;
    group.add(underFrieze);

    // 3B. Carved Cobblestone & Rocky Amphitheater Plinth on Floor (y = 0.000..0.085)
    const baseRingGeo = G(new THREE.CylinderGeometry(1.52, 1.62, 0.085, 24));
    const baseRing = new THREE.Mesh(baseRingGeo, cobbleMat);
    baseRing.position.set(0, 0.0425, 0);
    baseRing.receiveShadow = true;
    group.add(baseRing);

    // Sculpted cobblestones hugging the outer amphitheater base
    const stoneGeo = G(new THREE.DodecahedronGeometry(0.085, 0));
    const stoneList: {
      pos: [number, number, number];
      rot: [number, number, number];
      scale: [number, number, number];
    }[] = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      // Leave room for the 4 cardinal stone staircases
      const mod = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
      if (mod < 0.24 || mod > Math.PI / 2 - 0.24) continue;
      const r = 1.54 + (i % 2) * 0.05;
      stoneList.push({
        pos: [Math.cos(a) * r, 0.056, Math.sin(a) * r],
        rot: [0, a, 0],
        scale: [1.22, 0.62, 1.02],
      });
    }
    group.add(buildInstancedMeshes(stoneGeo, walnutMidMat, stoneList));

    // 3C. Recessed Dark Amphitheater Drum + 3 Stacked Carved Colosseum Colonnade Tiers (y = 0.085..0.675)
    const innerDrumGeo = G(new THREE.CylinderGeometry(1.36, 1.40, 0.59, 24));
    const innerDrum = new THREE.Mesh(innerDrumGeo, deepArchMat);
    innerDrum.position.set(0, 0.38, 0);
    group.add(innerDrum);

    const tierRingGeo = G(new THREE.CylinderGeometry(1.48, 1.46, 0.038, 28));
    const tierHeights = [0.095, 0.285, 0.475, 0.662];
    for (const ty of tierHeights) {
      const ring = new THREE.Mesh(tierRingGeo, oakLightMat);
      ring.position.set(0, ty, 0);
      ring.receiveShadow = true;
      group.add(ring);
    }

    // 24 Roman Pilasters & Arches per Tier (72 arches total via InstancedMesh!)
    const pilasterGeo = G(new THREE.BoxGeometry(0.085, 0.175, 0.135));
    const archCrownGeo = G(new THREE.TorusGeometry(0.115, 0.028, 8, 14, Math.PI));
    const spandrelGeo = G(new THREE.BoxGeometry(0.28, 0.055, 0.11));

    const pilasterList: { pos: [number, number, number]; rot: [number, number, number] }[] = [];
    const archList: { pos: [number, number, number]; rot: [number, number, number] }[] = [];
    const spandrelList: { pos: [number, number, number]; rot: [number, number, number] }[] = [];

    const bayCount = 24;
    for (let tier = 0; tier < 3; tier++) {
      const yCenter = 0.19 + tier * 0.19;
      const rad = 1.415 - tier * 0.012;
      for (let b = 0; b < bayCount; b++) {
        const aPil = (b / bayCount) * Math.PI * 2;
        const aBay = ((b + 0.5) / bayCount) * Math.PI * 2;
        pilasterList.push({
          pos: [Math.cos(aPil) * rad, yCenter, Math.sin(aPil) * rad],
          rot: [0, -aPil + Math.PI / 2, 0],
        });
        archList.push({
          pos: [Math.cos(aBay) * (rad + 0.01), yCenter + 0.008, Math.sin(aBay) * (rad + 0.01)],
          rot: [0, -aBay + Math.PI / 2, 0],
        });
        spandrelList.push({
          pos: [Math.cos(aBay) * (rad - 0.005), yCenter + 0.068, Math.sin(aBay) * (rad - 0.005)],
          rot: [0, -aBay + Math.PI / 2, 0],
        });
      }
    }
    group.add(buildInstancedMeshes(pilasterGeo, oakLightMat, pilasterList));
    group.add(buildInstancedMeshes(archCrownGeo, walnutMidMat, archList));
    group.add(buildInstancedMeshes(spandrelGeo, oakLightMat, spandrelList));

    // 3D. 4 Grand Cardinal Roman Temple Portals & Stepped Stone Staircases (N, S, E, W)
    const portalFrameGeo = G(new THREE.BoxGeometry(0.46, 0.24, 0.16));
    const portalRecessGeo = G(new THREE.BoxGeometry(0.28, 0.21, 0.18));
    const romanSteps = Array.from({ length: 5 }, (_, i) =>
      G(new THREE.BoxGeometry(0.42 + i * 0.03, 0.032, 0.068))
    );
    for (const f of [
      { x: 0, z: 1.44, ry: 0 },
      { x: 0, z: -1.44, ry: Math.PI },
      { x: 1.44, z: 0, ry: Math.PI / 2 },
      { x: -1.44, z: 0, ry: -Math.PI / 2 },
    ]) {
      const pg = new THREE.Group();
      pg.position.set(f.x, 0, f.z);
      pg.rotation.y = f.ry;

      const frame = new THREE.Mesh(portalFrameGeo, oakLightMat);
      frame.position.set(0, 0.18, 0.02);
      frame.receiveShadow = true;
      pg.add(frame);

      const rec = new THREE.Mesh(portalRecessGeo, deepArchMat);
      rec.position.set(0, 0.17, 0.025);
      pg.add(rec);

      for (let st = 0; st < romanSteps.length; st++) {
        const sm = new THREE.Mesh(romanSteps[st], cobbleMat);
        sm.position.set(0, 0.145 - st * 0.031, 0.10 + st * 0.055);
        sm.receiveShadow = true;
        pg.add(sm);
      }

      group.add(pg);
    }

    // 3E. 4 Carved Corner Corbel Capitals supporting the overhanging square board corners
    const cornerCorbelGeo = G(
      makeLathe(
        [
          [0, 0],
          [0.09, 0],
          [0.14, 0.16],
          [0.19, 0.26],
          [0, 0.26],
        ],
        8
      )
    );
    for (const [sx, sz] of corners) {
      const cb = new THREE.Mesh(cornerCorbelGeo, walnutMidMat);
      cb.position.set(sx * 1.40, 0.42, sz * 1.40);
      cb.rotation.y = Math.PI / 8;
      group.add(cb);
    }

    // =========================================================================
    // 4. ROYAL COURT SCULPTURE — FULL-HEIGHT RENAISSANCE SILVER-FILIGREE TABLE
    // =========================================================================
  } else if (motif === 'royal_court_sculpture') {
    const outerHalf = halfB + 0.22;
    addSolidUnderDeck(mats.accentMat, outerHalf - 0.02, 0.065);

    // Ornate Renaissance silver-filigree gallery apron (y = 0.65..0.773)
    const apronH = 0.095;
    const hApronGeo = G(new THREE.BoxGeometry(outerHalf * 2, apronH, 0.14));
    const vApronGeo = G(new THREE.BoxGeometry(0.14, apronH, (outerHalf - 0.14) * 2));
    const scrollStudGeo = G(new THREE.CylinderGeometry(0.028, 0.036, 0.072, 10));

    for (const s of [-1, 1]) {
      const ha = new THREE.Mesh(hApronGeo, mats.accentMat);
      ha.position.set(0, boardSurfaceY - apronH * 0.5 - 0.004, s * (halfB + rimW + 0.08));
      ha.receiveShadow = true;
      group.add(ha);

      const va = new THREE.Mesh(vApronGeo, mats.accentMat);
      va.position.set(s * (halfB + rimW + 0.08), boardSurfaceY - apronH * 0.5 - 0.004, 0);
      va.receiveShadow = true;
      group.add(va);
    }

    const studList: { pos: [number, number, number] }[] = [];
    for (let i = -5; i <= 5; i++) {
      const off = i * 0.26;
      for (const s of [-1, 1]) {
        studList.push({ pos: [off, boardSurfaceY - 0.048, s * (outerHalf + 0.01)] });
        studList.push({ pos: [s * (outerHalf + 0.01), boardSurfaceY - 0.048, off] });
      }
    }
    group.add(buildInstancedMeshes(scrollStudGeo, mats.steelMat, studList));

    // 4 Tall Sculpted Renaissance Caryatid / Turned Silver Baluster Legs (y = 0.000..0.775)
    const legGeo = G(
      makeLathe(
        [
          [0, 0],
          [0.14, 0],
          [0.125, 0.06],
          [0.082, 0.14],
          [0.115, 0.24],
          [0.078, 0.38],
          [0.128, 0.52],
          [0.095, 0.62],
          [0.135, 0.69],
          [0.095, 0.75],
          [0, 0.75],
        ],
        16
      )
    );
    const pedOrbGeo = G(new THREE.SphereGeometry(0.036, 12, 10));
    const cornerD = outerHalf - 0.05;
    for (const [sx, sz] of corners) {
      const leg = new THREE.Mesh(legGeo, mats.steelMat);
      leg.position.set(sx * cornerD, 0, sz * cornerD);
      leg.receiveShadow = true;
      group.add(leg);

      const orb = new THREE.Mesh(pedOrbGeo, mats.goldMat);
      orb.position.set(sx * cornerD, boardSurfaceY + 0.032, sz * cornerD);
      group.add(orb);
    }

    // Crossed Diagonal Baroque Stretcher Bars + Central Gilded Urn Finial (y = 0.14..0.38)
    const stretcherGeo = G(new THREE.BoxGeometry(cornerD * 2.75, 0.055, 0.082));
    for (const ang of [Math.PI / 4, -Math.PI / 4]) {
      const st = new THREE.Mesh(stretcherGeo, mats.accentMat);
      st.position.set(0, 0.155, 0);
      st.rotation.y = ang;
      st.receiveShadow = true;
      group.add(st);
    }
    const urnGeo = G(
      makeLathe(
        [
          [0, 0],
          [0.24, 0],
          [0.18, 0.08],
          [0.10, 0.16],
          [0.20, 0.30],
          [0.14, 0.42],
          [0.05, 0.49],
          [0, 0.52],
        ],
        18
      )
    );
    const urn = new THREE.Mesh(urnGeo, mats.goldMat);
    urn.position.set(0, 0.04, 0);
    group.add(urn);

    // =========================================================================
    // 5. IMPERIAL MARBLE & RUBY — FULL-HEIGHT CLASSICAL MUSEUM COLONNADE TABLE
    // =========================================================================
  } else if (motif === 'imperial_marble_ruby') {
    const outerHalf = halfB + 0.22;
    const rubyMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x7c1322,
        emissive: 0x240409,
        emissiveIntensity: 0.24,
        roughness: 0.20,
        metalness: 0.22,
      })
    );
    const ivoryMarbleMat = M(
      new THREE.MeshStandardMaterial({
        color: 0xf1e8d6,
        roughness: 0.24,
        metalness: 0.06,
      })
    );
    addSolidUnderDeck(rubyMat, outerHalf - 0.02, 0.062);

    // Beveled Marble & Ruby Tabletop Surround (y = 0.69..0.773)
    const grooveHGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.058, 0.12));
    const grooveVGeo = G(new THREE.BoxGeometry(0.12, 0.058, (outerHalf - 0.12) * 2));
    const trimHGeo = G(new THREE.BoxGeometry(outerHalf * 2 + 0.05, 0.066, 0.032));
    const trimVGeo = G(new THREE.BoxGeometry(0.032, 0.066, outerHalf * 2));
    for (const s of [-1, 1]) {
      const gh = new THREE.Mesh(grooveHGeo, rubyMat);
      gh.position.set(0, boardSurfaceY - 0.032, s * (halfB + rimW + 0.07));
      group.add(gh);
      const gv = new THREE.Mesh(grooveVGeo, rubyMat);
      gv.position.set(s * (halfB + rimW + 0.07), boardSurfaceY - 0.032, 0);
      group.add(gv);
      const th = new THREE.Mesh(trimHGeo, mats.goldMat);
      th.position.set(0, boardSurfaceY - 0.028, s * (outerHalf + 0.012));
      group.add(th);
      const tv = new THREE.Mesh(trimVGeo, mats.goldMat);
      tv.position.set(s * (outerHalf + 0.012), boardSurfaceY - 0.028, 0);
      group.add(tv);
    }

    // 4 Corner Fluted Gold Cups with Faceted Ruby Gems
    const cupGeo = G(new THREE.CylinderGeometry(0.064, 0.078, 0.054, 16));
    const gemGeo = G(new THREE.OctahedronGeometry(0.044, 0));
    for (const [sx, sz] of corners) {
      const cup = new THREE.Mesh(cupGeo, mats.goldMat);
      cup.position.set(sx * (outerHalf - 0.01), boardSurfaceY - 0.008, sz * (outerHalf - 0.01));
      group.add(cup);
      const gem = new THREE.Mesh(gemGeo, rubyMat);
      gem.scale.set(1, 0.8, 1);
      gem.position.set(sx * (outerHalf - 0.01), boardSurfaceY + 0.030, sz * (outerHalf - 0.01));
      group.add(gem);
    }

    // Stepped Ivory Marble Plinth + Crimson Porphyry Core + 12 Fluted Marble Columns (y = 0.000..0.695)
    addFloorBasePlinth(1.38, 0.095, ivoryMarbleMat, mats.goldMat, false);

    const rubyCoreGeo = G(new THREE.BoxGeometry(1.96, 0.585, 1.96));
    const rubyCore = new THREE.Mesh(rubyCoreGeo, rubyMat);
    rubyCore.position.set(0, 0.395, 0);
    rubyCore.receiveShadow = true;
    group.add(rubyCore);

    const colGeo = G(
      makeLathe(
        [
          [0, 0],
          [0.115, 0],
          [0.10, 0.05],
          [0.082, 0.09],
          [0.076, 0.49],
          [0.105, 0.54],
          [0.12, 0.585],
          [0, 0.585],
        ],
        14
      )
    );
    const colRingGeo = G(new THREE.TorusGeometry(0.096, 0.016, 8, 16));
    const colPositions: [number, number][] = [];
    for (const s of [-1, 1]) {
      for (const off of [-1.18, -0.44, 0.44, 1.18]) {
        colPositions.push([off, s * 1.18]);
      }
      for (const off of [-0.44, 0.44]) {
        colPositions.push([s * 1.18, off]);
      }
    }
    for (const [cx, cz] of colPositions) {
      const col = new THREE.Mesh(colGeo, ivoryMarbleMat);
      col.position.set(cx, 0.105, cz);
      col.receiveShadow = true;
      group.add(col);
      const cap = new THREE.Mesh(colRingGeo, mats.goldMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(cx, 0.655, cz);
      group.add(cap);
    }

    // =========================================================================
    // 6. CLOCKWORK & ROYAL LAPIS — FULL-HEIGHT HOROLOGICAL ESCAPEMENT TABLE
    // =========================================================================
  } else if (motif === 'clockwork_lapis_royal') {
    const outerHalf = halfB + 0.21;
    addSolidUnderDeck(mats.accentMat, outerHalf - 0.02, 0.062);

    const bezelHGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.056, 0.12));
    const bezelVGeo = G(new THREE.BoxGeometry(0.12, 0.056, (outerHalf - 0.12) * 2));
    const studGeo = G(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 10));
    for (const s of [-1, 1]) {
      const bh = new THREE.Mesh(bezelHGeo, mats.accentMat);
      bh.position.set(0, boardSurfaceY - 0.030, s * (halfB + rimW + 0.07));
      group.add(bh);
      const bv = new THREE.Mesh(bezelVGeo, mats.accentMat);
      bv.position.set(s * (halfB + rimW + 0.07), boardSurfaceY - 0.030, 0);
      group.add(bv);
    }

    const studList: { pos: [number, number, number] }[] = [];
    for (let i = 0; i < 8; i++) {
      const coord = (i - 3.5) * boardSqSize;
      for (const s of [-1, 1]) {
        studList.push({ pos: [coord, boardSurfaceY + 0.002, s * (halfB + rimW + 0.07)] });
        studList.push({ pos: [s * (halfB + rimW + 0.07), boardSurfaceY + 0.002, coord] });
      }
    }
    group.add(buildInstancedMeshes(studGeo, mats.goldMat, studList));

    // Corner Interlocking Horological Gears on Tabletop
    const bigGearGeo = G(makeCogwheelGeo(0.074, 0.098, 12, 0.024, 0.004));
    const subGearGeo = G(makeCogwheelGeo(0.042, 0.058, 8, 0.020, 0.003));
    const axleGeo = G(new THREE.CylinderGeometry(0.020, 0.020, 0.044, 12));
    for (const [sx, sz] of corners) {
      const cx = sx * (outerHalf - 0.01);
      const cz = sz * (outerHalf - 0.01);
      const bg = new THREE.Mesh(bigGearGeo, mats.goldMat);
      bg.position.set(cx, boardSurfaceY - 0.004, cz);
      group.add(bg);
      const ax = new THREE.Mesh(axleGeo, mats.accentMat);
      ax.position.set(cx, boardSurfaceY + 0.012, cz);
      group.add(ax);
      const sg = new THREE.Mesh(subGearGeo, mats.steelMat);
      sg.position.set(cx - sx * 0.118, boardSurfaceY - 0.002, cz);
      group.add(sg);
    }

    // Full-Height Horological Pedestal: Lapis Plinth + 4 Riveted Brass Turbine Columns + Giant Escapement Gears
    addFloorBasePlinth(1.36, 0.09, mats.accentMat, mats.goldMat, true);

    const turbineLegGeo = G(new THREE.CylinderGeometry(0.115, 0.135, 0.62, 12));
    const legCollarGeo = G(makeCogwheelGeo(0.13, 0.165, 10, 0.048, 0.006));
    for (const [sx, sz] of corners) {
      const leg = new THREE.Mesh(turbineLegGeo, mats.accentMat);
      leg.position.set(sx * 1.12, 0.395, sz * 1.12);
      group.add(leg);
      for (const cy of [0.16, 0.39, 0.61]) {
        const col = new THREE.Mesh(legCollarGeo, mats.goldMat);
        col.position.set(sx * 1.12, cy, sz * 1.12);
        group.add(col);
      }
    }

    // Giant Horizontal & Vertical Interlocking Brass Escapement Wheels inside the open pedestal
    const megaGearGeo = G(makeCogwheelGeo(0.58, 0.72, 18, 0.045, 0.008));
    const vertGearGeo = G(makeCogwheelGeo(0.24, 0.30, 14, 0.036, 0.006));
    const centerAxleGeo = G(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 14));
    const centerAxle = new THREE.Mesh(centerAxleGeo, mats.steelMat);
    centerAxle.position.set(0, 0.39, 0);
    group.add(centerAxle);

    for (const [gy, mat] of [
      [0.24, mats.goldMat],
      [0.44, mats.steelMat],
      [0.58, mats.goldMat],
    ] as [number, THREE.Material][]) {
      const mg = new THREE.Mesh(megaGearGeo, mat);
      mg.position.set(0, gy, 0);
      group.add(mg);
    }
    for (const f of [
      { x: 0, z: 0.92, rx: Math.PI / 2, rz: 0 },
      { x: 0, z: -0.92, rx: Math.PI / 2, rz: 0 },
      { x: 0.92, z: 0, rx: Math.PI / 2, rz: Math.PI / 2 },
      { x: -0.92, z: 0, rx: Math.PI / 2, rz: Math.PI / 2 },
    ]) {
      const vg = new THREE.Mesh(vertGearGeo, mats.goldMat);
      vg.position.set(f.x, 0.39, f.z);
      vg.rotation.set(f.rx, 0, f.rz);
      group.add(vg);
    }

    // =========================================================================
    // 7. EMERALD & MALACHITE — FULL-HEIGHT ART-DECO ZIGGURAT PEDESTAL TABLE
    // =========================================================================
  } else if (motif === 'emerald_malachite') {
    const outerHalf = halfB + 0.22;
    const emeraldMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x0e5c44,
        emissive: 0x042016,
        emissiveIntensity: 0.24,
        roughness: 0.22,
        metalness: 0.24,
      })
    );
    const ebonyMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x111716,
        roughness: 0.28,
        metalness: 0.26,
      })
    );
    addSolidUnderDeck(ebonyMat, outerHalf - 0.02, 0.065);

    const chanHGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.056, 0.13));
    const chanVGeo = G(new THREE.BoxGeometry(0.13, 0.056, (outerHalf - 0.13) * 2));
    const lipHGeo = G(new THREE.BoxGeometry(outerHalf * 2 + 0.06, 0.064, 0.032));
    const lipVGeo = G(new THREE.BoxGeometry(0.032, 0.064, outerHalf * 2));
    for (const s of [-1, 1]) {
      const ch = new THREE.Mesh(chanHGeo, emeraldMat);
      ch.position.set(0, boardSurfaceY - 0.030, s * (halfB + rimW + 0.075));
      group.add(ch);
      const cv = new THREE.Mesh(chanVGeo, emeraldMat);
      cv.position.set(s * (halfB + rimW + 0.075), boardSurfaceY - 0.030, 0);
      group.add(cv);
      const lh = new THREE.Mesh(lipHGeo, mats.goldMat);
      lh.position.set(0, boardSurfaceY - 0.026, s * (outerHalf + 0.015));
      group.add(lh);
      const lv = new THREE.Mesh(lipVGeo, mats.goldMat);
      lv.position.set(s * (outerHalf + 0.015), boardSurfaceY - 0.026, 0);
      group.add(lv);
    }

    // 4 Corner Octagonal Malachite Cabochons
    const baseOctGeo = G(new THREE.CylinderGeometry(0.090, 0.108, 0.060, 8));
    const gemOctGeo = G(new THREE.CylinderGeometry(0.050, 0.068, 0.034, 8));
    for (const [sx, sz] of corners) {
      const b = new THREE.Mesh(baseOctGeo, mats.goldMat);
      b.rotation.y = Math.PI / 8;
      b.position.set(sx * outerHalf, boardSurfaceY - 0.012, sz * outerHalf);
      group.add(b);
      const g = new THREE.Mesh(gemOctGeo, emeraldMat);
      g.rotation.y = Math.PI / 8;
      g.position.set(sx * outerHalf, boardSurfaceY + 0.026, sz * outerHalf);
      group.add(g);
    }

    // Full-Height Art-Deco Ziggurat Plinth + Fluted Brass Columns + Malachite Facade Panels (y = 0..0.69)
    addFloorBasePlinth(1.40, 0.06, ebonyMat, mats.goldMat, true);
    addFloorBasePlinth(1.22, 0.11, emeraldMat, mats.goldMat, true);

    const decoCoreGeo = G(new THREE.BoxGeometry(2.08, 0.56, 2.08));
    const decoCore = new THREE.Mesh(decoCoreGeo, emeraldMat);
    decoCore.position.set(0, 0.40, 0);
    decoCore.receiveShadow = true;
    group.add(decoCore);

    // Fluted Art-Deco brass ribs & sunburst chevrons on all 4 facades
    const fluteGeo = G(new THREE.BoxGeometry(0.055, 0.56, 0.065));
    const fluteList: { pos: [number, number, number]; rot?: [number, number, number] }[] = [];
    for (let i = -3; i <= 3; i++) {
      const off = i * 0.26;
      for (const s of [-1, 1]) {
        fluteList.push({ pos: [off, 0.40, s * 1.06] });
        fluteList.push({ pos: [s * 1.06, 0.40, off], rot: [0, Math.PI / 2, 0] });
      }
    }
    group.add(buildInstancedMeshes(fluteGeo, mats.goldMat, fluteList));

    const cornerPillarGeo = G(new THREE.CylinderGeometry(0.145, 0.165, 0.59, 8));
    for (const [sx, sz] of corners) {
      const p = new THREE.Mesh(cornerPillarGeo, ebonyMat);
      p.rotation.y = Math.PI / 8;
      p.position.set(sx * 1.18, 0.40, sz * 1.18);
      group.add(p);
    }

    // =========================================================================
    // 8. GLACIAL CRYSTAL — FULL-HEIGHT BOREAL ICE PALACE & QUARTZ SPIRES TABLE
    // =========================================================================
  } else if (motif === 'glacial_crystal') {
    const outerHalf = halfB + 0.21;
    const iceMat = M(
      new THREE.MeshStandardMaterial({
        color: 0xa2e6ff,
        emissive: 0x1e6088,
        emissiveIntensity: 0.38,
        roughness: 0.12,
        metalness: 0.18,
        transparent: true,
        opacity: 0.86,
      })
    );
    const frostSlateMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x18304d,
        roughness: 0.28,
        metalness: 0.36,
      })
    );
    addSolidUnderDeck(frostSlateMat, outerHalf - 0.02, 0.062);

    const bezelHGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.052, 0.12));
    const bezelVGeo = G(new THREE.BoxGeometry(0.12, 0.052, (outerHalf - 0.12) * 2));
    const frostRimHGeo = G(new THREE.BoxGeometry(outerHalf * 2 + 0.05, 0.058, 0.028));
    const frostRimVGeo = G(new THREE.BoxGeometry(0.028, 0.058, outerHalf * 2));
    for (const s of [-1, 1]) {
      const bh = new THREE.Mesh(bezelHGeo, frostSlateMat);
      bh.position.set(0, boardSurfaceY - 0.028, s * (halfB + rimW + 0.07));
      group.add(bh);
      const bv = new THREE.Mesh(bezelVGeo, frostSlateMat);
      bv.position.set(s * (halfB + rimW + 0.07), boardSurfaceY - 0.028, 0);
      group.add(bv);
      const rh = new THREE.Mesh(frostRimHGeo, mats.steelMat);
      rh.position.set(0, boardSurfaceY - 0.024, s * (outerHalf + 0.012));
      group.add(rh);
      const rv = new THREE.Mesh(frostRimVGeo, mats.steelMat);
      rv.position.set(s * (outerHalf + 0.012), boardSurfaceY - 0.024, 0);
      group.add(rv);
    }

    // Full-Height Glacial Ice-Palace Plinth + Faceted Crystalline Buttress Spires (y = 0..0.855)
    addFloorBasePlinth(1.42, 0.085, frostSlateMat, mats.steelMat, true);

    const iceCoreGeo = G(new THREE.CylinderGeometry(1.12, 1.28, 0.61, 8));
    const iceCore = new THREE.Mesh(iceCoreGeo, frostSlateMat);
    iceCore.rotation.y = Math.PI / 8;
    iceCore.position.set(0, 0.39, 0);
    group.add(iceCore);

    // Towering Translucent Glacial Crystal Clusters rising from floor to support all 4 corners + sides
    const tallCrystalGeo = G(new THREE.ConeGeometry(0.165, 0.78, 6));
    const midCrystalGeo = G(new THREE.ConeGeometry(0.115, 0.56, 6));
    for (const [sx, sz] of corners) {
      const diag = Math.atan2(sz, sx);
      const main = new THREE.Mesh(tallCrystalGeo, iceMat);
      main.position.set(sx * 1.44, 0.455, sz * 1.44);
      main.rotation.set(sz * 0.08, diag, -sx * 0.08);
      group.add(main);

      for (const da of [-0.65, 0.65]) {
        const a = diag + da;
        const sub = new THREE.Mesh(midCrystalGeo, iceMat);
        sub.position.set(
          sx * 1.38 + Math.cos(a) * 0.22,
          0.32,
          sz * 1.38 + Math.sin(a) * 0.22
        );
        sub.rotation.set(Math.sin(a) * 0.22, a, -Math.cos(a) * 0.22);
        group.add(sub);
      }
    }
    for (const [cx, cz] of [
      [0, 1.32],
      [0, -1.32],
      [1.32, 0],
      [-1.32, 0],
    ]) {
      const rib = new THREE.Mesh(midCrystalGeo, iceMat);
      rib.position.set(cx, 0.34, cz);
      group.add(rib);
    }

    // =========================================================================
    // 9. JADE DYNASTY — FULL-HEIGHT IMPERIAL PAGODA & CINNABAR TEMPLE TABLE
    // =========================================================================
  } else if (motif === 'jade_dynasty') {
    const outerHalf = halfB + 0.23;
    const lacquerMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x621815,
        roughness: 0.24,
        metalness: 0.16,
      })
    );
    const jadeMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x7cb692,
        emissive: 0x132b1c,
        emissiveIntensity: 0.20,
        roughness: 0.20,
        metalness: 0.10,
      })
    );
    addSolidUnderDeck(lacquerMat, outerHalf - 0.02, 0.065);

    const railHGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.056, 0.14));
    const railVGeo = G(new THREE.BoxGeometry(0.14, 0.056, (outerHalf - 0.14) * 2));
    for (const s of [-1, 1]) {
      const rh = new THREE.Mesh(railHGeo, lacquerMat);
      rh.position.set(0, boardSurfaceY - 0.030, s * (halfB + rimW + 0.08));
      group.add(rh);
      const rv = new THREE.Mesh(railVGeo, lacquerMat);
      rv.position.set(s * (halfB + rimW + 0.08), boardSurfaceY - 0.030, 0);
      group.add(rv);
    }

    // 4 Corner Tiered Pagoda-Eave Cornices
    const tier1Geo = G(new THREE.BoxGeometry(0.20, 0.040, 0.20));
    const tier2Geo = G(new THREE.BoxGeometry(0.14, 0.028, 0.14));
    const finialGeo = G(new THREE.SphereGeometry(0.032, 12, 10));
    for (const [sx, sz] of corners) {
      const t1 = new THREE.Mesh(tier1Geo, lacquerMat);
      t1.position.set(sx * outerHalf, boardSurfaceY - 0.014, sz * outerHalf);
      group.add(t1);
      const t2 = new THREE.Mesh(tier2Geo, mats.goldMat);
      t2.position.set(sx * outerHalf, boardSurfaceY + 0.015, sz * outerHalf);
      group.add(t2);
      const fin = new THREE.Mesh(finialGeo, jadeMat);
      fin.position.set(sx * outerHalf, boardSurfaceY + 0.044, sz * outerHalf);
      group.add(fin);
    }

    // Full-Height Imperial Temple Plinth + Vermilion Pagoda Pillars + Jade Bi-Disc Medallions (y = 0..0.70)
    addFloorBasePlinth(1.42, 0.085, jadeMat, mats.goldMat, false);

    // Sweeping Mid-Height Pagoda Eave Shelf
    const midEaveGeo = G(new THREE.BoxGeometry(2.74, 0.038, 2.74));
    const midEave = new THREE.Mesh(midEaveGeo, lacquerMat);
    midEave.position.set(0, 0.56, 0);
    group.add(midEave);

    const midEaveGoldGeo = G(new THREE.BoxGeometry(2.78, 0.014, 2.78));
    const midEaveGold = new THREE.Mesh(midEaveGoldGeo, mats.goldMat);
    midEaveGold.position.set(0, 0.585, 0);
    group.add(midEaveGold);

    // 4 Vermilion Temple Columns + Gilded Lattice Apron Panels + Central Jade Bi-Discs
    const pillarGeo = G(new THREE.CylinderGeometry(0.11, 0.128, 0.61, 14));
    for (const [sx, sz] of corners) {
      const pil = new THREE.Mesh(pillarGeo, lacquerMat);
      pil.position.set(sx * 1.18, 0.39, sz * 1.18);
      group.add(pil);
    }
    const templeCoreGeo = G(new THREE.BoxGeometry(1.94, 0.50, 1.94));
    const templeCore = new THREE.Mesh(templeCoreGeo, lacquerMat);
    templeCore.position.set(0, 0.34, 0);
    group.add(templeCore);

    const biDiscGeo = G(new THREE.TorusGeometry(0.16, 0.048, 10, 22));
    const biFrameGeo = G(new THREE.TorusGeometry(0.215, 0.014, 8, 24));
    for (const f of [
      { x: 0, z: 0.99, ry: 0 },
      { x: 0, z: -0.99, ry: Math.PI },
      { x: 0.99, z: 0, ry: Math.PI / 2 },
      { x: -0.99, z: 0, ry: -Math.PI / 2 },
    ]) {
      const bi = new THREE.Mesh(biDiscGeo, jadeMat);
      bi.position.set(f.x, 0.34, f.z);
      bi.rotation.y = f.ry;
      group.add(bi);
      const bf = new THREE.Mesh(biFrameGeo, mats.goldMat);
      bf.position.set(f.x, 0.34, f.z);
      bf.rotation.y = f.ry;
      group.add(bf);
    }

    // =========================================================================
    // 10. VOLCANIC OBSIDIAN — FULL-HEIGHT BASALT FORGE & MOLTEN MAGMA TABLE
    // =========================================================================
  } else if (motif === 'volcanic_obsidian') {
    const outerHalf = halfB + 0.23;
    const basaltMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x1e1a1e,
        roughness: 0.72,
        metalness: 0.20,
      })
    );
    const emberMat = M(
      new THREE.MeshStandardMaterial({
        color: 0xff6e1c,
        emissive: 0xe64a0a,
        emissiveIntensity: 1.05,
        roughness: 0.26,
        metalness: 0.12,
      })
    );
    addSolidUnderDeck(basaltMat, outerHalf - 0.02, 0.068);

    const slabHGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.060, 0.14));
    const slabVGeo = G(new THREE.BoxGeometry(0.14, 0.060, (outerHalf - 0.14) * 2));
    const magmaHGeo = G(new THREE.BoxGeometry(halfB * 2 + 0.16, 0.012, 0.024));
    const magmaVGeo = G(new THREE.BoxGeometry(0.024, 0.012, halfB * 2 + 0.16));
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(slabHGeo, basaltMat);
      sh.position.set(0, boardSurfaceY - 0.030, s * (halfB + rimW + 0.08));
      group.add(sh);
      const sv = new THREE.Mesh(slabVGeo, basaltMat);
      sv.position.set(s * (halfB + rimW + 0.08), boardSurfaceY - 0.030, 0);
      group.add(sv);
      const mh = new THREE.Mesh(magmaHGeo, emberMat);
      mh.position.set(0, boardSurfaceY - 0.002, s * (halfB + rimW + 0.018));
      group.add(mh);
      const mv = new THREE.Mesh(magmaVGeo, emberMat);
      mv.position.set(s * (halfB + rimW + 0.018), boardSurfaceY - 0.002, 0);
      group.add(mv);
    }

    // 4 Corner Anvil-Brazier Plinths + Glowing Ember Crystals
    const anvilGeo = G(new THREE.CylinderGeometry(0.092, 0.118, 0.062, 6));
    const emberCrystalGeo = G(new THREE.DodecahedronGeometry(0.046, 0));
    for (const [sx, sz] of corners) {
      const anv = new THREE.Mesh(anvilGeo, basaltMat);
      anv.position.set(sx * outerHalf, boardSurfaceY - 0.014, sz * outerHalf);
      group.add(anv);
      const cry = new THREE.Mesh(emberCrystalGeo, emberMat);
      cry.position.set(sx * outerHalf, boardSurfaceY + 0.028, sz * outerHalf);
      group.add(cry);
    }

    // Full-Height Battered Basalt Forge Pedestal + Flowing Molten Magma Channels + Bronze Straps (y = 0..0.70)
    addFloorBasePlinth(1.46, 0.07, basaltMat, emberMat, true);

    const forgeCoreGeo = G(new THREE.CylinderGeometry(1.24, 1.44, 0.62, 8));
    const forgeCore = new THREE.Mesh(forgeCoreGeo, basaltMat);
    forgeCore.rotation.y = Math.PI / 8;
    forgeCore.position.set(0, 0.38, 0);
    forgeCore.receiveShadow = true;
    group.add(forgeCore);

    const lavaFallGeo = G(new THREE.BoxGeometry(0.12, 0.60, 0.06));
    const strapGeo = G(new THREE.BoxGeometry(0.24, 0.63, 0.18));
    for (const f of [
      { x: 0, z: 1.26, ry: 0 },
      { x: 0, z: -1.26, ry: Math.PI },
      { x: 1.26, z: 0, ry: Math.PI / 2 },
      { x: -1.26, z: 0, ry: -Math.PI / 2 },
    ]) {
      const lf = new THREE.Mesh(lavaFallGeo, emberMat);
      lf.position.set(f.x, 0.37, f.z);
      lf.rotation.y = f.ry;
      lf.rotation.x = 0.14;
      group.add(lf);
    }
    for (const [sx, sz] of corners) {
      const st = new THREE.Mesh(strapGeo, mats.goldMat);
      st.position.set(sx * 1.02, 0.38, sz * 1.02);
      st.rotation.y = Math.atan2(sx, sz);
      group.add(st);
    }

    // =========================================================================
    // 11. CELESTIAL ORRERY — FULL-HEIGHT ASTRONOMICAL ARMILLARY PEDESTAL TABLE
    // =========================================================================
  } else if (motif === 'celestial_orrery') {
    const outerHalf = halfB + 0.22;
    const cosmosMat = M(
      new THREE.MeshStandardMaterial({
        color: 0x0f1b38,
        emissive: 0x060f26,
        emissiveIntensity: 0.26,
        roughness: 0.24,
        metalness: 0.34,
      })
    );
    addSolidUnderDeck(cosmosMat, outerHalf - 0.02, 0.062);

    const bezelHGeo = G(new THREE.BoxGeometry(outerHalf * 2, 0.052, 0.125));
    const bezelVGeo = G(new THREE.BoxGeometry(0.125, 0.052, (outerHalf - 0.125) * 2));
    const brassRimHGeo = G(new THREE.BoxGeometry(outerHalf * 2 + 0.05, 0.058, 0.028));
    const brassRimVGeo = G(new THREE.BoxGeometry(0.028, 0.058, outerHalf * 2));
    for (const s of [-1, 1]) {
      const bh = new THREE.Mesh(bezelHGeo, cosmosMat);
      bh.position.set(0, boardSurfaceY - 0.028, s * (halfB + rimW + 0.072));
      group.add(bh);
      const bv = new THREE.Mesh(bezelVGeo, cosmosMat);
      bv.position.set(s * (halfB + rimW + 0.072), boardSurfaceY - 0.028, 0);
      group.add(bv);
      const rh = new THREE.Mesh(brassRimHGeo, mats.goldMat);
      rh.position.set(0, boardSurfaceY - 0.024, s * (outerHalf + 0.012));
      group.add(rh);
      const rv = new THREE.Mesh(brassRimVGeo, mats.goldMat);
      rv.position.set(s * (outerHalf + 0.012), boardSurfaceY - 0.024, 0);
      group.add(rv);
    }

    // 4 Corner Miniature Armillary Spheres
    const pedGeo = G(new THREE.CylinderGeometry(0.054, 0.080, 0.048, 16));
    const ringGeo = G(new THREE.TorusGeometry(0.058, 0.0085, 8, 20));
    const orbGeo = G(new THREE.SphereGeometry(0.032, 12, 10));
    for (const [sx, sz] of corners) {
      const cx = sx * outerHalf;
      const cz = sz * outerHalf;
      const ped = new THREE.Mesh(pedGeo, mats.goldMat);
      ped.position.set(cx, boardSurfaceY - 0.018, cz);
      group.add(ped);
      const orb = new THREE.Mesh(orbGeo, cosmosMat);
      orb.position.set(cx, boardSurfaceY + 0.034, cz);
      group.add(orb);
      for (const rot of [
        [Math.PI / 3, Math.PI / 4, 0],
        [-Math.PI / 3, -Math.PI / 4, 0],
      ] as [number, number, number][]) {
        const r = new THREE.Mesh(ringGeo, mats.goldMat);
        r.position.set(cx, boardSurfaceY + 0.034, cz);
        r.rotation.set(rot[0], rot[1], rot[2]);
        group.add(r);
      }
    }

    // Full-Height Observatory Dais + 4 Curved Brass Quadrant Legs + Giant Central Armillary Orrery (y = 0..0.70)
    const daisGeo = G(new THREE.CylinderGeometry(1.36, 1.46, 0.095, 28));
    const dais = new THREE.Mesh(daisGeo, cosmosMat);
    dais.position.set(0, 0.0475, 0);
    dais.receiveShadow = true;
    group.add(dais);

    const daisTrimGeo = G(new THREE.TorusGeometry(1.37, 0.022, 10, 36));
    const daisTrim = new THREE.Mesh(daisTrimGeo, mats.goldMat);
    daisTrim.rotation.x = Math.PI / 2;
    daisTrim.position.set(0, 0.098, 0);
    group.add(daisTrim);

    // 4 Sweeping Brass Observatory Struts
    const strutGeo = G(new THREE.CylinderGeometry(0.058, 0.088, 0.64, 12));
    for (const [sx, sz] of corners) {
      const st = new THREE.Mesh(strutGeo, mats.goldMat);
      st.position.set(sx * 1.06, 0.39, sz * 1.06);
      st.rotation.set(-sz * 0.24, 0, sx * 0.24);
      group.add(st);
    }

    // Giant Central Nested Brass Armillary Sphere & Celestial Sun Orb beneath the board (y = 0.10..0.67)
    const equatorialRingGeo = G(new THREE.TorusGeometry(0.62, 0.024, 10, 36));
    const bigMeridianGeo = G(new THREE.TorusGeometry(0.255, 0.020, 10, 32));
    const eclipticGeo = G(new THREE.TorusGeometry(0.215, 0.016, 10, 28));
    const sunOrbGeo = G(new THREE.SphereGeometry(0.088, 16, 14));

    const eqRing = new THREE.Mesh(equatorialRingGeo, mats.goldMat);
    eqRing.rotation.x = Math.PI / 2;
    eqRing.position.set(0, 0.385, 0);
    group.add(eqRing);

    const sunOrb = new THREE.Mesh(sunOrbGeo, mats.goldMat);
    sunOrb.position.set(0, 0.385, 0);
    group.add(sunOrb);

    const ringOrientations: [number, number, number][] = [
      [0, 0, 0],
      [0, Math.PI / 2, 0],
      [Math.PI / 4, Math.PI / 4, 0],
      [-Math.PI / 4, Math.PI / 4, 0],
    ];
    for (let i = 0; i < ringOrientations.length; i++) {
      const r = new THREE.Mesh(i < 2 ? bigMeridianGeo : eclipticGeo, mats.goldMat);
      r.position.set(0, 0.385, 0);
      r.rotation.set(ringOrientations[i][0], ringOrientations[i][1], ringOrientations[i][2]);
      group.add(r);
    }

    // =========================================================================
    // 12. GOTHIC SANCTUM (DEFAULT) — CLASSIC ALTAR GILDED CORNER BOSSES
    // =========================================================================
  } else {
    const cornerDist = halfB + rimW * 0.52;
    const bossGeo = G(new THREE.BoxGeometry(0.088, 0.05, 0.088));
    const finialGeo = G(new THREE.ConeGeometry(0.032, 0.044, 4));
    for (const [sx, sz] of corners) {
      const cx = sx * cornerDist;
      const cz = sz * cornerDist;

      const boss = new THREE.Mesh(bossGeo, mats.frameMat);
      boss.position.set(cx, boardSurfaceY - 0.002, cz);
      boss.receiveShadow = true;
      group.add(boss);

      const finial = new THREE.Mesh(finialGeo, mats.accentMat);
      finial.rotation.y = Math.PI * 0.25;
      finial.position.set(cx, boardSurfaceY + 0.042, cz);
      group.add(finial);
    }
  }

  group.updateMatrixWorld(true);
  group.traverse((obj) => {
    obj.matrixAutoUpdate = false;
    obj.updateMatrix();
  });

  return { group, dispose: tracker.dispose };
}
