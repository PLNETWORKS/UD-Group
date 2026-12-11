import { useEffect, useMemo, useRef, useState } from 'react';
import { initStephenChess } from './stephenChessEngine.js';
import {
  applyDocumentLanguage,
  getCurrentLanguage,
  getTranslations,
  Language,
  setCurrentLanguage,
  subscribeLanguage,
  TranslationBundle,
} from './i18n';
import {
  AI_DIFFICULTY_ORDER,
  AIDifficultyKey,
  clearMatchHistory,
  DEFAULT_AI_DIFFICULTY,
  loadMatchHistory,
  MatchPerformanceRecord,
  PerformanceRankKey,
} from './gameRating';
import { onAuthStateChanged } from 'firebase/auth';
import { UserManualModal } from './UserManualModal';
import { OnlineAuthUser, OnlineRoomModal } from './OnlineRoomModal';
import { VisualThemeModal } from './VisualThemeModal';
import { auth, signInWithGooglePopup, signOutFromFirebase } from './firebaseClient';
import {
  BoardDesignId,
  DEFAULT_BOARD_DESIGN,
  DEFAULT_VISUAL_THEME,
  loadSavedBoardDesign,
  loadSavedVisualTheme,
  VisualThemeId,
} from './visualThemes';
import {
  getMultiplayerService,
  getRoomCodeFromUrl,
  OnlineSessionState,
  PreferredOnlineSide,
} from './multiplayerService';

const LANGUAGES: Language[] = ['es', 'ca', 'en'];

interface HudMoveEntry {
  index: number;
  color: 'w' | 'b';
  pieceType: 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
  fromAlg: string;
  toAlg: string;
  capture: boolean;
  capturedType: string | null;
  castling: 'kingside' | 'queenside' | null;
  promoted: boolean;
  isCheck: boolean;
  isCheckmate: boolean;
}

interface HudSyncState {
  moves: HudMoveEntry[];
  canReplayCapture: boolean;
  isReplayingCapture: boolean;
  inCheck: boolean;
  gameOver: boolean;
  aiDifficulty: AIDifficultyKey;
  isAIThinking: boolean;
  gameMode?: 'single' | 'multi';
  playerColor?: 'w' | 'b';
  roomCode?: string | null;
  onlineSession?: OnlineSessionState;
  endgameKind: 'checkmate' | 'stalemate' | 'draw' | 'resignation' | 'abandonment';
  lastMatchPerformance: MatchPerformanceRecord | null;
  visualTheme?: VisualThemeId;
  boardDesign?: BoardDesignId;
}

type StephenChessWindow = Window & {
  stephenChess?: {
    toggleUI?: (force?: boolean) => void;
    replayLastCapture?: () => boolean;
    getHudState?: () => HudSyncState;
    setAIDifficulty?: (key: AIDifficultyKey) => AIDifficultyKey;
    setVisualTheme?: (themeId: VisualThemeId) => VisualThemeId;
    getVisualTheme?: () => VisualThemeId;
    setBoardDesign?: (boardDesignId: BoardDesignId) => BoardDesignId;
    getBoardDesign?: () => BoardDesignId;
    createOnlineRoom?: (side?: PreferredOnlineSide) => Promise<OnlineSessionState>;
    joinOnlineRoom?: (code: string) => Promise<OnlineSessionState>;
    leaveOnlineRoom?: () => void;
    resignOnlineMatch?: () => boolean;
    requestOnlineRematch?: () => boolean;
  };
};

function formatMoveNotation(
  mv: HudMoveEntry,
  initials: TranslationBundle['pieceInitials']
): string {
  const suffix = mv.isCheckmate ? '#' : mv.isCheck ? '+' : '';
  if (mv.castling === 'kingside') return `O-O${suffix}`;
  if (mv.castling === 'queenside') return `O-O-O${suffix}`;
  const piecePrefix =
    mv.pieceType === 'pawn'
      ? mv.capture
        ? mv.fromAlg[0]
        : ''
      : initials[mv.pieceType] || '';
  const capMark = mv.capture ? '×' : '';
  const promoMark = mv.promoted ? `=${initials.queen}` : '';
  return `${piecePrefix}${capMark}${mv.toAlg}${promoMark}${suffix}`;
}

function getRankTierStars(rank: PerformanceRankKey): number {
  switch (rank) {
    case 'grandmaster':
      return 5;
    case 'master':
      return 4;
    case 'tactician':
      return 3;
    case 'strategist':
      return 2;
    default:
      return 1;
  }
}

