import { useEffect, useRef, useState } from 'react';
import { getTranslations, Language } from './i18n';
import {
  buildRoomInviteUrl,
  OnlineSessionState,
  PreferredOnlineSide,
} from './multiplayerService';

export interface OnlineAuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
}

interface OnlineRoomModalProps {
  open: boolean;
  lang: Language;
  session: OnlineSessionState;
  authReady: boolean;
  authUser: OnlineAuthUser | null;
  authBusy: boolean;
  authError: string | null;
  initialRoomCode?: string | null;
  onClose: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCreateRoom: (side: PreferredOnlineSide) => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  onLeaveRoom: () => void;
  onResign: () => void;
  onRequestRematch: () => void;
  onClearError: () => void;
}

export function OnlineRoomModal({
  open,
  lang,
  session,
  authReady,
  authUser,
  authBusy,
  authError,
  initialRoomCode,
  onClose,
  onSignInGoogle,
  onSignOut,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onResign,
  onRequestRematch,
  onClearError,
}: OnlineRoomModalProps) {
  const t = getTranslations(lang);
  const o = t.online;
  const [preferredSide, setPreferredSide] = useState<PreferredOnlineSide>('auto');
  const [joinInput, setJoinInput] = useState<string>(initialRoomCode || '');
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [confirmingResign, setConfirmingResign] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (initialRoomCode && !joinInput) {
      setJoinInput(initialRoomCode);
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (!open) {
      setConfirmingResign(false);
      setCopiedNotice(null);
    }
  }, [open]);

  useEffect(() => {
    if (session.roomStatus !== 'playing') {
      setConfirmingResign(false);
    }
  }, [session.roomStatus]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  if (!open) return null;

  const triggerCopiedNotice = (label: string) => {
    setCopiedNotice(label);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedNotice(null);
      copyTimerRef.current = null;
    }, 2200);
  };

  const handleCopy = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        triggerCopiedNotice(o.copiedFeedback);
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      triggerCopiedNotice(o.copiedFeedback);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();
    await onJoinRoom(joinInput);
  };

  const handleCreateClick = async () => {
    onClearError();
    await onCreateRoom(preferredSide);
  };

  const errorMessage = authError
    ? authError
    : session.lastError
      ? o.errors[session.lastError] || o.errors.UNKNOWN
      : null;

  const statusMessage = (() => {
    if (session.connectionState === 'reconnecting') return o.statusReconnecting;
    if (session.connectionState === 'disconnected' && session.active) return o.statusConnectionLost;
    if (session.roomStatus === 'waiting') return o.statusWaiting;
    if (session.roomStatus === 'finished') return o.statusFinished;
    if (session.roomStatus === 'playing' && !session.opponentConnected) {
      return o.statusOpponentDisconnected;
    }
    return o.statusConnectedBoth;
  })();

  const localSideLabel = session.localColor === 'b' ? o.sideBlack : o.sideWhite;

  return (
    <div
      className="online-modal-backdrop"
      id="online-room-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="online-modal-title"
      onClick={onClose}
    >
      <div className="online-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <header className="online-modal-header">
          <div className="online-modal-heading">
            <h2 id="online-modal-title" className="online-modal-title">
              {o.modalTitle}
            </h2>
            <p className="online-modal-subtitle">{o.modalSubtitle}</p>
          </div>
          <button
            type="button"
            className="manual-close-btn"
            onClick={onClose}
            aria-label={o.closeAria}
          >
            {t.closeWithIcon}
          </button>
        </header>

        <div className="online-modal-body">
          {errorMessage && (
            <div className="online-error-banner" role="alert">
              <span>{errorMessage}</span>
            </div>
          )}

          {!authReady ? (
            <div className="online-auth-gate">
              <p className="manual-p-sm">{o.authChecking}</p>
            </div>
          ) : !authUser ? (
            <div className="online-auth-gate">
              <h3 className="manual-h3">{o.authTitle}</h3>
              <p className="manual-p-sm">{o.authDesc}</p>
              <button
                type="button"
                className="hud-btn primary online-google-btn"
                id="btn-online-google-signin"
                disabled={authBusy}
                onClick={() => void onSignInGoogle()}
              >
                {authBusy ? o.authSigningInBtn : o.authGoogleBtn}
              </button>
            </div>
          ) : (
            <>
              <div className="online-auth-strip">
                <div className="online-auth-identity">
                  <span className="online-field-label">{o.authSignedInLabel}</span>
                  <strong className="online-auth-name">
                    {authUser.displayName || authUser.email || 'Jugador'}
                  </strong>
                </div>
                <button
                  type="button"
                  className="hud-btn online-signout-btn"
                  disabled={authBusy}
                  onClick={() => void onSignOut()}
                >
                  {o.authSignOutBtn}
                </button>
              </div>

              {session.active && session.roomCode ? (
                <div className="online-active-panel">
                  <div className="online-room-summary">
                    <div className="online-code-block">
                      <span className="online-field-label">{o.roomCodeLabel}</span>
                      <strong className="online-code-value" id="online-active-code">
                        {session.roomCode}
                      </strong>
                    </div>
                    <div className="online-side-block">
                      <span className="online-field-label">{o.yourSideLabel}</span>
                      <span className="online-side-value">
                        {session.localColor === 'b' ? '♚' : '♔'} {localSideLabel}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`online-status-box ${
                      session.roomStatus === 'waiting'
                        ? 'waiting'
                        : !session.opponentConnected && session.roomStatus === 'playing'
                          ? 'warning'
                          : 'ready'
                    }`}
                  >
                    <span>{statusMessage}</span>
                  </div>

                  <div className="online-copy-row">
                    <button
                      type="button"
                      className="hud-btn primary online-action-btn"
                      onClick={() => handleCopy(session.roomCode || '')}
                    >
                      {o.copyCodeBtn}
                    </button>
                    <button
                      type="button"
                      className="hud-btn online-action-btn"
                      onClick={() => handleCopy(buildRoomInviteUrl(session.roomCode || ''))}
                    >
                      {o.copyLinkBtn}
                    </button>
                  </div>

                  {copiedNotice && (
                    <p className="online-copied-text" role="status">
                      {copiedNotice}
                    </p>
                  )}

                  {session.roomStatus === 'finished' && (
                    <div className="online-rematch-box">
                      {session.opponentRematchRequested && !session.localRematchRequested && (
                        <p className="online-rematch-note">{o.rematchOpponentAsked}</p>
                      )}
                      <button
                        type="button"
                        className="hud-btn primary online-full-btn"
                        disabled={session.localRematchRequested || !session.opponentConnected}
                        onClick={onRequestRematch}
                      >
                        {session.localRematchRequested ? o.rematchPendingBtn : o.rematchBtn}
                      </button>
                    </div>
                  )}

                  {session.roomStatus === 'playing' && (
                    <div className="online-resign-zone">
                      {!confirmingResign ? (
                        <button
                          type="button"
                          className="hud-btn online-danger-btn"
                          onClick={() => setConfirmingResign(true)}
                        >
                          {o.resignBtn}
                        </button>
                      ) : (
                        <div className="online-resign-confirm">
                          <span className="online-resign-prompt">{o.resignConfirmPrompt}</span>
                          <div className="online-resign-actions">
                            <button
                              type="button"
                              className="hud-btn online-danger-btn"
                              onClick={() => {
                                setConfirmingResign(false);
                                onResign();
                                onClose();
                              }}
                            >
                              {o.resignConfirmYes}
                            </button>
                            <button
                              type="button"
                              className="hud-btn"
                              onClick={() => setConfirmingResign(false)}
                            >
                              {o.resignConfirmCancel}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="online-footer-actions">
                    <button
                      type="button"
                      className="hud-btn primary online-action-btn"
                      onClick={onClose}
                    >
                      {o.enterBoardBtn}
                    </button>
                    <button
                      type="button"
                      className="hud-btn online-action-btn"
                      onClick={() => {
                        onLeaveRoom();
                        onClose();
                      }}
                    >
                      {o.returnToAiBtn}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="online-actions-grid">
                  <section className="online-card">
                    <h3 className="manual-h3">{o.createTabTitle}</h3>
                    <p className="manual-p-sm">{o.createDesc}</p>

                    <div className="online-side-picker">
                      <span className="online-field-label">{o.sidePickLabel}</span>
                      <div
                        className="online-side-options"
                        role="group"
                        aria-label={o.sidePickLabel}
                      >
                        {(
                          [
                            ['w', `♔ ${o.sideWhite}`],
                            ['b', `♚ ${o.sideBlack}`],
                            ['auto', o.sideAuto],
                          ] as [PreferredOnlineSide, string][]
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            className={`online-side-btn ${preferredSide === val ? 'active' : ''}`}
                            aria-pressed={preferredSide === val}
                            onClick={() => setPreferredSide(val)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="hud-btn primary online-full-btn"
                      id="btn-online-create-room"
                      disabled={session.busy}
                      onClick={handleCreateClick}
                    >
                      {session.busy ? o.creatingBtn : o.createBtn}
                    </button>
                  </section>

                  <section className="online-card">
                    <h3 className="manual-h3">{o.joinTabTitle}</h3>
                    <p className="manual-p-sm">{o.joinDesc}</p>

                    <form className="online-join-form" onSubmit={handleJoinSubmit}>
                      <label htmlFor="online-room-code-input" className="online-field-label">
                        {o.codeInputLabel}
                      </label>
                      <input
                        id="online-room-code-input"
                        type="text"
                        className="online-code-input"
                        value={joinInput}
                        onChange={(e) => {
                          if (session.lastError) onClearError();
                          setJoinInput(e.target.value.toUpperCase());
                        }}
                        placeholder={o.codeInputPlaceholder}
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={18}
                      />
                      <button
                        type="submit"
                        className="hud-btn primary online-full-btn"
                        id="btn-online-join-room"
                        disabled={session.busy || !joinInput.trim()}
                      >
                        {session.busy ? o.joiningBtn : o.joinBtn}
                      </button>
                    </form>
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
