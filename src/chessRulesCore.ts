export type CoreChessColor = 'w' | 'b';
export type CorePieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';

export interface CoreBoardPiece {
  type: CorePieceType;
  color: CoreChessColor;
  hasMoved: boolean;
}

export type CoreChessBoard = (CoreBoardPiece | null)[][];

export interface CoreLegalMove {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  capture: boolean;
  castle?: 'k' | 'q';
  rookFromC?: number;
  rookToC?: number;
}

export interface CoreMoveCoords {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
}

export interface CoreEndgameStatus {
  ended: boolean;
  reason: 'checkmate' | 'stalemate' | 'draw' | null;
  winnerColor: CoreChessColor | null;
  defeatedColor: CoreChessColor | null;
}

const KNIGHT_OFFSETS: readonly [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const ORTHO_DIRS: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAG_DIRS: readonly [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ALL_DIRS: readonly [number, number][] = [...ORTHO_DIRS, ...DIAG_DIRS];

export function createInitialCoreBoard(): CoreChessBoard {
  const board: CoreChessBoard = Array.from({ length: 8 }, () =>
    Array<CoreBoardPiece | null>(8).fill(null)
  );
  const backRow: CorePieceType[] = [
    'rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook',
  ];
  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: backRow[c], color: 'b', hasMoved: false };
    board[1][c] = { type: 'pawn', color: 'b', hasMoved: false };
    board[6][c] = { type: 'pawn', color: 'w', hasMoved: false };
    board[7][c] = { type: backRow[c], color: 'w', hasMoved: false };
  }
  return board;
}

