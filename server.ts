import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

// ============================================================================
// Types (erasable-only TS syntax so both `tsx server.ts` and `node server.ts` run cleanly)
// ============================================================================
type ChessColor = 'w' | 'b';
type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';
type PreferredSide = 'w' | 'b' | 'auto';
type RoomStatus = 'waiting' | 'playing' | 'finished';
type EndReason = 'checkmate' | 'stalemate' | 'draw' | 'resignation' | 'abandonment';

interface BoardPiece {
  type: PieceType;
  color: ChessColor;
  hasMoved: boolean;
}

type ChessBoard = (BoardPiece | null)[][];

interface LegalMove {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  capture: boolean;
  castle?: 'k' | 'q';
  rookFromC?: number;
  rookToC?: number;
}

interface RoomMoveRecord {
  seq: number;
  color: ChessColor;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  promotion: 'queen';
  ts: number;
}

interface RoomResult {
  reason: EndReason;
  winnerColor: ChessColor | null;
  defeatedColor: ChessColor | null;
}

interface SeatState {
  token: string;
  connected: boolean;
  socket: WebSocket | null;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
  disconnectedAt: number | null;
  rematchRequested: boolean;
}

interface RoomRecord {
  code: string;
  status: RoomStatus;
  board: ChessBoard;
  turn: ChessColor;
  moves: RoomMoveRecord[];
  resetCount: number;
  result: RoomResult | null;
  seats: Record<ChessColor, SeatState | null>;
  createdAt: number;
  updatedAt: number;
}

interface SocketMeta {
  roomCode: string | null;
  color: ChessColor | null;
  token: string | null;
  alive: boolean;
}

// ============================================================================
// Authoritative Pure Chess Rules (mirrors client engine rules 1:1)
// ============================================================================
const KNIGHT_OFFSETS: readonly [number, number][] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const ORTHO_DIRS: readonly [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAG_DIRS: readonly [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ALL_DIRS: readonly [number, number][] = [...ORTHO_DIRS, ...DIAG_DIRS];

function createInitialBoard(): ChessBoard {
  const board: ChessBoard = Array.from({ length: 8 }, () => Array<BoardPiece | null>(8).fill(null));
  const backRow: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: backRow[c], color: 'b', hasMoved: false };
    board[1][c] = { type: 'pawn', color: 'b', hasMoved: false };
    board[6][c] = { type: 'pawn', color: 'w', hasMoved: false };
    board[7][c] = { type: backRow[c], color: 'w', hasMoved: false };
  }
  return board;
}

