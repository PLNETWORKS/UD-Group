import {
  AI_DIFFICULTY_PROFILES,
  AIDifficultyKey,
  DEFAULT_AI_DIFFICULTY,
  isValidDifficultyKey,
} from './gameRating';

export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';

export interface LightPiece {
  type: ChessPieceType;
  color: ChessColor;
  hasMoved: boolean;
}

export type LightBoard = (LightPiece | null)[][];

export interface AIMove {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  capture: boolean;
  castle?: 'k' | 'q';
  rookFromC?: number;
  rookToC?: number;
}

const PIECE_VAL: Record<ChessPieceType, number> = {
  pawn: 100,
  knight: 320,
  bishop: 330,
  rook: 500,
  queen: 900,
  king: 20000,
};

const PAWN_MATERIAL_UNIT: Record<ChessPieceType, number> = {
  pawn: 1,
  knight: 3,
  bishop: 3,
  rook: 5,
  queen: 9,
  king: 0,
};

// Piece-Square Tables from White's perspective (row 0 = rank 8, row 7 = rank 1)
const PST_PAWN = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [52, 52, 52, 55, 55, 52, 52, 52],
  [14, 14, 22, 32, 32, 22, 14, 14],
  [6, 6, 12, 28, 28, 12, 6, 6],
  [0, 0, 4, 24, 24, 4, 0, 0],
  [5, -4, -8, 2, 2, -8, -4, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const PST_KNIGHT = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 4, 4, 0, -20, -40],
  [-30, 4, 14, 18, 18, 14, 4, -30],
  [-30, 6, 18, 24, 24, 18, 6, -30],
  [-30, 4, 18, 24, 24, 18, 4, -30],
  [-30, 6, 12, 16, 16, 12, 6, -30],
  [-40, -20, 0, 6, 6, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const PST_BISHOP = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 8, 12, 12, 8, 0, -10],
  [-10, 6, 8, 14, 14, 8, 6, -10],
  [-10, 2, 12, 14, 14, 12, 2, -10],
  [-10, 10, 10, 12, 12, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const PST_ROOK = [
  [0, 0, 2, 4, 4, 2, 0, 0],
  [8, 12, 12, 12, 12, 12, 12, 8],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [0, 0, 2, 8, 8, 4, 0, 0],
];

const PST_QUEEN = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 6, 6, 6, 6, 0, -10],
  [-5, 0, 6, 8, 8, 6, 0, -5],
  [0, 0, 6, 8, 8, 6, 0, -5],
  [-10, 4, 6, 6, 6, 6, 0, -10],
  [-10, 0, 4, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const PST_KING_MID = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [22, 32, 12, 0, 0, 12, 32, 22],
];

const PST_KING_END = [
  [-40, -30, -20, -15, -15, -20, -30, -40],
  [-25, -15, -5, 0, 0, -5, -15, -25],
  [-20, -5, 16, 22, 22, 16, -5, -20],
  [-15, 0, 22, 30, 30, 22, 0, -15],
  [-15, 0, 22, 30, 30, 22, 0, -15],
  [-20, -5, 16, 22, 22, 16, -5, -20],
  [-25, -15, -5, 0, 0, -5, -15, -25],
  [-40, -30, -20, -15, -15, -20, -30, -40],
];

const KNIGHT_OFFSETS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const ORTHO_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAG_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

export function cloneLightBoard(board: LightBoard): LightBoard {
  const out: LightBoard = new Array(8);
  for (let r = 0; r < 8; r++) {
    const srcRow = board[r];
    const row: (LightPiece | null)[] = new Array(8);
    for (let c = 0; c < 8; c++) {
      const p = srcRow[c];
      row[c] = p ? { type: p.type, color: p.color, hasMoved: Boolean(p.hasMoved) } : null;
    }
    out[r] = row;
  }
  return out;
}

