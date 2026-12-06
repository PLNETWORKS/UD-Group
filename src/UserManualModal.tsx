import { useCallback, useEffect, useRef, useState } from 'react';
import { getTranslations, Language, StrategyCategory } from './i18n';
import { AI_DIFFICULTY_ORDER } from './gameRating';
import {
  CameraPresetSvg,
  GameplayConditionDiagram,
  InteractiveStrategyBoard,
  KeyboardControlsDeck,
  MouseControlsDeck,
  PieceMovementBoard,
  SpecialRuleBoard,
  TouchGestureSvg,
  TrainingMatchStudio,
} from './ManualDiagrams';

type ManualTab = 'gameplay' | 'controls' | 'pieces' | 'stephenTips' | 'tips';
type AnchorTab = 'gameplay' | 'controls' | 'pieces' | 'stephenTips';
type StrategyFilter = 'all' | StrategyCategory['id'];

interface UserManualModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  onSelectLanguage: (lang: Language) => void;
}

export function UserManualModal({
  open,
  lang,
  onClose,
  onSelectLanguage,
}: UserManualModalProps) {
  const [activeTab, setActiveTab] = useState<ManualTab>('gameplay');
  const [strategyFilter, setStrategyFilter] = useState<StrategyFilter>('all');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const t = getTranslations(lang);
  const m = t.manual;
  const st = m.stephenTips;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setShowBackToTop(false);
      return;
    }
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
    setShowBackToTop(false);
  }, [activeTab, open]);

  const handleBodyScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    setShowBackToTop(el.scrollTop > 180);
  }, []);

  const scrollToTop = useCallback(() => {
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const container = bodyRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`#${sectionId}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  if (!open) return null;

  const visibleCategories =
    strategyFilter === 'all'
      ? st.categories
      : st.categories.filter((cat) => cat.id === strategyFilter);

  const tabAnchors =
    activeTab !== 'tips' ? m.anchors[activeTab as AnchorTab] : [];

  return (
    <div
      className="manual-backdrop"
      id="manual-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-modal-title"
      onClick={onClose}
    >
      <div className="manual-dialog" onClick={(e) => e.stopPropagation()}>
        <header className="manual-header">
          <div className="manual-header-text">
            <h2 id="manual-modal-title" className="manual-title">
              {m.title}
            </h2>
            <p className="manual-subtitle">{m.subtitle}</p>
          </div>
          <div className="manual-header-actions">
            <div className="lang-switcher compact" role="group" aria-label={t.languageLabel}>
              {(['es', 'ca', 'en'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`lang-btn ${lang === code ? 'active' : ''}`}
                  aria-pressed={lang === code}
                  onClick={() => onSelectLanguage(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="manual-close-btn"
              onClick={onClose}
              aria-label={m.closeAria}
            >
              {t.closeWithIcon}
            </button>
          </div>
        </header>

        <nav className="manual-tabs" role="tablist" aria-label={m.title}>
          {(
            [
              ['gameplay', m.tabs.gameplay],
              ['controls', m.tabs.controls],
              ['pieces', m.tabs.pieces],
              ['stephenTips', m.tabs.stephenTips],
              ['tips', m.tabs.tips],
            ] as [ManualTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={`manual-tab ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div
          ref={bodyRef}
          className="manual-body"
          role="tabpanel"
          onScroll={handleBodyScroll}
        >
          {tabAnchors.length > 0 && (
            <div className="manual-anchor-bar" aria-label={m.jumpToLabel}>
              <span className="manual-anchor-label">{m.jumpToLabel}</span>
              <div className="manual-anchor-links">
                {tabAnchors.map((anc) => (
                  <button
                    key={anc.id}
                    type="button"
                    className="manual-anchor-btn"
                    onClick={() => scrollToSection(anc.id)}
                  >
                    {anc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'gameplay' && (
            <div className="manual-section-stack">
              <section className="manual-block">
                <h3 className="manual-h3">{m.gameplay.introTitle}</h3>
                <p className="manual-p">{m.gameplay.introBody}</p>
              </section>

              <div id="manual-sec-steps" className="manual-grid-2 manual-anchor-target">
                <section className="manual-block manual-card">
                  <h3 className="manual-h3">{m.gameplay.stepsTitle}</h3>
                  <ol className="manual-ol">
                    {m.gameplay.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </section>

                <section className="manual-block manual-card">
                  <h3 className="manual-h3">{m.gameplay.indicatorsTitle}</h3>
                  <div className="manual-indicators">
                    {m.gameplay.indicators.map((ind, i) => (
                      <div key={i} className="manual-indicator-row">
                        <span className={`manual-swatch ${ind.colorClass}`} aria-hidden="true" />
                        <div>
                          <strong className="manual-strong">{ind.label}</strong>
                          <span className="manual-sep" aria-hidden="true"> — </span>
                          <span className="manual-muted">{ind.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <section id="manual-sec-conditions" className="manual-block manual-anchor-target">
                <div className="manual-category-head">
                  <h3 className="manual-h3">{m.gameplay.conditionsTitle}</h3>
                  <p className="manual-p-sm">{m.gameplay.conditionsSubtitle}</p>
                </div>
                <div className="manual-conditions-grid">
                  {m.gameplay.conditions.map((cond) => (
                    <article key={cond.id} className="manual-condition-card">
                      <div className="manual-condition-head">
                        <h4 className="manual-h4">{cond.title}</h4>
                        <span className="manual-condition-status">{cond.statusTag}</span>
                      </div>
                      <GameplayConditionDiagram
                        conditionId={cond.id}
                        title={cond.title}
                        drawKinds={m.gameplay.drawKinds}
                      />
                      <p className="manual-p-sm">{cond.desc}</p>
                    </article>
                  ))}
                </div>
              </section>

              <section id="manual-sec-ai-levels" className="manual-block manual-anchor-target">
                <div className="manual-category-head">
                  <h3 className="manual-h3">{m.gameplay.aiDifficultyTitle}</h3>
                  <p className="manual-p-sm">{m.gameplay.aiDifficultyBody}</p>
                </div>
                <div className="manual-ai-levels-grid">
                  {AI_DIFFICULTY_ORDER.map((key, idx) => {
                    const lvl = t.aiLevels[key];
                    return (
                      <article key={key} className="manual-ai-level-card">
                        <div className="manual-ai-level-head">
                          <span className="manual-ai-level-idx">0{idx + 1}</span>
                          <h4 className="manual-h4">{lvl.name}</h4>
                          <span className="manual-ai-level-elo">{lvl.eloLabel}</span>
                        </div>
                        <p className="manual-p-sm">{lvl.desc}</p>
                      </article>
                    );
                  })}
                </div>

                <div className="manual-card manual-rating-doc">
                  <h4 className="manual-h4">{m.gameplay.ratingGuideTitle}</h4>
                  <p className="manual-p-sm">{m.gameplay.ratingGuideBody}</p>
                  <ul className="manual-ul">
                    {m.gameplay.ratingGuideFactors.map((factor, i) => (
                      <li key={i}>{factor}</li>
                    ))}
                  </ul>
                </div>
              </section>

              <section id="manual-sec-multiplayer" className="manual-block manual-anchor-target">
                <div className="manual-category-head">
                  <h3 className="manual-h3">{m.gameplay.multiplayerGuideTitle}</h3>
                  <p className="manual-p-sm">{m.gameplay.multiplayerGuideBody}</p>
                </div>
                <div className="manual-card manual-rating-doc">
                  <ol className="manual-ol">
                    {m.gameplay.multiplayerGuideSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              </section>

              <section id="manual-sec-themes" className="manual-block manual-anchor-target">
                <div className="manual-category-head">
                  <h3 className="manual-h3">{m.gameplay.themesGuideTitle}</h3>
                  <p className="manual-p-sm">{m.gameplay.themesGuideBody}</p>
                </div>
                <div className="manual-card manual-rating-doc">
                  <ul className="manual-ul">
                    {m.gameplay.themesGuidePoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              </section>

              <section id="manual-sec-modes" className="manual-block manual-anchor-target">
                <h3 className="manual-h3">{m.gameplay.modesTitle}</h3>
                <div className="manual-grid-3">
                  {m.gameplay.modes.map((item, i) => (
                    <div key={i} className="manual-card">
                      <h4 className="manual-h4">{item.title}</h4>
                      <p className="manual-p-sm">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'controls' && (
            <div className="manual-section-stack">
              <div id="manual-sec-mouse" className="manual-controls-split manual-anchor-target">
                <section className="manual-block">
                  <h3 className="manual-h3">{m.controls.mouseTitle}</h3>
                  <MouseControlsDeck
                    rows={m.controls.mouseRows}
                    partLabels={m.controls.mousePartLabels}
                    hint={m.controls.mouseHint}
                  />
                </section>

                <section className="manual-block">
                  <h3 className="manual-h3">{m.controls.keyboardTitle}</h3>
                  <KeyboardControlsDeck
                    rows={m.controls.keyboardRows}
                    groups={m.controls.keyboardGroups}
                  />
                </section>
              </div>

              <section id="manual-sec-touch" className="manual-block manual-anchor-target">
                <h3 className="manual-h3">{m.controls.touchTitle}</h3>
                <div className="manual-touch-grid">
                  {m.controls.touchRows.map((row) => (
                    <div key={row.id} className="manual-touch-card">
                      <TouchGestureSvg gestureId={row.id} />
                      <div className="manual-touch-text">
                        <div className="manual-key">{row.input}</div>
                        <div className="manual-p-sm">{row.action}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section id="manual-sec-presets" className="manual-block manual-anchor-target">
                <h3 className="manual-h3">{m.controls.presetsTitle}</h3>
                <p className="manual-note">{m.controls.presetsNote}</p>
                <div className="manual-presets-grid">
                  {m.controls.presets.map((p) => (
                    <article key={p.id} className="manual-preset-card">
                      <CameraPresetSvg presetId={p.id} label={p.name} />
                      <div className="manual-preset-body">
                        <h4 className="manual-h4">{p.name}</h4>
                        <p className="manual-p-sm">{p.desc}</p>
                        <div className="manual-preset-flip">{p.flipLabel}</div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'pieces' && (
            <div className="manual-section-stack">
              <div className="manual-intro-bar">
                <p className="manual-p">{m.pieces.intro}</p>
                <div className="diagram-legend-strip">
                  <span className="diagram-legend-item">
                    <span className="legend-dot gold" aria-hidden="true" />
                    {m.pieces.legendMove}
                  </span>
                  <span className="diagram-legend-sep" aria-hidden="true">·</span>
                  <span className="diagram-legend-item">
                    <span className="legend-dot crimson" aria-hidden="true" />
                    {m.pieces.legendCapture}
                  </span>
                  <span className="diagram-legend-sep" aria-hidden="true">·</span>
                  <span className="diagram-legend-item">
                    <span className="legend-dot dashed-gold" aria-hidden="true" />
                    {m.pieces.legendSpecial}
                  </span>
                </div>
              </div>

              <div id="manual-sec-pieces-list" className="manual-pieces-grid manual-anchor-target">
                {m.pieces.items.map((piece) => (
                  <article key={piece.id} className="manual-piece-card">
                    <div className="manual-piece-head">
                      <span className="manual-piece-symbol" aria-hidden="true">
                        {piece.symbol}
                      </span>
                      <div className="manual-piece-title-wrap">
                        <h4 className="manual-h4">{piece.name}</h4>
                        <span className="manual-piece-val">
                          {m.pieces.valueHeader}: {piece.value}
                        </span>
                      </div>
                    </div>

                    <PieceMovementBoard pieceId={piece.id} label={piece.name} />

                    <p className="manual-p-sm">{piece.movement}</p>
                    <p className="manual-piece-special">{piece.special}</p>
                  </article>
                ))}
              </div>

              <section id="manual-sec-special" className="manual-block manual-anchor-target">
                <div className="manual-category-head">
                  <h3 className="manual-h3">{m.pieces.specialRulesTitle}</h3>
                  <p className="manual-p-sm">{m.pieces.specialRulesSubtitle}</p>
                </div>
                <div className="manual-grid-3">
                  {m.pieces.specialRules.map((rule) => (
                    <article key={rule.id} className="manual-special-card">
                      <h4 className="manual-h4">{rule.title}</h4>
                      <SpecialRuleBoard
                        ruleId={rule.id}
                        title={rule.title}
                        beforeLabel={rule.beforeLabel}
                        afterLabel={rule.afterLabel}
                      />
                      <p className="manual-p-sm">{rule.desc}</p>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'stephenTips' && (
            <div className="manual-section-stack">
              <section className="manual-block">
                <h3 className="manual-h3">{st.introTitle}</h3>
                <p className="manual-p">{st.introBody}</p>
                <div className="diagram-legend-strip">
                  <span className="diagram-legend-item">
                    <span className="legend-dot gold" aria-hidden="true" />
                    {st.legendMove}
                  </span>
                  <span className="diagram-legend-sep" aria-hidden="true">·</span>
                  <span className="diagram-legend-item">
                    <span className="legend-dot crimson" aria-hidden="true" />
                    {st.legendAttack}
                  </span>
                  <span className="diagram-legend-sep" aria-hidden="true">·</span>
                  <span className="diagram-legend-item">
                    <span className="legend-dot dashed-gold" aria-hidden="true" />
                    {st.legendCritical}
                  </span>
                </div>
              </section>

              <section id="manual-sec-golden" className="manual-block manual-anchor-target">
                <h4 className="manual-sub-heading">{st.goldenRulesTitle}</h4>
                <div className="manual-grid-3">
                  {st.goldenRules.map((rule, i) => (
                    <div key={i} className="manual-golden-card">
                      <h5 className="manual-h4">{rule.title}</h5>
                      <p className="manual-p-sm">{rule.desc}</p>
                    </div>
                  ))}
                </div>
              </section>

              <TrainingMatchStudio
                sectionId="manual-sec-training"
                data={st.trainingMatch}
                stepLabel={st.stepLabel}
              />

              <div
                id="manual-sec-strategies"
                className="manual-filter-bar manual-anchor-target"
                role="group"
                aria-label={st.introTitle}
              >
                <button
                  type="button"
                  className={`manual-filter-btn ${strategyFilter === 'all' ? 'active' : ''}`}
                  aria-pressed={strategyFilter === 'all'}
                  onClick={() => setStrategyFilter('all')}
                >
                  {st.filterAll}
                </button>
                {st.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`manual-filter-btn ${strategyFilter === cat.id ? 'active' : ''}`}
                    aria-pressed={strategyFilter === cat.id}
                    onClick={() => setStrategyFilter(cat.id)}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>

              {visibleCategories.map((cat) => (
                <section key={cat.id} className="manual-block">
                  <div className="manual-category-head">
                    <h3 className="manual-h3">{cat.title}</h3>
                    <p className="manual-p-sm">{cat.subtitle}</p>
                  </div>
                  <div className="manual-strategy-grid">
                    {cat.plays.map((play) => (
                      <article key={play.id} className="manual-strategy-card">
                        <div className="manual-strategy-head">
                          <h4 className="manual-h4">{play.name}</h4>
                          <div className="manual-strategy-meta">
                            <span>{play.level}</span>
                            <span aria-hidden="true">·</span>
                            <span>{play.side}</span>
                          </div>
                        </div>

                        <InteractiveStrategyBoard
                          playId={play.id}
                          playName={play.name}
                          stepCaptions={play.stepCaptions}
                          stepLabel={st.stepLabel}
                          prevStepAria={st.prevStepAria}
                          nextStepAria={st.nextStepAria}
                        />

                        <div className="manual-notation-row">
                          <span className="manual-notation-label">{st.notationLabel}:</span>
                          <code className="manual-notation">{play.notation}</code>
                        </div>

                        <p className="manual-p-sm">
                          <strong className="manual-strong">{st.goalLabel}:</strong> {play.goal}
                        </p>

                        <p className="manual-stephen-note">
                          <strong className="manual-stephen-label">{st.tipLabel}:</strong>{' '}
                          {play.stephenNote}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {activeTab === 'tips' && (
            <div className="manual-section-stack">
              <section className="manual-block">
                <h3 className="manual-h3">{m.tips.performanceTitle}</h3>
                <ul className="manual-ul">
                  {m.tips.performanceItems.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="manual-block">
                <h3 className="manual-h3">{m.tips.cinematicTitle}</h3>
                <p className="manual-p">{m.tips.cinematicBody}</p>
              </section>

              <section className="manual-block">
                <h3 className="manual-h3">{m.tips.strategyTitle}</h3>
                <ul className="manual-ul">
                  {m.tips.strategyItems.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>

        <button
          type="button"
          className={`manual-back-to-top ${showBackToTop ? 'visible' : ''}`}
          onClick={scrollToTop}
          aria-label={m.backToTop}
          tabIndex={showBackToTop ? 0 : -1}
        >
          <span aria-hidden="true">↑</span> {m.backToTop}
        </button>
      </div>
    </div>
  );
}