function isKingInCheck(color: ChessColor, board: ChessBoard): boolean {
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

function generateLegalMoves(board: ChessBoard, color: ChessColor): LegalMove[] {
  const legal: LegalMove[] = [];
  const dir = color === 'w' ? -1 : 1;
  const startPawnRow = color === 'w' ? 6 : 1;
  const homeRow = color === 'w' ? 7 : 0;

  const tryPush = (fromR: number, fromC: number, toR: number, toC: number, capture: boolean) => {
    const piece = board[fromR][fromC];
    if (!piece) return;
    const saved = board[toR][toC];
    board[toR][toC] = piece;
    board[fromR][fromC] = null;
    const inCheck = isKingInCheck(color, board);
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
        if (!piece.hasMoved && r === homeRow && c === 4 && !isKingInCheck(color, board)) {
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
            const cF = isKingInCheck(color, board);
            board[homeRow][6] = piece;
            board[homeRow][5] = null;
            const cG = isKingInCheck(color, board);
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
            const cD = isKingInCheck(color, board);
            board[homeRow][2] = piece;
            board[homeRow][3] = null;
            const cC = isKingInCheck(color, board);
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

function applyLegalMove(board: ChessBoard, move: LegalMove): void {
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

function hasInsufficientMaterial(board: ChessBoard): boolean {
  const minors: { color: ChessColor; type: PieceType; sqColor: number }[] = [];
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

// ============================================================================
// Private Room Manager (In-Memory Authoritative State with Strict Cleanup)
// ============================================================================
const ROOM_PREFIX = 'SANTUARIO-';
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^SANTUARIO-[A-Z0-9]{3,6}$/;
const MAX_ROOMS = 400;
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const DISCONNECT_GRACE_MS = 15 * 1000;   // 15 seconds reconnect window during active games

const rooms = new Map<string, RoomRecord>();
const socketMeta = new WeakMap<WebSocket, SocketMeta>();

function sanitizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return null;
  const candidate = cleaned.startsWith(ROOM_PREFIX)
    ? cleaned
    : `${ROOM_PREFIX}${cleaned.replace(/^-+/, '')}`;
  return ROOM_CODE_REGEX.test(candidate) ? candidate : null;
}

function generateRoomCode(): string | null {
  for (let attempt = 0; attempt < 40; attempt++) {
    const bytes = crypto.randomBytes(3);
    let suffix = '';
    for (let i = 0; i < 3; i++) {
      suffix += ROOM_CODE_CHARS[bytes[i] % ROOM_CODE_CHARS.length];
    }
    const code = `${ROOM_PREFIX}${suffix}`;
    if (!rooms.has(code)) return code;
  }
  // Fallback to 4 chars if 3-char space has collisions
  for (let attempt = 0; attempt < 40; attempt++) {
    const bytes = crypto.randomBytes(4);
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += ROOM_CODE_CHARS[bytes[i] % ROOM_CODE_CHARS.length];
    }
    const code = `${ROOM_PREFIX}${suffix}`;
    if (!rooms.has(code)) return code;
  }
  return null;
}

function generateSeatToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

function sendJson(ws: WebSocket | null | undefined, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore transient broken pipe; heartbeat/close handles cleanup
  }
}

function buildPublicRoomSnapshot(room: RoomRecord) {
  return {
    code: room.code,
    status: room.status,
    turn: room.turn,
    moves: room.moves,
    resetCount: room.resetCount,
    result: room.result,
    players: {
      w: {
        joined: Boolean(room.seats.w),
        connected: Boolean(room.seats.w?.connected),
        disconnectedAt: room.seats.w?.disconnectedAt ?? null,
        rematchRequested: Boolean(room.seats.w?.rematchRequested),
      },
      b: {
        joined: Boolean(room.seats.b),
        connected: Boolean(room.seats.b?.connected),
        disconnectedAt: room.seats.b?.disconnectedAt ?? null,
        rematchRequested: Boolean(room.seats.b?.rematchRequested),
      },
    },
    disconnectGraceMs: DISCONNECT_GRACE_MS,
    updatedAt: room.updatedAt,
  };
}

function broadcastRoomState(room: RoomRecord, extraType: 'room:state' | 'room:move_applied' = 'room:state'): void {
  const payload = {
    type: extraType,
    room: buildPublicRoomSnapshot(room),
  };
  sendJson(room.seats.w?.socket, payload);
  sendJson(room.seats.b?.socket, payload);
}

function clearSeatDisconnectTimer(seat: SeatState | null): void {
  if (seat && seat.disconnectTimer) {
    clearTimeout(seat.disconnectTimer);
    seat.disconnectTimer = null;
  }
}

function destroyRoom(code: string): void {
  const room = rooms.get(code);
  if (!room) return;
  clearSeatDisconnectTimer(room.seats.w);
  clearSeatDisconnectTimer(room.seats.b);
  rooms.delete(code);
}

function detachSocketFromCurrentRoom(ws: WebSocket, explicitLeave: boolean): void {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode || !meta.color) return;

  const code = meta.roomCode;
  const color = meta.color;
  meta.roomCode = null;
  meta.color = null;
  meta.token = null;

  const room = rooms.get(code);
  if (!room) return;

  const seat = room.seats[color];
  if (!seat || seat.socket !== ws) return;

  seat.socket = null;
  seat.connected = false;
  seat.disconnectedAt = Date.now();
  clearSeatDisconnectTimer(seat);

  const oppColor: ChessColor = color === 'w' ? 'b' : 'w';
  const oppSeat = room.seats[oppColor];
  room.updatedAt = Date.now();

  if (explicitLeave) {
    // Explicit exit from room
    if (room.status === 'playing' && oppSeat && !room.result) {
      room.status = 'finished';
      room.result = {
        reason: 'abandonment',
        winnerColor: oppColor,
        defeatedColor: color,
      };
      room.seats[color] = null;
      broadcastRoomState(room);
    } else {
      room.seats[color] = null;
      if (!room.seats.w && !room.seats.b) {
        destroyRoom(code);
      } else {
        if (room.status === 'waiting') {
          broadcastRoomState(room);
        } else {
          broadcastRoomState(room);
        }
      }
    }
    return;
  }

  // Unexpected socket close
  if (room.status === 'playing' && oppSeat) {
    broadcastRoomState(room);
    seat.disconnectTimer = setTimeout(() => {
      const currentRoom = rooms.get(code);
      if (!currentRoom) return;
      const currentSeat = currentRoom.seats[color];
      if (!currentSeat || currentSeat.connected) return;
      currentSeat.disconnectTimer = null;

      if (currentRoom.status === 'playing' && !currentRoom.result) {
        currentRoom.status = 'finished';
        currentRoom.result = {
          reason: 'abandonment',
          winnerColor: oppColor,
          defeatedColor: color,
        };
        currentRoom.updatedAt = Date.now();
        broadcastRoomState(currentRoom);
      }
    }, DISCONNECT_GRACE_MS);
  } else {
    broadcastRoomState(room);
    if (!room.seats.w?.connected && !room.seats.b?.connected) {
      // Allow brief reconnect before cleaning up completely empty rooms
      seat.disconnectTimer = setTimeout(() => {
        const currentRoom = rooms.get(code);
        if (!currentRoom) return;
        if (!currentRoom.seats.w?.connected && !currentRoom.seats.b?.connected) {
          destroyRoom(code);
        }
      }, 60_000);
    }
  }
}

function handleCreateRoom(ws: WebSocket, preferredSideRaw: unknown): void {
  detachSocketFromCurrentRoom(ws, true);

  if (rooms.size >= MAX_ROOMS) {
    // Sweep expired rooms before rejecting
    const now = Date.now();
    for (const [c, r] of rooms.entries()) {
      if (now - r.updatedAt > ROOM_IDLE_TTL_MS) destroyRoom(c);
    }
    if (rooms.size >= MAX_ROOMS) {
      sendJson(ws, { type: 'room:error', code: 'SERVER_BUSY' });
      return;
    }
  }

  const code = generateRoomCode();
  if (!code) {
    sendJson(ws, { type: 'room:error', code: 'SERVER_BUSY' });
    return;
  }

  const preferred: PreferredSide =
    preferredSideRaw === 'w' || preferredSideRaw === 'b' ? preferredSideRaw : 'auto';
  const assignedColor: ChessColor =
    preferred === 'auto' ? (crypto.randomInt(0, 2) === 0 ? 'w' : 'b') : preferred;

  const token = generateSeatToken();
  const now = Date.now();
  const seat: SeatState = {
    token,
    connected: true,
    socket: ws,
    disconnectTimer: null,
    disconnectedAt: null,
    rematchRequested: false,
  };

  const room: RoomRecord = {
    code,
    status: 'waiting',
    board: createInitialBoard(),
    turn: 'w',
    moves: [],
    resetCount: 0,
    result: null,
    seats: {
      w: assignedColor === 'w' ? seat : null,
      b: assignedColor === 'b' ? seat : null,
    },
    createdAt: now,
    updatedAt: now,
  };

  rooms.set(code, room);
  const meta = socketMeta.get(ws);
  if (meta) {
    meta.roomCode = code;
    meta.color = assignedColor;
    meta.token = token;
  }

  sendJson(ws, {
    type: 'room:joined',
    color: assignedColor,
    playerToken: token,
    room: buildPublicRoomSnapshot(room),
  });
}

function handleJoinRoom(ws: WebSocket, codeRaw: unknown, providedTokenRaw: unknown): void {
  const code = sanitizeRoomCode(codeRaw);
  if (!code) {
    sendJson(ws, { type: 'room:error', code: 'INVALID_CODE' });
    return;
  }

  const room = rooms.get(code);
  if (!room) {
    sendJson(ws, { type: 'room:error', code: 'ROOM_NOT_FOUND' });
    return;
  }

  const providedToken = typeof providedTokenRaw === 'string' ? providedTokenRaw.trim() : '';

  // 1. Check if reconnecting to an existing seat via cryptographic seat token
  for (const side of ['w', 'b'] as ChessColor[]) {
    const existingSeat = room.seats[side];
    if (existingSeat && providedToken && existingSeat.token === providedToken) {
      if (existingSeat.socket && existingSeat.socket !== ws) {
        const oldMeta = socketMeta.get(existingSeat.socket);
        if (oldMeta) {
          oldMeta.roomCode = null;
          oldMeta.color = null;
          oldMeta.token = null;
        }
        try {
          existingSeat.socket.close(1000, 'Replaced by reconnect');
        } catch {}
      }
      detachSocketFromCurrentRoom(ws, true);
      clearSeatDisconnectTimer(existingSeat);
      existingSeat.socket = ws;
      existingSeat.connected = true;
      existingSeat.disconnectedAt = null;
      room.updatedAt = Date.now();

      const meta = socketMeta.get(ws);
      if (meta) {
        meta.roomCode = code;
        meta.color = side;
        meta.token = existingSeat.token;
      }

      sendJson(ws, {
        type: 'room:joined',
        color: side,
        playerToken: existingSeat.token,
        room: buildPublicRoomSnapshot(room),
      });
      broadcastRoomState(room);
      return;
    }
  }

  // 2. Otherwise assign the remaining open seat
  let openColor: ChessColor | null = null;
  if (!room.seats.w) openColor = 'w';
  else if (!room.seats.b) openColor = 'b';

  if (!openColor) {
    sendJson(ws, { type: 'room:error', code: 'ROOM_FULL' });
    return;
  }

  detachSocketFromCurrentRoom(ws, true);

  const token = generateSeatToken();
  const seat: SeatState = {
    token,
    connected: true,
    socket: ws,
    disconnectTimer: null,
    disconnectedAt: null,
    rematchRequested: false,
  };
  room.seats[openColor] = seat;
  if (room.seats.w && room.seats.b && !room.result) {
    room.status = 'playing';
  }
  room.updatedAt = Date.now();

  const meta = socketMeta.get(ws);
  if (meta) {
    meta.roomCode = code;
    meta.color = openColor;
    meta.token = token;
  }

  sendJson(ws, {
    type: 'room:joined',
    color: openColor,
    playerToken: token,
    room: buildPublicRoomSnapshot(room),
  });
  broadcastRoomState(room);
}

function handleRoomMove(ws: WebSocket, msg: Record<string, unknown>): void {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode || !meta.color || !meta.token) {
    sendJson(ws, { type: 'room:error', code: 'ROOM_NOT_FOUND' });
    return;
  }

  const room = rooms.get(meta.roomCode);
  if (!room) {
    sendJson(ws, { type: 'room:error', code: 'ROOM_NOT_FOUND' });
    return;
  }

  const seat = room.seats[meta.color];
  if (!seat || seat.token !== meta.token) {
    sendJson(ws, { type: 'room:error', code: 'NOT_YOUR_TURN' });
    return;
  }

  if (room.status === 'waiting') {
    sendJson(ws, { type: 'room:error', code: 'WAITING_OPPONENT' });
    return;
  }

  if (room.status !== 'playing' || room.result) {
    sendJson(ws, { type: 'room:error', code: 'GAME_ALREADY_OVER' });
    return;
  }

  if (room.turn !== meta.color) {
    sendJson(ws, { type: 'room:error', code: 'NOT_YOUR_TURN' });
    return;
  }

  const fromR = Number(msg.fromR);
  const fromC = Number(msg.fromC);
  const toR = Number(msg.toR);
  const toC = Number(msg.toC);

  if (
    !Number.isInteger(fromR) ||
    !Number.isInteger(fromC) ||
    !Number.isInteger(toR) ||
    !Number.isInteger(toC) ||
    fromR < 0 || fromR > 7 ||
    fromC < 0 || fromC > 7 ||
    toR < 0 || toR > 7 ||
    toC < 0 || toC > 7
  ) {
    sendJson(ws, { type: 'room:error', code: 'ILLEGAL_MOVE' });
    return;
  }

  const legalMoves = generateLegalMoves(room.board, meta.color);
  const matched = legalMoves.find(
    (m) => m.fromR === fromR && m.fromC === fromC && m.toR === toR && m.toC === toC
  );

  if (!matched) {
    sendJson(ws, { type: 'room:error', code: 'ILLEGAL_MOVE' });
    // Send authoritative state back so client can reconcile cleanly
    sendJson(ws, { type: 'room:state', room: buildPublicRoomSnapshot(room) });
    return;
  }

  applyLegalMove(room.board, matched);
  const nextTurn: ChessColor = meta.color === 'w' ? 'b' : 'w';
  room.turn = nextTurn;
  room.moves.push({
    seq: room.moves.length + 1,
    color: meta.color,
    fromR,
    fromC,
    toR,
    toC,
    promotion: 'queen',
    ts: Date.now(),
  });

  // Authoritative endgame detection
  const nextMoves = generateLegalMoves(room.board, nextTurn);
  const nextInCheck = isKingInCheck(nextTurn, room.board);
  if (nextMoves.length === 0) {
    room.status = 'finished';
    if (nextInCheck) {
      room.result = {
        reason: 'checkmate',
        winnerColor: meta.color,
        defeatedColor: nextTurn,
      };
    } else {
      room.result = {
        reason: 'stalemate',
        winnerColor: null,
        defeatedColor: null,
      };
    }
  } else if (hasInsufficientMaterial(room.board)) {
    room.status = 'finished';
    room.result = {
      reason: 'draw',
      winnerColor: null,
      defeatedColor: null,
    };
  }

  room.updatedAt = Date.now();
  broadcastRoomState(room, 'room:move_applied');
}

function handleResign(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode || !meta.color) return;

  const room = rooms.get(meta.roomCode);
  if (!room || room.status !== 'playing' || room.result) return;

  const winnerColor: ChessColor = meta.color === 'w' ? 'b' : 'w';
  room.status = 'finished';
  room.result = {
    reason: 'resignation',
    winnerColor,
    defeatedColor: meta.color,
  };
  room.updatedAt = Date.now();
  broadcastRoomState(room);
}