export function isKingInCheckLight(color: ChessColor, board: LightBoard): boolean {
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

  const opp: ChessColor = color === 'w' ? 'b' : 'w';

  const pawnRow = color === 'w' ? kingR - 1 : kingR + 1;
  if (pawnRow >= 0 && pawnRow < 8) {
    if (kingC > 0) {
      const pL = board[pawnRow][kingC - 1];
      if (pL && pL.color === opp && pL.type === 'pawn') return true;
    }
    if (kingC < 7) {
      const pR = board[pawnRow][kingC + 1];
      if (pR && pR.color === opp && pR.type === 'pawn') return true;
    }
  }

  for (let i = 0; i < 8; i++) {
    const nr = kingR + KNIGHT_OFFSETS[i][0];
    const nc = kingC + KNIGHT_OFFSETS[i][1];
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr][nc];
      if (p && p.color === opp && p.type === 'knight') return true;
    }
  }

  for (let dr = -1; dr <= 1; dr++) {
    const nr = kingR + dr;
    if (nr < 0 || nr >= 8) continue;
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nc = kingC + dc;
      if (nc < 0 || nc >= 8) continue;
      const p = board[nr][nc];
      if (p && p.color === opp && p.type === 'king') return true;
    }
  }

  for (let i = 0; i < 4; i++) {
    const dr = ORTHO_DIRS[i][0];
    const dc = ORTHO_DIRS[i][1];
    let nr = kingR + dr;
    let nc = kingC + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === opp && (p.type === 'rook' || p.type === 'queen')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  for (let i = 0; i < 4; i++) {
    const dr = DIAG_DIRS[i][0];
    const dc = DIAG_DIRS[i][1];
    let nr = kingR + dr;
    let nc = kingC + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === opp && (p.type === 'bishop' || p.type === 'queen')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

interface UndoState {
  piece: LightPiece;
  captured: LightPiece | null;
  prevType: ChessPieceType;
  prevHasMoved: boolean;
  rook: LightPiece | null;
  rookPrevHasMoved: boolean;
}

function makeMoveLight(board: LightBoard, mv: AIMove): UndoState {
  const piece = board[mv.fromR][mv.fromC]!;
  const captured = board[mv.toR][mv.toC];
  const undo: UndoState = {
    piece,
    captured,
    prevType: piece.type,
    prevHasMoved: piece.hasMoved,
    rook: null,
    rookPrevHasMoved: false,
  };

  board[mv.fromR][mv.fromC] = null;
  board[mv.toR][mv.toC] = piece;
  piece.hasMoved = true;

  if (piece.type === 'pawn' && (mv.toR === 0 || mv.toR === 7)) {
    piece.type = 'queen';
  }

  if (mv.castle && mv.rookFromC !== undefined && mv.rookToC !== undefined) {
    const rook = board[mv.fromR][mv.rookFromC];
    if (rook) {
      undo.rook = rook;
      undo.rookPrevHasMoved = rook.hasMoved;
      board[mv.fromR][mv.rookFromC] = null;
      board[mv.fromR][mv.rookToC] = rook;
      rook.hasMoved = true;
    }
  }

  return undo;
}

function unmakeMoveLight(board: LightBoard, mv: AIMove, undo: UndoState): void {
  const { piece, captured, prevType, prevHasMoved, rook, rookPrevHasMoved } = undo;
  piece.type = prevType;
  piece.hasMoved = prevHasMoved;
  board[mv.fromR][mv.fromC] = piece;
  board[mv.toR][mv.toC] = captured;

  if (mv.castle && rook && mv.rookFromC !== undefined && mv.rookToC !== undefined) {
    rook.hasMoved = rookPrevHasMoved;
    board[mv.fromR][mv.rookToC] = null;
    board[mv.fromR][mv.rookFromC] = rook;
  }
}

export function generateLegalMovesLight(
  board: LightBoard,
  color: ChessColor,
  capturesOnly = false
): AIMove[] {
  const legal: AIMove[] = [];
  const dir = color === 'w' ? -1 : 1;
  const startPawnRow = color === 'w' ? 6 : 1;
  const homeRow = color === 'w' ? 7 : 0;

  const tryPush = (fromR: number, fromC: number, toR: number, toC: number, capture: boolean) => {
    const piece = board[fromR][fromC]!;
    const savedTarget = board[toR][toC];
    board[toR][toC] = piece;
    board[fromR][fromC] = null;
    const inCheck = isKingInCheckLight(color, board);
    board[fromR][fromC] = piece;
    board[toR][toC] = savedTarget;
    if (!inCheck) {
      legal.push({ fromR, fromC, toR, toC, capture });
    }
  };

  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const piece = row[c];
      if (!piece || piece.color !== color) continue;
      const type = piece.type;

      if (type === 'pawn') {
        const nr = r + dir;
        if (nr >= 0 && nr < 8) {
          const isPromo = nr === 0 || nr === 7;
          if ((!capturesOnly || isPromo) && !board[nr][c]) {
            tryPush(r, c, nr, c, false);
            if (!capturesOnly && r === startPawnRow) {
              const nr2 = r + dir * 2;
              if (!board[nr2][c]) {
                tryPush(r, c, nr2, c, false);
              }
            }
          }
          if (c > 0) {
            const tL = board[nr][c - 1];
            if (tL && tL.color !== color) tryPush(r, c, nr, c - 1, true);
          }
          if (c < 7) {
            const tR = board[nr][c + 1];
            if (tR && tR.color !== color) tryPush(r, c, nr, c + 1, true);
          }
        }
      } else if (type === 'knight') {
        for (let i = 0; i < 8; i++) {
          const nr = r + KNIGHT_OFFSETS[i][0];
          const nc = c + KNIGHT_OFFSETS[i][1];
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const target = board[nr][nc];
          if (!target) {
            if (!capturesOnly) tryPush(r, c, nr, nc, false);
          } else if (target.color !== color) {
            tryPush(r, c, nr, nc, true);
          }
        }
      } else if (type === 'king') {
        for (let dr = -1; dr <= 1; dr++) {
          const nr = r + dr;
          if (nr < 0 || nr >= 8) continue;
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nc = c + dc;
            if (nc < 0 || nc >= 8) continue;
            const target = board[nr][nc];
            if (!target) {
              if (!capturesOnly) tryPush(r, c, nr, nc, false);
            } else if (target.color !== color) {
              tryPush(r, c, nr, nc, true);
            }
          }
        }

        // Castling
        if (!capturesOnly && !piece.hasMoved && r === homeRow && c === 4 && !isKingInCheckLight(color, board)) {
          const kRook = board[homeRow][7];
          if (
            kRook &&
            kRook.type === 'rook' &&
            kRook.color === color &&
            !kRook.hasMoved &&
            !board[homeRow][5] &&
            !board[homeRow][6]
          ) {
            board[homeRow][5] = piece;
            board[homeRow][4] = null;
            const cF = isKingInCheckLight(color, board);
            board[homeRow][6] = piece;
            board[homeRow][5] = null;
            const cG = isKingInCheckLight(color, board);
            board[homeRow][4] = piece;
            board[homeRow][6] = null;
            if (!cF && !cG) {
              legal.push({
                fromR: homeRow,
                fromC: 4,
                toR: homeRow,
                toC: 6,
                capture: false,
                castle: 'k',
                rookFromC: 7,
                rookToC: 5,
              });
            }
          }
          const qRook = board[homeRow][0];
          if (
            qRook &&
            qRook.type === 'rook' &&
            qRook.color === color &&
            !qRook.hasMoved &&
            !board[homeRow][1] &&
            !board[homeRow][2] &&
            !board[homeRow][3]
          ) {
            board[homeRow][3] = piece;
            board[homeRow][4] = null;
            const cD = isKingInCheckLight(color, board);
            board[homeRow][2] = piece;
            board[homeRow][3] = null;
            const cC = isKingInCheckLight(color, board);
            board[homeRow][4] = piece;
            board[homeRow][2] = null;
            if (!cD && !cC) {
              legal.push({
                fromR: homeRow,
                fromC: 4,
                toR: homeRow,
                toC: 2,
                capture: false,
                castle: 'q',
                rookFromC: 0,
                rookToC: 3,
              });
            }
          }
        }
      } else {
        const dirs =
          type === 'rook' ? ORTHO_DIRS : type === 'bishop' ? DIAG_DIRS : [...ORTHO_DIRS, ...DIAG_DIRS];
        for (let i = 0; i < dirs.length; i++) {
          const dr = dirs[i][0];
          const dc = dirs[i][1];
          let nr = r + dr;
          let nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const target = board[nr][nc];
            if (!target) {
              if (!capturesOnly) tryPush(r, c, nr, nc, false);
            } else {
              if (target.color !== color) {
                tryPush(r, c, nr, nc, true);
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }

  return legal;
}

function evaluateBoard(board: LightBoard, perspective: ChessColor, positionalWeight: number): number {
  let scoreWhite = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let nonPawnMaterial = 0;

  const whitePawnsPerFile = [0, 0, 0, 0, 0, 0, 0, 0];
  const blackPawnsPerFile = [0, 0, 0, 0, 0, 0, 0, 0];

  // First quick scan for endgame blending & pawn structure
  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const p = row[c];
      if (!p) continue;
      if (p.type === 'pawn') {
        if (p.color === 'w') whitePawnsPerFile[c]++;
        else blackPawnsPerFile[c]++;
      } else if (p.type !== 'king') {
        nonPawnMaterial += PIECE_VAL[p.type];
      }
    }
  }

  const endgameBlend = Math.max(0, Math.min(1, 1 - nonPawnMaterial / 5200));

  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const p = row[c];
      if (!p) continue;
      const isW = p.color === 'w';
      const pstR = isW ? r : 7 - r;

      let val = PIECE_VAL[p.type];
      let pos = 0;

      if (p.type === 'pawn') {
        pos = PST_PAWN[pstR][c];
        // Doubled pawn mild penalty
        const fileCount = isW ? whitePawnsPerFile[c] : blackPawnsPerFile[c];
        if (fileCount > 1) pos -= 14;
        // Passed pawn bonus when opponent has no pawns on adjacent/same files ahead
        const enemyFiles = isW ? blackPawnsPerFile : whitePawnsPerFile;
        const leftClear = c === 0 || enemyFiles[c - 1] === 0;
        const midClear = enemyFiles[c] === 0;
        const rightClear = c === 7 || enemyFiles[c + 1] === 0;
        if (leftClear && midClear && rightClear) {
          pos += (6 - pstR) * 10;
        }
      } else if (p.type === 'knight') {
        pos = PST_KNIGHT[pstR][c];
      } else if (p.type === 'bishop') {
        pos = PST_BISHOP[pstR][c];
        if (isW) whiteBishops++;
        else blackBishops++;
      } else if (p.type === 'rook') {
        pos = PST_ROOK[pstR][c];
        const ownPawns = isW ? whitePawnsPerFile[c] : blackPawnsPerFile[c];
        const oppPawns = isW ? blackPawnsPerFile[c] : whitePawnsPerFile[c];
        if (ownPawns === 0) {
          pos += oppPawns === 0 ? 20 : 10;
        }
      } else if (p.type === 'queen') {
        pos = PST_QUEEN[pstR][c];
      } else if (p.type === 'king') {
        const mid = PST_KING_MID[pstR][c];
        const end = PST_KING_END[pstR][c];
        pos = mid * (1 - endgameBlend) + end * endgameBlend;
        // King pawn shield in middlegame
        if (endgameBlend < 0.6) {
          const shieldRow = isW ? r - 1 : r + 1;
          if (shieldRow >= 0 && shieldRow < 8) {
            for (let dc = -1; dc <= 1; dc++) {
              const sc = c + dc;
              if (sc >= 0 && sc < 8) {
                const sp = board[shieldRow][sc];
                if (sp && sp.color === p.color && sp.type === 'pawn') {
                  pos += 11;
                }
              }
            }
          }
        }
      }

      const total = val + pos * positionalWeight;
      scoreWhite += isW ? total : -total;
    }
  }

  if (positionalWeight >= 0.7) {
    if (whiteBishops >= 2) scoreWhite += 26 * positionalWeight;
    if (blackBishops >= 2) scoreWhite -= 26 * positionalWeight;
  }

  return perspective === 'w' ? scoreWhite : -scoreWhite;
}