export function isCoreKingInCheck(color: CoreChessColor, board: CoreChessBoard): boolean {
  let kingR = -1;
  let kingC = -1;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'king') {
        kingR = r;
        kingC = c;
        break;
      }
    }
    if (kingR !== -1) break;
  }
  if (kingR === -1) return true;

  const opp: CoreChessColor = color === 'w' ? 'b' : 'w';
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

  for (let i = 0; i < KNIGHT_OFFSETS.length; i++) {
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

  for (let i = 0; i < ORTHO_DIRS.length; i++) {
    const [dr, dc] = ORTHO_DIRS[i];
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

  for (let i = 0; i < DIAG_DIRS.length; i++) {
    const [dr, dc] = DIAG_DIRS[i];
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

export function generateCoreLegalMoves(board: CoreChessBoard, color: CoreChessColor): CoreLegalMove[] {
  const legal: CoreLegalMove[] = [];
  const dir = color === 'w' ? -1 : 1;
  const startPawnRow = color === 'w' ? 6 : 1;
  const homeRow = color === 'w' ? 7 : 0;

  const tryPush = (fromR: number, fromC: number, toR: number, toC: number, capture: boolean) => {
    const piece = board[fromR][fromC];
    if (!piece) return;
    const saved = board[toR][toC];
    board[toR][toC] = piece;
    board[fromR][fromC] = null;
    const inCheck = isCoreKingInCheck(color, board);
    board[fromR][fromC] = piece;
    board[toR][toC] = saved;
    if (!inCheck) {
      legal.push({ fromR, fromC, toR, toC, capture });
    }
  };

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.color !== color) continue;

      if (piece.type === 'pawn') {
        const nr = r + dir;
        if (nr >= 0 && nr < 8) {
          if (!board[nr][c]) {
            tryPush(r, c, nr, c, false);
            if (r === startPawnRow) {
              const nr2 = r + dir * 2;
              if (!board[nr2][c]) tryPush(r, c, nr2, c, false);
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
      } else if (piece.type === 'knight') {
        for (const [dr, dc] of KNIGHT_OFFSETS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const target = board[nr][nc];
          if (!target) tryPush(r, c, nr, nc, false);
          else if (target.color !== color) tryPush(r, c, nr, nc, true);
        }
      } else if (piece.type === 'king') {
        for (let dr = -1; dr <= 1; dr++) {
          const nr = r + dr;
          if (nr < 0 || nr >= 8) continue;
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nc = c + dc;
            if (nc < 0 || nc >= 8) continue;
            const target = board[nr][nc];
            if (!target) tryPush(r, c, nr, nc, false);
            else if (target.color !== color) tryPush(r, c, nr, nc, true);
          }
        }
        if (!piece.hasMoved && r === homeRow && c === 4 && !isCoreKingInCheck(color, board)) {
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
            const cF = isCoreKingInCheck(color, board);
            board[homeRow][6] = piece;
            board[homeRow][5] = null;
            const cG = isCoreKingInCheck(color, board);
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
            const cD = isCoreKingInCheck(color, board);
            board[homeRow][2] = piece;
            board[homeRow][3] = null;
            const cC = isCoreKingInCheck(color, board);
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
          piece.type === 'rook' ? ORTHO_DIRS : piece.type === 'bishop' ? DIAG_DIRS : ALL_DIRS;
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const target = board[nr][nc];
            if (!target) {
              tryPush(r, c, nr, nc, false);
            } else {
              if (target.color !== color) tryPush(r, c, nr, nc, true);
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

export function applyCoreLegalMove(board: CoreChessBoard, move: CoreLegalMove): void {
  const piece = board[move.fromR][move.fromC];
  if (!piece) return;
  board[move.fromR][move.fromC] = null;
  board[move.toR][move.toC] = piece;
  piece.hasMoved = true;

  if (piece.type === 'pawn' && (move.toR === 0 || move.toR === 7)) {
    piece.type = 'queen';
  }

  if (move.castle && move.rookFromC !== undefined && move.rookToC !== undefined) {
    const rook = board[move.fromR][move.rookFromC];
    if (rook) {
      board[move.fromR][move.rookFromC] = null;
      board[move.fromR][move.rookToC] = rook;
      rook.hasMoved = true;
    }
  }
}

export function hasCoreInsufficientMaterial(board: CoreChessBoard): boolean {
  const minors: { color: CoreChessColor; type: CorePieceType; sqColor: number }[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.type === 'king') continue;
      if (p.type === 'pawn' || p.type === 'rook' || p.type === 'queen') return false;
      minors.push({ color: p.color, type: p.type, sqColor: (r + c) % 2 });
    }
  }
  if (minors.length <= 1) return true;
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

/**
 * Replays an authoritative list of moves from the initial position and validates a proposed move,
 * returning the updated endgame status if the move is legal.
 */
export function validateAndEvaluateMove(
  existingMoves: readonly CoreMoveCoords[],
  moverColor: CoreChessColor,
  proposed: CoreMoveCoords
): { legal: boolean; endgame: CoreEndgameStatus } {
  const board = createInitialCoreBoard();
  let turn: CoreChessColor = 'w';

  for (let i = 0; i < existingMoves.length; i++) {
    const m = existingMoves[i];
    const legals = generateCoreLegalMoves(board, turn);
    const matched = legals.find(
      (c) => c.fromR === m.fromR && c.fromC === m.fromC && c.toR === m.toR && c.toC === m.toC
    );
    if (!matched) {
      return {
        legal: false,
        endgame: { ended: false, reason: null, winnerColor: null, defeatedColor: null },
      };
    }
    applyCoreLegalMove(board, matched);
    turn = turn === 'w' ? 'b' : 'w';
  }

  if (turn !== moverColor) {
    return {
      legal: false,
      endgame: { ended: false, reason: null, winnerColor: null, defeatedColor: null },
    };
  }

  const legalMoves = generateCoreLegalMoves(board, moverColor);
  const candidate = legalMoves.find(
    (c) =>
      c.fromR === proposed.fromR &&
      c.fromC === proposed.fromC &&
      c.toR === proposed.toR &&
      c.toC === proposed.toC
  );

  if (!candidate) {
    return {
      legal: false,
      endgame: { ended: false, reason: null, winnerColor: null, defeatedColor: null },
    };
  }

  applyCoreLegalMove(board, candidate);
  const nextTurn: CoreChessColor = moverColor === 'w' ? 'b' : 'w';
  const nextMoves = generateCoreLegalMoves(board, nextTurn);
  const nextInCheck = isCoreKingInCheck(nextTurn, board);

  if (nextMoves.length === 0) {
    if (nextInCheck) {
      return {
        legal: true,
        endgame: {
          ended: true,
          reason: 'checkmate',
          winnerColor: moverColor,
          defeatedColor: nextTurn,
        },
      };
    }
    return {
      legal: true,
      endgame: {
        ended: true,
        reason: 'stalemate',
        winnerColor: null,
        defeatedColor: null,
      },
    };
  }

  if (hasCoreInsufficientMaterial(board)) {
    return {
      legal: true,
      endgame: {
        ended: true,
        reason: 'draw',
        winnerColor: null,
        defeatedColor: null,
      },
    };
  }

  return {
    legal: true,
    endgame: { ended: false, reason: null, winnerColor: null, defeatedColor: null },
  };
}
