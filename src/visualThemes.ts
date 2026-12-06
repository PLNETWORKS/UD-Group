import * as THREE from 'three';
import type { BoardArchitectureMotif, SculptedSetId } from './sculptedChessSets';

export type VisualThemeId =
  | 'sanctum_ebony_gold'
  | 'lion_throne'
  | 'citadel_cascades'
  | 'royal_court_sculpture'
  | 'imperial_marble_ruby'
  | 'clockwork_lapis_royal';

export type GeometrySetMode = 'classic_glb' | SculptedSetId;

export type ProceduralSurfaceStyle =
  | 'marble_light'
  | 'obsidian_gold'
  | 'ivory_gold_vein'
  | 'ruby_porphyry'
  | 'champagne_pyrite'
  | 'lapis_pyrite'
  | 'oak_parquet'
  | 'walnut_carved'
  | 'brushed_brass'
  | 'gunmetal_bronze'
  | 'brushed_pewter'
  | 'forged_iron'
  | 'malachite_emerald'
  | 'glacial_frost'
  | 'celadon_jade'
  | 'cinnabar_lacquer'
  | 'volcanic_ember'
  | 'celestial_starfield';

export type OrnamentMotif = BoardArchitectureMotif;

export type CustomBoardDesignId = BoardArchitectureMotif;
export type BoardDesignId = 'match_theme' | CustomBoardDesignId;

export interface BoardDesignPreviewSwatches {
  bg: string;
  frame: string;
  lightSq: string;
  darkSq: string;
  trim: string;
  accent: string;
}

export interface BoardDesignConfig {
  id: CustomBoardDesignId;
  ornamentMotif: BoardArchitectureMotif;
  replacesAltar: boolean;
  isNew?: boolean;
  lightSquare: SurfaceRecipe;
  darkSquare: SurfaceRecipe;
  boardFrame: {
    color: number;
    roughness: number;
    metalness: number;
    accentColor: number;
    accentRoughness: number;
    accentMetalness: number;
  };
  preview: BoardDesignPreviewSwatches;
}

export interface SurfaceRecipe {
  style: ProceduralSurfaceStyle;
  baseHex: string;
  veinHex: string;
  accentHex: string;
  materialColor: number;
  roughness: number;
  metalness: number;
  bumpScale: number;
  emissive?: number;
  emissiveIntensity?: number;
  repeat?: number;
}

export interface VisualThemeLighting {
  background: number;
  fogColor: number;
  fogDensity: number;
  exposure: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  southFillColor: number;
  southFillIntensity: number;
  brazierColor: number;
  brazierIntensity: number;
  altarTint: number;
}

export interface ThemePreviewSwatches {
  bg: string;
  frame: string;
  lightSq: string;
  darkSq: string;
  whitePiece: string;
  whiteStroke: string;
  blackPiece: string;
  blackStroke: string;
  trim: string;
  accent: string;
}

export interface VisualThemeConfig {
  id: VisualThemeId;
  geometrySet: GeometrySetMode;
  ornamentMotif: OrnamentMotif;
  pieceHeightScale: number;
  pieceRadiusScale: number;
  whitePiece: SurfaceRecipe;
  blackPiece: SurfaceRecipe;
  goldTrim: {
    color: number;
    roughness: number;
    metalness: number;
    emissive?: number;
    emissiveIntensity?: number;
  };
  steelAccent: {
    color: number;
    roughness: number;
    metalness: number;
    emissive: number;
    emissiveIntensity: number;
  };
  pieceAccent: {
    color: number;
    roughness: number;
    metalness: number;
    emissive?: number;
    emissiveIntensity?: number;
  };
  lightSquare: SurfaceRecipe;
  darkSquare: SurfaceRecipe;
  boardFrame: {
    color: number;
    roughness: number;
    metalness: number;
    accentColor: number;
    accentRoughness: number;
    accentMetalness: number;
  };
  lighting: VisualThemeLighting;
  preview: ThemePreviewSwatches;
}

export const DEFAULT_VISUAL_THEME: VisualThemeId = 'sanctum_ebony_gold';

export const VISUAL_THEME_ORDER: VisualThemeId[] = [
  'sanctum_ebony_gold',
  'lion_throne',
  'citadel_cascades',
  'royal_court_sculpture',
  'imperial_marble_ruby',
  'clockwork_lapis_royal',
];

const LEGACY_THEME_MAP: Record<string, VisualThemeId> = {
  ivory_ruby_gold: 'imperial_marble_ruby',
  lapis_imperial_gold: 'clockwork_lapis_royal',
  carved_wood_citadel: 'citadel_cascades',
  clockwork_bronze_gold: 'clockwork_lapis_royal',
};

const STORAGE_KEY = 'stephen_chess_visual_theme_v1';