function orderMoves(board: LightBoard, moves: AIMove[], pvMove: AIMove | null): void {
  const scored = moves.map((mv) => {
    let s = 0;
    if (
      pvMove &&
      mv.fromR === pvMove.fromR &&
      mv.fromC === pvMove.fromC &&
      mv.toR === pvMove.toR &&
      mv.toC === pvMove.toC
    ) {
      s += 100000;
    }
    const piece = board[mv.fromR][mv.fromC];
    const victim = board[mv.toR][mv.toC];
    if (victim && piece) {
      s += 10000 + PIECE_VAL[victim.type] * 10 - PIECE_VAL[piece.type];
    }
    if (piece && piece.type === 'pawn' && (mv.toR === 0 || mv.toR === 7)) {
      s += 9000;
    }
    if (mv.castle) {
      s += 320;
    }
    // Slight preference for central destination squares
    const centerDist = Math.abs(3.5 - mv.toR) + Math.abs(3.5 - mv.toC);
    s += (7 - centerDist) * 4;
    return { mv, s };
  });

  scored.sort((a, b) => b.s - a.s);
  for (let i = 0; i < scored.length; i++) {
    moves[i] = scored[i].mv;
  }
}

interface SearchContext {
  positionalWeight: number;
  maxQuiescence: number;
  deadlineMs: number;
  aborted: boolean;
  nodes: number;
}

