export type AIDifficultyKey =
  | 'beginner'
  | 'apprentice'
  | 'intermediate'
  | 'advanced'
  | 'grandmaster';

export type MatchOutcome = 'win' | 'draw' | 'stalemate' | 'loss';

export type PerformanceRankKey =
  | 'novice'
  | 'strategist'
  | 'tactician'
  | 'master'
  | 'grandmaster';

export type FeedbackPhraseKey =
  | 'win_brilliant'
  | 'win_solid'
  | 'draw_balanced'
  | 'loss_resilient'
  | 'loss_learning';

export interface AIDifficultyProfile {
  key: AIDifficultyKey;
  elo: number;
  depth: number;
  quiescenceDepth: number;
  positionalWeight: number;
  noise: number;
  blunderChance: number;
  asyncChunked: boolean;
  chunkBudgetMs: number;
  maxSearchMs: number;
}

export const DEFAULT_AI_DIFFICULTY: AIDifficultyKey = 'beginner';

export const AI_DIFFICULTY_ORDER: AIDifficultyKey[] = [
  'beginner',
  'apprentice',
  'intermediate',
  'advanced',
  'grandmaster',
];

export const AI_DIFFICULTY_PROFILES: Record<AIDifficultyKey, AIDifficultyProfile> = {
  beginner: {
    key: 'beginner',
    elo: 800,
    depth: 1,
    quiescenceDepth: 0,
    positionalWeight: 0.25,
    noise: 250,
    blunderChance: 0.34,
    asyncChunked: false,
    chunkBudgetMs: 12,
    maxSearchMs: 120,
  },
  apprentice: {
    key: 'apprentice',
    elo: 1100,
    depth: 2,
    quiescenceDepth: 0,
    positionalWeight: 0.5,
    noise: 110,
    blunderChance: 0.16,
    asyncChunked: false,
    chunkBudgetMs: 12,
    maxSearchMs: 250,
  },
  intermediate: {
    key: 'intermediate',
    elo: 1400,
    depth: 2,
    quiescenceDepth: 2,
    positionalWeight: 0.82,
    noise: 32,
    blunderChance: 0.03,
    asyncChunked: false,
    chunkBudgetMs: 12,
    maxSearchMs: 500,
  },
  advanced: {
    key: 'advanced',
    elo: 1750,
    depth: 3,
    quiescenceDepth: 3,
    positionalWeight: 1.0,
    noise: 8,
    blunderChance: 0,
    asyncChunked: true,
    chunkBudgetMs: 10,
    maxSearchMs: 1100,
  },
  grandmaster: {
    key: 'grandmaster',
    elo: 2100,
    depth: 4,
    quiescenceDepth: 4,
    positionalWeight: 1.22,
    noise: 0,
    blunderChance: 0,
    asyncChunked: true,
    chunkBudgetMs: 10,
    maxSearchMs: 2200,
  },
};

export type MatchMode = 'ai' | 'online';

export interface MatchPerformanceRecord {
  id: string;
  timestamp: number;
  matchMode?: MatchMode;
  roomCode?: string | null;
  outcome: MatchOutcome;
  playerColor: 'w' | 'b';
  winnerColor: 'w' | 'b' | null;
  difficultyKey: AIDifficultyKey;
  aiElo: number;
  performanceElo: number;
  rankKey: PerformanceRankKey;
  ratingPercent: number;
  movesCount: number;
  playerMovesCount: number;
  materialDelta: number;
  accuracyPercent: number;
  feedbackKey: FeedbackPhraseKey;
}

export interface ComputeMatchPerformanceInput {
  outcome: MatchOutcome;
  playerColor: 'w' | 'b';
  winnerColor: 'w' | 'b' | null;
  difficultyKey: AIDifficultyKey;
  matchMode?: MatchMode;
  roomCode?: string | null;
  movesCount: number;
  playerMovesCount: number;
  materialDeltaPawns: number;
  accuracySamples: number[];
}

export function isValidDifficultyKey(val: unknown): val is AIDifficultyKey {
  return (
    val === 'beginner' ||
    val === 'apprentice' ||
    val === 'intermediate' ||
    val === 'advanced' ||
    val === 'grandmaster'
  );
}

export function mapEloToRank(elo: number): PerformanceRankKey {
  if (elo >= 2000) return 'grandmaster';
  if (elo >= 1680) return 'master';
  if (elo >= 1360) return 'tactician';
  if (elo >= 1040) return 'strategist';
  return 'novice';
}