export const VISUAL_THEMES: Record<VisualThemeId, VisualThemeConfig> = {
  // 1. Classic Sanctum Ebony & Gold (Stephen's Rigged Cathedral GLB Warriors)
  sanctum_ebony_gold: {
    id: 'sanctum_ebony_gold',
    geometrySet: 'classic_glb',
    ornamentMotif: 'gothic_sanctum',
    pieceHeightScale: 1.0,
    pieceRadiusScale: 1.0,
    whitePiece: {
      style: 'marble_light',
      baseHex: '#ebe4d6',
      veinHex: '#cfc3ae',
      accentHex: '#e4c97e',
      materialColor: 0xf0eadc,
      roughness: 0.30,
      metalness: 0.08,
      bumpScale: 0.008,
      repeat: 1.5,
    },
    blackPiece: {
      style: 'obsidian_gold',
      baseHex: '#1c202a',
      veinHex: '#313847',
      accentHex: '#cfa73c',
      materialColor: 0x262b38,
      roughness: 0.24,
      metalness: 0.30,
      bumpScale: 0.009,
      repeat: 1.5,
    },
    goldTrim: {
      color: 0xd9b342,
      roughness: 0.24,
      metalness: 0.88,
    },
    steelAccent: {
      color: 0xdce4ee,
      roughness: 0.20,
      metalness: 0.88,
      emissive: 0x222832,
      emissiveIntensity: 0.24,
    },
    pieceAccent: {
      color: 0xd4af37,
      roughness: 0.24,
      metalness: 0.85,
    },
    lightSquare: {
      style: 'marble_light',
      baseHex: '#dfd6c5',
      veinHex: '#c6baa4',
      accentHex: '#ede6d9',
      materialColor: 0xe2dacb,
      roughness: 0.36,
      metalness: 0.06,
      bumpScale: 0.006,
      repeat: 1,
    },
    darkSquare: {
      style: 'obsidian_gold',
      baseHex: '#151821',
      veinHex: '#252b39',
      accentHex: '#7d6832',
      materialColor: 0x1a1e28,
      roughness: 0.26,
      metalness: 0.20,
      bumpScale: 0.006,
      repeat: 1,
    },
    boardFrame: {
      color: 0xd4af37,
      roughness: 0.25,
      metalness: 0.88,
      accentColor: 0x161a24,
      accentRoughness: 0.28,
      accentMetalness: 0.35,
    },
    lighting: {
      background: 0x070a12,
      fogColor: 0x080b14,
      fogDensity: 0.015,
      exposure: 1.08,
      hemiSky: 0xd8ccb8,
      hemiGround: 0x261d14,
      hemiIntensity: 0.62,
      keyColor: 0xfff0d6,
      keyIntensity: 2.55,
      rimColor: 0xd8cbb8,
      rimIntensity: 0.72,
      southFillColor: 0xffe4c0,
      southFillIntensity: 0.52,
      brazierColor: 0xff8e32,
      brazierIntensity: 4.35,
      altarTint: 0xffffff,
    },
    preview: {
      bg: '#0c101a',
      frame: '#d4af37',
      lightSq: '#ded5c4',
      darkSq: '#191d27',
      whitePiece: '#f3ede0',
      whiteStroke: '#c9a236',
      blackPiece: '#232836',
      blackStroke: '#e6c35c',
      trim: '#e6c35c',
      accent: '#d4af37',
    },
  },

  // 2. TRONO DE LOS LEONES (Ornate Lion-Medallion Marquetry Table & Noble Heraldic Pieces)
  lion_throne: {
    id: 'lion_throne',
    geometrySet: 'lion_throne',
    ornamentMotif: 'lion_throne',
    pieceHeightScale: 1.0,
    pieceRadiusScale: 1.0,
    whitePiece: {
      style: 'ivory_gold_vein',
      baseHex: '#f4e8cd',
      veinHex: '#caa464',
      accentHex: '#e6c36c',
      materialColor: 0xf7ecd4,
      roughness: 0.28,
      metalness: 0.10,
      bumpScale: 0.008,
      repeat: 1.5,
    },
    blackPiece: {
      style: 'walnut_carved',
      baseHex: '#231510',
      veinHex: '#3c2419',
      accentHex: '#c89b3b',
      materialColor: 0x2b1912,
      roughness: 0.28,
      metalness: 0.24,
      bumpScale: 0.010,
      emissive: 0x100704,
      emissiveIntensity: 0.14,
      repeat: 1.5,
    },
    goldTrim: {
      color: 0xe2b644,
      roughness: 0.22,
      metalness: 0.90,
      emissive: 0x241704,
      emissiveIntensity: 0.08,
    },
    steelAccent: {
      color: 0xe6d4a4,
      roughness: 0.24,
      metalness: 0.85,
      emissive: 0x1e1608,
      emissiveIntensity: 0.14,
    },
    pieceAccent: {
      color: 0x7c1720,
      roughness: 0.26,
      metalness: 0.22,
      emissive: 0x1f0306,
      emissiveIntensity: 0.14,
    },
    lightSquare: {
      style: 'oak_parquet',
      baseHex: '#d7b273',
      veinHex: '#b88e4c',
      accentHex: '#ebd19c',
      materialColor: 0xdcb879,
      roughness: 0.38,
      metalness: 0.08,
      bumpScale: 0.007,
      repeat: 1,
    },
    darkSquare: {
      style: 'walnut_carved',
      baseHex: '#2d1d13',
      veinHex: '#462e1e',
      accentHex: '#704b27',
      materialColor: 0x352317,
      roughness: 0.36,
      metalness: 0.12,
      bumpScale: 0.008,
      repeat: 1,
    },
    boardFrame: {
      color: 0xd9ad3c,
      roughness: 0.24,
      metalness: 0.88,
      accentColor: 0x22140e,
      accentRoughness: 0.34,
      accentMetalness: 0.22,
    },
    lighting: {
      background: 0x0b0706,
      fogColor: 0x0d0907,
      fogDensity: 0.014,
      exposure: 1.12,
      hemiSky: 0xffe4bc,
      hemiGround: 0x351e10,
      hemiIntensity: 0.68,
      keyColor: 0xffebd0,
      keyIntensity: 2.68,
      rimColor: 0xffc882,
      rimIntensity: 0.82,
      southFillColor: 0xffdfa8,
      southFillIntensity: 0.56,
      brazierColor: 0xff8a2b,
      brazierIntensity: 4.65,
      altarTint: 0xe0c8b0,
    },
    preview: {
      bg: '#160d0a',
      frame: '#dfb13e',
      lightSq: '#d8b474',
      darkSq: '#322015',
      whitePiece: '#f6ebd2',
      whiteStroke: '#b9892a',
      blackPiece: '#2c1a13',
      blackStroke: '#eab949',
      trim: '#eab949',
      accent: '#821922',
    },
  },

  // 3. CIUDADELA Y CASCADAS (Carved Fortress Base with Arches, Stairs, Watchtowers & Waterfalls)
  citadel_cascades: {
    id: 'citadel_cascades',
    geometrySet: 'citadel_cascades',
    ornamentMotif: 'citadel_cascades',
    pieceHeightScale: 1.0,
    pieceRadiusScale: 1.0,
    whitePiece: {
      style: 'oak_parquet',
      baseHex: '#eadec2',
      veinHex: '#cdb98e',
      accentHex: '#f5ecd9',
      materialColor: 0xf0e4ca,
      roughness: 0.42,
      metalness: 0.05,
      bumpScale: 0.009,
      repeat: 1.6,
    },
    blackPiece: {
      style: 'walnut_carved',
      baseHex: '#2a221c',
      veinHex: '#43362c',
      accentHex: '#947449',
      materialColor: 0x332922,
      roughness: 0.40,
      metalness: 0.14,
      bumpScale: 0.011,
      repeat: 1.6,
    },
    goldTrim: {
      color: 0xc99c52,
      roughness: 0.34,
      metalness: 0.72,
    },
    steelAccent: {
      color: 0xbdd8e2,
      roughness: 0.24,
      metalness: 0.76,
      emissive: 0x162b33,
      emissiveIntensity: 0.22,
    },
    pieceAccent: {
      color: 0x5ea8bd,
      roughness: 0.24,
      metalness: 0.18,
      emissive: 0x143845,
      emissiveIntensity: 0.20,
    },
    lightSquare: {
      style: 'oak_parquet',
      baseHex: '#d8c39b',
      veinHex: '#b99d6e',
      accentHex: '#eadab8',
      materialColor: 0xddc9a2,
      roughness: 0.48,
      metalness: 0.04,
      bumpScale: 0.008,
      repeat: 1,
    },
    darkSquare: {
      style: 'walnut_carved',
      baseHex: '#3a2b1f',
      veinHex: '#523d2c',
      accentHex: '#6c5138',
      materialColor: 0x423124,
      roughness: 0.46,
      metalness: 0.06,
      bumpScale: 0.009,
      repeat: 1,
    },
    boardFrame: {
      color: 0x8f6b43,
      roughness: 0.56,
      metalness: 0.10,
      accentColor: 0x4b3827,
      accentRoughness: 0.52,
      accentMetalness: 0.14,
    },
    lighting: {
      background: 0x0a0907,
      fogColor: 0x0d0b09,
      fogDensity: 0.014,
      exposure: 1.12,
      hemiSky: 0xdde9f0,
      hemiGround: 0x352516,
      hemiIntensity: 0.68,
      keyColor: 0xfff0d6,
      keyIntensity: 2.62,
      rimColor: 0x9cd2e6,
      rimIntensity: 0.88,
      southFillColor: 0xffe0b5,
      southFillIntensity: 0.56,
      brazierColor: 0xff8d30,
      brazierIntensity: 4.5,
      altarTint: 0xdcc8b0,
    },
    preview: {
      bg: '#14100b',
      frame: '#9b7448',
      lightSq: '#dac59e',
      darkSq: '#3f2f22',
      whitePiece: '#efe3c9',
      whiteStroke: '#8f6c3c',
      blackPiece: '#322821',
      blackStroke: '#d4a962',
      trim: '#d2a458',
      accent: '#7bcce0',
    },
  },

  // 4. CORTE REAL Y ESCULTURA (Sculpted Renaissance Figurines, Silver Filigree & Gold Mantles)
  royal_court_sculpture: {
    id: 'royal_court_sculpture',
    geometrySet: 'royal_court_sculpture',
    ornamentMotif: 'royal_court_sculpture',
    pieceHeightScale: 1.0,
    pieceRadiusScale: 1.0,
    whitePiece: {
      style: 'marble_light',
      baseHex: '#f1eee7',
      veinHex: '#d4cfc4',
      accentHex: '#fbf9f4',
      materialColor: 0xf4f1eb,
      roughness: 0.30,
      metalness: 0.10,
      bumpScale: 0.008,
      repeat: 1.5,
    },
    blackPiece: {
      style: 'gunmetal_bronze',
      baseHex: '#1f232c',
      veinHex: '#353c4a',
      accentHex: '#d6ae48',
      materialColor: 0x262b36,
      roughness: 0.25,
      metalness: 0.58,
      bumpScale: 0.009,
      repeat: 1.5,
    },
    goldTrim: {
      color: 0xe2bc4a,
      roughness: 0.22,
      metalness: 0.90,
      emissive: 0x201704,
      emissiveIntensity: 0.08,
    },
    steelAccent: {
      color: 0xdbe2ec,
      roughness: 0.20,
      metalness: 0.92,
      emissive: 0x1d232e,
      emissiveIntensity: 0.20,
    },
    pieceAccent: {
      color: 0xd0d8e4,
      roughness: 0.20,
      metalness: 0.90,
    },
    lightSquare: {
      style: 'brushed_pewter',
      baseHex: '#e1dfd9',
      veinHex: '#c6c3bb',
      accentHex: '#f0eee9',
      materialColor: 0xe5e3dd,
      roughness: 0.32,
      metalness: 0.16,
      bumpScale: 0.006,
      repeat: 1,
    },
    darkSquare: {
      style: 'obsidian_gold',
      baseHex: '#1a1e26',
      veinHex: '#2b313e',
      accentHex: '#7b8494',
      materialColor: 0x1f242e,
      roughness: 0.28,
      metalness: 0.34,
      bumpScale: 0.007,
      repeat: 1,
    },
    boardFrame: {
      color: 0xc5cdd8,
      roughness: 0.24,
      metalness: 0.88,
      accentColor: 0x1b2029,
      accentRoughness: 0.28,
      accentMetalness: 0.45,
    },
    lighting: {
      background: 0x07090e,
      fogColor: 0x090b11,
      fogDensity: 0.015,
      exposure: 1.10,
      hemiSky: 0xe2e8f2,
      hemiGround: 0x24201c,
      hemiIntensity: 0.68,
      keyColor: 0xfff5e4,
      keyIntensity: 2.62,
      rimColor: 0xd8e4f5,
      rimIntensity: 0.88,
      southFillColor: 0xffe8c8,
      southFillIntensity: 0.56,
      brazierColor: 0xffa042,
      brazierIntensity: 4.15,
      altarTint: 0xe4e8f0,
    },
    preview: {
      bg: '#0d1018',
      frame: '#c5ceda',
      lightSq: '#e2e0da',
      darkSq: '#1e232d',
      whitePiece: '#f4f1eb',
      whiteStroke: '#a9b3c2',
      blackPiece: '#252b36',
      blackStroke: '#e6c152',
      trim: '#e6c152',
      accent: '#cfd8e6',
    },
  },

  // 5. MÁRMOL IMPERIAL Y RUBÍ (High-Contrast Gold-Veined Ivory Marble, Crimson Ruby & Luxury Rings)
  imperial_marble_ruby: {
    id: 'imperial_marble_ruby',
    geometrySet: 'imperial_marble_ruby',
    ornamentMotif: 'imperial_marble_ruby',
    pieceHeightScale: 1.0,
    pieceRadiusScale: 1.0,
    whitePiece: {
      style: 'ivory_gold_vein',
      baseHex: '#f8f2e6',
      veinHex: '#c99b49',
      accentHex: '#efe2c8',
      materialColor: 0xfcf8ef,
      roughness: 0.20,
      metalness: 0.08,
      bumpScale: 0.008,
      repeat: 1.4,
    },
    blackPiece: {
      style: 'ruby_porphyry',
      baseHex: '#61101b',
      veinHex: '#941e2e',
      accentHex: '#e2b64a',
      materialColor: 0x761522,
      roughness: 0.20,
      metalness: 0.24,
      bumpScale: 0.009,
      emissive: 0x260409,
      emissiveIntensity: 0.18,
      repeat: 1.5,
    },
    goldTrim: {
      color: 0xebbf49,
      roughness: 0.18,
      metalness: 0.94,
      emissive: 0x261a04,
      emissiveIntensity: 0.08,
    },
    steelAccent: {
      color: 0xf7e6be,
      roughness: 0.18,
      metalness: 0.90,
      emissive: 0x241907,
      emissiveIntensity: 0.16,
    },
    pieceAccent: {
      color: 0x991627,
      roughness: 0.16,
      metalness: 0.26,
      emissive: 0x38050d,
      emissiveIntensity: 0.28,
    },
    lightSquare: {
      style: 'ivory_gold_vein',
      baseHex: '#ede3d1',
      veinHex: '#d0ae74',
      accentHex: '#f7f1e6',
      materialColor: 0xf0e7d6,
      roughness: 0.28,
      metalness: 0.05,
      bumpScale: 0.006,
      repeat: 1,
    },
    darkSquare: {
      style: 'ruby_porphyry',
      baseHex: '#251219',
      veinHex: '#4b1a26',
      accentHex: '#9b7433',
      materialColor: 0x2b151d,
      roughness: 0.26,
      metalness: 0.16,
      bumpScale: 0.007,
      repeat: 1,
    },
    boardFrame: {
      color: 0xe6bc4a,
      roughness: 0.20,
      metalness: 0.92,
      accentColor: 0x5c111b,
      accentRoughness: 0.24,
      accentMetalness: 0.26,
    },
    lighting: {
      background: 0x0b070a,
      fogColor: 0x0d080c,
      fogDensity: 0.014,
      exposure: 1.13,
      hemiSky: 0xfff0dc,
      hemiGround: 0x32141a,
      hemiIntensity: 0.70,
      keyColor: 0xfff5e4,
      keyIntensity: 2.72,
      rimColor: 0xffd2b8,
      rimIntensity: 0.85,
      southFillColor: 0xffe6cc,
      southFillIntensity: 0.60,
      brazierColor: 0xff7b34,
      brazierIntensity: 4.5,
      altarTint: 0xe8d5d0,
    },
    preview: {
      bg: '#170a0f',
      frame: '#e8bf4e',
      lightSq: '#efe5d4',
      darkSq: '#33161f',
      whitePiece: '#fcf7ee',
      whiteStroke: '#c9993a',
      blackPiece: '#7b1624',
      blackStroke: '#f0c95c',
      trim: '#f0c95c',
      accent: '#a81b2e',
    },
  },

  // 6. RELOJERÍA Y LAPISLÁZULI REAL (Horological Cogwheels, Brass & Pyrite-Veined Lapis Lazuli)
  clockwork_lapis_royal: {
    id: 'clockwork_lapis_royal',
    geometrySet: 'clockwork_lapis_royal',
    ornamentMotif: 'clockwork_lapis_royal',
    pieceHeightScale: 1.0,
    pieceRadiusScale: 1.0,
    whitePiece: {
      style: 'brushed_brass',
      baseHex: '#ecd696',
      veinHex: '#cca852',
      accentHex: '#faf0ca',
      materialColor: 0xf2de9f,
      roughness: 0.24,
      metalness: 0.76,
      bumpScale: 0.008,
      repeat: 1.6,
    },
    blackPiece: {
      style: 'lapis_pyrite',
      baseHex: '#102552',
      veinHex: '#1f4488',
      accentHex: '#e2ba48',
      materialColor: 0x163168,
      roughness: 0.22,
      metalness: 0.28,
      bumpScale: 0.010,
      emissive: 0x06102b,
      emissiveIntensity: 0.24,
      repeat: 1.5,
    },
    goldTrim: {
      color: 0xe6bd46,
      roughness: 0.20,
      metalness: 0.94,
      emissive: 0x241904,
      emissiveIntensity: 0.09,
    },
    steelAccent: {
      color: 0xd4e2f4,
      roughness: 0.16,
      metalness: 0.94,
      emissive: 0x15253d,
      emissiveIntensity: 0.22,
    },
    pieceAccent: {
      color: 0x1c428a,
      roughness: 0.22,
      metalness: 0.32,
      emissive: 0x091a3d,
      emissiveIntensity: 0.22,
    },
    lightSquare: {
      style: 'champagne_pyrite',
      baseHex: '#dfb966',
      veinHex: '#be913c',
      accentHex: '#f1d994',
      materialColor: 0xe4bf6c,
      roughness: 0.30,
      metalness: 0.20,
      bumpScale: 0.007,
      repeat: 1,
    },
    darkSquare: {
      style: 'lapis_pyrite',
      baseHex: '#0f2044',
      veinHex: '#1a3873',
      accentHex: '#b48f38',
      materialColor: 0x13264e,
      roughness: 0.26,
      metalness: 0.22,
      bumpScale: 0.007,
      repeat: 1,
    },
    boardFrame: {
      color: 0xdcb03a,
      roughness: 0.22,
      metalness: 0.92,
      accentColor: 0x0f1f40,
      accentRoughness: 0.26,
      accentMetalness: 0.42,
    },
    lighting: {
      background: 0x050914,
      fogColor: 0x060b18,
      fogDensity: 0.015,
      exposure: 1.12,
      hemiSky: 0xcfe2ff,
      hemiGround: 0x241c12,
      hemiIntensity: 0.68,
      keyColor: 0xfff0d0,
      keyIntensity: 2.66,
      rimColor: 0x8fb8ff,
      rimIntensity: 0.96,
      southFillColor: 0xffe4b8,
      southFillIntensity: 0.56,
      brazierColor: 0xffa43c,
      brazierIntensity: 4.10,
      altarTint: 0xcad6ea,
    },
    preview: {
      bg: '#081124',
      frame: '#e2b742',
      lightSq: '#e2bd6a',
      darkSq: '#132752',
      whitePiece: '#f2de9f',
      whiteStroke: '#a37b24',
      blackPiece: '#17346e',
      blackStroke: '#f0ca5b',
      trim: '#f0ca5b',
      accent: '#2352a6',
    },
  },
};

