import {
  deleteDoc,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from './firebaseClient';
import { validateAndEvaluateMove } from './chessRulesCore';

export type OnlineChessColor = 'w' | 'b';
export type PreferredOnlineSide = 'w' | 'b' | 'auto';
export type OnlineRoomStatus = 'idle' | 'connecting' | 'waiting' | 'playing' | 'finished';
export type OnlineConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';
export type OnlineEndReason =
  | 'checkmate'
  | 'stalemate'
  | 'draw'
  | 'resignation'
  | 'abandonment';

export type OnlineErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'INVALID_CODE'
  | 'NOT_YOUR_TURN'
  | 'WAITING_OPPONENT'
  | 'ILLEGAL_MOVE'
  | 'GAME_ALREADY_OVER'
  | 'CONNECTION_LOST'
  | 'SERVER_BUSY'
  | 'FIREBASE_NOT_CONFIGURED'
  | 'AUTH_REQUIRED'
  | 'UNKNOWN';

export interface OnlineMoveRecord {
  seq: number;
  color: OnlineChessColor;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  promotion: 'queen';
  ts: number;
}

export interface OnlineSeatInfo {
  joined: boolean;
  connected: boolean;
  disconnectedAt: number | null;
  rematchRequested: boolean;
}

export interface OnlineRoomResult {
  reason: OnlineEndReason;
  winnerColor: OnlineChessColor | null;
  defeatedColor: OnlineChessColor | null;
}

export interface OnlineRoomSnapshot {
  code: string;
  status: 'waiting' | 'playing' | 'finished';
  turn: OnlineChessColor;
  moves: OnlineMoveRecord[];
  resetCount: number;
  result: OnlineRoomResult | null;
  players: Record<OnlineChessColor, OnlineSeatInfo>;
  disconnectGraceMs: number;
  updatedAt: number;
}

export interface OnlineSessionState {
  active: boolean;
  connectionState: OnlineConnectionState;
  roomCode: string | null;
  localColor: OnlineChessColor | null;
  roomStatus: OnlineRoomStatus;
  room: OnlineRoomSnapshot | null;
  opponentConnected: boolean;
  opponentJoined: boolean;
  opponentDisconnectedAt: number | null;
  localRematchRequested: boolean;
  opponentRematchRequested: boolean;
  lastError: OnlineErrorCode | null;
  busy: boolean;
}

export interface OnlineMovePayload {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  promotion?: 'queen';
}

export type OnlineStateListener = (state: OnlineSessionState) => void;

/**
 * Pluggable transport interface keeping UI and 3D engine decoupled from Firestore.
 */
export interface MultiplayerTransportAdapter {
  readonly id: string;
  getState(): OnlineSessionState;
  subscribe(listener: OnlineStateListener): () => void;
  createRoom(preferredSide?: PreferredOnlineSide): Promise<OnlineSessionState>;
  joinRoom(rawCode: string): Promise<OnlineSessionState>;
  sendMove(move: OnlineMovePayload): boolean;
  resign(): boolean;
  requestRematch(): boolean;
  leaveRoom(): void;
  clearError(): void;
  dispose(): void;
}

interface FirestoreRoomDoc {
  code: string;
  hostUid: string;
  status: 'waiting' | 'playing' | 'finished';
  turn: OnlineChessColor;
  whiteUid: string;
  blackUid: string;
  whiteConnected: boolean;
  blackConnected: boolean;
  whiteDisconnectedAt: number;
  blackDisconnectedAt: number;
  whiteRematch: boolean;
  blackRematch: boolean;
  moves: OnlineMoveRecord[];
  resetCount: number;
  endReason: '' | OnlineEndReason;
  winnerColor: '' | OnlineChessColor;
  defeatedColor: '' | OnlineChessColor;
  createdAt: Timestamp | ReturnType<typeof serverTimestamp>;
  updatedAt: Timestamp | ReturnType<typeof serverTimestamp>;
}

const ROOM_PREFIX = 'SANTUARIO-';
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^SANTUARIO-[A-Z0-9]{3,6}$/;
const DISCONNECT_GRACE_MS = 15_000;
const MAX_MOVES_LIMIT = 400;

export function sanitizeOnlineRoomCode(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return null;
  const candidate = cleaned.startsWith(ROOM_PREFIX)
    ? cleaned
    : `${ROOM_PREFIX}${cleaned.replace(/^-+/, '')}`;
  return ROOM_CODE_REGEX.test(candidate) ? candidate : null;
}

export function buildRoomInviteUrl(roomCode: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('room', roomCode);
  return url.toString();
}

export function getRoomCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    return sanitizeOnlineRoomCode(params.get('room'));
  } catch {
    return null;
  }
}

