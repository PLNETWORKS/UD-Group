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
  | 'UNKNOWN';

export interface OnlineMoveRecord {
  seq: number;
  color: OnlineChessColor;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  promotion?: 'queen';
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
 * Pluggable transport interface so the UI and 3D engine remain decoupled from the
 * underlying network backend (built-in WebSocket server, Firebase, Supabase, etc.).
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

const ROOM_PREFIX = 'SANTUARIO-';
const ROOM_CODE_REGEX = /^SANTUARIO-[A-Z0-9]{3,6}$/;
const MAX_RECONNECT_ATTEMPTS = 4;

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

function resolveWebSocketUrl(): string {
  const configured =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_MULTIPLAYER_WS_URL === 'string'
      ? import.meta.env.VITE_MULTIPLAYER_WS_URL.trim()
      : '';

  if (configured && (configured.startsWith('ws://') || configured.startsWith('wss://'))) {
    return configured;
  }

  if (typeof window === 'undefined') {
    return 'ws://localhost:3000/ws/multiplayer';
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/multiplayer`;
}

interface PendingRequest {
  resolve: (state: OnlineSessionState) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Lightweight WebSocket room adapter with server-authoritative state,
 * in-memory seat tokens, automatic bounded reconnection, and strict teardown.
 */
export class WebSocketRoomAdapter implements MultiplayerTransportAdapter {
  public readonly id = 'ws-sanctum-adapter';

  private ws: WebSocket | null = null;
  private state: OnlineSessionState = createIdleState();
  private listeners = new Set<OnlineStateListener>();
  // Seat token is kept strictly in memory (never written to localStorage/sessionStorage)
  private seatToken: string | null = null;
  private intentionalClose = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private pendingJoinRequest: PendingRequest | null = null;
  private beforeUnloadHandler: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.beforeUnloadHandler = () => {
        this.teardownSocket(true);
      };
      window.addEventListener('beforeunload', this.beforeUnloadHandler);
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

  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.pendingJoinRequest) {
      clearTimeout(this.pendingJoinRequest.timer);
      this.pendingJoinRequest = null;
    }
  }

  private settlePendingJoin(nextState: OnlineSessionState): void {
    if (!this.pendingJoinRequest) return;
    const req = this.pendingJoinRequest;
    this.pendingJoinRequest = null;
    clearTimeout(req.timer);
    req.resolve(nextState);
  }

  private teardownSocket(sendLeaveMessage: boolean): void {
    this.intentionalClose = true;
    this.clearTimers();
    this.reconnectAttempts = 0;

    if (this.ws) {
      const sock = this.ws;
      this.ws = null;
      if (sendLeaveMessage && sock.readyState === WebSocket.OPEN) {
        try {
          sock.send(JSON.stringify({ type: 'room:leave' }));
        } catch {}
      }
      sock.onopen = null;
      sock.onmessage = null;
      sock.onerror = null;
      sock.onclose = null;
      try {
        sock.close(1000, 'Client exited room');
      } catch {}
    }
  }

  private sendPayload(payload: Record<string, unknown>): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    try {
      this.ws.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  private connectAndSend(
    initialPayload: Record<string, unknown>,
    isReconnect = false
  ): Promise<OnlineSessionState> {
    this.teardownSocket(false);
    this.intentionalClose = false;

    const prevState = this.state;
    this.emitState({
      ...prevState,
      connectionState: isReconnect ? 'reconnecting' : 'connecting',
      roomStatus: isReconnect ? prevState.roomStatus : 'connecting',
      lastError: null,
      busy: !isReconnect,
    });

    return new Promise((resolve) => {
      let ws: WebSocket;
      try {
        ws = new WebSocket(resolveWebSocketUrl());
      } catch {
        const failed = isReconnect
          ? { ...this.state, connectionState: 'disconnected' as OnlineConnectionState, lastError: 'CONNECTION_LOST' as OnlineErrorCode, busy: false }
          : createIdleState('CONNECTION_LOST');
        this.emitState(failed);
        resolve(failed);
        return;
      }

      this.ws = ws;
      this.pendingJoinRequest = {
        resolve,
        timer: setTimeout(() => {
          if (!this.pendingJoinRequest) return;
          this.teardownSocket(false);
          const timedOut = createIdleState('CONNECTION_LOST');
          this.emitState(timedOut);
          this.settlePendingJoin(timedOut);
        }, 10_000),
      };

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.reconnectAttempts = 0;
        this.sendPayload(initialPayload);
        this.pingTimer = setInterval(() => {
          this.sendPayload({ type: 'ping' });
        }, 20_000);
      };

      ws.onmessage = (ev) => {
        if (this.ws !== ws) return;
        let msg: Record<string, unknown>;
        try {
          const parsed = JSON.parse(String(ev.data));
          if (!parsed || typeof parsed !== 'object') return;
          msg = parsed as Record<string, unknown>;
        } catch {
          return;
        }

        const type = msg.type;
        if (type === 'pong') return;

        if (type === 'room:joined') {
          const room = msg.room as OnlineRoomSnapshot | undefined;
          const color = msg.color === 'b' ? 'b' : 'w';
          const token = typeof msg.playerToken === 'string' ? msg.playerToken : null;
          if (!room) return;
          this.seatToken = token;
          const next = this.deriveFromRoom(room, color, 'connected', null);
          this.emitState(next);
          this.settlePendingJoin(next);
          return;
        }

        if (type === 'room:state' || type === 'room:move_applied') {
          const room = msg.room as OnlineRoomSnapshot | undefined;
          if (!room || !this.state.localColor) return;
          const next = this.deriveFromRoom(room, this.state.localColor, 'connected', null);
          this.emitState(next);
          return;
        }

        if (type === 'room:error') {
          const code = (typeof msg.code === 'string' ? msg.code : 'UNKNOWN') as OnlineErrorCode;
          if (this.pendingJoinRequest && !this.state.active) {
            this.teardownSocket(false);
            const failed = createIdleState(code);
            this.emitState(failed);
            this.settlePendingJoin(failed);
          } else {
            const next: OnlineSessionState = {
              ...this.state,
              lastError: code,
              busy: false,
            };
            this.emitState(next);
            this.settlePendingJoin(next);
          }
        }
      };

      ws.onerror = () => {
        // Let onclose handle error settlement & bounded reconnect cleanly
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.ws = null;
        if (this.pingTimer) {
          clearInterval(this.pingTimer);
          this.pingTimer = null;
        }

        if (this.intentionalClose) return;

        // If connection failed before entering a room
        if (!this.state.active || !this.state.roomCode || !this.seatToken) {
          const failed = createIdleState('CONNECTION_LOST');
          this.emitState(failed);
          this.settlePendingJoin(failed);
          return;
        }

        // Bounded auto-reconnect with seat token during active room
        if (this.reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          this.reconnectAttempts += 1;
          const delayMs = Math.min(4000, 600 * Math.pow(1.7, this.reconnectAttempts - 1));
          const reconnectingState: OnlineSessionState = {
            ...this.state,
            connectionState: 'reconnecting',
            lastError: 'CONNECTION_LOST',
            busy: false,
          };
          this.emitState(reconnectingState);

          const codeToRejoin = this.state.roomCode;
          const tokenToRejoin = this.seatToken;
          this.reconnectTimer = setTimeout(() => {
            if (this.intentionalClose || !codeToRejoin || !tokenToRejoin) return;
            void this.connectAndSend(
              { type: 'room:join', code: codeToRejoin, playerToken: tokenToRejoin },
              true
            );
          }, delayMs);
        } else {
          const lostState: OnlineSessionState = {
            ...this.state,
            connectionState: 'disconnected',
            lastError: 'CONNECTION_LOST',
            busy: false,
          };
          this.emitState(lostState);
          this.settlePendingJoin(lostState);
        }
      };
    });
  }

  public async createRoom(preferredSide: PreferredOnlineSide = 'auto'): Promise<OnlineSessionState> {
    this.seatToken = null;
    return this.connectAndSend({
      type: 'room:create',
      preferredColor: preferredSide,
    });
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

    const tokenToReuse = this.state.roomCode === code ? this.seatToken : null;
    if (this.state.roomCode !== code) {
      this.seatToken = null;
    }
    return this.connectAndSend({
      type: 'room:join',
      code,
      playerToken: tokenToReuse || undefined,
    });
  }

  public sendMove(move: OnlineMovePayload): boolean {
    if (!this.state.active || this.state.roomStatus !== 'playing') return false;
    return this.sendPayload({
      type: 'room:move',
      fromR: move.fromR,
      fromC: move.fromC,
      toR: move.toR,
      toC: move.toC,
      promotion: move.promotion || 'queen',
    });
  }

  public resign(): boolean {
    if (!this.state.active || this.state.roomStatus !== 'playing') return false;
    return this.sendPayload({ type: 'room:resign' });
  }

  public requestRematch(): boolean {
    if (!this.state.active || !this.state.roomCode) return false;
    return this.sendPayload({ type: 'room:rematch' });
  }

  public leaveRoom(): void {
    const wasActive = this.state.active || this.state.connectionState !== 'disconnected';
    this.teardownSocket(true);
    this.seatToken = null;
    if (wasActive || this.state.lastError) {
      this.emitState(createIdleState(null));
    }
  }

  public clearError(): void {
    if (!this.state.lastError) return;
    this.emitState({ ...this.state, lastError: null });
  }

  public dispose(): void {
    this.teardownSocket(true);
    this.seatToken = null;
    this.listeners.clear();
    if (typeof window !== 'undefined' && this.beforeUnloadHandler) {
      window.removeEventListener('beforeunload', this.beforeUnloadHandler);
      this.beforeUnloadHandler = null;
    }
  }
}

let activeAdapter: MultiplayerTransportAdapter | null = null;

export function getMultiplayerService(): MultiplayerTransportAdapter {
  if (!activeAdapter) {
    activeAdapter = new WebSocketRoomAdapter();
  }
  return activeAdapter;
}

/**
 * Allows swapping the transport layer (e.g. Firebase Realtime/Firestore or Supabase)
 * cleanly without altering UI components or the 3D chess engine.
 */
export function setMultiplayerAdapter(adapter: MultiplayerTransportAdapter): void {
  if (activeAdapter && activeAdapter !== adapter) {
    activeAdapter.dispose();
  }
  activeAdapter = adapter;
}