export function normalizeVisualThemeId(id: unknown): VisualThemeId {
  if (typeof id === 'string') {
    if (id in VISUAL_THEMES) {
      return id as VisualThemeId;
    }
    if (id in LEGACY_THEME_MAP) {
      return LEGACY_THEME_MAP[id];
    }
  }
  return DEFAULT_VISUAL_THEME;
}

export function isValidVisualThemeId(id: unknown): id is VisualThemeId {
  return typeof id === 'string' && id in VISUAL_THEMES;
}

export function getVisualThemeConfig(id?: string | null): VisualThemeConfig {
  return VISUAL_THEMES[normalizeVisualThemeId(id)];
}

export function loadSavedVisualTheme(): VisualThemeId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return normalizeVisualThemeId(raw);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
  return DEFAULT_VISUAL_THEME;
}

export function saveVisualTheme(id: VisualThemeId): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

// =========================================================================
// Independent 3D Board Designs Registry (5 Exclusive New Boards + 6 Set Boards)
// =========================================================================
export const DEFAULT_BOARD_DESIGN: BoardDesignId = 'match_theme';
const BOARD_DESIGN_STORAGE_KEY = 'stephen_chess_board_design_v1';

export const BOARD_DESIGN_ORDER: CustomBoardDesignId[] = [
  // Featured full-height monumental carved chess tables
  'citadel_cascades',
  'lion_throne',
  'colosseum_carved',
  // Full-height architectural specialty tables
  'jade_dynasty',
  'volcanic_obsidian',
  'celestial_orrery',
  'emerald_malachite',
  'glacial_crystal',
  // Classic & royal sculpted tables
  'royal_court_sculpture',
  'imperial_marble_ruby',
  'clockwork_lapis_royal',
  'gothic_sanctum',
];