function quiescence(
  board: LightBoard,
  alpha: number,
  beta: number,
  color: ChessColor,
  qDepth: number,
  ctx: SearchContext
): number {
  ctx.nodes++;
  if ((ctx.nodes & 511) === 0 && performance.now() >= ctx.deadlineMs) {
    ctx.aborted = true;
    return 0;
  }

  const standPat = evaluateBoard(board, color, ctx.positionalWeight);
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;
  if (qDepth <= 0) return alpha;

  const captures = generateLegalMovesLight(board, color, true);
  if (captures.length === 0) return alpha;
  orderMoves(board, captures, null);

  const opp: ChessColor = color === 'w' ? 'b' : 'w';
  for (let i = 0; i < captures.length; i++) {
    const mv = captures[i];
    const undo = makeMoveLight(board, mv);
    const score = -quiescence(board, -beta, -alpha, opp, qDepth - 1, ctx);
    unmakeMoveLight(board, mv, undo);
    if (ctx.aborted) return 0;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(
  board: LightBoard,
  depth: number,
  alpha: number,
  beta: number,
  color: ChessColor,
  ply: number,
  ctx: SearchContext
): number {
  ctx.nodes++;
  if ((ctx.nodes & 511) === 0 && performance.now() >= ctx.deadlineMs) {
    ctx.aborted = true;
    return 0;
  }

  const moves = generateLegalMovesLight(board, color, false);
  if (moves.length === 0) {
    if (isKingInCheckLight(color, board)) {
      return -29000 + ply * 10; // Prefer faster mates
    }
    return 0; // Stalemate
  }

  if (depth <= 0) {
    if (ctx.maxQuiescence > 0) {
      return quiescence(board, alpha, beta, color, ctx.maxQuiescence, ctx);
    }
    return evaluateBoard(board, color, ctx.positionalWeight);
  }

  orderMoves(board, moves, null);
  const opp: ChessColor = color === 'w' ? 'b' : 'w';

  let best = -Infinity;
  for (let i = 0; i < moves.length; i++) {
    const mv = moves[i];
    const undo = makeMoveLight(board, mv);
    const score = -negamax(board, depth - 1, -beta, -alpha, opp, ply + 1, ctx);
    unmakeMoveLight(board, mv, undo);
    if (ctx.aborted) return 0;

    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  return best;
}

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export async function chooseAIMoveAsync(
  liveBoard: LightBoard,
  color: ChessColor,
  difficultyKey: AIDifficultyKey,
  isCancelled: () => boolean
): Promise<AIMove | null> {
  const key = isValidDifficultyKey(difficultyKey) ? difficultyKey : DEFAULT_AI_DIFFICULTY;
  const profile = AI_DIFFICULTY_PROFILES[key];
  const board = cloneLightBoard(liveBoard);

  const legalMoves = generateLegalMovesLight(board, color, false);
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  const opp: ChessColor = color === 'w' ? 'b' : 'w';
  const startMs = performance.now();
  const hardDeadlineMs = startMs + profile.maxSearchMs;

  // Beginner & Apprentice & Intermediate: fast shallow search + calibrated human-like imprecision
  if (!profile.asyncChunked) {
    const ctx: SearchContext = {
      positionalWeight: profile.positionalWeight,
      maxQuiescence: profile.quiescenceDepth,
      deadlineMs: hardDeadlineMs,
      aborted: false,
      nodes: 0,
    };

    orderMoves(board, legalMoves, null);
    const scored: { mv: AIMove; score: number }[] = [];

    for (let i = 0; i < legalMoves.length; i++) {
      const mv = legalMoves[i];
      const undo = makeMoveLight(board, mv);
      let score: number;
      if (profile.depth <= 1) {
        score = evaluateBoard(board, color, profile.positionalWeight);
        // Check if opponent is checkmated on 1-ply
        const oppMoves = generateLegalMovesLight(board, opp, false);
        if (oppMoves.length === 0) {
          score = isKingInCheckLight(opp, board) ? 28990 : 0;
        }
      } else {
        score = -negamax(board, profile.depth - 1, -30000, 30000, opp, 1, ctx);
      }
      unmakeMoveLight(board, mv, undo);

      if (isCancelled()) return null;

      // Add calibrated noise so Beginner (~800) and Apprentice (~1100) play naturally and variably
      const jitter = profile.noise > 0 ? (Math.random() - 0.5) * profile.noise : 0;
      scored.push({ mv, score: score + jitter });
    }

    scored.sort((a, b) => b.score - a.score);

    // Controlled tactical oversight chance for Beginner / Apprentice
    if (profile.blunderChance > 0 && scored.length > 2 && Math.random() < profile.blunderChance) {
      const poolSize = Math.min(scored.length, key === 'beginner' ? Math.max(4, Math.ceil(scored.length * 0.55)) : 4);
      const pickIdx = 1 + Math.floor(Math.random() * (poolSize - 1));
      return scored[pickIdx]?.mv || scored[0].mv;
    }

    return scored[0].mv;
  }

  // Advanced (~1750) & Grandmaster (~2100): Iterative Deepening + Time-Sliced Async Chunks
  let bestMoveOverall: AIMove = legalMoves[0];
  let pvMove: AIMove | null = null;
  let lastSliceStart = performance.now();

  for (let iterDepth = 1; iterDepth <= profile.depth; iterDepth++) {
    if (isCancelled()) return null;
    if (iterDepth > 1 && performance.now() >= hardDeadlineMs) break;

    orderMoves(board, legalMoves, pvMove);

    const ctx: SearchContext = {
      positionalWeight: profile.positionalWeight,
      maxQuiescence: iterDepth >= 2 ? profile.quiescenceDepth : 0,
      deadlineMs: hardDeadlineMs,
      aborted: false,
      nodes: 0,
    };

    let alpha = -30000;
    const beta = 30000;
    let iterBestMove = legalMoves[0];
    let iterBestScore = -Infinity;
    let completedFullIter = true;

    for (let i = 0; i < legalMoves.length; i++) {
      if (isCancelled()) return null;

      const now = performance.now();
      if (now - lastSliceStart >= profile.chunkBudgetMs) {
        await yieldToMainThread();
        if (isCancelled()) return null;
        lastSliceStart = performance.now();
      }

      if (iterDepth > 1 && performance.now() >= hardDeadlineMs) {
        completedFullIter = false;
        break;
      }

      const mv = legalMoves[i];
      const undo = makeMoveLight(board, mv);
      const score = -negamax(board, iterDepth - 1, -beta, -alpha, opp, 1, ctx);
      unmakeMoveLight(board, mv, undo);

      if (ctx.aborted) {
        completedFullIter = false;
        break;
      }

      const noise = profile.noise > 0 && iterDepth === profile.depth
        ? (Math.random() - 0.5) * profile.noise
        : 0;
      const finalScore = score + noise;

      if (finalScore > iterBestScore) {
        iterBestScore = finalScore;
        iterBestMove = mv;
      }
      if (score > alpha) {
        alpha = score;
      }
    }

    if (completedFullIter || iterDepth === 1) {
      bestMoveOverall = iterBestMove;
      pvMove = iterBestMove;
      // Forced checkmate found — no need to search deeper
      if (iterBestScore >= 28000) break;
    } else if (iterBestScore > -Infinity && iterBestScore >= 28000) {
      bestMoveOverall = iterBestMove;
      break;
    }
  }

  return isCancelled() ? null : bestMoveOverall;
}

/**
 * Lightweight 1-ply tactical quality estimator for a player's move (returns 35..100).
 * Runs synchronously in < 2ms so player moves never lag.
 */
export function evaluatePlayerMoveQuality(
  liveBoardBefore: LightBoard,
  move: { fromR: number; fromC: number; toR: number; toC: number },
  color: ChessColor
): number {
  const board = cloneLightBoard(liveBoardBefore);
  const legal = generateLegalMovesLight(board, color, false);
  if (legal.length <= 1) return 96;

  const opp: ChessColor = color === 'w' ? 'b' : 'w';
  const ctx: SearchContext = {
    positionalWeight: 0.9,
    maxQuiescence: 1,
    deadlineMs: performance.now() + 25,
    aborted: false,
    nodes: 0,
  };

  let bestScore = -Infinity;
  let chosenScore = -Infinity;

  for (let i = 0; i < legal.length; i++) {
    const mv = legal[i];
    const undo = makeMoveLight(board, mv);
    const sc = -quiescence(board, -30000, 30000, opp, 1, ctx);
    unmakeMoveLight(board, mv, undo);

    if (sc > bestScore) bestScore = sc;
    if (
      mv.fromR === move.fromR &&
      mv.fromC === move.fromC &&
      mv.toR === move.toR &&
      mv.toC === move.toC
    ) {
      chosenScore = sc;
    }
  }

  if (chosenScore === -Infinity || bestScore === -Infinity) return 75;
  const cpLoss = Math.max(0, bestScore - chosenScore);
  // Map centipawn loss smoothly: 0 cp -> 98%, 50 cp -> 88%, 150 cp -> 71%, 400+ cp -> 38%
  const quality = Math.round(98 - Math.min(62, cpLoss * 0.165));
  return Math.max(35, Math.min(99, quality));
}

export function getMaterialDeltaPawns(board: LightBoard, playerColor: ChessColor): number {
  let whitePts = 0;
  let blackPts = 0;
  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const p = row[c];
      if (!p) continue;
      if (p.color === 'w') whitePts += PAWN_MATERIAL_UNIT[p.type] || 0;
      else blackPts += PAWN_MATERIAL_UNIT[p.type] || 0;
    }
  }
  return playerColor === 'w' ? whitePts - blackPts : blackPts - whitePts;
}

export function hasInsufficientMaterial(board: LightBoard): boolean {
  const minors: { color: ChessColor; type: ChessPieceType; sqColor: number }[] = [];
  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const p = row[c];
      if (!p || p.type === 'king') continue;
      if (p.type === 'pawn' || p.type === 'rook' || p.type === 'queen') {
        return false;
      }
      minors.push({ color: p.color, type: p.type, sqColor: (r + c) % 2 });
    }
  }
  // K vs K, K+B vs K, K+N vs K
  if (minors.length <= 1) return true;
  // K+B vs K+B on same-colored squares
  if (
    minors.length === 2 &&
    minors[0].type === 'bishop' &&
    minors[1].type === 'bishop' &&
    minors[0].color !== minors[1].color &&
    minors[0].sqColor === minors[1].sqColor
  ) {
    return true;
  }
  return false;
}