function createIdleState(lastError: OnlineErrorCode | null = null): OnlineSessionState {
  return {
    active: false,
    connectionState: 'disconnected',
    roomCode: null,
    localColor: null,
    roomStatus: 'idle',
    room: null,
    opponentConnected: false,
    opponentJoined: false,
    opponentDisconnectedAt: null,
    localRematchRequested: false,
    opponentRematchRequested: false,
    lastError,
    busy: false,
  };
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

function generateRoomCode(suffixLength = 3): string {
  const bytes = randomBytes(suffixLength);
  let suffix = '';
  for (let i = 0; i < suffixLength; i++) {
    suffix += ROOM_CODE_CHARS[bytes[i] % ROOM_CODE_CHARS.length];
  }
  return `${ROOM_PREFIX}${suffix}`;
}

function extractMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  return Date.now();
}

function normalizeMovesList(raw: unknown): OnlineMoveRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is OnlineMoveRecord =>
        Boolean(m) &&
        typeof m === 'object' &&
        Number.isInteger((m as OnlineMoveRecord).fromR) &&
        Number.isInteger((m as OnlineMoveRecord).fromC) &&
        Number.isInteger((m as OnlineMoveRecord).toR) &&
        Number.isInteger((m as OnlineMoveRecord).toC)
    )
    .map((m, idx): OnlineMoveRecord => ({
      seq: Number.isInteger(m.seq) ? m.seq : idx + 1,
      color: m.color === 'b' ? 'b' : 'w',
      fromR: m.fromR,
      fromC: m.fromC,
      toR: m.toR,
      toC: m.toC,
      promotion: 'queen' as const,
      ts: typeof m.ts === 'number' ? m.ts : Date.now(),
    }))
    .slice(0, MAX_MOVES_LIMIT)
    .sort((a, b) => a.seq - b.seq);
}

function toPublicSnapshot(raw: FirestoreRoomDoc): OnlineRoomSnapshot {
  const result: OnlineRoomResult | null = raw.endReason
    ? {
        reason: raw.endReason,
        winnerColor: raw.winnerColor === 'w' || raw.winnerColor === 'b' ? raw.winnerColor : null,
        defeatedColor: raw.defeatedColor === 'w' || raw.defeatedColor === 'b' ? raw.defeatedColor : null,
      }
    : null;

  return {
    code: raw.code,
    status: raw.status === 'playing' || raw.status === 'finished' ? raw.status : 'waiting',
    turn: raw.turn === 'b' ? 'b' : 'w',
    moves: normalizeMovesList(raw.moves),
    resetCount: Number.isFinite(raw.resetCount) ? raw.resetCount : 0,
    result,
    players: {
      w: {
        joined: Boolean(raw.whiteUid),
        connected: Boolean(raw.whiteConnected),
        disconnectedAt: raw.whiteDisconnectedAt > 0 ? raw.whiteDisconnectedAt : null,
        rematchRequested: Boolean(raw.whiteRematch),
      },
      b: {
        joined: Boolean(raw.blackUid),
        connected: Boolean(raw.blackConnected),
        disconnectedAt: raw.blackDisconnectedAt > 0 ? raw.blackDisconnectedAt : null,
        rematchRequested: Boolean(raw.blackRematch),
      },
    },
    disconnectGraceMs: DISCONNECT_GRACE_MS,
    updatedAt: extractMillis(raw.updatedAt),
  };
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code || '';
  const msg = (err as { message?: string }).message || '';
  return code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
}