export const BOARD_DESIGNS: Record<CustomBoardDesignId, BoardDesignConfig> = {
  // NEW MONUMENTAL: Coliseo Imperial Tallado (3-Tier Carved Wood Roman Colosseum Table)
  colosseum_carved: {
    id: 'colosseum_carved',
    ornamentMotif: 'colosseum_carved',
    replacesAltar: true,
    isNew: true,
    lightSquare: {
      style: 'oak_parquet',
      baseHex: '#d9bc8c',
      veinHex: '#b48d55',
      accentHex: '#ecd7b0',
      materialColor: 0xdec294,
      roughness: 0.44,
      metalness: 0.05,
      bumpScale: 0.008,
      repeat: 1,
    },
    darkSquare: {
      style: 'walnut_carved',
      baseHex: '#3c2919',
      veinHex: '#563b24',
      accentHex: '#7a5634',
      materialColor: 0x45301e,
      roughness: 0.42,
      metalness: 0.08,
      bumpScale: 0.009,
      repeat: 1,
    },
    boardFrame: {
      color: 0xa47846,
      roughness: 0.50,
      metalness: 0.10,
      accentColor: 0x4a311c,
      accentRoughness: 0.56,
      accentMetalness: 0.12,
    },
    preview: {
      bg: '#150f0a',
      frame: '#b0844e',
      lightSq: '#dcc091',
      darkSq: '#432e1d',
      trim: '#d2a564',
      accent: '#7d5935',
    },
  },

  // Esmeralda y Malaquita Imperial (Full-Height Art-Deco Ziggurat Table)
  emerald_malachite: {
    id: 'emerald_malachite',
    ornamentMotif: 'emerald_malachite',
    replacesAltar: true,
    lightSquare: {
      style: 'ivory_gold_vein',
      baseHex: '#eae3d1',
      veinHex: '#c8b88d',
      accentHex: '#f6f0e2',
      materialColor: 0xeee7d5,
      roughness: 0.28,
      metalness: 0.06,
      bumpScale: 0.006,
      repeat: 1,
    },
    darkSquare: {
      style: 'malachite_emerald',
      baseHex: '#0c3b2c',
      veinHex: '#18664d',
      accentHex: '#d4af37',
      materialColor: 0x104736,
      roughness: 0.22,
      metalness: 0.18,
      bumpScale: 0.008,
      repeat: 1,
    },
    boardFrame: {
      color: 0xe0b742,
      roughness: 0.20,
      metalness: 0.92,
      accentColor: 0x0b3628,
      accentRoughness: 0.24,
      accentMetalness: 0.26,
    },
    preview: {
      bg: '#061913',
      frame: '#e0b742',
      lightSq: '#ebe4d2',
      darkSq: '#0f4736',
      trim: '#f0ca5c',
      accent: '#1a7d5c',
    },
  },

  // Cristal Glacial y Plata Boreal (Full-Height Boreal Ice Palace Table)
  glacial_crystal: {
    id: 'glacial_crystal',
    ornamentMotif: 'glacial_crystal',
    replacesAltar: true,
    lightSquare: {
      style: 'glacial_frost',
      baseHex: '#d9e8f2',
      veinHex: '#9ec4dc',
      accentHex: '#f2f9ff',
      materialColor: 0xdeedf7,
      roughness: 0.22,
      metalness: 0.14,
      bumpScale: 0.007,
      repeat: 1,
    },
    darkSquare: {
      style: 'glacial_frost',
      baseHex: '#12243b',
      veinHex: '#254a73',
      accentHex: '#84c9eb',
      materialColor: 0x152b46,
      roughness: 0.22,
      metalness: 0.24,
      bumpScale: 0.007,
      repeat: 1,
    },
    boardFrame: {
      color: 0xc2d5e6,
      roughness: 0.20,
      metalness: 0.90,
      accentColor: 0x162c47,
      accentRoughness: 0.24,
      accentMetalness: 0.40,
    },
    preview: {
      bg: '#071322',
      frame: '#c3d6e8',
      lightSq: '#dbeaf4',
      darkSq: '#152b46',
      trim: '#d8ebf8',
      accent: '#7cd0f5',
    },
  },

  // Templo de Jade y Laca Imperial (Full-Height Imperial Pagoda Table)
  jade_dynasty: {
    id: 'jade_dynasty',
    ornamentMotif: 'jade_dynasty',
    replacesAltar: true,
    lightSquare: {
      style: 'celadon_jade',
      baseHex: '#d7e2ce',
      veinHex: '#a5be9c',
      accentHex: '#eef4e7',
      materialColor: 0xdce6d3,
      roughness: 0.26,
      metalness: 0.06,
      bumpScale: 0.006,
      repeat: 1,
    },
    darkSquare: {
      style: 'cinnabar_lacquer',
      baseHex: '#431514',
      veinHex: '#68211d',
      accentHex: '#dcb346',
      materialColor: 0x4d1816,
      roughness: 0.24,
      metalness: 0.16,
      bumpScale: 0.007,
      repeat: 1,
    },
    boardFrame: {
      color: 0x5c1816,
      roughness: 0.24,
      metalness: 0.22,
      accentColor: 0xdcb346,
      accentRoughness: 0.22,
      accentMetalness: 0.88,
    },
    preview: {
      bg: '#190909',
      frame: '#dcb346',
      lightSq: '#d9e3d0',
      darkSq: '#4d1917',
      trim: '#e8c158',
      accent: '#7cb08f',
    },
  },

  // Forja Volcánica y Brasa Dorada (Full-Height Volcanic Forge Pedestal Table)
  volcanic_obsidian: {
    id: 'volcanic_obsidian',
    ornamentMotif: 'volcanic_obsidian',
    replacesAltar: true,
    lightSquare: {
      style: 'marble_light',
      baseHex: '#d3c8b9',
      veinHex: '#a99985',
      accentHex: '#e7dfd2',
      materialColor: 0xd8cdbe,
      roughness: 0.42,
      metalness: 0.08,
      bumpScale: 0.008,
      repeat: 1,
    },
    darkSquare: {
      style: 'volcanic_ember',
      baseHex: '#151316',
      veinHex: '#2b2429',
      accentHex: '#d96218',
      materialColor: 0x19161a,
      roughness: 0.44,
      metalness: 0.18,
      bumpScale: 0.010,
      repeat: 1,
    },
    boardFrame: {
      color: 0x262124,
      roughness: 0.56,
      metalness: 0.30,
      accentColor: 0xd96b1c,
      accentRoughness: 0.28,
      accentMetalness: 0.72,
    },
    preview: {
      bg: '#120c0a',
      frame: '#c97834',
      lightSq: '#d6cbb9',
      darkSq: '#19161a',
      trim: '#e5923e',
      accent: '#ff6b1a',
    },
  },

  // Observatorio Celestial y Latón (Full-Height Astronomical Armillary Table)
  celestial_orrery: {
    id: 'celestial_orrery',
    ornamentMotif: 'celestial_orrery',
    replacesAltar: true,
    lightSquare: {
      style: 'champagne_pyrite',
      baseHex: '#e6ddc7',
      veinHex: '#c6b389',
      accentHex: '#f5efde',
      materialColor: 0xeae1cb,
      roughness: 0.30,
      metalness: 0.12,
      bumpScale: 0.006,
      repeat: 1,
    },
    darkSquare: {
      style: 'celestial_starfield',
      baseHex: '#0e172e',
      veinHex: '#1b2e59',
      accentHex: '#e5be54',
      materialColor: 0x121d3a,
      roughness: 0.24,
      metalness: 0.24,
      bumpScale: 0.006,
      repeat: 1,
    },
    boardFrame: {
      color: 0xdcb444,
      roughness: 0.22,
      metalness: 0.90,
      accentColor: 0x0f1a36,
      accentRoughness: 0.26,
      accentMetalness: 0.38,
    },
    preview: {
      bg: '#070d1c',
      frame: '#dfb746',
      lightSq: '#e8dfc8',
      darkSq: '#121e3c',
      trim: '#f0ca5c',
      accent: '#4e7bd6',
    },
  },

  // Classic Sanctum Altar (preserves the original Cathedral Obsidian Altar & Golden Runes)
  gothic_sanctum: {
    id: 'gothic_sanctum',
    ornamentMotif: 'gothic_sanctum',
    replacesAltar: false,
    lightSquare: VISUAL_THEMES.sanctum_ebony_gold.lightSquare,
    darkSquare: VISUAL_THEMES.sanctum_ebony_gold.darkSquare,
    boardFrame: VISUAL_THEMES.sanctum_ebony_gold.boardFrame,
    preview: {
      bg: VISUAL_THEMES.sanctum_ebony_gold.preview.bg,
      frame: VISUAL_THEMES.sanctum_ebony_gold.preview.frame,
      lightSq: VISUAL_THEMES.sanctum_ebony_gold.preview.lightSq,
      darkSq: VISUAL_THEMES.sanctum_ebony_gold.preview.darkSq,
      trim: VISUAL_THEMES.sanctum_ebony_gold.preview.trim,
      accent: VISUAL_THEMES.sanctum_ebony_gold.preview.accent,
    },
  },

  // MONUMENTAL HERO: Mesa Trono de los Leones (Baroque X-Pedestal & Sculpted Gilded Lions)
  lion_throne: {
    id: 'lion_throne',
    ornamentMotif: 'lion_throne',
    replacesAltar: true,
    isNew: true,
    lightSquare: VISUAL_THEMES.lion_throne.lightSquare,
    darkSquare: VISUAL_THEMES.lion_throne.darkSquare,
    boardFrame: VISUAL_THEMES.lion_throne.boardFrame,
    preview: {
      bg: VISUAL_THEMES.lion_throne.preview.bg,
      frame: VISUAL_THEMES.lion_throne.preview.frame,
      lightSq: VISUAL_THEMES.lion_throne.preview.lightSq,
      darkSq: VISUAL_THEMES.lion_throne.preview.darkSq,
      trim: VISUAL_THEMES.lion_throne.preview.trim,
      accent: VISUAL_THEMES.lion_throne.preview.accent,
    },
  },

  // MONUMENTAL HERO: Castillo Ciudadela y Cascadas (Full-Height Cliff Castle & Waterfalls)
  citadel_cascades: {
    id: 'citadel_cascades',
    ornamentMotif: 'citadel_cascades',
    replacesAltar: true,
    isNew: true,
    lightSquare: VISUAL_THEMES.citadel_cascades.lightSquare,
    darkSquare: VISUAL_THEMES.citadel_cascades.darkSquare,
    boardFrame: VISUAL_THEMES.citadel_cascades.boardFrame,
    preview: {
      bg: VISUAL_THEMES.citadel_cascades.preview.bg,
      frame: VISUAL_THEMES.citadel_cascades.preview.frame,
      lightSq: VISUAL_THEMES.citadel_cascades.preview.lightSq,
      darkSq: VISUAL_THEMES.citadel_cascades.preview.darkSq,
      trim: VISUAL_THEMES.citadel_cascades.preview.trim,
      accent: VISUAL_THEMES.citadel_cascades.preview.accent,
    },
  },

  royal_court_sculpture: {
    id: 'royal_court_sculpture',
    ornamentMotif: 'royal_court_sculpture',
    replacesAltar: true,
    lightSquare: VISUAL_THEMES.royal_court_sculpture.lightSquare,
    darkSquare: VISUAL_THEMES.royal_court_sculpture.darkSquare,
    boardFrame: VISUAL_THEMES.royal_court_sculpture.boardFrame,
    preview: {
      bg: VISUAL_THEMES.royal_court_sculpture.preview.bg,
      frame: VISUAL_THEMES.royal_court_sculpture.preview.frame,
      lightSq: VISUAL_THEMES.royal_court_sculpture.preview.lightSq,
      darkSq: VISUAL_THEMES.royal_court_sculpture.preview.darkSq,
      trim: VISUAL_THEMES.royal_court_sculpture.preview.trim,
      accent: VISUAL_THEMES.royal_court_sculpture.preview.accent,
    },
  },

  imperial_marble_ruby: {
    id: 'imperial_marble_ruby',
    ornamentMotif: 'imperial_marble_ruby',
    replacesAltar: true,
    lightSquare: VISUAL_THEMES.imperial_marble_ruby.lightSquare,
    darkSquare: VISUAL_THEMES.imperial_marble_ruby.darkSquare,
    boardFrame: VISUAL_THEMES.imperial_marble_ruby.boardFrame,
    preview: {
      bg: VISUAL_THEMES.imperial_marble_ruby.preview.bg,
      frame: VISUAL_THEMES.imperial_marble_ruby.preview.frame,
      lightSq: VISUAL_THEMES.imperial_marble_ruby.preview.lightSq,
      darkSq: VISUAL_THEMES.imperial_marble_ruby.preview.darkSq,
      trim: VISUAL_THEMES.imperial_marble_ruby.preview.trim,
      accent: VISUAL_THEMES.imperial_marble_ruby.preview.accent,
    },
  },

  clockwork_lapis_royal: {
    id: 'clockwork_lapis_royal',
    ornamentMotif: 'clockwork_lapis_royal',
    replacesAltar: true,
    lightSquare: VISUAL_THEMES.clockwork_lapis_royal.lightSquare,
    darkSquare: VISUAL_THEMES.clockwork_lapis_royal.darkSquare,
    boardFrame: VISUAL_THEMES.clockwork_lapis_royal.boardFrame,
    preview: {
      bg: VISUAL_THEMES.clockwork_lapis_royal.preview.bg,
      frame: VISUAL_THEMES.clockwork_lapis_royal.preview.frame,
      lightSq: VISUAL_THEMES.clockwork_lapis_royal.preview.lightSq,
      darkSq: VISUAL_THEMES.clockwork_lapis_royal.preview.darkSq,
      trim: VISUAL_THEMES.clockwork_lapis_royal.preview.trim,
      accent: VISUAL_THEMES.clockwork_lapis_royal.preview.accent,
    },
  },
};

