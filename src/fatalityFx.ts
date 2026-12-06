import * as THREE from 'three';

export type FatalityPhase =
  | 'none'
  | 'finish_him'
  | 'charge'
  | 'hitstop'
  | 'shatter'
  | 'fatality_proclaim'
  | 'finished';

export interface FatalityAudioEngine {
  playFinishHim: () => void;
  playChargeWhoosh: () => void;
  playImpactCleave: () => void;
  playCrownClink: () => void;
  playFatalityGong: () => void;
  dispose: () => void;
}

/**
 * Zero-dependency procedural Web Audio synthesizer for Mortal Kombat-inspired
 * gothic Sanctum Fatality sound cues (safe when AudioContext is blocked or absent).
 */
export function createFatalityAudio(): FatalityAudioEngine {
  let ctx: AudioContext | null = null;

  const ensureCtx = (): AudioContext | null => {
    try {
      if (typeof window === 'undefined') return null;
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      if (!ctx) {
        ctx = new AudioCtor();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  };

  const playNoiseBurst = (
    audio: AudioContext,
    startTime: number,
    duration: number,
    filterFreq: number,
    q: number,
    gainPeak: number
  ) => {
    const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.42));
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  };

  return {
    playFinishHim() {
      const audio = ensureCtx();
      if (!audio) return;
      try {
        const now = audio.currentTime;
        // Deep ominous war horn / tritone drone
        const freqs = [55, 77.78, 110];
        for (let i = 0; i < freqs.length; i++) {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = i === 0 ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freqs[i], now);
          osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.92, now + 1.05);

          const lp = audio.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(360, now);
          lp.frequency.exponentialRampToValueAtTime(140, now + 1.05);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.08, now + 0.06);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

          osc.connect(lp);
          lp.connect(gain);
          gain.connect(audio.destination);
          osc.start(now);
          osc.stop(now + 1.18);
        }
      } catch {
        // Audio is purely optional enhancement
      }
    },

    playChargeWhoosh() {
      const audio = ensureCtx();
      if (!audio) return;
      try {
        const now = audio.currentTime;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.72);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.95);

        const filter = audio.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(280, now);
        filter.frequency.exponentialRampToValueAtTime(1450, now + 0.72);
        filter.Q.setValueAtTime(2.6, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(audio.destination);
        osc.start(now);
        osc.stop(now + 0.98);
      } catch {
        // Safe no-op
      }
    },

    playImpactCleave() {
      const audio = ensureCtx();
      if (!audio) return;
      try {
        const now = audio.currentTime;
        // 1. Sub-bass MK hitstop slam
        const sub = audio.createOscillator();
        const subGain = audio.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(135, now);
        sub.frequency.exponentialRampToValueAtTime(28, now + 0.55);
        subGain.gain.setValueAtTime(0.28, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
        sub.connect(subGain);
        subGain.connect(audio.destination);
        sub.start(now);
        sub.stop(now + 0.68);

        // 2. Metallic sword slash ring
        const blade = audio.createOscillator();
        const bladeGain = audio.createGain();
        blade.type = 'square';
        blade.frequency.setValueAtTime(1280, now);
        blade.frequency.exponentialRampToValueAtTime(340, now + 0.28);
        bladeGain.gain.setValueAtTime(0.07, now);
        bladeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
        blade.connect(bladeGain);
        bladeGain.connect(audio.destination);
        blade.start(now);
        blade.stop(now + 0.32);

        // 3. Thunderous stone & bone shatter crunch
        playNoiseBurst(audio, now + 0.02, 0.58, 720, 0.85, 0.24);
        playNoiseBurst(audio, now + 0.14, 0.48, 1650, 1.4, 0.14);
      } catch {
        // Safe no-op
      }
    },

    playCrownClink() {
      const audio = ensureCtx();
      if (!audio) return;
      try {
        const now = audio.currentTime;
        const partials = [1480, 2240, 3190];
        for (let i = 0; i < partials.length; i++) {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(partials[i], now);
          gain.gain.setValueAtTime(0.045 / (i + 1), now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(now);
          osc.stop(now + 0.38);
        }
      } catch {
        // Safe no-op
      }
    },

    playFatalityGong() {
      const audio = ensureCtx();
      if (!audio) return;
      try {
        const now = audio.currentTime;
        // Dark cathedral bronze bell & triumphant fifth
        const harmonics = [
          { f: 65.41, g: 0.18, d: 1.9 },
          { f: 98.0, g: 0.13, d: 1.75 },
          { f: 130.81, g: 0.10, d: 1.5 },
          { f: 196.0, g: 0.06, d: 1.2 },
          { f: 261.63, g: 0.04, d: 0.9 },
        ];
        for (const h of harmonics) {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(h.f, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(h.g, now + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + h.d);
          osc.connect(gain);
          gain.connect(audio.destination);
          osc.start(now);
          osc.stop(now + h.d + 0.04);
        }
        playNoiseBurst(audio, now, 0.25, 420, 1.2, 0.09);
      } catch {
        // Safe no-op
      }
    },

    dispose() {
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}

/**
 * Builds a composite 6-part sculpted 3D Golden Royal Crown (Lathe band + 5 spires + cross finial)
 * that launches dramatically off the defeated King during the Fatality impact and bounces onto the tiles.
 */
function createFatalityCrownGroup(
  goldMat: THREE.Material,
  crimsonMat: THREE.Material,
  geosToTrack: THREE.BufferGeometry[]
): THREE.Group {
  const crown = new THREE.Group();
  crown.name = 'Fatality_Royal_Crown';

  // 1. Turned royal circlet band
  const bandPts = [
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.062, 0.008),
    new THREE.Vector2(0.058, 0.044),
    new THREE.Vector2(0.070, 0.072),
    new THREE.Vector2(0.056, 0.072),
    new THREE.Vector2(0.046, 0.012),
  ];
  const bandGeo = new THREE.LatheGeometry(bandPts, 16);
  geosToTrack.push(bandGeo);
  const band = new THREE.Mesh(bandGeo, goldMat);
  crown.add(band);

  // 2. Velvet crimson inner dome cap
  const capGeo = new THREE.SphereGeometry(0.052, 12, 10);
  geosToTrack.push(capGeo);
  const cap = new THREE.Mesh(capGeo, crimsonMat);
  cap.scale.set(1, 0.65, 1);
  cap.position.y = 0.056;
  crown.add(cap);

  // 3. 6 Gothic Crown Spires + pearl orbs around rim
  const spireGeo = new THREE.ConeGeometry(0.014, 0.046, 5);
  const pearlGeo = new THREE.SphereGeometry(0.009, 8, 6);
  geosToTrack.push(spireGeo, pearlGeo);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(spireGeo, goldMat);
    sp.position.set(Math.cos(a) * 0.062, 0.088, Math.sin(a) * 0.062);
    sp.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
    crown.add(sp);

    const orb = new THREE.Mesh(pearlGeo, goldMat);
    orb.position.set(Math.cos(a) * 0.067, 0.112, Math.sin(a) * 0.067);
    crown.add(orb);
  }

  // 4. Royal Cross Finial atop crown
  const vBarGeo = new THREE.BoxGeometry(0.014, 0.056, 0.014);
  const hBarGeo = new THREE.BoxGeometry(0.040, 0.014, 0.014);
  geosToTrack.push(vBarGeo, hBarGeo);
  const vBar = new THREE.Mesh(vBarGeo, goldMat);
  vBar.position.y = 0.112;
  crown.add(vBar);
  const hBar = new THREE.Mesh(hBarGeo, goldMat);
  hBar.position.y = 0.122;
  crown.add(hBar);

  return crown;
}

/**
 * Builds a composite 7-part spectral Sanctum Execution Greatsword (beveled blade, glowing fuller,
 * horned crossguard, wrapped grip, pommel, energy halo) that manifests overhead and cleaves the King.
 */
function createExecutionBladeGroup(
  bladeMat: THREE.Material,
  goldMat: THREE.Material,
  coreMat: THREE.Material,
  geosToTrack: THREE.BufferGeometry[]
): THREE.Group {
  const sword = new THREE.Group();
  sword.name = 'Fatality_Execution_Blade';

  // Blade shape pointing straight DOWN (-Y from tip at y = 0 up to hilt at y = 0.92)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.0);
  bladeShape.lineTo(0.056, 0.18);
  bladeShape.lineTo(0.044, 0.72);
  bladeShape.lineTo(-0.044, 0.72);
  bladeShape.lineTo(-0.056, 0.18);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.008);
  geosToTrack.push(bladeGeo);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  sword.add(blade);

  // Glowing molten energy fuller strip down the center of the blade
  const fullerGeo = new THREE.BoxGeometry(0.018, 0.56, 0.036);
  geosToTrack.push(fullerGeo);
  const fuller = new THREE.Mesh(fullerGeo, coreMat);
  fuller.position.y = 0.42;
  sword.add(fuller);

  // Ornate gothic crossguard + horned wings
  const guardGeo = new THREE.BoxGeometry(0.32, 0.044, 0.054);
  const hornGeo = new THREE.ConeGeometry(0.026, 0.11, 5);
  geosToTrack.push(guardGeo, hornGeo);
  const guard = new THREE.Mesh(guardGeo, goldMat);
  guard.position.y = 0.735;
  sword.add(guard);

  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeo, goldMat);
    horn.position.set(sx * 0.175, 0.70, 0);
    horn.rotation.z = sx * 2.35;
    sword.add(horn);
  }

  // Central ruby core gem in crossguard
  const gemGeo = new THREE.OctahedronGeometry(0.038, 0);
  geosToTrack.push(gemGeo);
  const gem = new THREE.Mesh(gemGeo, coreMat);
  gem.position.y = 0.735;
  sword.add(gem);

  // Grip & heavy pommel
  const gripGeo = new THREE.CylinderGeometry(0.020, 0.022, 0.19, 10);
  const pommelGeo = new THREE.OctahedronGeometry(0.038, 1);
  geosToTrack.push(gripGeo, pommelGeo);
  const grip = new THREE.Mesh(gripGeo, goldMat);
  grip.position.y = 0.85;
  sword.add(grip);
  const pommel = new THREE.Mesh(pommelGeo, goldMat);
  pommel.position.y = 0.965;
  sword.add(pommel);

  return sword;
}