export function computeMatchPerformance(
  input: ComputeMatchPerformanceInput
): MatchPerformanceRecord {
  const matchMode: MatchMode = input.matchMode === 'online' ? 'online' : 'ai';
  const difficultyKey: AIDifficultyKey = isValidDifficultyKey(input.difficultyKey)
    ? input.difficultyKey
    : DEFAULT_AI_DIFFICULTY;
  const profile = AI_DIFFICULTY_PROFILES[difficultyKey];
  // Online 1v1 matches use a balanced 1400 Sanctum duel baseline
  const aiElo = matchMode === 'online' ? 1400 : profile.elo;

  const movesCount = Math.max(1, Math.round(input.movesCount || 1));
  const playerMovesCount = Math.max(0, Math.round(input.playerMovesCount || 0));
  const materialDelta = Math.round(input.materialDeltaPawns || 0);

  // Average tactical accuracy from recorded player move evaluations (0..100 each)
  let accuracyPercent: number;
  if (Array.isArray(input.accuracySamples) && input.accuracySamples.length > 0) {
    const sum = input.accuracySamples.reduce((acc, v) => acc + v, 0);
    accuracyPercent = Math.round(sum / input.accuracySamples.length);
  } else {
    const baseByOutcome =
      input.outcome === 'win' ? 80 : input.outcome === 'loss' ? 54 : 68;
    accuracyPercent = baseByOutcome + Math.max(-14, Math.min(14, materialDelta * 2));
  }
  accuracyPercent = Math.max(32, Math.min(99, accuracyPercent));

  let eloDelta = 0;
  if (input.outcome === 'win') {
    // Crisp checkmates and high accuracy earn extra performance ELO over opponent level
    const speedFactor = movesCount <= 30 ? 55 : movesCount <= 55 ? 30 : 12;
    eloDelta = 195 + speedFactor + Math.round((accuracyPercent - 68) * 3.1);
  } else if (input.outcome === 'draw' || input.outcome === 'stalemate') {
    eloDelta = 15 + Math.round((accuracyPercent - 64) * 2.6) + Math.max(-40, Math.min(45, materialDelta * 9));
  } else {
    // Fighting longer and accurately against strong opposition softens the ELO penalty
    const resilienceBonus = Math.min(80, Math.round(playerMovesCount * 2.4));
    eloDelta = -225 + resilienceBonus + Math.round((accuracyPercent - 60) * 2.7);
  }

  const materialAdjust = Math.max(-75, Math.min(85, Math.round(materialDelta * 9)));
  const rawElo = aiElo + eloDelta + materialAdjust;
  const performanceElo = Math.max(550, Math.min(2450, Math.round(rawElo / 5) * 5));

  const rankKey = mapEloToRank(performanceElo);
  const ratingPercent = Math.max(
    12,
    Math.min(100, Math.round(((performanceElo - 550) / (2300 - 550)) * 100))
  );

  let feedbackKey: FeedbackPhraseKey;
  if (input.outcome === 'win') {
    feedbackKey = accuracyPercent >= 80 || performanceElo >= aiElo + 220 ? 'win_brilliant' : 'win_solid';
  } else if (input.outcome === 'draw' || input.outcome === 'stalemate') {
    feedbackKey = 'draw_balanced';
  } else {
    feedbackKey = accuracyPercent >= 66 || playerMovesCount >= 18 ? 'loss_resilient' : 'loss_learning';
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    matchMode,
    roomCode: matchMode === 'online' ? (input.roomCode || null) : null,
    outcome: input.outcome,
    playerColor: input.playerColor === 'b' ? 'b' : 'w',
    winnerColor: input.winnerColor,
    difficultyKey,
    aiElo,
    performanceElo,
    rankKey,
    ratingPercent,
    movesCount,
    playerMovesCount,
    materialDelta,
    accuracyPercent,
    feedbackKey,
  };
}

const HISTORY_STORAGE_KEY = 'stephen_chess_match_history_v1';
const MAX_HISTORY_ITEMS = 12;

function isValidRecord(item: unknown): item is MatchPerformanceRecord {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.timestamp === 'number' &&
    (r.outcome === 'win' || r.outcome === 'draw' || r.outcome === 'stalemate' || r.outcome === 'loss') &&
    (r.playerColor === 'w' || r.playerColor === 'b') &&
    isValidDifficultyKey(r.difficultyKey) &&
    typeof r.aiElo === 'number' &&
    typeof r.performanceElo === 'number' &&
    typeof r.rankKey === 'string' &&
    typeof r.ratingPercent === 'number' &&
    typeof r.movesCount === 'number' &&
    typeof r.accuracyPercent === 'number' &&
    typeof r.feedbackKey === 'string'
  );
}

export function loadMatchHistory(): MatchPerformanceRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord).slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveMatchRecord(record: MatchPerformanceRecord): MatchPerformanceRecord[] {
  const existing = loadMatchHistory().filter((r) => r.id !== record.id);
  const next = [record, ...existing].slice(0, MAX_HISTORY_ITEMS);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota/privacy restrictions
  }
  return next;
}

export function clearMatchHistory(): MatchPerformanceRecord[] {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return [];
}