function formatShortMatchDate(timestamp: number, htmlLang: string): string {
  try {
    return new Intl.DateTimeFormat(htmlLang, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

function SanctumRankCrest({ rankKey }: { rankKey: PerformanceRankKey }) {
  const stars = getRankTierStars(rankKey);
  return (
    <svg
      className="rating-crest-svg"
      viewBox="0 0 44 44"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sanctumCrestGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff4c4" />
          <stop offset="52%" stopColor="#e8c352" />
          <stop offset="100%" stopColor="#9c7218" />
        </linearGradient>
      </defs>
      <path
        d="M22 3 L37 9.5 V22.5 C37 31.8 29.8 38.2 22 41 C14.2 38.2 7 31.8 7 22.5 V9.5 Z"
        fill="rgba(212, 175, 55, 0.14)"
        stroke="url(#sanctumCrestGold)"
        strokeWidth="1.8"
      />
      <path
        d="M14 25 L16 15.5 L20.5 20 L22 13.5 L23.5 20 L28 15.5 L30 25 Z"
        fill="url(#sanctumCrestGold)"
      />
      <rect x="14.5" y="26.5" width="15" height="2.4" rx="1" fill="#f5d76e" />
      <g>
        {[0, 1, 2, 3, 4].map((idx) => {
          const cx = 13 + idx * 4.5;
          const active = idx < stars;
          return (
            <circle
              key={idx}
              cx={cx}
              cy="33.2"
              r="1.35"
              fill={active ? '#f5d76e' : 'rgba(255,255,255,0.2)'}
            />
          );
        })}
      </g>
    </svg>
  );
}

function SanctumRatingBar({ percent }: { percent: number }) {
  const clamped = Math.max(8, Math.min(100, Math.round(percent)));
  const fillW = Math.round((clamped / 100) * 260);
  return (
    <svg
      className="rating-bar-svg"
      viewBox="0 0 260 12"
      role="img"
      aria-label={`${clamped}%`}
    >
      <defs>
        <linearGradient id="sanctumBarGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9f751c" />
          <stop offset="55%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#fff0b3" />
        </linearGradient>
      </defs>
      <rect
        x="0.5"
        y="1.5"
        width="259"
        height="9"
        rx="4.5"
        fill="rgba(255, 255, 255, 0.08)"
        stroke="rgba(212, 175, 55, 0.35)"
        strokeWidth="1"
      />
      <rect
        x="1"
        y="2"
        width={Math.max(8, fillW - 2)}
        height="8"
        rx="4"
        fill="url(#sanctumBarGrad)"
      />
      {[52, 104, 156, 208].map((tickX) => (
        <line
          key={tickX}
          x1={tickX}
          y1="2"
          x2={tickX}
          y2="10"
          stroke="rgba(8, 10, 16, 0.55)"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

export default function App() {
  const initializedRef = useRef(false);
  const initialTRef = useRef(getTranslations(getCurrentLanguage()));
  const historyListRef = useRef<HTMLDivElement | null>(null);
  const [lang, setLang] = useState<Language>(() => getCurrentLanguage());
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [onlineModalOpen, setOnlineModalOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [urlRoomCode, setUrlRoomCode] = useState<string | null>(() => getRoomCodeFromUrl());
  const [onlineSession, setOnlineSession] = useState<OnlineSessionState>(() =>
    getMultiplayerService().getState()
  );
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<OnlineAuthUser | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [matchHistoryOpen, setMatchHistoryOpen] = useState(false);
  const [matchHistory, setMatchHistory] = useState<MatchPerformanceRecord[]>(() =>
    loadMatchHistory()
  );
  const [hudState, setHudState] = useState<HudSyncState>({
    moves: [],
    canReplayCapture: false,
    isReplayingCapture: false,
    inCheck: false,
    gameOver: false,
    aiDifficulty: DEFAULT_AI_DIFFICULTY,
    isAIThinking: false,
    gameMode: 'single',
    playerColor: 'w',
    roomCode: null,
    endgameKind: 'checkmate',
    lastMatchPerformance: null,
    visualTheme: loadSavedVisualTheme(),
    boardDesign: loadSavedBoardDesign(),
  });

  const t = getTranslations(lang);
  const initialT = initialTRef.current;

  useEffect(() => {
    applyDocumentLanguage(getCurrentLanguage());
    const unsub = subscribeLanguage((nextLang) => {
      setLang(nextLang);
    });
    const mp = getMultiplayerService();
    const unsubMp = mp.subscribe((nextSession) => {
      setOnlineSession(nextSession);
    });
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      setAuthReady(true);
      if (fbUser && fbUser.emailVerified) {
        setAuthUser({
          uid: fbUser.uid,
          displayName: fbUser.displayName,
          email: fbUser.email,
        });
        setAuthError(null);
      } else {
        setAuthUser(null);
      }
    });
    const onHudSync = (ev: Event) => {
      const detail = (ev as CustomEvent<HudSyncState>).detail;
      if (detail && Array.isArray(detail.moves)) {
        setHudState((prev) => ({
          ...prev,
          ...detail,
          aiDifficulty: detail.aiDifficulty || prev.aiDifficulty || DEFAULT_AI_DIFFICULTY,
          visualTheme: detail.visualTheme || prev.visualTheme || DEFAULT_VISUAL_THEME,
          boardDesign: detail.boardDesign || prev.boardDesign || DEFAULT_BOARD_DESIGN,
        }));
        if (detail.lastMatchPerformance) {
          setMatchHistory(loadMatchHistory());
        }
      }
    };
    window.addEventListener('stephen-chess-hud-sync', onHudSync);

    if (!initializedRef.current) {
      initializedRef.current = true;
      initStephenChess();
    }

    const win = window as StephenChessWindow;
    if (win.stephenChess?.getHudState) {
      const initialHud = win.stephenChess.getHudState();
      setHudState((prev) => ({
        ...prev,
        ...initialHud,
        aiDifficulty: initialHud.aiDifficulty || DEFAULT_AI_DIFFICULTY,
        visualTheme: initialHud.visualTheme || prev.visualTheme || DEFAULT_VISUAL_THEME,
        boardDesign: initialHud.boardDesign || prev.boardDesign || DEFAULT_BOARD_DESIGN,
      }));
    }

    // If opened via shared invite URL (?room=SANTUARIO-XXX), surface the Join panel ready to connect
    const inviteCode = getRoomCodeFromUrl();
    if (inviteCode && !mp.getState().active) {
      setUrlRoomCode(inviteCode);
      setOnlineModalOpen(true);
    }

    return () => {
      unsub();
      unsubMp();
      unsubAuth();
      window.removeEventListener('stephen-chess-hud-sync', onHudSync);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase() || '';
      const isEditing =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        setMobileSheetOpen(false);
        setManualOpen(false);
        setOnlineModalOpen(false);
        setThemeModalOpen(false);
        setHistoryOpen(false);
        return;
      }

      if (!isEditing && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyM') {
        e.preventDefault();
        setMobileSheetOpen(false);
        setOnlineModalOpen(false);
        setThemeModalOpen(false);
        setHistoryOpen(false);
        setManualOpen((prev) => !prev);
      }
    };
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileSheetOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (historyOpen && historyListRef.current) {
      historyListRef.current.scrollTop = historyListRef.current.scrollHeight;
    }
  }, [historyOpen, hudState.moves.length]);

  useEffect(() => {
    if (!hudState.gameOver) {
      setMatchHistoryOpen(false);
    }
  }, [hudState.gameOver]);

  const movePairs = useMemo(() => {
    const pairs: { turnNum: number; white?: HudMoveEntry; black?: HudMoveEntry }[] = [];
    for (let i = 0; i < hudState.moves.length; i++) {
      const mv = hudState.moves[i];
      if (mv.color === 'w') {
        pairs.push({ turnNum: pairs.length + 1, white: mv });
      } else if (pairs.length > 0 && !pairs[pairs.length - 1].black) {
        pairs[pairs.length - 1].black = mv;
      } else {
        pairs.push({ turnNum: pairs.length + 1, black: mv });
      }
    }
    return pairs;
  }, [hudState.moves]);

  const handleLanguageChange = (nextLang: Language) => {
    setCurrentLanguage(nextLang);
  };

  const handleDifficultyChange = (nextDifficulty: AIDifficultyKey) => {
    const win = window as StephenChessWindow;
    win.stephenChess?.setAIDifficulty?.(nextDifficulty);
    setHudState((prev) => ({ ...prev, aiDifficulty: nextDifficulty }));
  };

  const handleVisualThemeChange = (nextTheme: VisualThemeId) => {
    const win = window as StephenChessWindow;
    const applied = win.stephenChess?.setVisualTheme?.(nextTheme) || nextTheme;
    setHudState((prev) => ({ ...prev, visualTheme: applied }));
  };

  const handleBoardDesignChange = (nextBoard: BoardDesignId) => {
    const win = window as StephenChessWindow;
    const applied = win.stephenChess?.setBoardDesign?.(nextBoard) || nextBoard;
    setHudState((prev) => ({ ...prev, boardDesign: applied }));
  };

  const handleClearMatchHistory = () => {
    const cleared = clearMatchHistory();
    setMatchHistory(cleared);
  };

  const handleRestoreUI = () => {
    const win = window as StephenChessWindow;
    if (win.stephenChess?.toggleUI) {
      win.stephenChess.toggleUI(false);
    } else {
      document.body.classList.remove('cinematic-ui-hidden');
      const btnHide = document.getElementById('btn-hide-ui');
      if (btnHide) btnHide.textContent = t.hideUI;
    }
  };

  const handleReplayLastCapture = () => {
    const win = window as StephenChessWindow;
    setHistoryOpen(false);
    win.stephenChess?.replayLastCapture?.();
  };

  const handleCreateOnlineRoom = async (side: PreferredOnlineSide) => {
    const win = window as StephenChessWindow;
    if (win.stephenChess?.createOnlineRoom) {
      await win.stephenChess.createOnlineRoom(side);
    } else {
      await getMultiplayerService().createRoom(side);
    }
  };

  const handleJoinOnlineRoom = async (code: string) => {
    const win = window as StephenChessWindow;
    const res = win.stephenChess?.joinOnlineRoom
      ? await win.stephenChess.joinOnlineRoom(code)
      : await getMultiplayerService().joinRoom(code);
    if (res && res.active && res.roomStatus === 'playing') {
      setOnlineModalOpen(false);
    }
  };

  const handleLeaveOnlineRoom = () => {
    const win = window as StephenChessWindow;
    if (win.stephenChess?.leaveOnlineRoom) {
      win.stephenChess.leaveOnlineRoom();
    } else {
      getMultiplayerService().leaveRoom();
    }
    setUrlRoomCode(null);
  };

  const handleResignOnline = () => {
    const win = window as StephenChessWindow;
    if (win.stephenChess?.resignOnlineMatch) {
      win.stephenChess.resignOnlineMatch();
    } else {
      getMultiplayerService().resign();
    }
  };

  const handleSignInGoogle = async () => {
    setAuthBusy(true);
    setAuthError(null);
    getMultiplayerService().clearError();
    try {
      await signInWithGooglePopup();
    } catch {
      setAuthError(getTranslations(lang).online.authErrorPopup);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      handleLeaveOnlineRoom();
      await signOutFromFirebase();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRematchOnline = () => {
    const win = window as StephenChessWindow;
    if (win.stephenChess?.requestOnlineRematch) {
      win.stephenChess.requestOnlineRematch();
    } else {
      getMultiplayerService().requestRematch();
    }
  };

  const isOnlineActive = onlineSession.active && Boolean(onlineSession.roomCode);
  const perf = hudState.lastMatchPerformance;

  return (
    <>
      <div id="loading-overlay">
        <div className="loader-title">{t.brandTitle}</div>
        <div className="loader-bar-wrap">
          <div className="loader-bar" id="loader-bar"></div>
        </div>
        <div id="loader-text">{initialT.loaderInitial}</div>
      </div>

      <div id="webgl-lost-overlay" role="alert">
        <div className="webgl-lost-card">
          <div className="webgl-lost-title">{t.webglLostTitle}</div>
          <div className="webgl-lost-body">{t.webglLostBody}</div>
        </div>
      </div>

      <div id="canvas-container"></div>

      <button
        type="button"
        className="hud-btn mobile-only-restore-ui"
        id="btn-mobile-show-ui"
        onClick={handleRestoreUI}
        title={t.tooltips.showUI}
      >
        {t.showUIShort}
      </button>

      <div id="hud-top">
        <div className="hud-group" id="hud-left">
          <div className="brand-pill">
            <span className="brand-title">{t.brandTitle}</span>
          </div>
          <div className="status-pill" id="status-pill">
            <span className="turn-dot" id="turn-dot"></span>
            <span id="turn-text">{initialT.turnWhite}</span>
            <span className="mode-badge" id="mode-badge">{initialT.playingAs('w')}</span>
          </div>
        </div>

        <button
          type="button"
          className={`hud-btn mobile-controls-trigger ${mobileSheetOpen ? 'active' : ''}`}
          id="btn-mobile-controls"
          aria-expanded={mobileSheetOpen}
          aria-controls="hud-right"
          onClick={() => setMobileSheetOpen((prev) => !prev)}
        >
          {mobileSheetOpen ? t.closeBtn : t.controlsBtn}
        </button>

        <div
          className={`mobile-sheet-backdrop ${mobileSheetOpen ? 'open' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setMobileSheetOpen(false);
          }}
          aria-hidden="true"
        ></div>

        <div
          className={`hud-group ${mobileSheetOpen ? 'mobile-sheet-open' : ''}`}
          id="hud-right"
        >
          <div
            className="mobile-sheet-handle-wrap"
            onClick={(e) => {
              e.stopPropagation();
              setMobileSheetOpen(false);
            }}
            aria-hidden="true"
          >
            <div className="mobile-sheet-handle"></div>
          </div>

          <div className="mobile-sheet-header">
            <span className="mobile-sheet-title">{t.controlsBtn}</span>
            <button
              type="button"
              className="mobile-sheet-close"
              id="btn-mobile-sheet-close"
              onClick={(e) => {
                e.stopPropagation();
                setMobileSheetOpen(false);
              }}
              aria-label={t.closeBtn}
            >
              {t.closeWithIcon}
            </button>
          </div>

          <div className="mobile-sheet-section-label">{t.online.mobileSectionLabel}</div>

          <button
            type="button"
            className={`hud-btn ${isOnlineActive ? 'active' : ''}`}
            id="btn-online-play"
            title={t.online.hudTooltip}
            onClick={() => {
              setMobileSheetOpen(false);
              setManualOpen(false);
              setThemeModalOpen(false);
              setHistoryOpen(false);
              setOnlineModalOpen(true);
            }}
          >
            {isOnlineActive && onlineSession.roomCode
              ? t.online.hudBtnActive(onlineSession.roomCode)
              : t.online.hudBtn}
          </button>

          {!isOnlineActive && (
            <>
              <div className="mobile-sheet-section-label">{t.mobileDifficultySection}</div>

              <div className="ai-difficulty-control" title={t.tooltips.aiDifficulty}>
                <label htmlFor="select-ai-difficulty" className="ai-difficulty-label">
                  {t.aiDifficultyLabel}
                </label>
                <select
                  id="select-ai-difficulty"
                  className="ai-difficulty-select"
                  value={hudState.aiDifficulty}
                  onChange={(e) => handleDifficultyChange(e.target.value as AIDifficultyKey)}
                  aria-label={t.mobileDifficultySection}
                >
                  {AI_DIFFICULTY_ORDER.map((key) => {
                    const lvl = t.aiLevels[key];
                    return (
                      <option key={key} value={key}>
                        {lvl.name} ({lvl.eloLabel})
                      </option>
                    );
                  })}
                </select>
              </div>
            </>
          )}

          <div className="mobile-sheet-section-label">{t.mobileGameActions}</div>

          <button
            type="button"
            className="hud-btn"
            id="btn-side-toggle"
            title={t.tooltips.sideToggle}
            onClick={() => setMobileSheetOpen(false)}
          >
            {initialT.playAs('b')}
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-ai-move"
            title={t.tooltips.aiMove}
            onClick={() => setMobileSheetOpen(false)}
          >
            {t.aiMove}
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-reset"
            title={t.tooltips.reset}
            onClick={() => setMobileSheetOpen(false)}
          >
            {isOnlineActive
              ? onlineSession.localRematchRequested
                ? t.online.rematchPendingBtn
                : t.online.rematchBtn
              : t.newGame}
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">
            <span>{t.mobileCameraViews}</span>
            <span className="mobile-sheet-section-sub">{t.mobileTapToFlip}</span>
          </div>

          <button
            type="button"
            className="hud-btn active"
            id="btn-cam-player"
            title={t.tooltips.camPlayer}
          >
            {t.camPlayer}
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-cam-top"
            title={t.tooltips.camTop}
          >
            {t.camTop}
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-cam-side"
            title={t.tooltips.camSide}
          >
            {t.camSide}
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-cam-wide"
            title={t.tooltips.camWide}
          >
            {t.camWide}
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">{t.mobileDisplaySection}</div>

          <button
            type="button"
            className={`hud-btn ${themeModalOpen ? 'active' : ''}`}
            id="btn-visual-theme"
            title={t.visualThemes.hudTooltip}
            onClick={() => {
              setMobileSheetOpen(false);
              setManualOpen(false);
              setOnlineModalOpen(false);
              setHistoryOpen(false);
              setThemeModalOpen(true);
            }}
          >
            {t.visualThemes.hudBtn}
          </button>

          <button
            type="button"
            className={`hud-btn ${manualOpen ? 'active' : ''}`}
            id="btn-manual"
            title={t.tooltips.manual}
            onClick={() => {
              setMobileSheetOpen(false);
              setOnlineModalOpen(false);
              setThemeModalOpen(false);
              setHistoryOpen(false);
              setManualOpen(true);
            }}
          >
            {t.manualBtn}
          </button>

          <button
            type="button"
            className="hud-btn"
            id="btn-hide-ui"
            title={t.tooltips.hideUI}
            onClick={() => setMobileSheetOpen(false)}
          >
            {initialT.hideUI}
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">{t.mobileLanguageSection}</div>

          <div className="lang-switcher" id="lang-switcher" role="group" aria-label={t.languageLabel}>
            {LANGUAGES.map((code) => (
              <button
                key={code}
                type="button"
                className={`lang-btn ${lang === code ? 'active' : ''}`}
                aria-pressed={lang === code}
                onClick={() => handleLanguageChange(code)}
                title={getTranslations(code).nativeName}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="mobile-sheet-hint">
            <strong>{t.mobileHintPrefix}</strong>{' '}
            {t.mobileHintItems.join('  •  ')}
          </div>
        </div>
      </div>

      {isOnlineActive &&
        !onlineModalOpen &&
        (onlineSession.roomStatus === 'waiting' ||
          onlineSession.connectionState === 'reconnecting' ||
          onlineSession.connectionState === 'disconnected' ||
          (onlineSession.roomStatus === 'playing' && !onlineSession.opponentConnected) ||
          (onlineSession.opponentRematchRequested && !onlineSession.localRematchRequested)) && (
          <div className="online-live-banner" role="status" aria-live="polite">
            <span className="online-live-code">{onlineSession.roomCode}</span>
            <span className="online-live-msg">
              {onlineSession.connectionState === 'reconnecting'
                ? t.online.statusReconnecting
                : onlineSession.connectionState === 'disconnected'
                  ? t.online.statusConnectionLost
                  : onlineSession.roomStatus === 'waiting'
                    ? t.online.statusWaiting
                    : onlineSession.opponentRematchRequested
                      ? t.online.rematchOpponentAsked
                      : t.online.statusOpponentDisconnected}
            </span>
            <button
              type="button"
              className="online-live-btn"
              onClick={() => setOnlineModalOpen(true)}
            >
              {t.online.hudBtnActive(onlineSession.roomCode || '')}
            </button>
          </div>
        )}

      {historyOpen && (
        <aside
          className="move-history-drawer"
          id="move-history-drawer"
          aria-label={t.historyTitle}
        >
          <div className="move-history-head">
            <div className="move-history-title-group">
              <span className="move-history-title">{t.historyTitle}</span>
              <span className="move-history-count">
                {t.historyMovesCount(hudState.moves.length)}
              </span>
            </div>
            <button
              type="button"
              className="move-history-close"
              onClick={() => setHistoryOpen(false)}
              aria-label={t.historyCloseAria}
            >
              ✕
            </button>
          </div>
          <div className="move-history-list" ref={historyListRef}>
            {movePairs.length === 0 ? (
              <p className="move-history-empty">{t.historyEmpty}</p>
            ) : (
              movePairs.map((pair) => (
                <div key={pair.turnNum} className="move-history-row">
                  <span className="move-history-num">{pair.turnNum}.</span>
                  <span
                    className={`move-history-cell ${
                      pair.white?.capture ? 'capture' : ''
                    } ${pair.white?.isCheck ? 'check' : ''}`}
                  >
                    {pair.white ? formatMoveNotation(pair.white, t.pieceInitials) : '…'}
                  </span>
                  <span
                    className={`move-history-cell ${
                      pair.black?.capture ? 'capture' : ''
                    } ${pair.black?.isCheck ? 'check' : ''}`}
                  >
                    {pair.black ? formatMoveNotation(pair.black, t.pieceInitials) : ''}
                  </span>
                </div>
              ))
            )}
          </div>
        </aside>
      )}

      <div id="hud-bottom">
        <div className="hint-pill" id="controls-hint">
          <strong>{t.desktopHintPrefix}</strong>{' '}
          {t.desktopHintItems.join('  ·  ')}
        </div>

        <div className="hud-bottom-right">
          <div className="captured-pill" id="captured-tray"></div>

          {hudState.canReplayCapture && (
            <button
              type="button"
              className="hud-btn hud-btn-compact"
              id="btn-replay-capture"
              onClick={handleReplayLastCapture}
              disabled={hudState.isReplayingCapture}
              title={t.tooltips.replayCapture}
            >
              <span aria-hidden="true">↺</span>{' '}
              {hudState.isReplayingCapture ? t.replayingCaptureBtn : t.replayCaptureBtn}
            </button>
          )}

          <button
            type="button"
            className={`hud-btn hud-btn-compact ${historyOpen ? 'active' : ''}`}
            id="btn-move-history"
            aria-expanded={historyOpen}
            aria-controls="move-history-drawer"
            onClick={() => setHistoryOpen((prev) => !prev)}
            title={t.tooltips.history}
          >
            {t.historyBtn}
            {hudState.moves.length > 0 && (
              <span className="hud-count-num">({hudState.moves.length})</span>
            )}
          </button>
        </div>
      </div>

      <div id="fatality-impact-vignette" aria-hidden="true" />

      <div id="fatality-callout" role="status" aria-live="assertive" aria-atomic="true">
        <div className="fatality-callout-inner">
          <div className="fatality-callout-kicker" id="fatality-callout-kicker">
            {t.fatality.kickerFinish}
          </div>
          <div className="fatality-callout-title" id="fatality-callout-title">
            {t.fatality.finishHimTitle}
          </div>
          <div className="fatality-callout-slash" aria-hidden="true" />
          <div className="fatality-callout-sub" id="fatality-callout-sub">
            {t.fatality.finishHimSub}
          </div>
        </div>
      </div>

      <div id="checkmate-overlay" role="status" aria-live="polite">
        <div className="checkmate-banner">
          <div className="checkmate-ornament">{t.checkmateOrnament}</div>
          <div className="checkmate-crown" id="checkmate-crown">♔</div>
          <div className="checkmate-title" id="checkmate-title">{initialT.checkmateTitle}</div>
          <div className="checkmate-rule"></div>
          <div className="checkmate-subtitle" id="checkmate-subtitle">
            {initialT.checkmateSubtitle('w', 'b')}
          </div>

          {perf && (
            <div className="match-rating-card" id="match-rating-card">
              <div className="rating-top-row">
                <div className="rating-rank-group">
                  <SanctumRankCrest rankKey={perf.rankKey} />
                  <div className="rating-rank-text">
                    <span className="rating-kicker">{t.rating.sectionTitle}</span>
                    <strong className="rating-rank-title">{t.rating.ranks[perf.rankKey]}</strong>
                  </div>
                </div>
                <div className="rating-elo-box">
                  <span className="rating-elo-value">{perf.performanceElo}</span>
                  <span className="rating-elo-label">{t.rating.eloLabel}</span>
                </div>
              </div>

              <div className="rating-bar-wrap">
                <SanctumRatingBar percent={perf.ratingPercent} />
              </div>

              <div className="rating-metrics-grid">
                <div className="rating-metric">
                  <span className="rating-metric-label">
                    {perf.matchMode === 'online'
                      ? t.online.ratingOpponentLabel
                      : t.rating.vsAiLabel}
                  </span>
                  <span className="rating-metric-val">
                    {perf.matchMode === 'online'
                      ? t.online.ratingOpponentOnlineValue
                      : `${t.aiLevels[perf.difficultyKey].shortName} · ~${perf.aiElo}`}
                  </span>
                </div>
                <div className="rating-metric">
                  <span className="rating-metric-label">{t.rating.movesLabel}</span>
                  <span className="rating-metric-val">{perf.movesCount}</span>
                </div>
                <div className="rating-metric">
                  <span className="rating-metric-label">{t.rating.accuracyLabel}</span>
                  <span className="rating-metric-val">{perf.accuracyPercent}%</span>
                </div>
                <div className="rating-metric">
                  <span className="rating-metric-label">{t.rating.materialLabel}</span>
                  <span className="rating-metric-val">
                    {perf.materialDelta > 0 ? `+${perf.materialDelta}` : perf.materialDelta}
                  </span>
                </div>
              </div>

              <p className="rating-feedback-text">{t.rating.feedbacks[perf.feedbackKey]}</p>

              <div className="match-history-section">
                <div className="match-history-bar">
                  <button
                    type="button"
                    className="match-history-toggle"
                    aria-expanded={matchHistoryOpen}
                    onClick={() => setMatchHistoryOpen((prev) => !prev)}
                  >
                    {matchHistoryOpen
                      ? t.rating.historyToggleHide
                      : t.rating.historyToggleShow(matchHistory.length)}
                  </button>
                  {matchHistoryOpen && matchHistory.length > 0 && (
                    <button
                      type="button"
                      className="match-history-clear"
                      onClick={handleClearMatchHistory}
                    >
                      {t.rating.historyClear}
                    </button>
                  )}
                </div>

                {matchHistoryOpen && (
                  <div className="match-history-list" aria-label={t.rating.historyTitle}>
                    {matchHistory.length === 0 ? (
                      <p className="match-history-empty">{t.rating.historyEmpty}</p>
                    ) : (
                      matchHistory.map((item) => (
                        <div key={item.id} className="match-history-item">
                          <span className={`match-outcome-tag outcome-${item.outcome}`}>
                            {t.rating.outcomes[item.outcome]}
                          </span>
                          <span className="match-history-rank">
                            {t.rating.ranks[item.rankKey]}
                          </span>
                          <span className="match-history-elo">
                            ELO {item.performanceElo}
                          </span>
                          <span className="match-history-ai">
                            {item.matchMode === 'online'
                              ? t.online.ratingOpponentOnlineValue
                              : `${t.aiLevels[item.difficultyKey].shortName} (~${item.aiElo})`}
                          </span>
                          <span className="match-history-date">
                            {formatShortMatchDate(item.timestamp, t.htmlLang)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="checkmate-actions">
            <button type="button" className="checkmate-btn" id="btn-checkmate-replay">
              {t.checkmateReplay}
            </button>
            <button
              type="button"
              className="checkmate-btn"
              id="btn-checkmate-newgame"
              disabled={isOnlineActive && (onlineSession.localRematchRequested || !onlineSession.opponentConnected)}
            >
              {isOnlineActive
                ? onlineSession.localRematchRequested
                  ? t.online.rematchPendingBtn
                  : t.online.rematchBtn
                : t.checkmateNewGame}
            </button>
            {isOnlineActive && (
              <button
                type="button"
                className="checkmate-btn secondary"
                onClick={handleLeaveOnlineRoom}
              >
                {t.online.returnToAiBtn}
              </button>
            )}
            <button type="button" className="checkmate-btn secondary" id="btn-checkmate-dismiss">
              {t.checkmateDismiss}
            </button>
          </div>
        </div>
      </div>

      <OnlineRoomModal
        open={onlineModalOpen}
        lang={lang}
        session={onlineSession}
        authReady={authReady}
        authUser={authUser}
        authBusy={authBusy}
        authError={authError}
        initialRoomCode={urlRoomCode}
        onClose={() => setOnlineModalOpen(false)}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onCreateRoom={handleCreateOnlineRoom}
        onJoinRoom={handleJoinOnlineRoom}
        onLeaveRoom={handleLeaveOnlineRoom}
        onResign={handleResignOnline}
        onRequestRematch={handleRematchOnline}
        onClearError={() => {
          setAuthError(null);
          getMultiplayerService().clearError();
        }}
      />

      <VisualThemeModal
        open={themeModalOpen}
        lang={lang}
        activeTheme={hudState.visualTheme || DEFAULT_VISUAL_THEME}
        activeBoardDesign={hudState.boardDesign || DEFAULT_BOARD_DESIGN}
        onSelectTheme={handleVisualThemeChange}
        onSelectBoardDesign={handleBoardDesignChange}
        onClose={() => setThemeModalOpen(false)}
      />

      <UserManualModal
        open={manualOpen}
        lang={lang}
        onClose={() => setManualOpen(false)}
        onSelectLanguage={handleLanguageChange}
      />
    </>
  );
}