/**
 * Procedural jagged 3D lightning bolt ribbon from heaven down onto the doomed King.
 */
function createLightningBoltMesh(
  mat: THREE.Material,
  seed: number,
  height: number,
  geosToTrack: THREE.BufferGeometry[]
): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const segs = 9;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const spread = Math.sin(u * Math.PI) * 0.16;
    const x = Math.sin(u * 13.7 + seed * 4.3) * spread;
    const z = Math.cos(u * 11.3 + seed * 2.9) * spread;
    pts.push(new THREE.Vector3(x, u * height, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 18, 0.012, 5, false);
  geosToTrack.push(tubeGeo);
  return new THREE.Mesh(tubeGeo, mat);
}

/**
 * Procedural canvas texture for the glowing scorched-crater & crimson arcane judgment seal
 * placed directly on the doomed King's square during the Fatality.
 */
function createJudgmentSealTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const cx = 128;
    const cy = 128;

    // Radial scorched crimson glow
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 122);
    grad.addColorStop(0.0, 'rgba(255, 86, 36, 0.92)');
    grad.addColorStop(0.32, 'rgba(186, 18, 30, 0.65)');
    grad.addColorStop(0.68, 'rgba(65, 8, 12, 0.42)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Double concentric golden arcane rings
    ctx.strokeStyle = 'rgba(255, 206, 84, 0.94)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.stroke();

    // 12 radial fracture / rune ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
      ctx.lineTo(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112);
      ctx.stroke();
    }

    // Jagged fissure cracks radiating from center
    ctx.strokeStyle = 'rgba(255, 132, 48, 0.88)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a + 0.14) * 42, cy + Math.sin(a + 0.14) * 42);
      ctx.lineTo(cx + Math.cos(a - 0.10) * 76, cy + Math.sin(a - 0.10) * 76);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface FatalityFxController {
  root: THREE.Group;
  audio: FatalityAudioEngine;
  begin: (kingWorldPos: THREE.Vector3, boardSurfaceY: number, fallDirX: number, fallDirZ: number) => void;
  update: (
    dt: number,
    phase: FatalityPhase,
    phaseT: number,
    totalElapsed: number
  ) => void;
  triggerCleaveImpact: () => void;
  reset: () => void;
  dispose: () => void;
}