function handleRematch(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta || !meta.roomCode || !meta.color) return;

  const room = rooms.get(meta.roomCode);
  if (!room) return;
  const seat = room.seats[meta.color];
  if (!seat) return;

  if (!room.seats.w || !room.seats.b) {
    sendJson(ws, { type: 'room:error', code: 'WAITING_OPPONENT' });
    return;
  }

  seat.rematchRequested = true;
  room.updatedAt = Date.now();

  // Start a fresh match once both players agree (or immediately if both connected & already finished and both requested)
  if (room.seats.w.rematchRequested && room.seats.b.rematchRequested) {
    room.board = createInitialBoard();
    room.turn = 'w';
    room.moves = [];
    room.result = null;
    room.resetCount += 1;
    room.status = 'playing';
    room.seats.w.rematchRequested = false;
    room.seats.b.rematchRequested = false;
    room.updatedAt = Date.now();
  }

  broadcastRoomState(room);
}

// ============================================================================
// Express + HTTP + WebSocket Server Bootstrap (Port 3000)
// ============================================================================
async function startServer(): Promise<void> {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws/multiplayer',
    maxPayload: 16 * 1024,
  });

  wss.on('connection', (ws: WebSocket) => {
    socketMeta.set(ws, {
      roomCode: null,
      color: null,
      token: null,
      alive: true,
    });

    ws.on('pong', () => {
      const m = socketMeta.get(ws);
      if (m) m.alive = true;
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(typeof raw === 'string' ? raw : raw.toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;
      if (type === 'ping') {
        const m = socketMeta.get(ws);
        if (m) m.alive = true;
        sendJson(ws, { type: 'pong', ts: Date.now() });
      } else if (type === 'room:create') {
        handleCreateRoom(ws, msg.preferredColor);
      } else if (type === 'room:join') {
        handleJoinRoom(ws, msg.code, msg.playerToken);
      } else if (type === 'room:move') {
        handleRoomMove(ws, msg);
      } else if (type === 'room:resign') {
        handleResign(ws);
      } else if (type === 'room:rematch') {
        handleRematch(ws);
      } else if (type === 'room:leave') {
        detachSocketFromCurrentRoom(ws, true);
        sendJson(ws, { type: 'room:left' });
      }
    });

    ws.on('close', () => {
      detachSocketFromCurrentRoom(ws, false);
    });

    ws.on('error', () => {
      detachSocketFromCurrentRoom(ws, false);
    });
  });

  // Periodic WebSocket heartbeat + stale room cleanup
  const heartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      const m = socketMeta.get(client);
      if (!m) continue;
      if (!m.alive) {
        client.terminate();
        continue;
      }
      m.alive = false;
      try {
        client.ping();
      } catch {}
    }

    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      const noConnected = !room.seats.w?.connected && !room.seats.b?.connected;
      if (now - room.updatedAt > ROOM_IDLE_TTL_MS || (noConnected && now - room.updatedAt > 120_000)) {
        destroyRoom(code);
      }
    }
  }, 25_000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next();
          return;
        }
        if (req.path.startsWith('/api/') || req.path.startsWith('/ws/')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Ajedrez de Stephen 3D] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ajedrez de Stephen server:', err);
  process.exit(1);
});