class AbortTxError extends Error {
  public readonly reason: OnlineErrorCode;
  constructor(reason: OnlineErrorCode) {
    super(reason);
    this.reason = reason;
  }
}

/**
 * Cloud Firestore real-time 1v1 multiplayer adapter:
 * - Gated on verified Google Auth (`auth.currentUser`)
 * - Atomic `runTransaction` room creation, seat claiming, chess move validation, resignation, and rematch
 * - Live `onSnapshot` document listener (zero polling, strict cleanup)
 * - Structured `handleFirestoreError` diagnostics on permission errors
 */
export class FirestoreRoomAdapter implements MultiplayerTransportAdapter {
  public readonly id = 'firebase-firestore-sanctum-adapter';

  private state: OnlineSessionState = createIdleState();
  private listeners = new Set<OnlineStateListener>();
  private activeRoomCode: string | null = null;
  private activeColor: OnlineChessColor | null = null;
  private roomUnsub: Unsubscribe | null = null;
  private opponentGraceTimer: ReturnType<typeof setTimeout> | null = null;
  private pageHideHandler: (() => void) | null = null;
  private visibilityHandler: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.pageHideHandler = () => {
        if (this.activeRoomCode && this.activeColor) {
          void this.updateSelfPresence(this.activeRoomCode, this.activeColor, false);
        }
      };
      this.visibilityHandler = () => {
        if (!this.activeRoomCode || !this.activeColor) return;
        const visible = typeof document !== 'undefined' && document.visibilityState === 'visible';
        void this.updateSelfPresence(this.activeRoomCode, this.activeColor, visible);
      };
      window.addEventListener('pagehide', this.pageHideHandler);
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.visibilityHandler);
      }
    }
  }

  public getState(): OnlineSessionState {
    return this.state;
  }

  public subscribe(listener: OnlineStateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitState(next: OnlineSessionState): void {
    this.state = next;
    for (const listener of Array.from(this.listeners)) {
      try {
        listener(next);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  private deriveFromRoom(
    room: OnlineRoomSnapshot,
    localColor: OnlineChessColor,
    connectionState: OnlineConnectionState = 'connected',
    lastError: OnlineErrorCode | null = null
  ): OnlineSessionState {
    const oppColor: OnlineChessColor = localColor === 'w' ? 'b' : 'w';
    const localSeat = room.players[localColor];
    const oppSeat = room.players[oppColor];
    return {
      active: true,
      connectionState,
      roomCode: room.code,
      localColor,
      roomStatus: room.status,
      room,
      opponentJoined: Boolean(oppSeat?.joined),
      opponentConnected: Boolean(oppSeat?.connected),
      opponentDisconnectedAt: oppSeat?.disconnectedAt ?? null,
      localRematchRequested: Boolean(localSeat?.rematchRequested),
      opponentRematchRequested: Boolean(oppSeat?.rematchRequested),
      lastError,
      busy: false,
    };
  }

  private clearOpponentGraceTimer(): void {
    if (this.opponentGraceTimer) {
      clearTimeout(this.opponentGraceTimer);
      this.opponentGraceTimer = null;
    }
  }

  private detachListener(): void {
    this.clearOpponentGraceTimer();
    if (this.roomUnsub) {
      try {
        this.roomUnsub();
      } catch {}
      this.roomUnsub = null;
    }
  }

  private requireAuthUid(preserveActive: boolean): string | null {
    if (!isFirebaseConfigured()) {
      this.emitState(
        preserveActive
          ? { ...this.state, lastError: 'FIREBASE_NOT_CONFIGURED', busy: false }
          : createIdleState('FIREBASE_NOT_CONFIGURED')
      );
      return null;
    }
    const user = auth.currentUser;
    if (!user || !user.uid || !user.emailVerified) {
      this.emitState(
        preserveActive
          ? { ...this.state, lastError: 'AUTH_REQUIRED', busy: false }
          : createIdleState('AUTH_REQUIRED')
      );
      return null;
    }
    return user.uid;
  }

  private async updateSelfPresence(
    code: string,
    color: OnlineChessColor,
    connected: boolean
  ): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const data = snap.data() as FirestoreRoomDoc;
        const seatUid = color === 'w' ? data.whiteUid : data.blackUid;
        if (seatUid !== uid) return;
        const alreadySame =
          (color === 'w' ? data.whiteConnected : data.blackConnected) === connected;
        if (alreadySame) return;

        if (color === 'w') {
          tx.update(roomRef, {
            whiteConnected: connected,
            whiteDisconnectedAt: connected ? 0 : Date.now(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(roomRef, {
            blackConnected: connected,
            blackDisconnectedAt: connected ? 0 : Date.now(),
            updatedAt: serverTimestamp(),
          });
        }
      });
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {}
      }
    }
  }

  private syncOpponentDisconnectGrace(
    room: OnlineRoomSnapshot,
    localColor: OnlineChessColor
  ): void {
    const oppColor: OnlineChessColor = localColor === 'w' ? 'b' : 'w';
    const oppSeat = room.players[oppColor];
    const localSeat = room.players[localColor];

    if (
      room.status === 'playing' &&
      !room.result &&
      localSeat.connected &&
      oppSeat.joined &&
      !oppSeat.connected
    ) {
      if (!this.opponentGraceTimer) {
        const elapsed =
          typeof oppSeat.disconnectedAt === 'number'
            ? Math.max(0, Date.now() - oppSeat.disconnectedAt)
            : 0;
        const remaining = Math.max(1200, DISCONNECT_GRACE_MS - elapsed);
        const targetCode = room.code;
        this.opponentGraceTimer = setTimeout(() => {
          this.opponentGraceTimer = null;
          if (this.activeRoomCode !== targetCode || this.activeColor !== localColor) return;
          void this.finalizeOpponentAbandonment(targetCode, localColor, oppColor);
        }, remaining);
      }
    } else {
      this.clearOpponentGraceTimer();
    }
  }

  private async finalizeOpponentAbandonment(
    code: string,
    winnerColor: OnlineChessColor,
    defeatedColor: OnlineChessColor
  ): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const current = snap.data() as FirestoreRoomDoc;
        if (current.status !== 'playing' || current.endReason) return;
        const oppConnected =
          defeatedColor === 'w' ? current.whiteConnected : current.blackConnected;
        if (oppConnected) return;
        tx.update(roomRef, {
          status: 'finished',
          endReason: 'abandonment',
          winnerColor,
          defeatedColor,
          updatedAt: serverTimestamp(),
        });
      });
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {}
      }
    }
  }

  private attachRoomSubscription(code: string, color: OnlineChessColor): void {
    this.detachListener();
    this.activeRoomCode = code;
    this.activeColor = color;

    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);

    this.roomUnsub = onSnapshot(
      roomRef,
      (snap) => {
        if (this.activeRoomCode !== code || this.activeColor !== color) return;
        if (!snap.exists()) {
          this.detachListener();
          this.activeRoomCode = null;
          this.activeColor = null;
          this.emitState(createIdleState('ROOM_NOT_FOUND'));
          return;
        }
        const raw = snap.data() as FirestoreRoomDoc;
        const publicRoom = toPublicSnapshot(raw);
        this.syncOpponentDisconnectGrace(publicRoom, color);
        const preservedError =
          this.state.lastError && this.state.lastError !== 'CONNECTION_LOST'
            ? this.state.lastError
            : null;
        this.emitState(this.deriveFromRoom(publicRoom, color, 'connected', preservedError));
      },
      (error) => {
        if (this.activeRoomCode !== code) return;
        if (isPermissionDeniedError(error)) {
          try {
            handleFirestoreError(error, OperationType.GET, roomPath);
          } catch {}
        }
        this.emitState({
          ...this.state,
          connectionState: 'reconnecting',
          lastError: 'CONNECTION_LOST',
          busy: false,
        });
      }
    );
  }

  private async leaveActiveRoomRemote(code: string, color: OnlineChessColor): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);
    const oppColor: OnlineChessColor = color === 'w' ? 'b' : 'w';

    try {
      let shouldDeleteWaiting = false;
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) return;
        const current = snap.data() as FirestoreRoomDoc;
        const myUid = color === 'w' ? current.whiteUid : current.blackUid;
        if (myUid !== uid) return;

        const oppUid = oppColor === 'w' ? current.whiteUid : current.blackUid;
        if (current.status === 'waiting' && !oppUid && current.hostUid === uid) {
          shouldDeleteWaiting = true;
          return;
        }

        if (current.status === 'playing' && oppUid && !current.endReason) {
          if (color === 'w') {
            tx.update(roomRef, {
              whiteConnected: false,
              whiteDisconnectedAt: Date.now(),
              status: 'finished',
              endReason: 'abandonment',
              winnerColor: 'b',
              defeatedColor: 'w',
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.update(roomRef, {
              blackConnected: false,
              blackDisconnectedAt: Date.now(),
              status: 'finished',
              endReason: 'abandonment',
              winnerColor: 'w',
              defeatedColor: 'b',
              updatedAt: serverTimestamp(),
            });
          }
          return;
        }

        if (color === 'w') {
          tx.update(roomRef, {
            whiteConnected: false,
            whiteDisconnectedAt: Date.now(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(roomRef, {
            blackConnected: false,
            blackDisconnectedAt: Date.now(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      if (shouldDeleteWaiting) {
        try {
          await deleteDoc(roomRef);
        } catch (delErr) {
          if (isPermissionDeniedError(delErr)) {
            try {
              handleFirestoreError(delErr, OperationType.DELETE, roomPath);
            } catch {}
          }
        }
      }
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {}
      }
    }
  }

  public async createRoom(preferredSide: PreferredOnlineSide = 'auto'): Promise<OnlineSessionState> {
    const uid = this.requireAuthUid(false);
    if (!uid) return this.state;

    if (this.activeRoomCode && this.activeColor) {
      const oldCode = this.activeRoomCode;
      const oldColor = this.activeColor;
      this.detachListener();
      this.activeRoomCode = null;
      this.activeColor = null;
      void this.leaveActiveRoomRemote(oldCode, oldColor);
    }

    this.emitState({
      ...this.state,
      connectionState: 'connecting',
      roomStatus: 'connecting',
      lastError: null,
      busy: true,
    });

    const assignedColor: OnlineChessColor =
      preferredSide === 'w' || preferredSide === 'b'
        ? preferredSide
        : randomBytes(1)[0] % 2 === 0
          ? 'w'
          : 'b';

    for (let attempt = 0; attempt < 10; attempt++) {
      const code = generateRoomCode(attempt < 7 ? 3 : 4);
      const roomPath = `rooms/${code}`;
      const roomRef = doc(db, 'rooms', code);

      try {
        const createdDoc = await runTransaction(db, async (tx) => {
          const snap = await tx.get(roomRef);
          if (snap.exists()) {
            return null;
          }
          const payload: FirestoreRoomDoc = {
            code,
            hostUid: uid,
            status: 'waiting',
            turn: 'w',
            whiteUid: assignedColor === 'w' ? uid : '',
            blackUid: assignedColor === 'b' ? uid : '',
            whiteConnected: assignedColor === 'w',
            blackConnected: assignedColor === 'b',
            whiteDisconnectedAt: 0,
            blackDisconnectedAt: 0,
            whiteRematch: false,
            blackRematch: false,
            moves: [],
            resetCount: 0,
            endReason: '',
            winnerColor: '',
            defeatedColor: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          tx.set(roomRef, payload);
          return payload;
        });

        if (createdDoc) {
          const publicRoom = toPublicSnapshot(createdDoc);
          const next = this.deriveFromRoom(publicRoom, assignedColor, 'connected', null);
          this.emitState(next);
          this.attachRoomSubscription(code, assignedColor);
          return next;
        }
      } catch (err) {
        if (isPermissionDeniedError(err)) {
          try {
            handleFirestoreError(err, OperationType.CREATE, roomPath);
          } catch {}
        }
        const failed = createIdleState('CONNECTION_LOST');
        this.emitState(failed);
        return failed;
      }
    }

    const busyState = createIdleState('SERVER_BUSY');
    this.emitState(busyState);
    return busyState;
  }

  public async joinRoom(rawCode: string): Promise<OnlineSessionState> {
    const code = sanitizeOnlineRoomCode(rawCode);
    if (!code) {
      const invalid = this.state.active
        ? { ...this.state, lastError: 'INVALID_CODE' as OnlineErrorCode, busy: false }
        : createIdleState('INVALID_CODE');
      this.emitState(invalid);
      return invalid;
    }

    const uid = this.requireAuthUid(this.state.active);
    if (!uid) return this.state;

    if (this.activeRoomCode && this.activeRoomCode !== code && this.activeColor) {
      const oldCode = this.activeRoomCode;
      const oldColor = this.activeColor;
      this.detachListener();
      this.activeRoomCode = null;
      this.activeColor = null;
      void this.leaveActiveRoomRemote(oldCode, oldColor);
    }

    this.emitState({
      ...this.state,
      connectionState: 'connecting',
      roomStatus: this.state.active ? this.state.roomStatus : 'connecting',
      lastError: null,
      busy: true,
    });

    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);

    try {
      const joined = await runTransaction(db, async (tx) => {
        const snap = await tx.get(roomRef);
        if (!snap.exists()) {
          throw new AbortTxError('ROOM_NOT_FOUND');
        }
        const current = snap.data() as FirestoreRoomDoc;

        // 1. Reconnect to existing seat owned by this authenticated UID
        if (current.whiteUid === uid) {
          tx.update(roomRef, {
            whiteConnected: true,
            whiteDisconnectedAt: 0,
            updatedAt: serverTimestamp(),
          });
          return {
            color: 'w' as OnlineChessColor,
            doc: { ...current, whiteConnected: true, whiteDisconnectedAt: 0 },
          };
        }
        if (current.blackUid === uid) {
          tx.update(roomRef, {
            blackConnected: true,
            blackDisconnectedAt: 0,
            updatedAt: serverTimestamp(),
          });
          return {
            color: 'b' as OnlineChessColor,
            doc: { ...current, blackConnected: true, blackDisconnectedAt: 0 },
          };
        }

        // 2. Claim open seat in waiting room
        if (current.status !== 'waiting') {
          throw new AbortTxError('ROOM_FULL');
        }

        if (!current.whiteUid && current.blackUid) {
          tx.update(roomRef, {
            whiteUid: uid,
            whiteConnected: true,
            whiteDisconnectedAt: 0,
            status: 'playing',
            updatedAt: serverTimestamp(),
          });
          return {
            color: 'w' as OnlineChessColor,
            doc: {
              ...current,
              whiteUid: uid,
              whiteConnected: true,
              whiteDisconnectedAt: 0,
              status: 'playing' as const,
            },
          };
        }

        if (!current.blackUid && current.whiteUid) {
          tx.update(roomRef, {
            blackUid: uid,
            blackConnected: true,
            blackDisconnectedAt: 0,
            status: 'playing',
            updatedAt: serverTimestamp(),
          });
          return {
            color: 'b' as OnlineChessColor,
            doc: {
              ...current,
              blackUid: uid,
              blackConnected: true,
              blackDisconnectedAt: 0,
              status: 'playing' as const,
            },
          };
        }

        throw new AbortTxError('ROOM_FULL');
      });

      const publicRoom = toPublicSnapshot(joined.doc);
      const next = this.deriveFromRoom(publicRoom, joined.color, 'connected', null);
      this.emitState(next);
      this.attachRoomSubscription(code, joined.color);
      return next;
    } catch (err) {
      if (err instanceof AbortTxError) {
        const failed = createIdleState(err.reason);
        this.emitState(failed);
        return failed;
      }
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {}
        const denied = createIdleState('ROOM_FULL');
        this.emitState(denied);
        return denied;
      }
      const failed = createIdleState('CONNECTION_LOST');
      this.emitState(failed);
      return failed;
    }
  }

  public sendMove(move: OnlineMovePayload): boolean {
    const uid = auth.currentUser?.uid;
    if (
      !uid ||
      !this.state.active ||
      this.state.roomStatus !== 'playing' ||
      !this.activeRoomCode ||
      !this.activeColor
    ) {
      return false;
    }

    const code = this.activeRoomCode;
    const myColor = this.activeColor;
    const fromR = Number(move.fromR);
    const fromC = Number(move.fromC);
    const toR = Number(move.toR);
    const toC = Number(move.toC);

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
      this.emitState({ ...this.state, lastError: 'ILLEGAL_MOVE' });
      return false;
    }

    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);

    void runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) {
        throw new AbortTxError('ROOM_NOT_FOUND');
      }
      const current = snap.data() as FirestoreRoomDoc;
      const mySeatUid = myColor === 'w' ? current.whiteUid : current.blackUid;
      if (mySeatUid !== uid) {
        throw new AbortTxError('NOT_YOUR_TURN');
      }
      if (current.status === 'waiting') {
        throw new AbortTxError('WAITING_OPPONENT');
      }
      if (current.status !== 'playing' || current.endReason) {
        throw new AbortTxError('GAME_ALREADY_OVER');
      }
      if (current.turn !== myColor) {
        throw new AbortTxError('NOT_YOUR_TURN');
      }

      const existingMoves = normalizeMovesList(current.moves);
      if (existingMoves.length >= MAX_MOVES_LIMIT) {
        throw new AbortTxError('GAME_ALREADY_OVER');
      }

      const check = validateAndEvaluateMove(existingMoves, myColor, {
        fromR,
        fromC,
        toR,
        toC,
      });

      if (!check.legal) {
        throw new AbortTxError('ILLEGAL_MOVE');
      }

      const nextTurn: OnlineChessColor = myColor === 'w' ? 'b' : 'w';
      const nextMove: OnlineMoveRecord = {
        seq: existingMoves.length + 1,
        color: myColor,
        fromR,
        fromC,
        toR,
        toC,
        promotion: 'queen',
        ts: Date.now(),
      };
      const nextMoves = [...existingMoves, nextMove];
      const nextStatus: 'playing' | 'finished' = check.endgame.ended ? 'finished' : 'playing';
      const nextEndReason: '' | OnlineEndReason =
        check.endgame.ended && check.endgame.reason ? check.endgame.reason : '';
      const nextWinner: '' | OnlineChessColor =
        check.endgame.ended && check.endgame.winnerColor ? check.endgame.winnerColor : '';
      const nextDefeated: '' | OnlineChessColor =
        check.endgame.ended && check.endgame.defeatedColor ? check.endgame.defeatedColor : '';

      tx.update(roomRef, {
        moves: nextMoves,
        turn: nextTurn,
        status: nextStatus,
        endReason: nextEndReason,
        winnerColor: nextWinner,
        defeatedColor: nextDefeated,
        updatedAt: serverTimestamp(),
      });
    }).catch((err) => {
      if (this.activeRoomCode !== code) return;
      if (err instanceof AbortTxError) {
        this.emitState({ ...this.state, lastError: err.reason, busy: false });
        return;
      }
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {}
      }
      this.emitState({ ...this.state, lastError: 'CONNECTION_LOST', busy: false });
    });

    return true;
  }

  public resign(): boolean {
    const uid = auth.currentUser?.uid;
    if (
      !uid ||
      !this.state.active ||
      this.state.roomStatus !== 'playing' ||
      !this.activeRoomCode ||
      !this.activeColor
    ) {
      return false;
    }

    const code = this.activeRoomCode;
    const myColor = this.activeColor;
    const winnerColor: OnlineChessColor = myColor === 'w' ? 'b' : 'w';
    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);

    void runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const current = snap.data() as FirestoreRoomDoc;
      if (current.status !== 'playing' || current.endReason) return;
      const mySeatUid = myColor === 'w' ? current.whiteUid : current.blackUid;
      if (mySeatUid !== uid) return;

      tx.update(roomRef, {
        status: 'finished',
        endReason: 'resignation',
        winnerColor,
        defeatedColor: myColor,
        updatedAt: serverTimestamp(),
      });
    }).catch((err) => {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {}
      }
    });

    return true;
  }

  public requestRematch(): boolean {
    const uid = auth.currentUser?.uid;
    if (!uid || !this.state.active || !this.activeRoomCode || !this.activeColor) {
      return false;
    }

    const code = this.activeRoomCode;
    const myColor = this.activeColor;
    const roomPath = `rooms/${code}`;
    const roomRef = doc(db, 'rooms', code);

    void runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const current = snap.data() as FirestoreRoomDoc;
      if (current.status !== 'finished') return;
      if (!current.whiteUid || !current.blackUid) return;
      const mySeatUid = myColor === 'w' ? current.whiteUid : current.blackUid;
      if (mySeatUid !== uid) return;

      const oppRequested = myColor === 'w' ? current.blackRematch : current.whiteRematch;
      if (oppRequested) {
        tx.update(roomRef, {
          status: 'playing',
          turn: 'w',
          moves: [],
          resetCount: (current.resetCount || 0) + 1,
          endReason: '',
          winnerColor: '',
          defeatedColor: '',
          whiteRematch: false,
          blackRematch: false,
          updatedAt: serverTimestamp(),
        });
      } else if (myColor === 'w') {
        tx.update(roomRef, {
          whiteRematch: true,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(roomRef, {
          blackRematch: true,
          updatedAt: serverTimestamp(),
        });
      }
    }).catch((err) => {
      if (isPermissionDeniedError(err)) {
        try {
          handleFirestoreError(err, OperationType.UPDATE, roomPath);
        } catch {}
      }
    });

    return true;
  }

  public leaveRoom(): void {
    const wasActive = this.state.active || this.state.connectionState !== 'disconnected';
    const oldCode = this.activeRoomCode;
    const oldColor = this.activeColor;

    this.detachListener();
    this.activeRoomCode = null;
    this.activeColor = null;

    if (oldCode && oldColor) {
      void this.leaveActiveRoomRemote(oldCode, oldColor);
    }

    if (wasActive || this.state.lastError) {
      this.emitState(createIdleState(null));
    }
  }

  public clearError(): void {
    if (!this.state.lastError) return;
    this.emitState({ ...this.state, lastError: null });
  }

  public dispose(): void {
    this.leaveRoom();
    this.listeners.clear();
    if (typeof window !== 'undefined' && this.pageHideHandler) {
      window.removeEventListener('pagehide', this.pageHideHandler);
      this.pageHideHandler = null;
    }
    if (typeof document !== 'undefined' && this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
  }
}

let activeAdapter: MultiplayerTransportAdapter | null = null;

export function getMultiplayerService(): MultiplayerTransportAdapter {
  if (!activeAdapter) {
    activeAdapter = new FirestoreRoomAdapter();
  }
  return activeAdapter;
}

export function setMultiplayerAdapter(adapter: MultiplayerTransportAdapter): void {
  if (activeAdapter && activeAdapter !== adapter) {
    activeAdapter.dispose();
  }
  activeAdapter = adapter;
}