const EMBER_COUNT = 44;

export function createFatalityFxController(scene: THREE.Scene): FatalityFxController {
  const root = new THREE.Group();
  root.name = 'Sanctum_Fatality_FX';
  root.visible = false;
  scene.add(root);

  const trackedGeos: THREE.BufferGeometry[] = [];
  const trackedMats: THREE.Material[] = [];
  const trackedTex: THREE.Texture[] = [];

  const audio = createFatalityAudio();

  // Shared PBR & emissive materials
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c84e,
    emissive: 0x5c3606,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.92,
  });
  const crimsonCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff3b28,
    emissive: 0xd91818,
    emissiveIntensity: 2.2,
    roughness: 0.18,
    metalness: 0.22,
  });
  const bladeMetalMat = new THREE.MeshStandardMaterial({
    color: 0xffe0a8,
    emissive: 0xff6224,
    emissiveIntensity: 1.15,
    roughness: 0.16,
    metalness: 0.86,
  });
  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0xd81e24,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shockRingMat = new THREE.MeshBasicMaterial({
    color: 0xffa638,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lightningMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sealTex = createJudgmentSealTexture();
  trackedTex.push(sealTex);
  const sealMat = new THREE.MeshBasicMaterial({
    map: sealTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const emberMat = new THREE.MeshBasicMaterial({
    color: 0xff9b36,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const slashWaveMat = new THREE.MeshBasicMaterial({
    color: 0xff4022,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  trackedMats.push(
    goldMat,
    crimsonCoreMat,
    bladeMetalMat,
    pillarMat,
    shockRingMat,
    lightningMat,
    sealMat,
    emberMat,
    slashWaveMat
  );

  // 1. Judgment Seal / Scorched Crater Plane on board
  const sealGeo = new THREE.PlaneGeometry(0.76, 0.76);
  sealGeo.rotateX(-Math.PI / 2);
  trackedGeos.push(sealGeo);
  const sealMesh = new THREE.Mesh(sealGeo, sealMat);
  root.add(sealMesh);

  // 2. Vertical Crimson Pillar of Judgment Light
  const pillarGeo = new THREE.CylinderGeometry(0.24, 0.34, 3.6, 20, 1, true);
  pillarGeo.translate(0, 1.8, 0);
  trackedGeos.push(pillarGeo);
  const pillarMesh = new THREE.Mesh(pillarGeo, pillarMat);
  root.add(pillarMesh);

  // 3. Expanding Cleave Shockwave Torus Ring
  const shockGeo = new THREE.TorusGeometry(0.28, 0.028, 10, 32);
  shockGeo.rotateX(Math.PI / 2);
  trackedGeos.push(shockGeo);
  const shockMesh = new THREE.Mesh(shockGeo, shockRingMat);
  root.add(shockMesh);

  // 4. Vertical Energy Slash Crescent Wave
  const slashGeo = new THREE.RingGeometry(0.18, 0.44, 24, 1, -Math.PI * 0.42, Math.PI * 0.84);
  trackedGeos.push(slashGeo);
  const slashMesh = new THREE.Mesh(slashGeo, slashWaveMat);
  root.add(slashMesh);

  // 5. 3 Crackling 3D Lightning Bolts descending onto the King
  const lightningBolts: THREE.Mesh[] = [
    createLightningBoltMesh(lightningMat, 1, 2.8, trackedGeos),
    createLightningBoltMesh(lightningMat, 2, 2.8, trackedGeos),
    createLightningBoltMesh(lightningMat, 3, 2.8, trackedGeos),
  ];
  for (const bolt of lightningBolts) {
    bolt.visible = false;
    root.add(bolt);
  }

  // 6. Spectral Execution Greatsword
  const swordGroup = createExecutionBladeGroup(bladeMetalMat, goldMat, crimsonCoreMat, trackedGeos);
  swordGroup.visible = false;
  root.add(swordGroup);

  // 7. Launched 3D Royal Crown with real bouncing physics
  const crownGroup = createFatalityCrownGroup(goldMat, crimsonCoreMat, trackedGeos);
  crownGroup.visible = false;
  root.add(crownGroup);

  // 8. Dedicated Non-Shadow-Casting Crimson-Gold Execution PointLight
  const executionLight = new THREE.PointLight(0xff3820, 0, 5.8, 1.45);
  root.add(executionLight);

  // 9. Instanced Rising Ember & Spark Fountain (zero GC per frame)
  const emberGeo = new THREE.OctahedronGeometry(0.016, 0);
  trackedGeos.push(emberGeo);
  const emberInst = new THREE.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
  emberInst.frustumCulled = false;
  emberInst.visible = false;
  root.add(emberInst);

  const emberPos: THREE.Vector3[] = [];
  const emberVel: THREE.Vector3[] = [];
  const emberLife = new Float32Array(EMBER_COUNT);
  const emberScale = new Float32Array(EMBER_COUNT);
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberPos.push(new THREE.Vector3());
    emberVel.push(new THREE.Vector3());
  }

  // Reusable scratch objects (zero allocation in update)
  const _dummy = new THREE.Object3D();
  const originPos = new THREE.Vector3();
  const crownPos = new THREE.Vector3();
  const crownVel = new THREE.Vector3();
  const crownRotVel = new THREE.Vector3();
  let surfaceY = 0.775;
  let dirX = 0;
  let dirZ = 1;
  let impactTime = -1;
  let crownActive = false;
  let crownBounces = 0;
  let shockAge = -1;

  const respawnEmber = (idx: number, burst: boolean) => {
    const ang = Math.random() * Math.PI * 2;
    const rad = burst ? 0.04 + Math.random() * 0.14 : 0.06 + Math.random() * 0.28;
    emberPos[idx].set(
      originPos.x + Math.cos(ang) * rad,
      surfaceY + (burst ? 0.18 + Math.random() * 0.26 : 0.03 + Math.random() * 0.12),
      originPos.z + Math.sin(ang) * rad
    );
    const speed = burst ? 0.9 + Math.random() * 1.9 : 0.18 + Math.random() * 0.35;
    emberVel[idx].set(
      Math.cos(ang) * speed,
      burst ? 1.4 + Math.random() * 2.1 : 0.55 + Math.random() * 0.95,
      Math.sin(ang) * speed
    );
    emberLife[idx] = burst ? 0.75 + Math.random() * 0.85 : 0.5 + Math.random() * 0.8;
    emberScale[idx] = burst ? 0.9 + Math.random() * 1.2 : 0.5 + Math.random() * 0.7;
  };

  return {
    root,
    audio,

    begin(kingWorldPos, boardSurfaceY, fallDirX, fallDirZ) {
      originPos.copy(kingWorldPos);
      surfaceY = boardSurfaceY;
      dirX = fallDirX;
      dirZ = fallDirZ;
      impactTime = -1;
      crownActive = false;
      crownBounces = 0;
      shockAge = -1;

      root.visible = true;

      sealMesh.position.set(originPos.x, surfaceY + 0.011, originPos.z);
      sealMesh.scale.setScalar(0.3);
      sealMat.opacity = 0;

      pillarMesh.position.set(originPos.x, surfaceY + 0.01, originPos.z);
      pillarMesh.scale.set(0.6, 1, 0.6);
      pillarMat.opacity = 0;

      shockMesh.position.set(originPos.x, surfaceY + 0.03, originPos.z);
      shockMesh.scale.setScalar(0.4);
      shockRingMat.opacity = 0;

      slashMesh.position.set(originPos.x, surfaceY + 0.38, originPos.z);
      slashMesh.rotation.set(0, Math.atan2(dirX, dirZ) + Math.PI / 2, 0);
      slashMesh.scale.setScalar(0.5);
      slashWaveMat.opacity = 0;

      for (let i = 0; i < lightningBolts.length; i++) {
        lightningBolts[i].position.set(originPos.x, surfaceY + 0.05, originPos.z);
        lightningBolts[i].rotation.y = (i / lightningBolts.length) * Math.PI * 2;
        lightningBolts[i].visible = false;
      }

      swordGroup.visible = false;
      swordGroup.position.set(originPos.x, surfaceY + 1.85, originPos.z);
      swordGroup.rotation.set(0, Math.atan2(dirX, dirZ), 0);

      crownGroup.visible = false;

      executionLight.position.set(originPos.x, surfaceY + 0.95, originPos.z);
      executionLight.color.setHex(0xff3820);
      executionLight.intensity = 0;

      emberInst.visible = true;
      for (let i = 0; i < EMBER_COUNT; i++) {
        respawnEmber(i, false);
      }
    },

    triggerCleaveImpact() {
      impactTime = 0;
      shockAge = 0;
      crownActive = true;
      crownBounces = 0;

      crownGroup.visible = true;
      crownPos.set(originPos.x, surfaceY + 0.56, originPos.z);
      crownGroup.position.copy(crownPos);
      crownGroup.rotation.set(0, 0, 0);

      // Launch the Golden Crown dramatically up and slightly in the fall direction
      crownVel.set(dirX * 0.82 + 0.16, 2.35, dirZ * 0.82 - 0.12);
      crownRotVel.set(8.5, 4.2, -6.8);

      // Explosive radial ember fountain on cleave
      for (let i = 0; i < EMBER_COUNT; i++) {
        respawnEmber(i, true);
      }

      audio.playImpactCleave();
    },

    update(dt, phase, phaseT, totalElapsed) {
      if (!root.visible) return;

      // 1. Judgment Seal & Pillar choreography
      sealMesh.rotation.y += dt * (phase === 'charge' ? 2.4 : 0.65);

      if (phase === 'finish_him') {
        const u = Math.min(1, phaseT);
        sealMesh.scale.setScalar(0.35 + u * 0.72);
        sealMat.opacity = Math.min(0.88, u * 1.15);
        pillarMat.opacity = 0.22 + Math.sin(totalElapsed * 14) * 0.06;
        pillarMesh.scale.set(0.75 + u * 0.25, 1, 0.75 + u * 0.25);
        executionLight.intensity = 2.8 + u * 2.6;
        executionLight.color.setHex(0xff2c1a);
      } else if (phase === 'charge') {
        const u = Math.min(1, phaseT);
        sealMesh.scale.setScalar(1.07 + Math.sin(totalElapsed * 16) * 0.05);
        sealMat.opacity = 0.92;
        pillarMat.opacity = 0.28 + u * 0.24;
        pillarMesh.scale.set(1.0 - u * 0.28, 1, 1.0 - u * 0.28);
        executionLight.intensity = 5.4 + u * 4.2;

        // Spectral Execution Greatsword materializes overhead, revs up, then plunges down at the end of charge!
        swordGroup.visible = true;
        if (u < 0.76) {
          const hoverU = u / 0.76;
          swordGroup.position.set(
            originPos.x,
            surfaceY + 1.55 - hoverU * 0.26 + Math.sin(totalElapsed * 22) * 0.02,
            originPos.z
          );
          swordGroup.rotation.y = totalElapsed * (3.5 + hoverU * 8.0);
          swordGroup.scale.setScalar(0.55 + hoverU * 0.55);
        } else {
          // Lightning-fast plunging cleave straight into the King!
          const plungeU = (u - 0.76) / 0.24;
          const eased = plungeU * plungeU * plungeU;
          swordGroup.position.set(
            originPos.x,
            surfaceY + 1.29 * (1 - eased) + 0.02,
            originPos.z
          );
          swordGroup.rotation.y = Math.atan2(dirX, dirZ);
          swordGroup.scale.setScalar(1.1);
        }

        // Crackling lightning bolts flash during late charge
        const boltsOn = u > 0.42 && Math.sin(totalElapsed * 42) > -0.2;
        lightningMat.opacity = boltsOn ? 0.65 + u * 0.35 : 0.0;
        for (let i = 0; i < lightningBolts.length; i++) {
          lightningBolts[i].visible = boltsOn;
          lightningBolts[i].rotation.y = totalElapsed * 7.5 + i * 2.1;
        }
      } else if (phase === 'hitstop') {
        // Frozen dramatic cleave frame: greatsword impaled, intense white-crimson flash, lightning maxed
        swordGroup.visible = true;
        swordGroup.position.set(originPos.x, surfaceY + 0.02, originPos.z);
        executionLight.color.setHex(0xffe096);
        executionLight.intensity = 13.5;
        pillarMat.opacity = 0.65;
        lightningMat.opacity = 0.95;
        for (let i = 0; i < lightningBolts.length; i++) {
          lightningBolts[i].visible = true;
        }
        slashMesh.scale.setScalar(1.1 + phaseT * 1.4);
        slashWaveMat.opacity = 0.92 * (1 - phaseT * 0.45);
      } else if (phase === 'shatter' || phase === 'fatality_proclaim' || phase === 'finished') {
        // Dissolve execution blade & pillar smoothly while scorched crater lingers dramatically
        if (impactTime >= 0) impactTime += dt;
        const fade = Math.max(0, 1 - (impactTime >= 0 ? impactTime / 0.85 : 1));
        swordGroup.visible = fade > 0.02;
        swordGroup.scale.setScalar(Math.max(0.01, 1.1 * fade));
        swordGroup.position.y = surfaceY + 0.02 + (1 - fade) * 0.35;

        pillarMat.opacity = 0.45 * fade;
        lightningMat.opacity = Math.max(0, 0.9 - (impactTime >= 0 ? impactTime * 2.6 : 1));
        for (let i = 0; i < lightningBolts.length; i++) {
          lightningBolts[i].visible = lightningMat.opacity > 0.03;
        }

        slashWaveMat.opacity = Math.max(0, 0.72 * (1 - (impactTime >= 0 ? impactTime / 0.38 : 1)));
        slashMesh.scale.setScalar(2.4 + (impactTime >= 0 ? impactTime * 2.8 : 0));

        // Scorched crater glows warmly beneath the fallen rubble
        sealMesh.scale.setScalar(1.15);
        sealMat.opacity = phase === 'finished' ? 0.56 : 0.78;
        executionLight.color.setHex(0xff521e);
        executionLight.intensity =
          phase === 'finished' ? 1.4 + Math.sin(totalElapsed * 4.5) * 0.25 : 2.5 + fade * 6.5;
      }

      // 2. Expanding Ground Shockwave Ring
      if (shockAge >= 0) {
        shockAge += dt;
        const sU = shockAge / 0.62;
        if (sU <= 1) {
          shockMesh.scale.setScalar(0.5 + sU * 5.6);
          shockRingMat.opacity = (1 - sU) * (1 - sU) * 0.95;
        } else {
          shockRingMat.opacity = 0;
        }
      }

      // 3. Bouncing 3D Royal Crown Physics (slow-mo briefly right after launch!)
      if (crownActive && crownGroup.visible) {
        const crownDt = impactTime >= 0 && impactTime < 0.42 ? dt * 0.48 : dt;
        crownVel.y -= 7.8 * crownDt;
        crownPos.addScaledVector(crownVel, crownDt);
        crownGroup.rotation.x += crownRotVel.x * crownDt;
        crownGroup.rotation.y += crownRotVel.y * crownDt;
        crownGroup.rotation.z += crownRotVel.z * crownDt;

        // Keep crown inside the tabletop surface bounds (±1.26m)
        const maxBound = 1.24;
        if (crownPos.x > maxBound || crownPos.x < -maxBound) {
          crownPos.x = THREE.MathUtils.clamp(crownPos.x, -maxBound, maxBound);
          crownVel.x *= -0.45;
        }
        if (crownPos.z > maxBound || crownPos.z < -maxBound) {
          crownPos.z = THREE.MathUtils.clamp(crownPos.z, -maxBound, maxBound);
          crownVel.z *= -0.45;
        }

        if (crownPos.y <= surfaceY + 0.052) {
          crownPos.y = surfaceY + 0.052;
          if (Math.abs(crownVel.y) > 0.35 && crownBounces < 3) {
            crownVel.y = -crownVel.y * 0.44;
            crownVel.x *= 0.62;
            crownVel.z *= 0.62;
            crownRotVel.multiplyScalar(0.58);
            crownBounces++;
            audio.playCrownClink();
          } else {
            crownVel.set(0, 0, 0);
            crownRotVel.set(0, 0, 0);
            // Settle crown tilted dramatically on its side
            crownGroup.rotation.x = THREE.MathUtils.damp(crownGroup.rotation.x, 1.22, 8, dt);
            crownGroup.rotation.z = THREE.MathUtils.damp(crownGroup.rotation.z, 0.35, 8, dt);
          }
        }
        crownGroup.position.copy(crownPos);
      }

      // 4. Rising & Bursting Instanced Embers
      if (emberInst.visible) {
        const emberDt = impactTime >= 0 && impactTime < 0.38 ? dt * 0.45 : dt;
        for (let i = 0; i < EMBER_COUNT; i++) {
          emberLife[i] -= emberDt;
          if (emberLife[i] <= 0) {
            if (phase === 'finished') {
              // Keep subtle smoldering embers rising from the scorched square
              respawnEmber(i, false);
            } else {
              respawnEmber(i, false);
            }
          } else {
            if (impactTime >= 0 && impactTime < 1.2) {
              emberVel[i].y -= 3.6 * emberDt;
            }
            emberPos[i].addScaledVector(emberVel[i], emberDt);
            if (emberPos[i].y < surfaceY + 0.02) {
              emberPos[i].y = surfaceY + 0.02;
              emberVel[i].y *= -0.3;
              emberVel[i].x *= 0.7;
              emberVel[i].z *= 0.7;
            }
          }
          const sc = Math.max(0.01, emberScale[i] * Math.min(1, emberLife[i] * 1.8));
          _dummy.position.copy(emberPos[i]);
          _dummy.rotation.set(totalElapsed * 3 + i, totalElapsed * 2 + i, 0);
          _dummy.scale.setScalar(sc);
          _dummy.updateMatrix();
          emberInst.setMatrixAt(i, _dummy.matrix);
        }
        emberInst.instanceMatrix.needsUpdate = true;
      }
    },

    reset() {
      root.visible = false;
      swordGroup.visible = false;
      crownGroup.visible = false;
      emberInst.visible = false;
      for (const b of lightningBolts) b.visible = false;
      executionLight.intensity = 0;
      sealMat.opacity = 0;
      pillarMat.opacity = 0;
      shockRingMat.opacity = 0;
      slashWaveMat.opacity = 0;
      lightningMat.opacity = 0;
      impactTime = -1;
      shockAge = -1;
      crownActive = false;
      crownBounces = 0;
    },

    dispose() {
      this.reset();
      scene.remove(root);
      audio.dispose();
      for (const g of trackedGeos) g.dispose();
      for (const m of trackedMats) m.dispose();
      for (const t of trackedTex) t.dispose();
      trackedGeos.length = 0;
      trackedMats.length = 0;
      trackedTex.length = 0;
    },
  };
}