export function normalizeBoardDesignId(id: unknown): BoardDesignId {
  if (id === 'match_theme') return 'match_theme';
  if (typeof id === 'string' && id in BOARD_DESIGNS) {
    return id as CustomBoardDesignId;
  }
  return DEFAULT_BOARD_DESIGN;
}

export function loadSavedBoardDesign(): BoardDesignId {
  try {
    const raw = window.localStorage.getItem(BOARD_DESIGN_STORAGE_KEY);
    if (raw) return normalizeBoardDesignId(raw);
  } catch {
    // Ignore storage errors in restricted environments
  }
  return DEFAULT_BOARD_DESIGN;
}

export function saveBoardDesign(id: BoardDesignId): void {
  try {
    window.localStorage.setItem(BOARD_DESIGN_STORAGE_KEY, id);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function resolveBoardDesign(
  boardDesignId: BoardDesignId | string | null | undefined,
  themeCfg: VisualThemeConfig
): BoardDesignConfig {
  const normalized = normalizeBoardDesignId(boardDesignId);
  if (normalized === 'match_theme') {
    return BOARD_DESIGNS[themeCfg.ornamentMotif] || BOARD_DESIGNS.gothic_sanctum;
  }
  return BOARD_DESIGNS[normalized];
}

// =========================================================================
// Procedural 256x256 PBR Canvas Texture Generator with Strict Disposal
// =========================================================================
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawSurfaceCanvas(
  recipe: SurfaceRecipe,
  seed: number,
  isBump: boolean
): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = seededRand(seed);

  // Base fill
  ctx.fillStyle = isBump ? '#808080' : recipe.baseHex;
  ctx.fillRect(0, 0, size, size);

  const style = recipe.style;

  // Soft tonal clouds for stone/marble/lapis depth
  if (
    style === 'marble_light' ||
    style === 'obsidian_gold' ||
    style === 'ivory_gold_vein' ||
    style === 'ruby_porphyry' ||
    style === 'champagne_pyrite' ||
    style === 'lapis_pyrite'
  ) {
    for (let i = 0; i < 24; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 28 + rand() * 72;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      if (isBump) {
        const shade = rand() > 0.5 ? 'rgba(155,155,155,0.16)' : 'rgba(105,105,105,0.16)';
        grad.addColorStop(0, shade);
        grad.addColorStop(1, 'rgba(128,128,128,0)');
      } else {
        grad.addColorStop(0, recipe.veinHex + '44');
        grad.addColorStop(1, recipe.veinHex + '00');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    // Organic diagonal mineral veining (tiled wrap across edges)
    const veinCount =
      style === 'lapis_pyrite' || style === 'ivory_gold_vein' || style === 'ruby_porphyry'
        ? 14
        : 9;
    for (let v = 0; v < veinCount; v++) {
      const startX = rand() * size;
      const startY = rand() * size;
      const isAccentVein =
        (style === 'lapis_pyrite' ||
          style === 'ivory_gold_vein' ||
          style === 'obsidian_gold' ||
          style === 'champagne_pyrite') &&
        v % 3 === 0;
      ctx.beginPath();
      let x = startX;
      let y = startY;
      ctx.moveTo(x, y);
      for (let s = 0; s < 9; s++) {
        x += (rand() - 0.35) * 34;
        y += 14 + rand() * 24;
        ctx.lineTo(x, y);
      }
      ctx.lineWidth = isAccentVein ? 0.9 + rand() * 1.3 : 1.1 + rand() * 2.2;
      if (isBump) {
        ctx.strokeStyle = isAccentVein ? 'rgba(205,205,205,0.34)' : 'rgba(85,85,85,0.28)';
      } else {
        ctx.strokeStyle = isAccentVein ? recipe.accentHex + 'b8' : recipe.veinHex + '88';
      }
      ctx.stroke();
    }

    // Subtle pyrite / gold mineral flecks for lapis & champagne
    if (style === 'lapis_pyrite' || style === 'champagne_pyrite' || style === 'ruby_porphyry') {
      const fleckCount = style === 'lapis_pyrite' ? 55 : 28;
      for (let f = 0; f < fleckCount; f++) {
        const fx = rand() * size;
        const fy = rand() * size;
        const r = 0.7 + rand() * 1.6;
        ctx.fillStyle = isBump ? 'rgba(225,225,225,0.45)' : recipe.accentHex + 'cc';
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style === 'oak_parquet' || style === 'walnut_carved') {
    // Rich hand-carved woodgrain fibers + subtle cathedral growth rings
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.08 + rand() * 0.3) * 0.5 + 0.5;
      ctx.fillStyle = isBump
        ? wave > 0.5
          ? 'rgba(155,155,155,0.24)'
          : 'rgba(98,98,98,0.24)'
        : wave > 0.5
          ? recipe.veinHex + '42'
          : recipe.accentHex + '28';
      ctx.fillRect(0, y, size, 1.8);
    }

    for (let g = 0; g < 18; g++) {
      const yBase = rand() * size;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      for (let x = 0; x <= size; x += 16) {
        const dy = Math.sin(x * 0.035 + g * 1.4) * (4 + rand() * 5);
        ctx.lineTo(x, yBase + dy);
      }
      ctx.lineWidth = 1.0 + rand() * 1.8;
      ctx.strokeStyle = isBump ? 'rgba(72,72,72,0.38)' : recipe.veinHex + '88';
      ctx.stroke();
    }

    // Subtle carved parquet border bevel for wood board squares
    ctx.strokeStyle = isBump ? 'rgba(55,55,55,0.4)' : recipe.veinHex + '55';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);
  } else if (style === 'malachite_emerald') {
    // Concentric swirling malachite green mineral banding + subtle gold pyrite sparkles
    for (let ring = 0; ring < 18; ring++) {
      const cx = (rand() - 0.1) * size * 1.2;
      const cy = (rand() - 0.1) * size * 1.2;
      const maxR = 32 + rand() * 88;
      for (let step = 0; step < 4; step++) {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR - step * 11, 0, Math.PI * 2);
        ctx.lineWidth = 2.6 + rand() * 2.4;
        if (isBump) {
          ctx.strokeStyle = step % 2 === 0 ? 'rgba(170,170,170,0.28)' : 'rgba(92,92,92,0.24)';
        } else {
          ctx.strokeStyle = step % 2 === 0 ? recipe.veinHex + '88' : '#08271d99';
        }
        ctx.stroke();
      }
    }
    for (let f = 0; f < 30; f++) {
      ctx.fillStyle = isBump ? 'rgba(215,215,215,0.4)' : recipe.accentHex + '99';
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 0.8 + rand() * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = isBump ? 'rgba(195,195,195,0.4)' : recipe.accentHex + '66';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, size - 8, size - 8);
  } else if (style === 'glacial_frost') {
    // Faceted crystalline frost polygons & fine silver-blue ice fractures
    for (let i = 0; i < 20; i++) {
      const x1 = rand() * size;
      const y1 = rand() * size;
      const r = 24 + rand() * 54;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rand() * 0.4;
        const px = x1 + Math.cos(a) * r;
        const py = y1 + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isBump
        ? i % 2 === 0
          ? 'rgba(165,165,165,0.18)'
          : 'rgba(100,100,100,0.16)'
        : i % 2 === 0
          ? recipe.veinHex + '38'
          : recipe.accentHex + '24';
      ctx.fill();
    }
    for (let c = 0; c < 14; c++) {
      ctx.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rand() - 0.5) * 48;
        y += (rand() - 0.5) * 48;
        ctx.lineTo(x, y);
      }
      ctx.lineWidth = 0.8 + rand() * 1.1;
      ctx.strokeStyle = isBump ? 'rgba(215,215,215,0.38)' : recipe.accentHex + '99';
      ctx.stroke();
    }
  } else if (style === 'celadon_jade' || style === 'cinnabar_lacquer') {
    // Silky imperial jade / lacquered cinnabar clouds + refined temple fretwork inner border
    for (let i = 0; i < 22; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 26 + rand() * 68;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      if (isBump) {
        grad.addColorStop(0, 'rgba(150,150,150,0.16)');
        grad.addColorStop(1, 'rgba(128,128,128,0)');
      } else {
        grad.addColorStop(0, recipe.veinHex + '42');
        grad.addColorStop(1, recipe.veinHex + '00');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    // Delicate inset imperial border & corner fret marks
    ctx.strokeStyle = isBump ? 'rgba(190,190,190,0.42)' : recipe.accentHex + (style === 'cinnabar_lacquer' ? '88' : '55');
    ctx.lineWidth = 2.2;
    ctx.strokeRect(10, 10, size - 20, size - 20);
    const cornerLen = 22;
    ctx.lineWidth = 2.6;
    for (const [cx, cy, dx, dy] of [
      [18, 18, 1, 1],
      [size - 18, 18, -1, 1],
      [18, size - 18, 1, -1],
      [size - 18, size - 18, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * cornerLen, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * cornerLen);
      ctx.stroke();
    }
  } else if (style === 'volcanic_ember') {
    // Chiseled dark basalt grain with restrained molten amber hairline fissures
    for (let i = 0; i < 28; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 18 + rand() * 44;
      const h = 14 + rand() * 34;
      ctx.fillStyle = isBump
        ? i % 2 === 0
          ? 'rgba(158,158,158,0.22)'
          : 'rgba(84,84,84,0.25)'
        : recipe.veinHex + '48';
      ctx.fillRect(x, y, w, h);
    }
    for (let f = 0; f < 6; f++) {
      ctx.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (rand() - 0.5) * 42;
        y += 14 + rand() * 24;
        ctx.lineTo(x, y);
      }
      ctx.lineWidth = 1.4 + rand() * 1.1;
      ctx.strokeStyle = isBump ? 'rgba(55,55,55,0.65)' : recipe.accentHex + 'aa';
      ctx.stroke();
    }
  } else if (style === 'celestial_starfield') {
    // Deep indigo nebula haze, delicate golden meridian arcs & crisp starfield dots
    for (let i = 0; i < 16; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 32 + rand() * 76;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      if (isBump) {
        grad.addColorStop(0, 'rgba(145,145,145,0.12)');
        grad.addColorStop(1, 'rgba(128,128,128,0)');
      } else {
        grad.addColorStop(0, recipe.veinHex + '46');
        grad.addColorStop(1, recipe.veinHex + '00');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    // Fine golden astrolabe ring & crosshair engraved in tile center
    ctx.strokeStyle = isBump ? 'rgba(195,195,195,0.36)' : recipe.accentHex + '48';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, size * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    // Crisp pinpoint stars
    for (let s = 0; s < 42; s++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sr = 0.6 + rand() * 1.4;
      ctx.fillStyle = isBump ? 'rgba(220,220,220,0.45)' : s % 4 === 0 ? recipe.accentHex + 'dd' : '#dce8ffaa';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Brushed horological brass, gunmetal bronze, pewter & forged iron
    for (let y = 0; y < size; y += 1.5) {
      const alpha = 0.08 + rand() * 0.16;
      const lightLine = rand() > 0.45;
      ctx.fillStyle = isBump
        ? lightLine
          ? `rgba(175,175,175,${alpha.toFixed(2)})`
          : `rgba(92,92,92,${alpha.toFixed(2)})`
        : lightLine
          ? recipe.accentHex + '30'
          : recipe.veinHex + '38';
      ctx.fillRect(0, y, size, 1.2);
    }

    // Subtle precision horological hairline & corner micro-rivets
    ctx.strokeStyle = isBump ? 'rgba(65,65,65,0.45)' : recipe.veinHex + '66';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, size - 12, size - 12);

    const rivetOffsets = [
      [16, 16],
      [size - 16, 16],
      [16, size - 16],
      [size - 16, size - 16],
    ];
    for (const [rx, ry] of rivetOffsets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isBump ? 'rgba(235,235,235,0.65)' : recipe.accentHex + '99';
      ctx.fill();
    }
  }

  return canvas;
}

function createCanvasTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeat: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export interface ThemeTexturePack {
  whitePieceMap: THREE.CanvasTexture;
  whitePieceBump: THREE.CanvasTexture;
  blackPieceMap: THREE.CanvasTexture;
  blackPieceBump: THREE.CanvasTexture;
  lightSquareMap: THREE.CanvasTexture;
  lightSquareBump: THREE.CanvasTexture;
  darkSquareMap: THREE.CanvasTexture;
  darkSquareBump: THREE.CanvasTexture;
  dispose: () => void;
}

export function createThemeProceduralTextures(
  theme: VisualThemeConfig,
  maxAnisotropy: number,
  boardOverride?: BoardDesignConfig
): ThemeTexturePack {
  const boardCfg = boardOverride ?? resolveBoardDesign('match_theme', theme);
  let seedBase = 101;
  for (let i = 0; i < theme.id.length; i++) {
    seedBase += theme.id.charCodeAt(i) * (i + 7);
  }
  let boardSeed = 211;
  for (let i = 0; i < boardCfg.id.length; i++) {
    boardSeed += boardCfg.id.charCodeAt(i) * (i + 13);
  }

  const whitePieceMap = createCanvasTex(
    drawSurfaceCanvas(theme.whitePiece, seedBase + 11, false),
    true,
    maxAnisotropy,
    theme.whitePiece.repeat ?? 1.5
  );
  const whitePieceBump = createCanvasTex(
    drawSurfaceCanvas(theme.whitePiece, seedBase + 11, true),
    false,
    maxAnisotropy,
    theme.whitePiece.repeat ?? 1.5
  );

  const blackPieceMap = createCanvasTex(
    drawSurfaceCanvas(theme.blackPiece, seedBase + 29, false),
    true,
    maxAnisotropy,
    theme.blackPiece.repeat ?? 1.5
  );
  const blackPieceBump = createCanvasTex(
    drawSurfaceCanvas(theme.blackPiece, seedBase + 29, true),
    false,
    maxAnisotropy,
    theme.blackPiece.repeat ?? 1.5
  );

  const lightSquareMap = createCanvasTex(
    drawSurfaceCanvas(boardCfg.lightSquare, boardSeed + 47, false),
    true,
    maxAnisotropy,
    boardCfg.lightSquare.repeat ?? 1
  );
  const lightSquareBump = createCanvasTex(
    drawSurfaceCanvas(boardCfg.lightSquare, boardSeed + 47, true),
    false,
    maxAnisotropy,
    boardCfg.lightSquare.repeat ?? 1
  );

  const darkSquareMap = createCanvasTex(
    drawSurfaceCanvas(boardCfg.darkSquare, boardSeed + 71, false),
    true,
    maxAnisotropy,
    boardCfg.darkSquare.repeat ?? 1
  );
  const darkSquareBump = createCanvasTex(
    drawSurfaceCanvas(boardCfg.darkSquare, boardSeed + 71, true),
    false,
    maxAnisotropy,
    boardCfg.darkSquare.repeat ?? 1
  );

  const allTextures = [
    whitePieceMap,
    whitePieceBump,
    blackPieceMap,
    blackPieceBump,
    lightSquareMap,
    lightSquareBump,
    darkSquareMap,
    darkSquareBump,
  ];

  return {
    whitePieceMap,
    whitePieceBump,
    blackPieceMap,
    blackPieceBump,
    lightSquareMap,
    lightSquareBump,
    darkSquareMap,
    darkSquareBump,
    dispose: () => {
      for (const tex of allTextures) {
        tex.dispose();
      }
    },
  };
}
