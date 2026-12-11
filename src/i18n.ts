export type Language = 'es' | 'ca' | 'en';

export type PieceId = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
export type SpecialRuleId = 'castling' | 'en_passant' | 'promotion';
export type GameConditionId = 'check' | 'checkmate' | 'stalemate' | 'draw';
export type CameraPresetId = 'player' | 'top' | 'side' | 'wide';
export type StrategyPlayId =
  | 'italian'
  | 'ruy_lopez'
  | 'queens_gambit'
  | 'sicilian'
  | 'fork'
  | 'pin'
  | 'discovered'
  | 'skewer'
  | 'scholars_mate'
  | 'back_rank'
  | 'ladder_mate'
  | 'fools_mate';

import type {
  AIDifficultyKey,
  FeedbackPhraseKey,
  PerformanceRankKey,
} from './gameRating';
import type { CustomBoardDesignId, VisualThemeId } from './visualThemes';

export interface PieceGuideItem {
  id: PieceId;
  symbol: string;
  name: string;
  value: string;
  movement: string;
  special: string;
}

export interface SpecialRuleItem {
  id: SpecialRuleId;
  title: string;
  desc: string;
  beforeLabel: string;
  afterLabel: string;
}

export interface GameConditionItem {
  id: GameConditionId;
  title: string;
  statusTag: string;
  desc: string;
  callout: string;
}

export interface ControlRow {
  id: string;
  input: string;
  action: string;
}

export interface StrategyPlay {
  id: StrategyPlayId;
  name: string;
  notation: string;
  level: string;
  side: string;
  goal: string;
  stephenNote: string;
  stepCaptions: string[];
}

export interface StrategyCategory {
  id: 'openings' | 'tactics' | 'checkmates';
  title: string;
  subtitle: string;
  plays: StrategyPlay[];
}

export interface TrainingMatchStep {
  moveLabel: string;
  phase: string;
  title: string;
  commentary: string;
  lesson: string;
}

export interface TrainingMatchData {
  title: string;
  subtitle: string;
  playersMeta: string;
  prevLabel: string;
  nextLabel: string;
  resetLabel: string;
  movesHeading: string;
  lessonLabel: string;
  keyLearningTitle: string;
  keyLearningBody: string;
  boardAriaPrefix: string;
  steps: TrainingMatchStep[];
}

export interface TranslationBundle {
  code: Language;
  nativeName: string;
  shortLabel: string;
  htmlLang: string;
  pageTitle: string;
  pageDescription: string;
  brandTitle: string;
  loaderInitial: string;
  loaderCathedral: string;
  loaderPiece: (pieceKey: string) => string;
  pieceNames: Record<string, string>;
  pieceInitials: Record<'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn', string>;
  sideWhite: string;
  sideBlack: string;
  turnWhite: string;
  turnBlack: string;
  checkSuffix: string;
  aiSuffix: string;
  checkmateTurn: (winnerColor: 'w' | 'b') => string;
  stalemateTurn: string;
  playingAs: (color: 'w' | 'b') => string;
  playAs: (color: 'w' | 'b') => string;
  aiMove: string;
  newGame: string;
  camPlayer: string;
  camTop: string;
  camSide: string;
  camWide: string;
  hideUI: string;
  showUI: string;
  showUIShort: string;
  manualBtn: string;
  historyBtn: string;
  historyTitle: string;
  historyEmpty: string;
  historyMovesCount: (count: number) => string;
  historyCloseAria: string;
  replayCaptureBtn: string;
  replayingCaptureBtn: string;
  controlsBtn: string;
  closeBtn: string;
  closeWithIcon: string;
  mobileGameActions: string;
  mobileCameraViews: string;
  mobileTapToFlip: string;
  mobileDisplaySection: string;
  mobileLanguageSection: string;
  languageLabel: string;
  tooltips: {
    sideToggle: string;
    aiMove: string;
    reset: string;
    camPlayer: string;
    camTop: string;
    camSide: string;
    camWide: string;
    hideUI: string;
    showUI: string;
    manual: string;
    history: string;
    replayCapture: string;
    aiDifficulty: string;
  };
  desktopHintPrefix: string;
  desktopHintItems: string[];
  mobileHintPrefix: string;
  mobileHintItems: string[];
  capturedSummary: (whiteCount: number, blackCount: number) => string;
  aiThinkingSuffix: string;
  drawTurn: string;
  aiDifficultyLabel: string;
  mobileDifficultySection: string;
  aiLevels: Record<
    AIDifficultyKey,
    {
      name: string;
      shortName: string;
      eloLabel: string;
      desc: string;
    }
  >;
  checkmateOrnament: string;
  checkmateTitle: string;
  checkmateSubtitle: (winnerColor: 'w' | 'b', defeatedColor: 'w' | 'b') => string;
  stalemateTitle: string;
  stalemateSubtitle: string;
  drawTitle: string;
  drawSubtitle: string;
  checkmateReplay: string;
  checkmateNewGame: string;
  checkmateDismiss: string;
  fatality: {
    kickerFinish: string;
    finishHimTitle: string;
    finishHimSub: string;
    kickerFatality: string;
    fatalityTitle: string;
    fatalitySub: string;
  };
  resignationTitle: string;
  resignationSubtitle: (winnerColor: 'w' | 'b', defeatedColor: 'w' | 'b') => string;
  abandonmentTitle: string;
  abandonmentSubtitle: (winnerColor: 'w' | 'b', defeatedColor: 'w' | 'b') => string;
  online: {
    hudBtn: string;
    hudBtnActive: (code: string) => string;
    hudTooltip: string;
    mobileSectionLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    closeAria: string;
    createTabTitle: string;
    createDesc: string;
    sidePickLabel: string;
    sideWhite: string;
    sideBlack: string;
    sideAuto: string;
    createBtn: string;
    creatingBtn: string;
    joinTabTitle: string;
    joinDesc: string;
    codeInputLabel: string;
    codeInputPlaceholder: string;
    joinBtn: string;
    joiningBtn: string;
    activeRoomTitle: string;
    roomCodeLabel: string;
    yourSideLabel: string;
    copyCodeBtn: string;
    copyLinkBtn: string;
    copiedFeedback: string;
    enterBoardBtn: string;
    returnToAiBtn: string;
    resignBtn: string;
    resignConfirmPrompt: string;
    resignConfirmYes: string;
    resignConfirmCancel: string;
    rematchBtn: string;
    rematchPendingBtn: string;
    rematchOpponentAsked: string;
    statusWaiting: string;
    statusWaitingTurn: string;
    statusConnectedBoth: string;
    statusYourTurn: string;
    statusOpponentTurn: string;
    statusOpponentDisconnected: string;
    statusReconnecting: string;
    statusConnectionLost: string;
    statusFinished: string;
    modeBadgeOnline: (code: string, side: 'w' | 'b') => string;
    ratingOpponentLabel: string;
    ratingOpponentOnlineValue: string;
    authChecking: string;
    authTitle: string;
    authDesc: string;
    authGoogleBtn: string;
    authSigningInBtn: string;
    authSignedInLabel: string;
    authSignOutBtn: string;
    authErrorPopup: string;
    errors: {
      ROOM_NOT_FOUND: string;
      ROOM_FULL: string;
      INVALID_CODE: string;
      NOT_YOUR_TURN: string;
      WAITING_OPPONENT: string;
      ILLEGAL_MOVE: string;
      GAME_ALREADY_OVER: string;
      CONNECTION_LOST: string;
      SERVER_BUSY: string;
      FIREBASE_NOT_CONFIGURED: string;
      AUTH_REQUIRED: string;
      UNKNOWN: string;
    };
  };
  rating: {
    sectionTitle: string;
    eloLabel: string;
    vsAiLabel: string;
    movesLabel: string;
    accuracyLabel: string;
    materialLabel: string;
    ranks: Record<PerformanceRankKey, string>;
    feedbacks: Record<FeedbackPhraseKey, string>;
    historyTitle: string;
    historyToggleShow: (count: number) => string;
    historyToggleHide: string;
    historyEmpty: string;
    historyClear: string;
    outcomes: {
      win: string;
      draw: string;
      stalemate: string;
      loss: string;
    };
  };
  visualThemes: {
    hudBtn: string;
    hudTooltip: string;
    mobileSectionLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    closeAria: string;
    activeLabel: string;
    applyLabel: string;
    preserveMatchNote: string;
    whiteArmyLabel: string;
    blackArmyLabel: string;
    boardCraftLabel: string;
    tabSetsLabel: string;
    tabBoardsLabel: string;
    newBadgeLabel: string;
    boardSyncTitle: string;
    boardSyncDesc: string;
    boardSyncActiveLabel: string;
    boardSyncApplyLabel: string;
    boardTilesLabel: string;
    boardFrameLabel: string;
    boardActiveNotePrefix: string;
    items: Record<
      VisualThemeId,
      {
        name: string;
        shortName: string;
        tagline: string;
        whiteCraft: string;
        blackCraft: string;
        boardCraft: string;
      }
    >;
    boardItems: Record<
      CustomBoardDesignId,
      {
        name: string;
        tagline: string;
        tilesCraft: string;
        frameCraft: string;
      }
    >;
  };
  webglLostTitle: string;
  webglLostBody: string;
  manual: {
    title: string;
    subtitle: string;
    closeAria: string;
    backToTop: string;
    jumpToLabel: string;
    anchors: {
      gameplay: { id: string; label: string }[];
      controls: { id: string; label: string }[];
      pieces: { id: string; label: string }[];
      stephenTips: { id: string; label: string }[];
    };
    tabs: {
      gameplay: string;
      controls: string;
      pieces: string;
      stephenTips: string;
      tips: string;
    };
    gameplay: {
      introTitle: string;
      introBody: string;
      stepsTitle: string;
      steps: string[];
      indicatorsTitle: string;
      indicators: { colorClass: string; label: string; desc: string }[];
      conditionsTitle: string;
      conditionsSubtitle: string;
      conditions: GameConditionItem[];
      drawKinds: { title: string; detail: string }[];
      modesTitle: string;
      modes: { title: string; desc: string }[];
      aiDifficultyTitle: string;
      aiDifficultyBody: string;
      ratingGuideTitle: string;
      ratingGuideBody: string;
      ratingGuideFactors: string[];
      multiplayerGuideTitle: string;
      multiplayerGuideBody: string;
      multiplayerGuideSteps: string[];
      themesGuideTitle: string;
      themesGuideBody: string;
      themesGuidePoints: string[];
    };
    controls: {
      mouseTitle: string;
      mouseHint: string;
      mousePartLabels: { left: string; right: string; wheel: string };
      mouseRows: ControlRow[];
      keyboardTitle: string;
      keyboardGroups: { move: string; elevation: string; look: string; ui: string };
      keyboardRows: ControlRow[];
      touchTitle: string;
      touchRows: ControlRow[];
      presetsTitle: string;
      presetsNote: string;
      presets: { id: CameraPresetId; name: string; desc: string; flipLabel: string }[];
    };
    pieces: {
      intro: string;
      valueHeader: string;
      legendMove: string;
      legendCapture: string;
      legendSpecial: string;
      specialRulesTitle: string;
      specialRulesSubtitle: string;
      specialRules: SpecialRuleItem[];
      items: PieceGuideItem[];
    };
    stephenTips: {
      introTitle: string;
      introBody: string;
      filterAll: string;
      notationLabel: string;
      goalLabel: string;
      tipLabel: string;
      stepLabel: (current: number, total: number) => string;
      prevStepAria: string;
      nextStepAria: string;
      legendAttack: string;
      legendMove: string;
      legendCritical: string;
      goldenRulesTitle: string;
      goldenRules: { title: string; desc: string }[];
      trainingMatch: TrainingMatchData;
      categories: StrategyCategory[];
    };
    tips: {
      performanceTitle: string;
      performanceItems: string[];
      cinematicTitle: string;
      cinematicBody: string;
      strategyTitle: string;
      strategyItems: string[];
    };
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  es: {
    code: 'es',
    nativeName: 'Español',
    shortLabel: 'ES',
    htmlLang: 'es',
    pageTitle: 'Ajedrez de Stephen 3D',
    pageDescription:
      'Ajedrez mágico interactivo en 3D en una catedral gótica con piezas de piedra esculpida, capturas cuerpo a cuerpo cinematográficas, físicas de fragmentación e IA.',
    brandTitle: 'Ajedrez de Stephen',
    loaderInitial: 'Invocando la arquitectura del santuario y las piezas esculpidas...',
    loaderCathedral: 'Arquitectura de la catedral cargada...',
    loaderPiece: (key: string) => {
      const names: Record<string, string> = {
        pawn: 'Peón',
        rook: 'Torre',
        knight: 'Caballo',
        bishop: 'Alfil',
        queen: 'Dama',
        king: 'Rey',
      };
      return `Invocando estatua de ${names[key] || key}...`;
    },
    pieceNames: {
      pawn: 'Peón',
      rook: 'Torre',
      knight: 'Caballo',
      bishop: 'Alfil',
      queen: 'Dama',
      king: 'Rey',
    },
    pieceInitials: {
      king: 'R',
      queen: 'D',
      rook: 'T',
      bishop: 'A',
      knight: 'C',
      pawn: '',
    },
    sideWhite: 'Blancas',
    sideBlack: 'Negras',
    turnWhite: 'Turno de Blancas',
    turnBlack: 'Turno de Negras',
    checkSuffix: '(¡Jaque!)',
    aiSuffix: '(IA)...',
    checkmateTurn: (winner) =>
      `Jaque Mate — Ganan ${winner === 'w' ? 'Blancas' : 'Negras'}`,
    stalemateTurn: 'Ahogado — Tablas',
    playingAs: (color) =>
      `Jugando con ${color === 'w' ? 'Blancas' : 'Negras'}`,
    playAs: (color) =>
      color === 'w' ? 'Jugar con Blancas' : 'Jugar con Negras',
    aiMove: 'Movimiento IA',
    newGame: 'Nueva Partida',
    camPlayer: 'Cámara Jugador',
    camTop: 'Cenital',
    camSide: 'Lateral',
    camWide: 'Catedral',
    hideUI: 'Ocultar UI [H]',
    showUI: 'Mostrar UI [H]',
    showUIShort: 'Mostrar UI',
    manualBtn: 'Manual',
    historyBtn: 'Historial',
    historyTitle: 'Historial de jugadas',
    historyEmpty: 'Aún no se han realizado jugadas en esta partida.',
    historyMovesCount: (count) => `${count} ${count === 1 ? 'jugada' : 'jugadas'}`,
    historyCloseAria: 'Cerrar historial de jugadas',
    replayCaptureBtn: 'Repetir Captura',
    replayingCaptureBtn: 'Repitiendo...',
    controlsBtn: 'Controles',
    closeBtn: 'Cerrar',
    closeWithIcon: 'Cerrar ✕',
    mobileGameActions: 'Acciones de Partida',
    mobileCameraViews: 'Vistas de Cámara',
    mobileTapToFlip: 'Pulsa la vista activa para invertir',
    mobileDisplaySection: 'Pantalla y Ayuda',
    mobileLanguageSection: 'Idioma',
    languageLabel: 'Idioma de la interfaz',
    tooltips: {
      sideToggle: 'Cambiar entre jugar con Blancas o con Negras',
      aiMove: 'Dejar que la IA ejecute el siguiente movimiento de inmediato',
      reset: 'Iniciar una nueva partida en el altar',
      camPlayer: 'Cámara del jugador (pulsa de nuevo para invertir Blancas / Negras)',
      camTop: 'Vista cenital del tablero (pulsa de nuevo para invertir orientación)',
      camSide: 'Vista lateral (pulsa de nuevo para alternar Este / Oeste)',
      camWide: 'Vista panorámica de la catedral (pulsa de nuevo para alternar Norte / Sur)',
      hideUI: 'Ocultar o mostrar la interfaz (Atajo: H)',
      showUI: 'Mostrar controles de la interfaz',
      manual: 'Abrir el manual de usuario (Atajo: M)',
      history: 'Ver u ocultar el historial de jugadas de la partida en curso',
      replayCapture: 'Repetir la última captura cinematográfica en el altar',
      aiDifficulty: 'Seleccionar el nivel de dificultad de la IA (cambiable en cualquier momento)',
    },
    desktopHintPrefix: 'Controles:',
    desktopHintItems: [
      'Clic en pieza para mover',
      'Arrastrar izq.: Orbitar',
      'Arrastrar der.: Desplazar',
      'Rueda: Zoom',
      'WASD + R/F: Volar',
      'H: Ocultar UI',
      'M: Manual',
    ],
    mobileHintPrefix: 'Táctil:',
    mobileHintItems: [
      'Toca una pieza para mover',
      '1 dedo: Orbitar',
      '2 dedos: Desplazar',
      'Pellizcar: Zoom',
    ],
    capturedSummary: (w, b) => `Capturas — Blancas: ${w} | Negras: ${b}`,
    aiThinkingSuffix: '(IA calculando...)',
    drawTurn: 'Tablas — Material insuficiente',
    aiDifficultyLabel: 'Nivel IA',
    mobileDifficultySection: 'Dificultad de la IA',
    aiLevels: {
      beginner: {
        name: 'Principiante',
        shortName: 'Princip.',
        eloLabel: 'ELO ~800',
        desc: 'Movimientos rápidos con errores frecuentes y búsqueda superficial; ideal para empezar.',
      },
      apprentice: {
        name: 'Aprendiz',
        shortName: 'Aprendiz',
        eloLabel: 'ELO ~1100',
        desc: 'Juego básico sólido con fallos tácticos ocasionales que premian la atención.',
      },
      intermediate: {
        name: 'Intermedio',
        shortName: 'Interm.',
        eloLabel: 'ELO ~1400',
        desc: 'Nivel equilibrado que aprovecha capturas seguras, desarrollo y control central.',
      },
      advanced: {
        name: 'Avanzado',
        shortName: 'Avanzado',
        eloLabel: 'ELO ~1750',
        desc: 'Búsqueda Minimax/Alfa-Beta profunda, control posicional y defensa activa del Rey.',
      },
      grandmaster: {
        name: 'Gran Maestro',
        shortName: 'G. Maestro',
        eloLabel: 'ELO ~2100',
        desc: 'Máximo análisis asíncrono por lotes con evaluación posicional estricta sin perder FPS.',
      },
    },
    checkmateOrnament: '✦   Juicio del Santuario   ✦',
    checkmateTitle: 'Jaque Mate',
    checkmateSubtitle: (winner, defeated) =>
      `Victoria de ${winner === 'w' ? 'Blancas' : 'Negras'} • El Rey ${
        defeated === 'w' ? 'Blanco' : 'Negro'
      } ha caído`,
    stalemateTitle: 'Ahogado',
    stalemateSubtitle: 'Tablas en el Santuario • Ningún movimiento legal restante',
    drawTitle: 'Tablas',
    drawSubtitle: 'Empate oficial • Ningún bando puede forzar el jaque mate',
    checkmateReplay: 'Repetir Fatality',
    checkmateNewGame: 'Nueva Partida',
    checkmateDismiss: 'Cerrar',
    fatality: {
      kickerFinish: 'SENTENCIA DEL SANTUARIO',
      finishHimTitle: '¡ACÁBALO!',
      finishHimSub: 'EL REY ESTÁ ACORRALADO',
      kickerFatality: 'ANIQUILACIÓN REAL',
      fatalityTitle: 'FATALITY',
      fatalitySub: 'JAQUE MATE',
    },
    resignationTitle: 'Rendición',
    resignationSubtitle: (winner, defeated) =>
      `Victoria de ${winner === 'w' ? 'Blancas' : 'Negras'} • ${
        defeated === 'w' ? 'Blancas' : 'Negras'
      } se ha rendido`,
    abandonmentTitle: 'Victoria por Abandono',
    abandonmentSubtitle: (winner) =>
      `Victoria de ${winner === 'w' ? 'Blancas' : 'Negras'} • El rival abandonó la sala`,
    online: {
      hudBtn: 'Online 1v1',
      hudBtnActive: (code) => `Sala ${code.replace('SANTUARIO-', '')}`,
      hudTooltip: 'Multijugador Online por salas privadas (1 vs 1)',
      mobileSectionLabel: 'Multijugador Online (1 vs 1)',
      modalTitle: 'Multijugador Online',
      modalSubtitle: 'Crea una sala privada o únete con un código para disputar un duelo 1 vs 1 por turnos.',
      closeAria: 'Cerrar panel multijugador',
      createTabTitle: 'Crear sala privada',
      createDesc: 'Genera un código único del Santuario, elige tu bando y comparte el enlace con tu rival.',
      sidePickLabel: 'Bando al crear',
      sideWhite: 'Blancas',
      sideBlack: 'Negras',
      sideAuto: 'Aleatorio',
      createBtn: 'Crear sala',
      creatingBtn: 'Creando sala...',
      joinTabTitle: 'Unirse a sala',
      joinDesc: 'Introduce el código compartido para tomar el bando restante y empezar la partida.',
      codeInputLabel: 'Código de sala',
      codeInputPlaceholder: 'SANTUARIO-7K4',
      joinBtn: 'Unirse a sala',
      joiningBtn: 'Conectando...',
      activeRoomTitle: 'Sala privada activa',
      roomCodeLabel: 'Código de sala',
      yourSideLabel: 'Tu bando',
      copyCodeBtn: 'Copiar código',
      copyLinkBtn: 'Copiar enlace',
      copiedFeedback: 'Copiado al portapapeles',
      enterBoardBtn: 'Ver tablero',
      returnToAiBtn: 'Volver al modo vs IA',
      resignBtn: 'Rendirse',
      resignConfirmPrompt: '¿Confirmas tu rendición en esta partida?',
      resignConfirmYes: 'Sí, rendirme',
      resignConfirmCancel: 'Cancelar',
      rematchBtn: 'Solicitar revancha',
      rematchPendingBtn: 'Esperando confirmación del rival...',
      rematchOpponentAsked: 'Tu rival solicita una revancha. Pulsa para aceptar.',
      statusWaiting: 'Esperando a que se una el segundo jugador...',
      statusWaitingTurn: 'Esperando rival...',
      statusConnectedBoth: 'Ambos jugadores conectados • Duelo en curso',
      statusYourTurn: 'Tu turno',
      statusOpponentTurn: 'Turno del rival',
      statusOpponentDisconnected: 'Rival desconectado — esperando reconexión (15s)...',
      statusReconnecting: 'Conexión interrumpida — reconectando con la sala...',
      statusConnectionLost: 'Se perdió la conexión con el servidor de salas.',
      statusFinished: 'Partida finalizada en esta sala',
      modeBadgeOnline: (code, side) =>
        `${code.replace('SANTUARIO-', '')} · ${side === 'w' ? 'Blancas' : 'Negras'}`,
      ratingOpponentLabel: 'Rival',
      ratingOpponentOnlineValue: 'Online 1v1',
      authChecking: 'Verificando sesión del Santuario...',
      authTitle: 'Inicia sesión para jugar Online 1v1',
      authDesc:
        'Conéctate con tu cuenta de Google para crear o unirte a salas privadas sincronizadas en tiempo real con Firestore.',
      authGoogleBtn: 'Iniciar sesión con Google',
      authSigningInBtn: 'Conectando...',
      authSignedInLabel: 'Sesión activa',
      authSignOutBtn: 'Cerrar sesión',
      authErrorPopup:
        'No se pudo completar el inicio de sesión con Google. Comprueba que la ventana emergente no haya sido bloqueada.',
      errors: {
        ROOM_NOT_FOUND: 'La sala indicada no existe o ya ha expirado.',
        ROOM_FULL: 'Esta sala ya cuenta con los 2 jugadores.',
        INVALID_CODE: 'Introduce un código válido (ej. SANTUARIO-7K4).',
        NOT_YOUR_TURN: 'Aún no es tu turno en esta sala.',
        WAITING_OPPONENT: 'Espera a que se una el segundo jugador para mover.',
        ILLEGAL_MOVE: 'Movimiento rechazado por validación del servidor.',
        GAME_ALREADY_OVER: 'La partida en esta sala ya ha concluido.',
        CONNECTION_LOST: 'No se pudo conectar con la sala. Comprueba tu conexión.',
        SERVER_BUSY: 'No se pudo asignar un código de sala libre. Inténtalo de nuevo.',
        FIREBASE_NOT_CONFIGURED:
          'El modo Online 1v1 requiere configurar las variables VITE_FIREBASE_* de Firebase Firestore.',
        AUTH_REQUIRED: 'Inicia sesión con Google para crear o unirte a una sala privada.',
        UNKNOWN: 'Ha ocurrido un error de red inesperado.',
      },
    },
    rating: {
      sectionTitle: 'Calificación del Jugador',
      eloLabel: 'ELO Estimado',
      vsAiLabel: 'Frente a IA',
      movesLabel: 'Jugadas',
      accuracyLabel: 'Precisión',
      materialLabel: 'Material',
      ranks: {
        novice: 'Novato del Santuario',
        strategist: 'Estratega',
        tactician: 'Táctico',
        master: 'Maestro',
        grandmaster: 'Gran Maestro',
      },
      feedbacks: {
        win_brilliant: 'Victoria magistral: dominaste el tablero con cálculo limpio y remate decisivo.',
        win_solid: 'Triunfo sólido en el Santuario: supiste capitalizar tus ventajas hasta el mate.',
        draw_balanced: 'Duelo muy equilibrado: defendiste con firmeza y neutralizaste las amenazas rivales.',
        loss_resilient: 'Gran resistencia: planteaste una batalla exigente; revisa un detalle táctico y ganarás la revancha.',
        loss_learning: 'Buena partida de aprendizaje: aplica las reglas de oro de Stephen para proteger a tu Rey y dominar el centro.',
      },
      historyTitle: 'Historial local de resultados',
      historyToggleShow: (count) => `Historial local (${count})`,
      historyToggleHide: 'Ocultar historial',
      historyEmpty: 'Aún no hay partidas finalizadas registradas en este navegador.',
      historyClear: 'Limpiar historial',
      outcomes: {
        win: 'Victoria',
        draw: 'Tablas',
        stalemate: 'Ahogado',
        loss: 'Derrota',
      },
    },
    visualThemes: {
      hudBtn: 'Temas 3D',
      hudTooltip: 'Cambiar el diseño visual de piezas, tablero e iluminación sin reiniciar la partida',
      mobileSectionLabel: 'Tema visual 3D',
      modalTitle: 'Diseños y Conjuntos 3D del Santuario',
      modalSubtitle:
        '6 conjuntos completos con geometrías 3D propias para cada figura, arquitectura de tablero diferenciada e iluminación calibrada.',
      closeAria: 'Cerrar selector de diseños 3D',
      activeLabel: 'Diseño activo',
      applyLabel: 'Aplicar diseño',
      preserveMatchNote:
        'Cambiar de conjunto 3D reemplaza al instante las esculturas y el tablero sin perder la posición actual, el turno ni el historial.',
      whiteArmyLabel: 'Bando claro',
      blackArmyLabel: 'Bando oscuro',
      boardCraftLabel: 'Tablero 3D',
      tabSetsLabel: 'Conjuntos 3D (6)',
      tabBoardsLabel: 'Mesas y Tableros 3D (12)',
      newBadgeLabel: 'Nuevo',
      boardSyncTitle: 'Sincronizado con el conjunto 3D',
      boardSyncDesc:
        'Adapta automáticamente la mesa al conjunto de figuras elegido. Selecciona cualquier mesa esculpida inferior para combinarla libremente.',
      boardSyncActiveLabel: 'Sincronizado',
      boardSyncApplyLabel: 'Usar sincronizado',
      boardTilesLabel: 'Casillas',
      boardFrameLabel: 'Mesa 3D',
      boardActiveNotePrefix: 'Mesa 3D personalizada activa:',
      items: {
        sanctum_ebony_gold: {
          name: 'Santuario Clásico Ébano y Oro',
          shortName: 'Ébano y Oro',
          tagline: 'Las estatuas góticas originales de Stephen sobre el altar de obsidiana bruñida y filigrana dorada.',
          whiteCraft: 'Estatuas clásicas en mármol alabastro',
          blackCraft: 'Obsidiana tallada con ribetes de oro',
          boardCraft: 'Marfil cálido y obsidiana con marco gótico',
        },
        lion_throne: {
          name: 'Trono de los Leones',
          shortName: 'Trono de Leones',
          tagline: 'Mesa de marquetería noble con canales carmesí, medallones de león, garras esquineras y siluetas heráldicas.',
          whiteCraft: 'Boj marfil con escudos heráldicos y coronas',
          blackCraft: 'Ébano ahumado con remates en oro antiguo',
          boardCraft: 'Marquetería roble-nogal con medallones y garras',
        },
        citadel_cascades: {
          name: 'Ciudadela y Cascadas',
          shortName: 'Ciudadela',
          tagline: 'Fortaleza en miniatura bajo el tablero con arcos, escalinatas, torreones de esquina, cascadas y piezas octagonales.',
          whiteCraft: 'Piedra caliza monumental con almenas talladas',
          blackCraft: 'Basalto de fortaleza con ribetes en bronce',
          boardCraft: 'Zócalo de ciudadela con arcos y cascadas',
        },
        royal_court_sculpture: {
          name: 'Corte Real y Escultura',
          shortName: 'Corte Real',
          tagline: 'Figuras renacentistas sobre pedestales acanalados: Rey con espada, Dama con manto, Alfil con báculo y Torre de aguja.',
          whiteCraft: 'Esculturas en marfil crema sobre pedestal',
          blackCraft: 'Bronce patinado oscuro con mantos dorados',
          boardCraft: 'Galería de filigrana plateada y volutas',
        },
        imperial_marble_ruby: {
          name: 'Mármol Imperial y Rubí',
          shortName: 'Mármol y Rubí',
          tagline: 'Alto contraste palaciego en mármol veteado en oro frente a pórfido rubí con triple anillo, cúpulas y gemas.',
          whiteCraft: 'Mármol marfil veteado con anillos de oro',
          blackCraft: 'Pórfido rubí imperial con coronas y gemas',
          boardCraft: 'Travertino y granate con bisel de rubí',
        },
        clockwork_lapis_royal: {
          name: 'Relojería y Lapislázuli Real',
          shortName: 'Relojería y Lapis',
          tagline: 'Piezas mecánicas con bases de engranaje, Torre con turbina, Alfil astrolabio y Peón autómata en lapislázuli y oro.',
          whiteCraft: 'Latón horológico con ruedas dentadas',
          blackCraft: 'Lapislázuli con pirita y oro imperial',
          boardCraft: 'Marco remachado con engranajes esquineros',
        },
      },
      boardItems: {
        citadel_cascades: {
          name: 'Mesa Castillo Ciudadela y Cascadas',
          tagline: 'Mesa fortaleza tallada de suelo a tablero con torres esquineras de tejado cónico, murallas almenadas, portales con escalinatas y 8 cascadas.',
          tilesCraft: 'Piedra caliza de patio y nogal envejecido',
          frameCraft: 'Fortaleza completa con torres, escaleras y cascadas',
        },
        lion_throne: {
          name: 'Mesa Barroca Trono de los Leones',
          tagline: 'Mesa monumental con pedestal en X lacado en carmesí y oro, cuatro leones guardianes esculpidos en relieve, medallones y garras esquineras.',
          tilesCraft: 'Parquet de roble miel y nogal oscuro tallado',
          frameCraft: 'Pedestal en X carmesí-oro con 4 leones guardianes',
        },
        colosseum_carved: {
          name: 'Mesa Coliseo Imperial Tallado',
          tagline: 'Anfiteatro romano esculpido en madera de roble con tres pisos de arcadas, pilastras talladas, portales monumentales y escalinatas de piedra.',
          tilesCraft: 'Parquet de roble miel y nogal imperial',
          frameCraft: '3 pisos de arcadas romanas y escalinatas talladas',
        },
        emerald_malachite: {
          name: 'Mesa Esmeralda y Malaquita Imperial',
          tagline: 'Pedestal escalonado Art-Decó con columnas estriadas de latón, paneles de malaquita esmeralda veteada y cabujones octagonales.',
          tilesCraft: 'Alabastro veteado y malaquita verde esmeralda',
          frameCraft: 'Zigurat Art-Decó con columnas doradas y malaquita',
        },
        glacial_crystal: {
          name: 'Mesa Cristal Glacial y Plata Boreal',
          tagline: 'Base palaciega de hielo tallado con agujas facetadas translúcidas, zócalo boreal y bisel en plata platino.',
          tilesCraft: 'Cuarzo escarchado claro y pizarra zafiro ártica',
          frameCraft: 'Palacio glacial con agujas de cristal translúcido',
        },
        jade_dynasty: {
          name: 'Mesa Templo de Jade y Laca Imperial',
          tagline: 'Pabellón oriental con columnas en laca cinabrio, aleros de pagoda, grecas doradas y discos bi de jade celadón en el pedestal.',
          tilesCraft: 'Jade celadón pulido y laca cinabrio con greca',
          frameCraft: 'Columnas de pagoda en laca imperial y discos de jade',
        },
        volcanic_obsidian: {
          name: 'Mesa Forja Volcánica y Brasa Dorada',
          tagline: 'Pedestal ataludado de basalto cincelado con canales de magma incandescente, grapas de bronce forjado y braseros esquineros.',
          tilesCraft: 'Travertino ahumado y basalto con fisuras ámbar',
          frameCraft: 'Forja de basalto con canales de magma y bronce',
        },
        celestial_orrery: {
          name: 'Mesa Observatorio Celestial y Latón',
          tagline: 'Pedestal astronómico con arcos de cuadrante y una gran esfera armilar dorada bajo el tablero de constelaciones índigo.',
          tilesCraft: 'Pergamino estelar e índigo cósmico con estrellas',
          frameCraft: 'Esfera armilar monumental y astrolabio de latón',
        },
        royal_court_sculpture: {
          name: 'Mesa Galería de Filigrana Real',
          tagline: 'Mesa renacentista en plata bruñida con patas balaustre torneadas, chambranas cruzadas y urna dorada central.',
          tilesCraft: 'Peltre claro cepillado y obsidiana plateada',
          frameCraft: 'Patas balaustre de plata y urna real dorada',
        },
        imperial_marble_ruby: {
          name: 'Mesa Columnata Mármol y Rubí',
          tagline: 'Pedestal clásico con doce columnas estriadas de mármol marfil, núcleo de pórfido rubí imperial y copas doradas.',
          tilesCraft: 'Mármol marfil veteado y pórfido granate',
          frameCraft: 'Columnata de mármol, pórfido rubí y oro pulido',
        },
        clockwork_lapis_royal: {
          name: 'Mesa Relojería y Lapislázuli Real',
          tagline: 'Estructura horológica en lapislázuli con patas turbina y grandes engranajes dorados engranados bajo el tablero.',
          tilesCraft: 'Ocre champán y lapislázuli con pirita dorada',
          frameCraft: 'Pedestal de lapislázuli con grandes engranajes',
        },
        gothic_sanctum: {
          name: 'Altar Gótico Ébano y Oro',
          tagline: 'El altar original de obsidiana de la Catedral de Stephen con runas doradas grabadas y remates piramidales en las esquinas.',
          tilesCraft: 'Mármol alabastro cálido y obsidiana bruñida',
          frameCraft: 'Altar clásico de obsidiana con runas doradas',
        },
      },
    },
    webglLostTitle: 'Contexto gráfico pausado',
    webglLostBody: 'Restaurando la escena 3D de la catedral...',
    manual: {
      title: 'Manual de Usuario',
      subtitle: 'Guía completa de juego, cámara, reglas y atajos del Santuario',
      closeAria: 'Cerrar manual de usuario',
      backToTop: 'Volver arriba',
      jumpToLabel: 'Ir a:',
      anchors: {
        gameplay: [
          { id: 'manual-sec-steps', label: 'Jugadas e Indicadores' },
          { id: 'manual-sec-conditions', label: 'Jaque y Mate' },
          { id: 'manual-sec-ai-levels', label: 'Niveles IA y ELO' },
          { id: 'manual-sec-multiplayer', label: 'Online 1v1' },
          { id: 'manual-sec-themes', label: 'Temas 3D' },
          { id: 'manual-sec-modes', label: 'Acciones' },
        ],
        controls: [
          { id: 'manual-sec-mouse', label: 'Ratón y Teclado' },
          { id: 'manual-sec-touch', label: 'Táctil' },
          { id: 'manual-sec-presets', label: 'Cámaras' },
        ],
        pieces: [
          { id: 'manual-sec-pieces-list', label: 'Piezas' },
          { id: 'manual-sec-special', label: 'Movimientos Especiales' },
        ],
        stephenTips: [
          { id: 'manual-sec-golden', label: 'Reglas de Oro' },
          { id: 'manual-sec-training', label: 'Daniela vs. Emiliano' },
          { id: 'manual-sec-strategies', label: 'Jugadas Clave' },
        ],
      },
      tabs: {
        gameplay: 'Cómo Jugar',
        controls: 'Controles y Cámara',
        pieces: 'Guía de Piezas',
        stephenTips: 'Consejos de Stephen',
        tips: 'Rendimiento',
      },
      gameplay: {
        introTitle: 'Bienvenido a Ajedrez de Stephen 3D',
        introBody:
          'Enfréntate a la inteligencia artificial sobre un altar de obsidiana en el corazón de una catedral gótica. Cada captura activa un duelo animado cuerpo a cuerpo con destrucción física de piedra esculpida.',
        stepsTitle: 'Cómo realizar una jugada',
        steps: [
          'Haz clic (o toca en pantalla táctil) sobre cualquiera de tus piezas para seleccionarla.',
          'El tablero iluminará en azul las casillas legales disponibles y en rojo las piezas enemigas que puedes capturar.',
          'Haz clic en la casilla de destino para ejecutar el desplazamiento o el ataque cinematográfico.',
          'Al finalizar tu jugada, la IA calculará y ejecutará su respuesta automáticamente.',
        ],
        indicatorsTitle: 'Indicadores visuales del tablero',
        indicators: [
          {
            colorClass: 'manual-swatch-gold',
            label: 'Anillo dorado',
            desc: 'Indica la pieza seleccionada actualmente.',
          },
          {
            colorClass: 'manual-swatch-blue',
            label: 'Círculo azul',
            desc: 'Casilla libre a la que la pieza puede moverse legalmente.',
          },
          {
            colorClass: 'manual-swatch-red',
            label: 'Anillo carmesí',
            desc: 'Captura disponible: al seleccionarla se inicia un duelo cuerpo a cuerpo.',
          },
          {
            colorClass: 'manual-swatch-check',
            label: 'Doble aro carmesí y oro',
            desc: 'Advierte que tu Rey está en Jaque y debe ponerse a salvo de inmediato.',
          },
          {
            colorClass: 'manual-swatch-defender',
            label: 'Aro turquesa de respuesta',
            desc: 'Marca las piezas que disponen de jugadas legales para defender o liberar del Jaque.',
          },
        ],
        conditionsTitle: 'Jaque, Jaque Mate, Ahogado y Empate',
        conditionsSubtitle: 'Reconoce de un vistazo cuándo el Rey está en peligro y cómo concluye una partida.',
        conditions: [
          {
            id: 'check',
            title: 'Jaque',
            statusTag: 'Rey bajo ataque · Puede escapar',
            desc: 'El Rey está amenazado directamente. Debes apartar al Rey a una casilla segura, bloquear la línea o capturar a la pieza atacante.',
            callout: 'Escape legal',
          },
          {
            id: 'checkmate',
            title: 'Jaque Mate',
            statusTag: 'Fin de partida · Victoria',
            desc: 'El Rey recibe jaque y no existe ninguna casilla de huida, bloqueo ni captura posible. El Rey derrotado cae sobre el altar.',
            callout: 'Sin salida',
          },
          {
            id: 'stalemate',
            title: 'Ahogado',
            statusTag: 'Tablas · Sin jugadas legales',
            desc: 'El Rey NO está en jaque, pero el bando al que le toca mover carece de cualquier movimiento legal. La partida termina en empate.',
            callout: 'Sin jaque',
          },
          {
            id: 'draw',
            title: 'Condiciones de Empate',
            statusTag: 'Tablas · Ningún ganador',
            desc: 'Además del ahogado, el ajedrez contempla tres situaciones clásicas en las que ninguno de los dos bandos puede forzar la victoria.',
            callout: 'Empate oficial',
          },
        ],
        drawKinds: [
          { title: 'Material insuficiente', detail: 'Ej.: Rey contra Rey, o Rey y Alfil/Caballo solos.' },
          { title: 'Triple repetición', detail: 'La misma posición exacta se repite 3 veces.' },
          { title: 'Regla de 50 jugadas', detail: '50 turnos sin capturas ni avances de peón.' },
        ],
        modesTitle: 'Acciones de la barra superior',
        modes: [
          {
            title: 'Jugar con Blancas / Negras',
            desc: 'Cambia de bando en cualquier momento, orienta la cámara hacia tus piezas e inicia una partida nueva.',
          },
          {
            title: 'Movimiento IA',
            desc: 'Solicita a la IA que ejecute de inmediato el mejor movimiento del turno actual (útil como pista o partida automática).',
          },
          {
            title: 'Nueva Partida',
            desc: 'Restaura todas las estatuas sobre el tablero y reinicia los contadores de capturas.',
          },
        ],
        aiDifficultyTitle: 'Los 5 Niveles de Dificultad de la IA',
        aiDifficultyBody:
          'El juego inicia en Principiante (ELO ~800) y puedes cambiar la fuerza de la IA en cualquier momento desde el selector de la barra superior (o el menú móvil), incluso en mitad de una partida.',
        ratingGuideTitle: 'Sistema de Calificación del Santuario',
        ratingGuideBody:
          'Al concluir cada partida (Jaque Mate, Ahogado o Tablas), el modal «Juicio del Santuario» calcula tu rango estimado y guarda el resultado en el historial local de tu navegador.',
        ratingGuideFactors: [
          'Nivel de la IA enfrentada (ELO base de ~800 hasta ~2100).',
          'Desenlace de la partida (Victoria, Tablas/Ahogado o Derrota) y número total de jugadas.',
          'Balance de material final y precisión táctica acumulada durante tus turnos.',
          'Progresión de rangos: Novato del Santuario → Estratega → Táctico → Maestro → Gran Maestro.',
        ],
        multiplayerGuideTitle: 'Multijugador Online por Salas Privadas (1 vs 1)',
        multiplayerGuideBody:
          'Desafía a otro jugador en tiempo real compartiendo un código corto del Santuario. Solo se sincronizan los movimientos legales y el estado del turno: cada navegador valida las reglas y renderiza sus propias animaciones 3D a máxima fluidez.',
        multiplayerGuideSteps: [
          'Pulsa «Online 1v1» en la barra superior (o en el menú móvil) y selecciona «Crear sala» eligiendo Blancas, Negras o Aleatorio.',
          'Copia el código (ej. SANTUARIO-7K4) o el enlace directo y compártelo con tu rival para que se una tomando el bando restante.',
          'La cámara se orienta automáticamente a tu bando. Cuando no sea tu turno o esperes rival, las piezas quedan bloqueadas pero puedes mover libremente la cámara y consultar el historial.',
          'Las partidas terminadas por jaque mate, ahogado, tablas, rendición o abandono actualizan el Juicio del Santuario y tu historial local. Puedes volver al modo vs IA en cualquier momento.',
        ],
        themesGuideTitle: 'Conjuntos 3D y Mesas Esculpidas',
        themesGuideBody:
          'Desde el botón «Temas 3D» de la barra superior (o el panel móvil) puedes elegir entre 6 conjuntos completos de figuras esculpidas y 12 mesas y tableros 3D monumentales de altura completa (incluyendo Castillo Ciudadela y Cascadas, Mesa Barroca Trono de los Leones y Coliseo Imperial Tallado).',
        themesGuidePoints: [
          'Cada conjunto reconstruye las siluetas 3D de las piezas y puedes combinar libremente cualquier diseño de tablero desde la pestaña «Diseños de Tablero» manteniendo un contraste óptimo en todas las cámaras.',
          'Puedes cambiar de conjunto o de tablero antes o durante una partida (contra la IA u Online 1v1) conservando la posición exacta, el turno, las alertas de jaque y el historial.',
          'Las geometrías, materiales y texturas anteriores se liberan automáticamente en GPU para preservar la fluidez sin fugas de memoria.',
        ],
      },
      controls: {
        mouseTitle: 'Ratón (Escritorio)',
        mouseHint: 'Pasa el cursor o pulsa una acción para iluminar el control en el esquema.',
        mousePartLabels: { left: 'Izq.', right: 'Der.', wheel: 'Rueda' },
        mouseRows: [
          { id: 'left-click', input: 'Clic izquierdo', action: 'Seleccionar pieza o casilla de destino' },
          { id: 'left-drag', input: 'Arrastrar botón izq.', action: 'Orbitar la cámara alrededor del tablero' },
          { id: 'right-drag', input: 'Arrastrar botón der.', action: 'Desplazar (pan) el enfoque de la cámara' },
          { id: 'shift-drag', input: 'Shift + Arrastrar', action: 'Bloquear órbita o paneo a un eje (X o Y)' },
          { id: 'wheel', input: 'Rueda del ratón', action: 'Acercar o alejar el zoom' },
        ],
        keyboardTitle: 'Teclado y Vuelo Libre',
        keyboardGroups: {
          move: 'Vuelo libre',
          elevation: 'Altura',
          look: 'Orientación',
          ui: 'Atajos rápidos',
        },
        keyboardRows: [
          { id: 'wasd', input: 'W A S D', action: 'Volar libremente por la nave de la catedral' },
          { id: 'rf', input: 'R / F', action: 'Elevar o descender la altura de la cámara' },
          { id: 'arrows', input: '↑ ↓ ← →', action: 'Girar la orientación de la mirada' },
          { id: 'hu', input: 'H / U', action: 'Activar o desactivar modo cine (ocultar interfaz)' },
          { id: 'm', input: 'M', action: 'Abrir o cerrar este manual de usuario' },
          { id: 'esc', input: 'Esc', action: 'Cerrar ventanas o menús abiertos' },
        ],
        touchTitle: 'Gestos Táctiles (Móvil y Tablet)',
        touchRows: [
          { id: 'tap', input: 'Toque simple', action: 'Seleccionar pieza o mover a casilla iluminada' },
          { id: 'drag1', input: 'Arrastrar 1 dedo', action: 'Orbitar la cámara alrededor del altar' },
          { id: 'drag2', input: 'Arrastrar 2 dedos', action: 'Desplazar la vista horizontalmente' },
          { id: 'pinch', input: 'Pellizcar 2 dedos', action: 'Acercar o alejar el zoom' },
        ],
        presetsTitle: 'Vistas de cámara predefinidas',
        presetsNote:
          'Consejo: si vuelves a pulsar el botón de la vista que ya está activa, la cámara se invertirá automáticamente al ángulo opuesto.',
        presets: [
          { id: 'player', name: 'Cámara Jugador', desc: 'Perspectiva clásica detrás de tus piezas.', flipLabel: 'Invierte Blancas / Negras' },
          { id: 'top', name: 'Cenital', desc: 'Vista aérea táctica para analizar diagonales y columnas.', flipLabel: 'Invierte orientación 180°' },
          { id: 'side', name: 'Lateral', desc: 'Perfil cinematográfico a ras del altar de obsidiana.', flipLabel: 'Alterna Este / Oeste' },
          { id: 'wide', name: 'Catedral', desc: 'Gran angular arquitectónico de la nave gótica.', flipLabel: 'Rosetón Norte / Tríptico Sur' },
        ],
      },
      pieces: {
        intro:
          'Cada tarjeta muestra un mini-tablero con las casillas válidas iluminadas en dorado, la dirección de desplazamiento y las capturas de cada pieza.',
        valueHeader: 'Valor',
        legendMove: 'Movimiento válido',
        legendCapture: 'Captura / amenaza',
        legendSpecial: 'Movimiento especial',
        specialRulesTitle: 'Movimientos especiales del ajedrez',
        specialRulesSubtitle: 'Alterna entre el estado inicial y el resultado en cada diagrama para ver cómo se ejecuta cada jugada.',
        specialRules: [
          {
            id: 'castling',
            title: 'Enroque (corto y largo)',
            desc: 'Si el Rey y la Torre no se han movido, no hay piezas entre ellos y el Rey no está ni pasa por jaque, el Rey avanza dos casillas y la Torre salta a su lado.',
            beforeLabel: 'Antes',
            afterLabel: 'Tras enrocar',
          },
          {
            id: 'en_passant',
            title: 'Captura al paso (En Passant)',
            desc: 'Cuando un peón rival avanza dos casillas desde su fila inicial y queda al lado del tuyo, puedes capturarlo en diagonal justo en el turno inmediato siguiente.',
            beforeLabel: 'Avance doble',
            afterLabel: 'Al paso',
          },
          {
            id: 'promotion',
            title: 'Coronación',
            desc: 'Cuando un Peón alcanza la octava fila enemiga, corona y se transforma en una poderosa Dama esculpida (automática en el tablero 3D).',
            beforeLabel: 'En 7.ª fila',
            afterLabel: 'Coronado',
          },
        ],
        items: [
          {
            id: 'king',
            symbol: '♔',
            name: 'Rey',
            value: 'Vital',
            movement: 'Se desplaza 1 casilla en cualquier dirección.',
            special: 'No puede quedar en jaque. Puede realizar el enroque con una torre sin mover.',
          },
          {
            id: 'queen',
            symbol: '♕',
            name: 'Dama',
            value: '9 pts',
            movement: 'Cualquier número de casillas en línea recta o en diagonal.',
            special: 'La pieza más poderosa del tablero tanto en ataque como en defensa.',
          },
          {
            id: 'rook',
            symbol: '♖',
            name: 'Torre',
            value: '5 pts',
            movement: 'Cualquier número de casillas en horizontal o vertical.',
            special: 'Controla columnas abiertas y participa en el enroque junto al Rey.',
          },
          {
            id: 'bishop',
            symbol: '♗',
            name: 'Alfil',
            value: '3 pts',
            movement: 'Cualquier número de casillas en diagonal.',
            special: 'Permanece siempre sobre casillas de su color inicial.',
          },
          {
            id: 'knight',
            symbol: '♘',
            name: 'Caballo',
            value: '3 pts',
            movement: 'Salta en forma de «L» (2 casillas en un eje y 1 en el perpendicular).',
            special: 'Es la única pieza capaz de saltar por encima de otras piezas.',
          },
          {
            id: 'pawn',
            symbol: '♙',
            name: 'Peón',
            value: '1 pt',
            movement: 'Avanza 1 casilla hacia adelante (o 2 en su primer movimiento).',
            special: 'Captura en diagonal hacia adelante y corona en Dama al llegar al final.',
          },
        ],
      },
      stephenTips: {
        introTitle: 'Consejos de Stephen: Jugadas Estratégicas Clásicas',
        introBody:
          'Explora cada jugada paso a paso sobre su mini-tablero interactivo: observa las flechas de ataque, las piezas clave y las casillas críticas antes de llevarlas al altar 3D.',
        filterAll: 'Todas las estrategias',
        notationLabel: 'Secuencia',
        goalLabel: 'Objetivo',
        tipLabel: 'Consejo de Stephen',
        stepLabel: (current, total) => `Paso ${current} / ${total}`,
        prevStepAria: 'Paso anterior',
        nextStepAria: 'Paso siguiente',
        legendAttack: 'Ataque / amenaza',
        legendMove: 'Jugada clave',
        legendCritical: 'Casilla crítica',
        goldenRulesTitle: 'Las 3 reglas de oro de Stephen para principiantes',
        goldenRules: [
          {
            title: '01. Domina el centro',
            desc: 'Ocupa y controla e4, d4, e5 y d5 desde el primer turno para dar máxima movilidad a todas tus piezas.',
          },
          {
            title: '02. Desarrolla antes de atacar',
            desc: 'Saca tus caballos y alfiles a casillas activas antes de lanzar ataques solitarios con la Dama.',
          },
          {
            title: '03. Protege al Rey pronto',
            desc: 'Realiza el enroque temprano para resguardar a tu Rey y conectar tus dos Torres en la primera fila.',
          },
        ],
        categories: [
          {
            id: 'openings',
            title: 'Aperturas Clásicas',
            subtitle: 'Estructuras probadas durante siglos para empezar cada partida con ventaja y seguridad.',
            plays: [
              {
                id: 'italian',
                name: 'Apertura Italiana (Giuoco Piano)',
                notation: '1. e4 e5  2. Cf3 Cc6  3. Ac4',
                level: 'Principiante',
                side: 'Blancas',
                goal: 'Controlar el centro rápidamente, apuntar a la casilla débil f7 y preparar un enroque corto inmediato.',
                stephenNote: 'Es la mejor apertura para empezar: cada movimiento saca una pieza nueva y evita trampas innecesarias.',
                stepCaptions: [
                  '1. e4 e5 — Ambos bandos reclaman el centro.',
                  '2. Cf3 Cc6 — El caballo ataca e5 y negras lo defienden.',
                  '3. Ac4 — El alfil apunta directamente a la casilla débil f7.',
                ],
              },
              {
                id: 'ruy_lopez',
                name: 'Apertura Española (Ruy López)',
                notation: '1. e4 e5  2. Cf3 Cc6  3. Ab5',
                level: 'Intermedio',
                side: 'Blancas',
                goal: 'Presionar al caballo de c6 que defiende el peón central e5 para ganar iniciativa duradera.',
                stephenNote: 'No cambies el alfil de inmediato; mantener la tensión obliga al rival a defender con precisión.',
                stepCaptions: [
                  '1. e4 e5 — Lucha clásica por el centro.',
                  '2. Cf3 Cc6 — Presión inicial sobre el peón de e5.',
                  '3. Ab5 — El alfil presiona al defensor Cc6 (ataque indirecto a e5).',
                ],
              },
              {
                id: 'queens_gambit',
                name: 'Gambito de Dama',
                notation: '1. d4 d5  2. c4',
                level: 'Principiante',
                side: 'Blancas',
                goal: 'Ofrecer temporalmente el peón c4 para desviar al peón central negro de d5 y conquistar el centro.',
                stephenNote: 'No es un sacrificio real: si aceptan con dxc4, recuperarás el peón con mayor espacio y mejor desarrollo.',
                stepCaptions: [
                  '1. d4 d5 — Ocupación simétrica de la columna central d.',
                  '2. c4 — El peón desafía d5 para conquistar el centro e4-d4.',
                ],
              },
              {
                id: 'sicilian',
                name: 'Defensa Siciliana',
                notation: '1. e4 c5',
                level: 'Intermedio',
                side: 'Negras',
                goal: 'Luchar por el centro desde el flanco de dama para crear partidas dinámicas y contraataques rápidos.',
                stephenNote: 'Ideal cuando juegas con negras y no quieres conformarte con defender: busca abrir la columna «c» para tu Torre.',
                stepCaptions: [
                  '1. e4 — Blancas toman el centro con su peón de rey.',
                  '1... c5 — Negras controlan d4 desde el flanco para contraatacar.',
                ],
              },
            ],
          },
          {
            id: 'tactics',
            title: 'Patrones Tácticos Esenciales',
            subtitle: 'Golpes tácticos que aparecen en casi todas las partidas y te permiten ganar piezas decisivas.',
            plays: [
              {
                id: 'fork',
                name: 'El Tenedor (Ataque Doble)',
                notation: 'Ej.: Cc7+ (ataca Rey y Torre)',
                level: 'Principiante',
                side: 'Ambos bandos',
                goal: 'Atacar dos o más piezas valiosas a la vez con una sola pieza para que el rival solo pueda salvar una.',
                stephenNote: 'El Caballo es el rey del tenedor porque salta sobre obstáculos y su ataque no puede bloquearse.',
                stepCaptions: [
                  'Posición previa: el caballo en b5 observa la casilla crítica c7.',
                  'Cc7+ — Tenedor real: da jaque al Rey en e8 y amenaza la Torre en a8.',
                ],
              },
              {
                id: 'pin',
                name: 'La Clavada (Pin)',
                notation: 'Ej.: Ag5 clavando Cf6 ante Dd8',
                level: 'Principiante',
                side: 'Ambos bandos',
                goal: 'Inmovilizar una pieza enemiga porque, si se mueve, dejaría expuesto al Rey o a una pieza de mayor valor.',
                stephenNote: 'Cuando claves una pieza rival, no la captures enseguida: acumula más atacantes (peón o caballo) sobre ella.',
                stepCaptions: [
                  'El caballo negro en f6 protege el centro delante de su Dama en d8.',
                  'Ag5 — El alfil clava al caballo f6 contra la Dama negra en d8.',
                ],
              },
              {
                id: 'discovered',
                name: 'El Ataque Descubierto',
                notation: 'Ej.: Ah7+ abre ataque de Te1 sobre De7',
                level: 'Intermedio',
                side: 'Ambos bandos',
                goal: 'Apartar una pieza para revelar el ataque oculto de una Torre, Alfil o Dama situada detrás.',
                stephenNote: 'Si la pieza que se aparta da jaque al mismo tiempo, tendrás un turno libre para capturar la pieza amenazada.',
                stepCaptions: [
                  'Batería oculta: el alfil en e5 tapa la columna de la Torre en e1.',
                  'Ah7+ — El alfil se aparta dando jaque y descubre a la Torre sobre De7.',
                ],
              },
              {
                id: 'skewer',
                name: 'La Enfilada (Rayos X)',
                notation: 'Ej.: Th1+ obliga al Rey a ceder la Dama detrás',
                level: 'Intermedio',
                side: 'Ambos bandos',
                goal: 'Lo inverso a la clavada: atacar primero a la pieza más valiosa para capturar la que queda detrás cuando huya.',
                stephenNote: 'Presta especial atención a filas y diagonales en los finales: una sola Torre o Alfil decide la partida.',
                stepCaptions: [
                  'Rey y Dama negros están alineados en la misma columna h.',
                  'Th1+ — El Rey debe apartarse y la Torre captura la Dama en h8.',
                ],
              },
            ],
          },
          {
            id: 'checkmates',
            title: 'Mates Célebres y Defensas Clave',
            subtitle: 'Conoce estos patrones para rematar partidas ganadas y evitar caer en trampas tempranas.',
            plays: [
              {
                id: 'scholars_mate',
                name: 'Mate del Pastor',
                notation: '1. e4 e5  2. Ac4 Cc6  3. Dh5 Cf6?  4. Dxf7#',
                level: 'Principiante',
                side: 'Ataque / Defensa',
                goal: 'Concentrar Dama y Alfil sobre el peón f7, protegido únicamente por el Rey al inicio de la partida.',
                stephenNote: 'Si intentan hacértelo, defiende e5 con Cc6 y luego bloquea Dh5 con g6 seguido de Cf6: castigarás a su Dama.',
                stepCaptions: [
                  '2. Ac4 Cc6 — El alfil blanco apunta a la casilla débil f7.',
                  '3. Dh5 Cf6? — Negras ignoran la amenaza sobre f7.',
                  '4. Dxf7# — Jaque mate: la Dama está defendida por el Alfil de c4.',
                ],
              },
              {
                id: 'back_rank',
                name: 'Mate del Pasillo',
                notation: 'Ej.: Te8# (Rey encerrado tras f7-g7-h7)',
                level: 'Principiante',
                side: 'Medio juego / Final',
                goal: 'Dar jaque mate con una Torre o Dama en la última fila cuando los propios peones del Rey le impiden escapar.',
                stephenNote: 'En cuanto pase la apertura, haz una «ventana de escape» avanzando h3 o g3 (h6 o g6) para tu Rey.',
                stepCaptions: [
                  'El Rey negro está enrocado sin casilla de escape detrás de f7-g7-h7.',
                  'Te8# — La Torre invade la 8.ª fila y da jaque mate imparable.',
                ],
              },
              {
                id: 'ladder_mate',
                name: 'Mate de la Escalera',
                notation: 'Dos Torres alternando filas hasta la 8.ª',
                level: 'Principiante',
                side: 'Final',
                goal: 'Empujar progresivamente al Rey solitario hacia el borde del tablero cortándole una fila con cada Torre.',
                stephenNote: 'Mantén tus dos Torres separadas en columnas distintas para que el Rey rival no pueda atacarlas a la vez.',
                stepCaptions: [
                  'Ta7 corta la 7.ª fila impidiendo que el Rey negro baje.',
                  'Tb8# — La segunda Torre remata en la 8.ª fila sin escape.',
                ],
              },
              {
                id: 'fools_mate',
                name: 'Mate del Loco (Trampa a evitar)',
                notation: '1. f3 e5  2. g4?? Dh4#',
                level: 'Principiante',
                side: 'Defensa esencial',
                goal: 'El jaque mate más rápido posible del ajedrez (en 2 jugadas) al debilitar la diagonal e1–h4.',
                stephenNote: 'Nunca abras los peones «f» y «g» sin necesidad en la apertura; protegen el flanco más sensible de tu Rey.',
                stepCaptions: [
                  '1. f3 e5  2. g4?? — Blancas abren fatalmente la diagonal e1–h4.',
                  '2... Dh4# — La Dama negra da jaque mate en solo dos jugadas.',
                ],
              },
            ],
          },
        ],
        trainingMatch: {
          title: 'Partida de Entrenamiento: Daniela Sophia vs. Emiliano',
          subtitle: 'Repasa jugada a jugada una partida didáctica completa: apertura clásica, seguridad del Rey, ruptura central y remate táctico.',
          playersMeta: 'Blancas: Daniela Sophia · Negras: Emiliano · Práctica guiada (8 pasos)',
          prevLabel: 'Anterior',
          nextLabel: 'Siguiente',
          resetLabel: 'Reiniciar',
          movesHeading: 'Secuencia de jugadas',
          lessonLabel: 'Clave de Stephen',
          keyLearningTitle: 'Aprendizaje clave de la partida',
          keyLearningBody:
            'Daniela Sophia aplicó las 3 reglas de oro: ocupó el centro, desarrolló sus piezas y enrocó temprano. Emiliano buscó una clavada prematura sin proteger primero a su Rey, lo que permitió el sacrificio sobre la casilla crítica f7 y la recuperación con ganancia decisiva de material.',
          boardAriaPrefix: 'Partida de entrenamiento Daniela Sophia contra Emiliano',
          steps: [
            {
              moveLabel: '1. e4 e5',
              phase: 'Control del centro',
              title: 'Lucha inmediata por el centro',
              commentary:
                'Daniela Sophia (Blancas) ocupa el centro con e4 abriendo paso a su Dama y Alfil. Emiliano (Negras) responde con simetría clásica en e5 para no ceder espacio.',
              lesson: 'Desde el primer movimiento, disputa las cuatro casillas centrales (e4, d4, e5, d5).',
            },
            {
              moveLabel: '2. Cf3 Cc6',
              phase: 'Desarrollo y defensa',
              title: 'Atacar y defender desarrollando piezas',
              commentary:
                'Daniela saca su Caballo a f3 atacando el peón central e5. Emiliano no entra en pánico: defiende e5 de forma natural desarrollando su Caballo a c6.',
              lesson: 'Siempre que sea posible, defiende tus peones sacando una pieza nueva en lugar de retroceder.',
            },
            {
              moveLabel: '3. Ac4 Ac5',
              phase: 'Apertura Italiana',
              title: 'Diagonales activas hacia f7 y f2',
              commentary:
                'Ambos alfiles salen a casillas óptimas apuntando a los peones más débiles del inicio (f7 y f2) y despejando la primera fila para poder enrocar.',
              lesson: 'La casilla f7 (y f2 para blancas) solo está protegida por el Rey al comenzar: vigílala siempre.',
            },
            {
              moveLabel: '4. O-O d6',
              phase: 'Seguridad del Rey',
              title: 'Enroque temprano frente a defensa sólida',
              commentary:
                'Daniela resguarda a su Rey con el enroque corto y activa su Torre en la columna «f». Emiliano refuerza su centro con d6 y abre paso a su Alfil de casillas claras.',
              lesson: 'Enrocar pronto protege a tu Rey y prepara tus Torres para atacar por las columnas centrales.',
            },
            {
              moveLabel: '5. c3 Ag4?',
              phase: 'Planes y clavada relativa',
              title: 'Preparación central y una clavada prematura',
              commentary:
                'Daniela juega c3 para apoyar el avance d4. Emiliano clava el Caballo de f3 con Ag4, pero retrasa el desarrollo de su flanco de rey dejando al Rey aún en el centro.',
              lesson: 'Una clavada sobre la Dama es relativa (no inmoviliza legalmente la pieza) y deja sin defensa otras casillas.',
            },
            {
              moveLabel: '6. d4 exd4 7. cxd4 Ab6',
              phase: 'Ruptura central',
              title: 'Dominio del centro con ganancia de tiempo',
              commentary:
                'Daniela ejecuta la ruptura d4; tras los cambios consigue una dupla ideal de peones en d4 y e4 mientras obliga al Alfil de Emiliano a retirarse a b6.',
              lesson: 'Cuando tu Rey ya está a salvo y el rival sigue en el centro, abrir líneas suele favorecerte.',
            },
            {
              moveLabel: '8. Axf7+! Rxf7',
              phase: 'Golpe táctico en f7',
              title: 'Sacrificio de atracción sobre el Rey expuesto',
              commentary:
                'Daniela detecta el punto débil y sacrifica el Alfil en f7 con jaque. Emiliano debe capturar con su Rey (Rxf7), quedando expuesto al ataque coordinado de Caballo y Dama.',
              lesson: 'El sacrificio en f7 funciona cuando un jaque inmediato permite recuperar material y desarmar al Rey.',
            },
            {
              moveLabel: '9. Cg5+ Re8 10. Dxg4',
              phase: 'Definición táctica',
              title: 'Ruptura de la clavada con jaque y ventaja ganadora',
              commentary:
                'Con Cg5+, Daniela rompe la clavada dando jaque al Rey en f7 (el Caballo está defendido por el Alfil de c1). Al retirarse Emiliano a e8, la Dama blanca captura el Alfil en g4 con peón de más y ataque decisivo.',
              lesson: 'Un jaque intermedio te da iniciativa total: obliga al rival a salvar su Rey antes de poder responder.',
            },
          ],
        },
      },
      tips: {
        performanceTitle: 'Optimizaciones integradas',
        performanceItems: [
          'Carga paralela de activos 3D: la catedral y las 6 estatuas esculpidas se descargan y descomprimen simultáneamente.',
          'Bucle de renderizado sin fugas de memoria: las geometrías de resaltado, fragmentos de piedra y vectores de cámara se reutilizan sin asignaciones por fotograma.',
          'Ahorro energético inteligente: el motor pausa automáticamente el renderizado 3D cuando cambias de pestaña en el navegador.',
          'Adaptación automática de resolución y sombras según la capacidad gráfica de tu dispositivo.',
        ],
        cinematicTitle: 'Modo Cine y exploración',
        cinematicBody:
          'Pulsa la tecla H (o el botón «Ocultar UI») para despejar la pantalla por completo y disfrutar de la catedral gótica, los braseros con llamas volumétricas y los duelos sin distracciones. La cámara detecta automáticamente las columnas y el altar para evitar atravesar la geometría.',
        strategyTitle: 'Consejos rápidos para vencer a la IA',
        strategyItems: [
          'Controla las cuatro casillas centrales (e4, d4, e5, d5) en la apertura.',
          'Desarrolla caballos y alfiles antes de lanzar ataques prematuros con la Dama.',
          'Protege a tu Rey enrocando pronto y mantén tus piezas defendidas entre sí.',
        ],
      },
    },
  },

  ca: {
    code: 'ca',
    nativeName: 'Català',
    shortLabel: 'CA',
    htmlLang: 'ca',
    pageTitle: 'Escacs de Stephen 3D',
    pageDescription:
      'Escacs màgics interactius en 3D en una catedral gòtica amb peces de pedra esculpida, captures cos a cos cinematogràfiques, físiques de fragmentació i IA.',
    brandTitle: 'Escacs de Stephen',
    loaderInitial: "Invocant l'arquitectura del santuari i les peces esculpides...",
    loaderCathedral: 'Arquitectura de la catedral carregada...',
    loaderPiece: (key: string) => {
      const names: Record<string, string> = {
        pawn: 'Peó',
        rook: 'Torre',
        knight: 'Cavall',
        bishop: 'Àlfil',
        queen: 'Dama',
        king: 'Rei',
      };
      return `Invocant estàtua de ${names[key] || key}...`;
    },
    pieceNames: {
      pawn: 'Peó',
      rook: 'Torre',
      knight: 'Cavall',
      bishop: 'Àlfil',
      queen: 'Dama',
      king: 'Rei',
    },
    pieceInitials: {
      king: 'R',
      queen: 'D',
      rook: 'T',
      bishop: 'A',
      knight: 'C',
      pawn: '',
    },
    sideWhite: 'Blanques',
    sideBlack: 'Negres',
    turnWhite: 'Torn de Blanques',
    turnBlack: 'Torn de Negres',
    checkSuffix: '(Escac!)',
    aiSuffix: '(IA)...',
    checkmateTurn: (winner) =>
      `Escac i Mat — Guanyen ${winner === 'w' ? 'Blanques' : 'Negres'}`,
    stalemateTurn: 'Ofegat — Taules',
    playingAs: (color) =>
      `Jugant amb ${color === 'w' ? 'Blanques' : 'Negres'}`,
    playAs: (color) =>
      color === 'w' ? 'Jugar amb Blanques' : 'Jugar amb Negres',
    aiMove: 'Moviment IA',
    newGame: 'Nova Partida',
    camPlayer: 'Càmera Jugador',
    camTop: 'Zenital',
    camSide: 'Lateral',
    camWide: 'Catedral',
    hideUI: 'Amagar UI [H]',
    showUI: 'Mostrar UI [H]',
    showUIShort: 'Mostrar UI',
    manualBtn: 'Manual',
    historyBtn: 'Historial',
    historyTitle: 'Historial de jugades',
    historyEmpty: "Encara no s'han fet jugades en aquesta partida.",
    historyMovesCount: (count) => `${count} ${count === 1 ? 'jugada' : 'jugades'}`,
    historyCloseAria: 'Tancar historial de jugades',
    replayCaptureBtn: 'Repetir Captura',
    replayingCaptureBtn: 'Repetint...',
    controlsBtn: 'Controls',
    closeBtn: 'Tancar',
    closeWithIcon: 'Tancar ✕',
    mobileGameActions: 'Accions de Partida',
    mobileCameraViews: 'Vistes de Càmera',
    mobileTapToFlip: 'Toca la vista activa per invertir',
    mobileDisplaySection: 'Pantalla i Ajuda',
    mobileLanguageSection: 'Idioma',
    languageLabel: 'Idioma de la interfície',
    tooltips: {
      sideToggle: 'Canviar entre jugar amb Blanques o amb Negres',
      aiMove: 'Deixar que la IA executi el següent moviment immediatament',
      reset: 'Començar una nova partida sobre l’altar',
      camPlayer: 'Càmera del jugador (clica de nou per invertir Blanques / Negres)',
      camTop: 'Vista zenital del tauler (clica de nou per invertir orientació)',
      camSide: 'Vista lateral (clica de nou per alternar Est / Oest)',
      camWide: 'Vista panoràmica de la catedral (clica de nou per alternar Nord / Sud)',
      hideUI: 'Amagar o mostrar la interfície (Drecera: H)',
      showUI: 'Mostrar controls de la interfície',
      manual: "Obrir el manual d'usuari (Drecera: M)",
      history: "Veure o amagar l'historial de jugades de la partida en curs",
      replayCapture: "Repetir l'última captura cinematogràfica sobre l'altar",
      aiDifficulty: 'Seleccionar el nivell de dificultat de la IA (canviable en qualsevol moment)',
    },
    desktopHintPrefix: 'Controls:',
    desktopHintItems: [
      'Clic a la peça per moure',
      'Arrossegar esq.: Orbitar',
      'Arrossegar dret.: Desplaçar',
      'Roda: Zoom',
      'WASD + R/F: Volar',
      'H: Amagar UI',
      'M: Manual',
    ],
    mobileHintPrefix: 'Tàctil:',
    mobileHintItems: [
      'Toca una peça per moure',
      '1 dit: Orbitar',
      '2 dits: Desplaçar',
      'Pessigar: Zoom',
    ],
    capturedSummary: (w, b) => `Captures — Blanques: ${w} | Negres: ${b}`,
    aiThinkingSuffix: '(IA calculant...)',
    drawTurn: 'Taules — Material insuficient',
    aiDifficultyLabel: 'Nivell IA',
    mobileDifficultySection: 'Dificultat de la IA',
    aiLevels: {
      beginner: {
        name: 'Principiant',
        shortName: 'Princip.',
        eloLabel: 'ELO ~800',
        desc: 'Moviments ràpids amb errors freqüents i cerca superficial; ideal per començar.',
      },
      apprentice: {
        name: 'Aprenent',
        shortName: 'Aprenent',
        eloLabel: 'ELO ~1100',
        desc: 'Joc bàsic sòlid amb descuits tàctics ocasionals que premien la concentració.',
      },
      intermediate: {
        name: 'Intermedi',
        shortName: 'Interm.',
        eloLabel: 'ELO ~1400',
        desc: 'Nivell equilibrat que aprofita captures segures, desenvolupament i control central.',
      },
      advanced: {
        name: 'Avançat',
        shortName: 'Avançat',
        eloLabel: 'ELO ~1750',
        desc: 'Cerca Minimax/Alfa-Beta profunda, control posicional i defensa activa del Rei.',
      },
      grandmaster: {
        name: 'Gran Mestre',
        shortName: 'G. Mestre',
        eloLabel: 'ELO ~2100',
        desc: 'Màxima anàlisi asíncrona per lots amb avaluació posicional estricta sense perdre FPS.',
      },
    },
    checkmateOrnament: '✦   Judici del Santuari   ✦',
    checkmateTitle: 'Escac i Mat',
    checkmateSubtitle: (winner, defeated) =>
      `Victòria de ${winner === 'w' ? 'Blanques' : 'Negres'} • El Rei ${
        defeated === 'w' ? 'Blanc' : 'Negre'
      } ha caigut`,
    stalemateTitle: 'Ofegat',
    stalemateSubtitle: 'Taules al Santuari • Sense cap moviment legal restant',
    drawTitle: 'Taules',
    drawSubtitle: 'Empat oficial • Cap bàndol pot forçar l’escac i mat',
    checkmateReplay: 'Repetir Fatality',
    checkmateNewGame: 'Nova Partida',
    checkmateDismiss: 'Tancar',
    fatality: {
      kickerFinish: 'SENTÈNCIA DEL SANTUARI',
      finishHimTitle: 'ACABA AMB ELL!',
      finishHimSub: 'EL REI ESTÀ ACORRALAT',
      kickerFatality: 'ANIQUILACIÓ REIAL',
      fatalityTitle: 'FATALITY',
      fatalitySub: 'ESCAC I MAT',
    },
    resignationTitle: 'Rendició',
    resignationSubtitle: (winner, defeated) =>
      `Victòria de ${winner === 'w' ? 'Blanques' : 'Negres'} • ${
        defeated === 'w' ? 'Blanques' : 'Negres'
      } s’ha rendit`,
    abandonmentTitle: 'Victòria per Abandonament',
    abandonmentSubtitle: (winner) =>
      `Victòria de ${winner === 'w' ? 'Blanques' : 'Negres'} • El rival ha abandonat la sala`,
    online: {
      hudBtn: 'Online 1v1',
      hudBtnActive: (code) => `Sala ${code.replace('SANTUARIO-', '')}`,
      hudTooltip: 'Multijugador Online per sales privades (1 vs 1)',
      mobileSectionLabel: 'Multijugador Online (1 vs 1)',
      modalTitle: 'Multijugador Online',
      modalSubtitle: 'Crea una sala privada o uneix-te amb un codi per disputar un duel 1 vs 1 per torns.',
      closeAria: 'Tancar panell multijugador',
      createTabTitle: 'Crear sala privada',
      createDesc: 'Genera un codi únic del Santuari, tria el teu bàndol i comparteix l’enllaç amb el rival.',
      sidePickLabel: 'Bàndol en crear',
      sideWhite: 'Blanques',
      sideBlack: 'Negres',
      sideAuto: 'Aleatori',
      createBtn: 'Crear sala',
      creatingBtn: 'Creant sala...',
      joinTabTitle: 'Unir-se a sala',
      joinDesc: 'Introdueix el codi compartit per ocupar el bàndol restant i començar la partida.',
      codeInputLabel: 'Codi de sala',
      codeInputPlaceholder: 'SANTUARIO-7K4',
      joinBtn: 'Unir-se a sala',
      joiningBtn: 'Connectant...',
      activeRoomTitle: 'Sala privada activa',
      roomCodeLabel: 'Codi de sala',
      yourSideLabel: 'El teu bàndol',
      copyCodeBtn: 'Copiar codi',
      copyLinkBtn: 'Copiar enllaç',
      copiedFeedback: 'Copiat al porta-retalls',
      enterBoardBtn: 'Veure tauler',
      returnToAiBtn: 'Tornar al mode vs IA',
      resignBtn: 'Rendir-se',
      resignConfirmPrompt: 'Confirmes la teva rendició en aquesta partida?',
      resignConfirmYes: 'Sí, rendir-me',
      resignConfirmCancel: 'Cancel·lar',
      rematchBtn: 'Demanar revenja',
      rematchPendingBtn: 'Esperant confirmació del rival...',
      rematchOpponentAsked: 'El teu rival demana una revenja. Prem per acceptar.',
      statusWaiting: 'Esperant que s’uneixi el segon jugador...',
      statusWaitingTurn: 'Esperant rival...',
      statusConnectedBoth: 'Tots dos jugadors connectats • Duel en curs',
      statusYourTurn: 'El teu torn',
      statusOpponentTurn: 'Torn del rival',
      statusOpponentDisconnected: 'Rival desconnectat — esperant reconnexió (15s)...',
      statusReconnecting: 'Connexió interrompuda — reconnectant amb la sala...',
      statusConnectionLost: 'S’ha perdut la connexió amb el servidor de sales.',
      statusFinished: 'Partida finalitzada en aquesta sala',
      modeBadgeOnline: (code, side) =>
        `${code.replace('SANTUARIO-', '')} · ${side === 'w' ? 'Blanques' : 'Negres'}`,
      ratingOpponentLabel: 'Rival',
      ratingOpponentOnlineValue: 'Online 1v1',
      authChecking: 'Verificant la sessió del Santuari...',
      authTitle: 'Inicia sessió per jugar Online 1v1',
      authDesc:
        'Connecta’t amb el teu compte de Google per crear o unir-te a sales privades sincronitzades en temps real amb Firestore.',
      authGoogleBtn: 'Inicia sessió amb Google',
      authSigningInBtn: 'Connectant...',
      authSignedInLabel: 'Sessió activa',
      authSignOutBtn: 'Tanca la sessió',
      authErrorPopup:
        'No s’ha pogut completar l’inici de sessió amb Google. Revisa que la finestra emergent no estigui bloquejada.',
      errors: {
        ROOM_NOT_FOUND: 'La sala indicada no existeix o ja ha expirat.',
        ROOM_FULL: 'Aquesta sala ja té els 2 jugadors.',
        INVALID_CODE: 'Introdueix un codi vàlid (ex. SANTUARIO-7K4).',
        NOT_YOUR_TURN: 'Encara no és el teu torn en aquesta sala.',
        WAITING_OPPONENT: 'Espera que s’uneixi el segon jugador per moure.',
        ILLEGAL_MOVE: 'Moviment rebutjat per la validació del servidor.',
        GAME_ALREADY_OVER: 'La partida en aquesta sala ja ha conclòs.',
        CONNECTION_LOST: 'No s’ha pogut connectar amb la sala. Revisa la teva connexió.',
        SERVER_BUSY: 'No s’ha pogut assignar un codi de sala lliure. Torna-ho a provar.',
        FIREBASE_NOT_CONFIGURED:
          'El mode Online 1v1 requereix configurar les variables VITE_FIREBASE_* de Firebase Firestore.',
        AUTH_REQUIRED: 'Inicia sessió amb Google per crear o unir-te a una sala privada.',
        UNKNOWN: 'S’ha produït un error de xarxa inesperat.',
      },
    },
    rating: {
      sectionTitle: 'Qualificació del Jugador',
      eloLabel: 'ELO Estimat',
      vsAiLabel: 'Contra IA',
      movesLabel: 'Jugades',
      accuracyLabel: 'Precisió',
      materialLabel: 'Material',
      ranks: {
        novice: 'Novell del Santuari',
        strategist: 'Estrateg',
        tactician: 'Tàctic',
        master: 'Mestre',
        grandmaster: 'Gran Mestre',
      },
      feedbacks: {
        win_brilliant: 'Victòria magistral: has dominat el tauler amb càlcul net i rematada decisiva.',
        win_solid: 'Triomf sòlid al Santuari: has sabut aprofitar els teus avantatges fins al mat.',
        draw_balanced: 'Duel molt equilibrat: has defensat amb fermesa i neutralitzat les amenaces rivals.',
        loss_resilient: 'Gran resistència: has plantejat una batalla exigent; poleix un detall tàctic i guanyaràs la revenja.',
        loss_learning: "Bona partida d'aprenentatge: aplica les regles d'or de Stephen per protegir el Rei i dominar el centre.",
      },
      historyTitle: 'Historial local de resultats',
      historyToggleShow: (count) => `Historial local (${count})`,
      historyToggleHide: 'Amagar historial',
      historyEmpty: 'Encara no hi ha partides finalitzades registrades en aquest navegador.',
      historyClear: 'Netejar historial',
      outcomes: {
        win: 'Victòria',
        draw: 'Taules',
        stalemate: 'Ofegat',
        loss: 'Derrota',
      },
    },
    visualThemes: {
      hudBtn: 'Temes 3D',
      hudTooltip: 'Canviar el disseny visual de peces, tauler i il·luminació sense reiniciar la partida',
      mobileSectionLabel: 'Tema visual 3D',
      modalTitle: 'Dissenys i Conjunts 3D del Santuari',
      modalSubtitle:
        '6 conjunts complets amb geometries 3D pròpies per a cada figura, arquitectura de tauler diferenciada i il·luminació calibrada.',
      closeAria: 'Tancar selector de dissenys 3D',
      activeLabel: 'Disseny actiu',
      applyLabel: 'Aplicar disseny',
      preserveMatchNote:
        'Canviar de conjunt 3D substitueix a l’instant les escultures i el tauler sense perdre la posició actual, el torn ni l’historial.',
      whiteArmyLabel: 'Bàndol clar',
      blackArmyLabel: 'Bàndol fosc',
      boardCraftLabel: 'Tauler 3D',
      tabSetsLabel: 'Conjunts 3D (6)',
      tabBoardsLabel: 'Taules i Taulers 3D (12)',
      newBadgeLabel: 'Nou',
      boardSyncTitle: 'Sincronitzat amb el conjunt 3D',
      boardSyncDesc:
        'Adapta automàticament la taula al conjunt de figures triat. Selecciona qualsevol taula esculpida inferior per combinar-la lliurement.',
      boardSyncActiveLabel: 'Sincronitzat',
      boardSyncApplyLabel: 'Usar sincronitzat',
      boardTilesLabel: 'Caselles',
      boardFrameLabel: 'Taula 3D',
      boardActiveNotePrefix: 'Taula 3D personalitzada activa:',
      items: {
        sanctum_ebony_gold: {
          name: 'Santuari Clàssic Banús i Or',
          shortName: 'Banús i Or',
          tagline: 'Les estàtues gòtiques originals de Stephen sobre l’altar d’obsidiana brunyida i filigrana daurada.',
          whiteCraft: 'Estàtues clàssiques en marbre alabastre',
          blackCraft: 'Obsidiana tallada amb rivets d’or',
          boardCraft: 'Ivori càlid i obsidiana amb marc gòtic',
        },
        lion_throne: {
          name: 'Tron dels Lleons',
          shortName: 'Tron de Lleons',
          tagline: 'Taula de marqueteria noble amb canals carmesí, medallons de lleó, urpes cantoneres i siluetes heràldiques.',
          whiteCraft: 'Boix ivori amb escuts heràldics i corones',
          blackCraft: 'Banús fumat amb remats en or antic',
          boardCraft: 'Marqueteria roure-noguera amb medallons i urpes',
        },
        citadel_cascades: {
          name: 'Ciutadella i Cascades',
          shortName: 'Ciutadella',
          tagline: 'Fortalesa en miniatura sota el tauler amb arcs, escalinates, torres de cantonada, cascades i peces octogonals.',
          whiteCraft: 'Pedra calcària monumental amb merlets tallats',
          blackCraft: 'Basalt de fortalesa amb rivets en bronze',
          boardCraft: 'Sòcol de ciutadella amb arcs i cascades',
        },
        royal_court_sculpture: {
          name: 'Cort Reial i Escultura',
          shortName: 'Cort Reial',
          tagline: 'Figures renaixentistes sobre pedestals acanalats: Rei amb espasa, Dama amb mantell, Alfil amb bàcul i Torre d’agulla.',
          whiteCraft: 'Escultures en ivori crema sobre pedestal',
          blackCraft: 'Bronze patinat fosc amb mantells daurats',
          boardCraft: 'Galeria de filigrana platejada i volutes',
        },
        imperial_marble_ruby: {
          name: 'Marbre Imperial i Rubí',
          shortName: 'Marbre i Rubí',
          tagline: 'Alt contrast palatí en marbre vetejat d’or davant pòrfir rubí amb triple anell, cúpules i gemmes.',
          whiteCraft: 'Marbre ivori vetejat amb anells d’or',
          blackCraft: 'Pòrfir rubí imperial amb corones i gemmes',
          boardCraft: 'Travertí i granat amb bisell de rubí',
        },
        clockwork_lapis_royal: {
          name: 'Rellotgeria i Lapislàtzuli Reial',
          shortName: 'Rellotgeria i Lapis',
          tagline: 'Peces mecàniques amb bases d’engranatge, Torre amb turbina, Alfil astrolabi i Peó autòmat en lapislàtzuli i or.',
          whiteCraft: 'Llautó horològic amb rodes dentades',
          blackCraft: 'Lapislàtzuli amb pirita i or imperial',
          boardCraft: 'Marc reblonat amb engranatges cantoners',
        },
      },
      boardItems: {
        citadel_cascades: {
          name: 'Taula Castell Ciutadella i Cascades',
          tagline: 'Taula fortalesa tallada de terra a tauler amb torres cantoneres de teulada cònica, muralles merletades, portals amb escalinates i 8 cascades.',
          tilesCraft: 'Pedra calcària de pati i noguera envellida',
          frameCraft: 'Fortalesa completa amb torres, escales i cascades',
        },
        lion_throne: {
          name: 'Taula Barroca Tron dels Lleons',
          tagline: 'Taula monumental amb pedestal en X lacat en carmesí i or, quatre lleons guardians esculpits en relleu, medallons i urpes cantoneres.',
          tilesCraft: 'Parquet de roure mel i noguera fosca tallada',
          frameCraft: 'Pedestal en X carmesí-or amb 4 lleons guardians',
        },
        colosseum_carved: {
          name: 'Taula Colosseu Imperial Tallat',
          tagline: 'Amfiteatre romà esculpit en fusta de roure amb tres pisos d’arcades, pilastres tallades, portals monumentals i escalinates de pedra.',
          tilesCraft: 'Parquet de roure mel i noguera imperial',
          frameCraft: '3 pisos d’arcades romanes i escalinates tallades',
        },
        emerald_malachite: {
          name: 'Taula Maragda i Malaquita Imperial',
          tagline: 'Pedestal esglaonat Art-Decó amb columnes estriades de llautó, panells de malaquita maragda vetejada i cabuixons octogonals.',
          tilesCraft: 'Alabastre vetejat i malaquita verd maragda',
          frameCraft: 'Ziggurat Art-Decó amb columnes daurades i malaquita',
        },
        glacial_crystal: {
          name: 'Taula Cristall Glacial i Plata Boreal',
          tagline: 'Base palatina de gel tallat amb agulles facetades translúcides, sòcol boreal i bisell en plata platí.',
          tilesCraft: 'Quars gebrat clar i pissarra safir àrtica',
          frameCraft: 'Palau glacial amb agulles de cristall translúcid',
        },
        jade_dynasty: {
          name: 'Taula Temple de Jade i Laca Imperial',
          tagline: 'Pavelló oriental amb columnes en laca cinabri, ràfecs de pagoda, greques daurades i discs bi de jade celadò al pedestal.',
          tilesCraft: 'Jade celadò polit i laca cinabri amb greca',
          frameCraft: 'Columnes de pagoda en laca imperial i discs de jade',
        },
        volcanic_obsidian: {
          name: 'Taula Farga Volcànica i Brasa Daurada',
          tagline: 'Pedestal atalussat de basalt cisellat amb canals de magma incandescent, grapes de bronze forjat i brasers cantoners.',
          tilesCraft: 'Travertí fumat i basalt amb fissures ambre',
          frameCraft: 'Farga de basalt amb canals de magma i bronze',
        },
        celestial_orrery: {
          name: 'Taula Observatori Celestial i Llautó',
          tagline: 'Pedestal astronòmic amb arcs de quadrant i una gran esfera armil·lar daurada sota el tauler de constel·lacions índigo.',
          tilesCraft: 'Pergamí estel·lar i índigo còsmic amb estels',
          frameCraft: 'Esfera armil·lar monumental i astrolabi de llautó',
        },
        royal_court_sculpture: {
          name: 'Taula Galeria de Filigrana Reial',
          tagline: 'Taula renaixentista en plata brunyida amb potes balustre tornejades, xambranes creuades i urna daurada central.',
          tilesCraft: 'Peltre clar raspallat i obsidiana platejada',
          frameCraft: 'Potes balustre de plata i urna reial daurada',
        },
        imperial_marble_ruby: {
          name: 'Taula Columnata Marbre i Rubí',
          tagline: 'Pedestal clàssic amb dotze columnes estriades de marbre ivori, nucli de pòrfir rubí imperial i copes daurades.',
          tilesCraft: 'Marbre ivori vetejat i pòrfir granat',
          frameCraft: 'Columnata de marbre, pòrfir rubí i or polit',
        },
        clockwork_lapis_royal: {
          name: 'Taula Rellotgeria i Lapislàtzuli Reial',
          tagline: 'Estructura horològica en lapislàtzuli amb potes turbina i grans engranatges daurats engranats sota el tauler.',
          tilesCraft: 'Ocre xampany i lapislàtzuli amb pirita daurada',
          frameCraft: 'Pedestal de lapislàtzuli amb grans engranatges',
        },
        gothic_sanctum: {
          name: 'Altar Gòtic Banús i Or',
          tagline: 'L’altar original d’obsidiana de la Catedral de Stephen amb runes daurades gravades i remats piramidals a les cantonades.',
          tilesCraft: 'Marbre alabastre càlid i obsidiana brunyida',
          frameCraft: 'Altar clàssic d’obsidiana amb runes daurades',
        },
      },
    },
    webglLostTitle: 'Context gràfic pausat',
    webglLostBody: "Restaurant l'escena 3D de la catedral...",
    manual: {
      title: "Manual d'Usuari",
      subtitle: 'Guia completa de joc, càmera, regles i dreceres del Santuari',
      closeAria: "Tancar manual d'usuari",
      backToTop: 'Tornar a dalt',
      jumpToLabel: 'Anar a:',
      anchors: {
        gameplay: [
          { id: 'manual-sec-steps', label: 'Jugades i Indicadors' },
          { id: 'manual-sec-conditions', label: 'Escac i Mat' },
          { id: 'manual-sec-ai-levels', label: 'Nivells IA i ELO' },
          { id: 'manual-sec-multiplayer', label: 'Online 1v1' },
          { id: 'manual-sec-themes', label: 'Temes 3D' },
          { id: 'manual-sec-modes', label: 'Accions' },
        ],
        controls: [
          { id: 'manual-sec-mouse', label: 'Ratolí i Teclat' },
          { id: 'manual-sec-touch', label: 'Tàctil' },
          { id: 'manual-sec-presets', label: 'Càmeres' },
        ],
        pieces: [
          { id: 'manual-sec-pieces-list', label: 'Peces' },
          { id: 'manual-sec-special', label: 'Moviments Especials' },
        ],
        stephenTips: [
          { id: 'manual-sec-golden', label: "Regles d'Or" },
          { id: 'manual-sec-training', label: 'Daniela vs. Emiliano' },
          { id: 'manual-sec-strategies', label: 'Jugades Clau' },
        ],
      },
      tabs: {
        gameplay: 'Com Jugar',
        controls: 'Controls i Càmera',
        pieces: 'Guia de Peces',
        stephenTips: 'Consells de Stephen',
        tips: 'Rendiment',
      },
      gameplay: {
        introTitle: 'Benvingut a Escacs de Stephen 3D',
        introBody:
          "Enfronta't a la intel·ligència artificial sobre un altar d'obsidiana al cor d'una catedral gòtica. Cada captura activa un duel animat cos a cos amb destrucció física de pedra esculpida.",
        stepsTitle: 'Com fer una jugada',
        steps: [
          'Fes clic (o toca en pantalla tàctil) sobre qualsevol de les teves peces per seleccionar-la.',
          'El tauler il·luminarà en blau les caselles legals disponibles i en vermell les peces enemigues que pots capturar.',
          "Fes clic a la casella de destinació per executar el moviment o l'atac cinematogràfic.",
          'Quan acabis el teu torn, la IA calcularà i executarà la seva resposta automàticament.',
        ],
        indicatorsTitle: 'Indicadors visuals del tauler',
        indicators: [
          {
            colorClass: 'manual-swatch-gold',
            label: 'Anell daurat',
            desc: 'Indica la peça seleccionada actualment.',
          },
          {
            colorClass: 'manual-swatch-blue',
            label: 'Cercle blau',
            desc: 'Casella lliure on la peça es pot moure legalment.',
          },
          {
            colorClass: 'manual-swatch-red',
            label: 'Anell carmesí',
            desc: 'Captura disponible: en seleccionar-la comença un duel cos a cos.',
          },
          {
            colorClass: 'manual-swatch-check',
            label: 'Doble cèrcol carmesí i or',
            desc: "Adverteix que el teu Rei està en Escac i s'ha de posar fora de perill immediatament.",
          },
          {
            colorClass: 'manual-swatch-defender',
            label: 'Cèrcol turquesa de resposta',
            desc: "Ressalta les peces que disposen de jugades legals per defensar o alliberar l'Escac.",
          },
        ],
        conditionsTitle: 'Escac, Escac i Mat, Ofegat i Taules',
        conditionsSubtitle: 'Reconeix d’un cop d’ull quan el Rei corre perill i com conclou una partida.',
        conditions: [
          {
            id: 'check',
            title: 'Escac',
            statusTag: 'Rei sota atac · Pot escapar',
            desc: 'El Rei està amenaçat directament. Cal apartar-lo a una casella segura, bloquejar la línia o capturar la peça atacant.',
            callout: 'Escapada legal',
          },
          {
            id: 'checkmate',
            title: 'Escac i Mat',
            statusTag: 'Fi de partida · Victòria',
            desc: "El Rei rep escac i no té cap casella d'escapada, bloqueig ni captura possible. El Rei derrotat cau sobre l'altar.",
            callout: 'Sense sortida',
          },
          {
            id: 'stalemate',
            title: 'Ofegat',
            statusTag: 'Taules · Sense jugades legals',
            desc: 'El Rei NO està en escac, però el bàndol que ha de moure no disposa de cap moviment legal. La partida acaba en empat.',
            callout: 'Sense escac',
          },
          {
            id: 'draw',
            title: 'Condicions de Taules',
            statusTag: 'Empat · Cap guanyador',
            desc: "A més de l'ofegat, els escacs contemplen tres situacions clàssiques en què cap bàndol pot forçar la victòria.",
            callout: 'Empat oficial',
          },
        ],
        drawKinds: [
          { title: 'Material insuficient', detail: 'Ex.: Rei contra Rei, o Rei i Àlfil/Cavall sols.' },
          { title: 'Triple repetició', detail: 'La mateixa posició exacta es repeteix 3 vegades.' },
          { title: 'Regla de 50 jugades', detail: '50 torns sense captures ni avenços de peó.' },
        ],
        modesTitle: 'Accions de la barra superior',
        modes: [
          {
            title: 'Jugar amb Blanques / Negres',
            desc: 'Canvia de bàndol en qualsevol moment, orienta la càmera cap a les teves peces i comença una nova partida.',
          },
          {
            title: 'Moviment IA',
            desc: 'Demana a la IA que executi immediatament el millor moviment del torn actual (útil com a pista o partida automàtica).',
          },
          {
            title: 'Nova Partida',
            desc: 'Restaura totes les estàtues sobre el tauler i reinicia els comptadors de captures.',
          },
        ],
        aiDifficultyTitle: 'Els 5 Nivells de Dificultat de la IA',
        aiDifficultyBody:
          'El joc comença a Principiant (ELO ~800) i pots canviar la força de la IA en qualsevol moment des del selector de la barra superior (o el menú mòbil), fins i tot a mitja partida.',
        ratingGuideTitle: 'Sistema de Qualificació del Santuari',
        ratingGuideBody:
          'En acabar cada partida (Escac i Mat, Ofegat o Taules), el modal «Judici del Santuari» calcula el teu rang estimat i desa el resultat a l’historial local del navegador.',
        ratingGuideFactors: [
          'Nivell de la IA enfrontada (ELO base de ~800 fins a ~2100).',
          'Desenllaç de la partida (Victòria, Taules/Ofegat o Derrota) i nombre total de jugades.',
          'Balanç de material final i precisió tàctica acumulada durant els teus torns.',
          'Progressió de rangs: Novell del Santuari → Estrateg → Tàctic → Mestre → Gran Mestre.',
        ],
        multiplayerGuideTitle: 'Multijugador Online per Sales Privades (1 vs 1)',
        multiplayerGuideBody:
          'Desafia un altre jugador en temps real compartint un codi curt del Santuari. Només se sincronitzen els moviments legals i l’estat del torn: cada navegador valida les regles i renderitza les seves pròpies animacions 3D amb màxima fluïdesa.',
        multiplayerGuideSteps: [
          'Prem «Online 1v1» a la barra superior (o al menú mòbil) i tria «Crear sala» escollint Blanques, Negres o Aleatori.',
          'Copia el codi (ex. SANTUARIO-7K4) o l’enllaç directe i comparteix-lo amb el rival perquè s’hi uneixi amb el bàndol restant.',
          'La càmera s’orienta automàticament al teu bàndol. Quan no sigui el teu torn o esperis rival, les peces queden bloquejades però pots moure lliurement la càmera i consultar l’historial.',
          'Les partides finalitzades per escac i mat, ofegat, taules, rendició o abandonament actualitzen el Judici del Santuari i l’historial local. Pots tornar al mode vs IA en qualsevol moment.',
        ],
        themesGuideTitle: 'Conjunts 3D i Taules Esculpides',
        themesGuideBody:
          'Des del botó «Temes 3D» de la barra superior (o el menú mòbil) pots triar entre 6 conjunts complets de figures esculpides i 12 taules i taulers 3D monumentals d’alçada completa (incloent Castell Ciutadella i Cascades, Taula Barroca Tron dels Lleons i Colosseu Imperial Tallat).',
        themesGuidePoints: [
          'Cada conjunt reconstrueix les siluetes 3D de les peces i pots combinar lliurement qualsevol disseny de tauler des de la pestanya «Dissenys de Tauler» mantenint un contrast òptim en totes les càmeres.',
          'Pots canviar de conjunt o de tauler abans o durant una partida (contra la IA o Online 1v1) conservant la posició exacta, el torn, les alertes d’escac i l’historial.',
          'Les geometries, materials i textures anteriors s’alliberen automàticament en GPU per preservar la fluïdesa sense fuites de memòria.',
        ],
      },
      controls: {
        mouseTitle: 'Ratolí (Escriptori)',
        mouseHint: 'Passa el cursor o clica una acció per il·luminar el control al diagrama.',
        mousePartLabels: { left: 'Esq.', right: 'Dret.', wheel: 'Roda' },
        mouseRows: [
          { id: 'left-click', input: 'Clic esquerre', action: 'Seleccionar peça o casella de destinació' },
          { id: 'left-drag', input: 'Arrossegar botó esq.', action: 'Orbitar la càmera al voltant del tauler' },
          { id: 'right-drag', input: 'Arrossegar botó dret', action: "Desplaçar (pan) l'enfocament de la càmera" },
          { id: 'shift-drag', input: 'Shift + Arrossegar', action: "Bloquejar l'òrbita o desplaçament a un eix (X o Y)" },
          { id: 'wheel', input: 'Roda del ratolí', action: 'Apropar o allunyar el zoom' },
        ],
        keyboardTitle: 'Teclat i Vol Lliure',
        keyboardGroups: {
          move: 'Vol lliure',
          elevation: 'Alçada',
          look: 'Orientació',
          ui: 'Dreceres ràpides',
        },
        keyboardRows: [
          { id: 'wasd', input: 'W A S D', action: 'Volar lliurement per la nau de la catedral' },
          { id: 'rf', input: 'R / F', action: "Pujar o baixar l'alçada de la càmera" },
          { id: 'arrows', input: '↑ ↓ ← →', action: "Girar l'orientació de la mirada" },
          { id: 'hu', input: 'H / U', action: 'Activar o desactivar mode cinema (amagar interfície)' },
          { id: 'm', input: 'M', action: "Obrir o tancar aquest manual d'usuari" },
          { id: 'esc', input: 'Esc', action: 'Tancar finestres o menús oberts' },
        ],
        touchTitle: 'Gestos Tàctils (Mòbil i Tauleta)',
        touchRows: [
          { id: 'tap', input: 'Toc simple', action: 'Seleccionar peça o moure a casella il·luminada' },
          { id: 'drag1', input: 'Arrossegar 1 dit', action: "Orbitar la càmera al voltant de l'altar" },
          { id: 'drag2', input: 'Arrossegar 2 dits', action: 'Desplaçar la vista horitzontalment' },
          { id: 'pinch', input: 'Pessigar 2 dits', action: 'Apropar o allunyar el zoom' },
        ],
        presetsTitle: 'Vistes de càmera predefinides',
        presetsNote:
          "Consell: si tornes a prémer el botó de la vista que ja està activa, la càmera s'invertirà automàticament cap a l'angle oposat.",
        presets: [
          { id: 'player', name: 'Càmera Jugador', desc: 'Perspectiva clàssica darrere les teves peces.', flipLabel: 'Inverteix Blanques / Negres' },
          { id: 'top', name: 'Zenital', desc: 'Vista aèria tàctica per analitzar diagonals i columnes.', flipLabel: 'Inverteix orientació 180°' },
          { id: 'side', name: 'Lateral', desc: "Perfil cinematogràfic arran de l'altar d'obsidiana.", flipLabel: 'Alterna Est / Oest' },
          { id: 'wide', name: 'Catedral', desc: 'Gran angular arquitectònic de la nau gòtica.', flipLabel: 'Rosassa Nord / Tríptic Sud' },
        ],
      },
      pieces: {
        intro:
          'Cada targeta inclou un mini-tauler amb les caselles vàlides il·luminades en daurat, la direcció de moviment i les captures de cada peça.',
        valueHeader: 'Valor',
        legendMove: 'Moviment vàlid',
        legendCapture: 'Captura / amenaça',
        legendSpecial: 'Moviment especial',
        specialRulesTitle: 'Moviments especials dels escacs',
        specialRulesSubtitle: 'Alterna entre la posició inicial i el resultat en cada diagrama per veure com s’executa cada jugada.',
        specialRules: [
          {
            id: 'castling',
            title: 'Enroc (curt i llarg)',
            desc: "Si el Rei i la Torre no s'han mogut, no hi ha peces entre ells i el Rei no està ni passa per escac, el Rei avança dues caselles i la Torre salta al seu costat.",
            beforeLabel: 'Abans',
            afterLabel: 'Enrocat',
          },
          {
            id: 'en_passant',
            title: 'Captura al pas (En Passant)',
            desc: 'Quan un peó rival avança dues caselles des de la seva fila inicial i queda al costat del teu, el pots capturar en diagonal just al torn immediat següent.',
            beforeLabel: 'Avenç doble',
            afterLabel: 'Al pas',
          },
          {
            id: 'promotion',
            title: 'Coronació',
            desc: "Quan un Peó arriba a la vuitena fila enemiga, corona i es transforma en una poderosa Dama esculpida (automàtica al tauler 3D).",
            beforeLabel: 'A 7a fila',
            afterLabel: 'Coronat',
          },
        ],
        items: [
          {
            id: 'king',
            symbol: '♔',
            name: 'Rei',
            value: 'Vital',
            movement: 'Es desplaça 1 casella en qualsevol direcció.',
            special: "No pot quedar en escac. Pot fer l'enroc amb una torre que no s'hagi mogut.",
          },
          {
            id: 'queen',
            symbol: '♕',
            name: 'Dama',
            value: '9 pts',
            movement: 'Qualsevol nombre de caselles en línia recta o en diagonal.',
            special: 'La peça més poderosa del tauler tant en atac com en defensa.',
          },
          {
            id: 'rook',
            symbol: '♖',
            name: 'Torre',
            value: '5 pts',
            movement: 'Qualsevol nombre de caselles en horitzontal o vertical.',
            special: "Controla columnes obertes i participa en l'enroc amb el Rei.",
          },
          {
            id: 'bishop',
            symbol: '♗',
            name: 'Àlfil',
            value: '3 pts',
            movement: 'Qualsevol nombre de caselles en diagonal.',
            special: 'Es manté sempre sobre caselles del seu color inicial.',
          },
          {
            id: 'knight',
            symbol: '♘',
            name: 'Cavall',
            value: '3 pts',
            movement: 'Salta en forma de «L» (2 caselles en un eix i 1 en el perpendicular).',
            special: "És l'única peça capaç de saltar per sobre d'altres peces.",
          },
          {
            id: 'pawn',
            symbol: '♙',
            name: 'Peó',
            value: '1 pt',
            movement: 'Avança 1 casella endavant (o 2 en el seu primer moviment).',
            special: "Captura en diagonal cap endavant i corona en Dama en arribar al final.",
          },
        ],
      },
      stephenTips: {
        introTitle: 'Consells de Stephen: Jugades Estratègiques Clàssiques',
        introBody:
          "Explora cada jugada pas a pas sobre el seu mini-tauler interactiu: observa les fletxes d'atac, les peces clau i les caselles crítiques abans de portar-les a l'altar 3D.",
        filterAll: 'Totes les estratègies',
        notationLabel: 'Seqüència',
        goalLabel: 'Objectiu',
        tipLabel: 'Consell de Stephen',
        stepLabel: (current, total) => `Pas ${current} / ${total}`,
        prevStepAria: 'Pas anterior',
        nextStepAria: 'Pas següent',
        legendAttack: 'Atac / amenaça',
        legendMove: 'Jugada clau',
        legendCritical: 'Casella crítica',
        goldenRulesTitle: 'Les 3 regles d’or de Stephen per a principiants',
        goldenRules: [
          {
            title: '01. Domina el centre',
            desc: 'Ocupa i controla e4, d4, e5 i d5 des del primer torn per donar màxima mobilitat a totes les peces.',
          },
          {
            title: '02. Desenvolupa abans d’atacar',
            desc: 'Treu els cavalls i els àlfils a caselles actives abans de llançar atacs solitaris amb la Dama.',
          },
          {
            title: '03. Protegeix el Rei aviat',
            desc: 'Fes l’enroc ben d’hora per posar a resguard el Rei i connectar les dues Torres a la primera fila.',
          },
        ],
        categories: [
          {
            id: 'openings',
            title: 'Obertures Clàssiques',
            subtitle: 'Estructures contrastades durant segles per començar cada partida amb avantatge i seguretat.',
            plays: [
              {
                id: 'italian',
                name: 'Obertura Italiana (Giuoco Piano)',
                notation: '1. e4 e5  2. Cf3 Cc6  3. Ac4',
                level: 'Principiant',
                side: 'Blanques',
                goal: 'Controlar el centre ràpidament, apuntar a la casella dèbil f7 i preparar un enroc curt immediat.',
                stephenNote: 'És la millor obertura per començar: cada jugada treu una peça nova i evita trampes innecessàries.',
                stepCaptions: [
                  '1. e4 e5 — Ambdós bàndols reclamen el centre.',
                  '2. Cf3 Cc6 — El cavall ataca e5 i les negres el defensen.',
                  '3. Ac4 — L’àlfil apunta directament a la casella dèbil f7.',
                ],
              },
              {
                id: 'ruy_lopez',
                name: 'Obertura Espanyola (Ruy López)',
                notation: '1. e4 e5  2. Cf3 Cc6  3. Ab5',
                level: 'Intermedi',
                side: 'Blanques',
                goal: 'Pressionar el cavall de c6 que defensa el peó central e5 per guanyar iniciativa duradora.',
                stephenNote: "No canviïs l'àlfil de seguida; mantenir la tensió obliga el rival a defensar amb precisió.",
                stepCaptions: [
                  '1. e4 e5 — Lluita clàssica pel centre.',
                  '2. Cf3 Cc6 — Pressió inicial sobre el peó d’e5.',
                  '3. Ab5 — L’àlfil pressiona el defensor Cc6 (atac indirecte a e5).',
                ],
              },
              {
                id: 'queens_gambit',
                name: 'Gambit de Dama',
                notation: '1. d4 d5  2. c4',
                level: 'Principiant',
                side: 'Blanques',
                goal: 'Oferir temporalment el peó c4 per desviar el peó central negre de d5 i conquerir el centre.',
                stephenNote: 'No és un sacrifici real: si accepten amb dxc4, recuperaràs el peó amb més espai i millor desenvolupament.',
                stepCaptions: [
                  '1. d4 d5 — Ocupació simètrica de la columna central d.',
                  '2. c4 — El peó desafia d5 per conquerir el centre e4-d4.',
                ],
              },
              {
                id: 'sicilian',
                name: 'Defensa Siciliana',
                notation: '1. e4 c5',
                level: 'Intermedi',
                side: 'Negres',
                goal: 'Lluitar pel centre des del flanc de dama per crear partides dinàmiques i contraatacs ràpids.',
                stephenNote: 'Ideal quan jugues amb negres i no vols limitar-te a defensar: busca obrir la columna «c» per a la Torre.',
                stepCaptions: [
                  '1. e4 — Les blanques ocupen el centre amb el peó de rei.',
                  '1... c5 — Les negres controlen d4 des del flanc per contraatacar.',
                ],
              },
            ],
          },
          {
            id: 'tactics',
            title: 'Patrons Tàctics Essencials',
            subtitle: 'Cops tàctics que apareixen en gairebé totes les partides i et permeten guanyar peces decisives.',
            plays: [
              {
                id: 'fork',
                name: 'La Forquilla (Atac Doble)',
                notation: 'Ex.: Cc7+ (ataca Rei i Torre)',
                level: 'Principiant',
                side: 'Ambdós bàndols',
                goal: 'Atacar dues o més peces valuoses alhora amb una sola peça perquè el rival només en pugui salvar una.',
                stephenNote: 'El Cavall és el rei de la forquilla perquè salta obstacles i el seu atac no es pot bloquejar.',
                stepCaptions: [
                  'Posició prèvia: el cavall a b5 vigila la casella crítica c7.',
                  'Cc7+ — Forquilla reial: fa escac al Rei d’e8 i amenaça la Torre d’a8.',
                ],
              },
              {
                id: 'pin',
                name: 'La Clavada (Pin)',
                notation: 'Ex.: Ag5 clavant Cf6 davant Dd8',
                level: 'Principiant',
                side: 'Ambdós bàndols',
                goal: 'Immobilitzar una peça enemiga perquè, si es mou, deixaria exposat el Rei o una peça de més valor.',
                stephenNote: 'Quan clavis una peça rival, no la capturis de seguida: acumula més atacants (peó o cavall) sobre ella.',
                stepCaptions: [
                  'El cavall negre a f6 protegeix el centre davant la seva Dama a d8.',
                  'Ag5 — L’àlfil clava el cavall f6 contra la Dama negra a d8.',
                ],
              },
              {
                id: 'discovered',
                name: 'L’Atac Descobert',
                notation: 'Ex.: Ah7+ obre l’atac de Te1 sobre De7',
                level: 'Intermedi',
                side: 'Ambdós bàndols',
                goal: "Apartar una peça per revelar l'atac ocult d'una Torre, Àlfil o Dama situada al darrere.",
                stephenNote: 'Si la peça que s’aparta fa escac al mateix temps, tindràs un torn lliure per capturar la peça amenaçada.',
                stepCaptions: [
                  'Bateria oculta: l’àlfil a e5 tapa la columna de la Torre a e1.',
                  'Ah7+ — L’àlfil s’aparta fent escac i descobreix la Torre sobre De7.',
                ],
              },
              {
                id: 'skewer',
                name: 'L’Enfilada (Raigs X)',
                notation: 'Ex.: Th1+ obliga el Rei a cedir la Dama al darrere',
                level: 'Intermedi',
                side: 'Ambdós bàndols',
                goal: 'El contrari de la clavada: atacar primer la peça més valuosa per capturar la que hi ha darrere quan fugi.',
                stephenNote: 'Para molta atenció a files i diagonals als finals: una sola Torre o Àlfil pot decidir la partida.',
                stepCaptions: [
                  'Rei i Dama negres estan alineats a la mateixa columna h.',
                  'Th1+ — El Rei s’ha d’apartar i la Torre captura la Dama a h8.',
                ],
              },
            ],
          },
          {
            id: 'checkmates',
            title: 'Mats Cèlebres i Defenses Clau',
            subtitle: 'Coneix aquests patrons per rematar partides guanyades i evitar caure en trampes primerenques.',
            plays: [
              {
                id: 'scholars_mate',
                name: 'Mat del Pastor',
                notation: '1. e4 e5  2. Ac4 Cc6  3. Dh5 Cf6?  4. Dxf7#',
                level: 'Principiant',
                side: 'Atac / Defensa',
                goal: "Concentrar Dama i Àlfil sobre el peó f7, protegit únicament pel Rei a l'inici de la partida.",
                stephenNote: 'Si te l’intenten fer, defensa e5 amb Cc6 i bloqueja Dh5 amb g6 seguit de Cf6: castigaràs la seva Dama.',
                stepCaptions: [
                  '2. Ac4 Cc6 — L’àlfil blanc apunta a la casella dèbil f7.',
                  '3. Dh5 Cf6? — Les negres ignoren l’amenaça sobre f7.',
                  '4. Dxf7# — Escac i mat: la Dama està defensada per l’Àlfil de c4.',
                ],
              },
              {
                id: 'back_rank',
                name: 'Mat del Passadís',
                notation: 'Ex.: Te8# (Rei tancat rere f7-g7-h7)',
                level: 'Principiant',
                side: 'Mig joc / Final',
                goal: "Fer escac i mat amb una Torre o Dama a l'última fila quan els mateixos peons del Rei li impedeixen escapar.",
                stephenNote: 'Un cop superada l’obertura, crea una «finestra de sortida» avançant h3 o g3 (h6 o g6) per al Rei.',
                stepCaptions: [
                  'El Rei negre està enrocat sense casella de sortida rere f7-g7-h7.',
                  'Te8# — La Torre envaeix la 8a fila i fa escac i mat imparable.',
                ],
              },
              {
                id: 'ladder_mate',
                name: "Mat de l'Escala",
                notation: 'Dues Torres alternant files fins a la 8a',
                level: 'Principiant',
                side: 'Final',
                goal: 'Empènyer progressivament el Rei solitari cap a la vora del tauler tallant-li una fila amb cada Torre.',
                stephenNote: 'Mantén les dues Torres separades en columnes diferents perquè el Rei rival no les pugui atacar alhora.',
                stepCaptions: [
                  'Ta7 talla la 7a fila impedint que el Rei negre baixi.',
                  'Tb8# — La segona Torre remata a la 8a fila sense escapada.',
                ],
              },
              {
                id: 'fools_mate',
                name: 'Mat del Boig (Trampa a evitar)',
                notation: '1. f3 e5  2. g4?? Dh4#',
                level: 'Principiant',
                side: 'Defensa essencial',
                goal: "L'escac i mat més ràpid possible dels escacs (en 2 jugades) en debilitar la diagonal e1–h4.",
                stephenNote: 'No obris mai els peons «f» i «g» sense necessitat a l’obertura; protegeixen el flanc més fràgil del Rei.',
                stepCaptions: [
                  '1. f3 e5  2. g4?? — Les blanques obren fatalment la diagonal e1–h4.',
                  '2... Dh4# — La Dama negra fa escac i mat en només dues jugades.',
                ],
              },
            ],
          },
        ],
        trainingMatch: {
          title: "Partida d'Entrenament: Daniela Sophia vs. Emiliano",
          subtitle: "Repassa jugada a jugada una partida didàctica completa: obertura clàssica, seguretat del Rei, ruptura central i rematada tàctica.",
          playersMeta: 'Blanques: Daniela Sophia · Negres: Emiliano · Pràctica guiada (8 passos)',
          prevLabel: 'Anterior',
          nextLabel: 'Següent',
          resetLabel: 'Reiniciar',
          movesHeading: 'Seqüència de jugades',
          lessonLabel: 'Clau de Stephen',
          keyLearningTitle: 'Aprenentatge clau de la partida',
          keyLearningBody:
            'Daniela Sophia va aplicar les 3 regles d’or: va ocupar el centre, va desenvolupar les peces i va enrocar aviat. Emiliano va buscar una clavada prematura sense protegir primer el seu Rei, la qual cosa va permetre el sacrifici sobre la casella crítica f7 i la recuperació amb avantatge decisiu.',
          boardAriaPrefix: "Partida d'entrenament Daniela Sophia contra Emiliano",
          steps: [
            {
              moveLabel: '1. e4 e5',
              phase: 'Control del centre',
              title: 'Lluita immediata pel centre',
              commentary:
                'Daniela Sophia (Blanques) ocupa el centre amb e4 obrint pas a la Dama i l’Àlfil. Emiliano (Negres) respon amb simetria clàssica a e5 per no cedir espai.',
              lesson: 'Des del primer moviment, disputa les quatre caselles centrals (e4, d4, e5, d5).',
            },
            {
              moveLabel: '2. Cf3 Cc6',
              phase: 'Desenvolupament i defensa',
              title: 'Atacar i defensar desenvolupant peces',
              commentary:
                'Daniela treu el Cavall a f3 atacant el peó central e5. Emiliano manté la calma i defensa e5 de manera natural desenvolupant el seu Cavall a c6.',
              lesson: 'Sempre que puguis, defensa els teus peons traient una peça nova en lloc de retrocedir.',
            },
            {
              moveLabel: '3. Ac4 Ac5',
              phase: 'Obertura Italiana',
              title: 'Diagonals actives cap a f7 i f2',
              commentary:
                "Tots dos àlfils surten a caselles òptimes apuntant als peons més febles de l'inici (f7 i f2) i deixant lliure la primera fila per poder enrocar.",
              lesson: 'La casella f7 (i f2 per a blanques) només la protegeix el Rei al principi: vigila-la sempre.',
            },
            {
              moveLabel: '4. O-O d6',
              phase: 'Seguretat del Rei',
              title: 'Enroc primerenc davant una defensa sòlida',
              commentary:
                'Daniela posa a resguard el Rei amb l’enroc curt i activa la Torre a la columna «f». Emiliano reforça el centre amb d6 i obre la diagonal al seu Àlfil de caselles clares.',
              lesson: 'Enrocar aviat protegeix el Rei i prepara les Torres per actuar per les columnes centrals.',
            },
            {
              moveLabel: '5. c3 Ag4?',
              phase: 'Plans i clavada relativa',
              title: 'Preparació central i una clavada prematura',
              commentary:
                'Daniela juga c3 per preparar l’avenç d4. Emiliano clava el Cavall de f3 amb Ag4, però retarda el desenvolupament del flanc de rei deixant el Rei encara al centre.',
              lesson: 'Una clavada sobre la Dama és relativa (no immobilitza legalment la peça) i deixa altres caselles exposades.',
            },
            {
              moveLabel: '6. d4 exd4 7. cxd4 Ab6',
              phase: 'Ruptura central',
              title: 'Domini del centre guanyant temps',
              commentary:
                'Daniela executa la ruptura d4; després dels canvis aconsegueix una parella ideal de peons a d4 i e4 mentre obliga l’Àlfil d’Emiliano a retirar-se a b6.',
              lesson: 'Quan el teu Rei ja és segur i el rival segueix al centre, obrir línies sol afavorir-te.',
            },
            {
              moveLabel: '8. Axf7+! Rxf7',
              phase: 'Cop tàctic a f7',
              title: "Sacrifici d'atracció sobre el Rei exposat",
              commentary:
                'Daniela detecta el punt feble i sacrifica l’Àlfil a f7 amb escac. Emiliano ha de capturar amb el Rei (Rxf7), quedant exposat a l’atac coordinat de Cavall i Dama.',
              lesson: 'El sacrifici a f7 funciona quan un escac immediat permet recuperar material i desprotegir el Rei.',
            },
            {
              moveLabel: '9. Cg5+ Re8 10. Dxg4',
              phase: 'Definició tàctica',
              title: 'Trencament de la clavada amb escac i avantatge guanyador',
              commentary:
                'Amb Cg5+, Daniela trenca la clavada fent escac al Rei a f7 (el Cavall queda defensat per l’Àlfil de c1). Quan Emiliano fuig a e8, la Dama blanca captura l’Àlfil a g4 amb peó de més i atac decisiu.',
              lesson: 'Un escac intermedi et dona iniciativa total: obliga el rival a salvar el Rei abans de respondre.',
            },
          ],
        },
      },
      tips: {
        performanceTitle: 'Optimitzacions integrades',
        performanceItems: [
          'Càrrega paral·lela d’actius 3D: la catedral i les 6 estàtues esculpides es descarreguen i descomprimeixen simultàniament.',
          'Bucle de renderització sense fuites de memòria: les geometries de ressaltat, fragments de pedra i vectors de càmera es reutilitzen sense assignacions per fotograma.',
          'Estalvi energètic intel·ligent: el motor pausa automàticament el renderitzat 3D quan canvies de pestanya al navegador.',
          'Adaptació automàtica de resolució i ombres segons la capacitat gràfica del teu dispositiu.',
        ],
        cinematicTitle: 'Mode Cinema i exploració',
        cinematicBody:
          'Prem la tecla H (o el botó «Amagar UI») per netejar la pantalla del tot i gaudir de la catedral gòtica, els brasers amb flames volumètriques i els duels sense distraccions. La càmera detecta automàticament les columnes i l’altar per evitar travessar la geometria.',
        strategyTitle: 'Consells ràpids per vèncer la IA',
        strategyItems: [
          "Controla les quatre caselles centrals (e4, d4, e5, d5) a l'obertura.",
          'Desenvolupa cavalls i àlfils abans de llançar atacs prematurs amb la Dama.',
          'Protegeix el teu Rei enrocant aviat i mantén les peces defensades entre si.',
        ],
      },
    },
  },

  en: {
    code: 'en',
    nativeName: 'English',
    shortLabel: 'EN',
    htmlLang: 'en',
    pageTitle: 'Stephen Chess 3D',
    pageDescription:
      'Interactive 3D Gothic Cathedral Stephen Chess with sculpted stone pieces, cinematic melee captures, stone shatter physics, and single-player AI.',
    brandTitle: 'Stephen Chess',
    loaderInitial: 'Summoning Sanctum Architecture & Sculpted Pieces...',
    loaderCathedral: 'Cathedral Architecture Loaded...',
    loaderPiece: (key: string) => {
      const names: Record<string, string> = {
        pawn: 'Pawn',
        rook: 'Rook',
        knight: 'Knight',
        bishop: 'Bishop',
        queen: 'Queen',
        king: 'King',
      };
      return `Summoned ${names[key] || key} Statue...`;
    },
    pieceNames: {
      pawn: 'Pawn',
      rook: 'Rook',
      knight: 'Knight',
      bishop: 'Bishop',
      queen: 'Queen',
      king: 'King',
    },
    pieceInitials: {
      king: 'K',
      queen: 'Q',
      rook: 'R',
      bishop: 'B',
      knight: 'N',
      pawn: '',
    },
    sideWhite: 'White',
    sideBlack: 'Black',
    turnWhite: 'White to Move',
    turnBlack: 'Black to Move',
    checkSuffix: '(Check!)',
    aiSuffix: '(AI)...',
    checkmateTurn: (winner) =>
      `Checkmate — ${winner === 'w' ? 'White' : 'Black'} Wins`,
    stalemateTurn: 'Stalemate — Draw',
    playingAs: (color) =>
      `Playing as ${color === 'w' ? 'White' : 'Black'}`,
    playAs: (color) => (color === 'w' ? 'Play as White' : 'Play as Black'),
    aiMove: 'AI Move',
    newGame: 'New Game',
    camPlayer: 'Player Cam',
    camTop: 'Overhead',
    camSide: 'Side',
    camWide: 'Cathedral',
    hideUI: 'Hide UI [H]',
    showUI: 'Show UI [H]',
    showUIShort: 'Show UI',
    manualBtn: 'Manual',
    historyBtn: 'History',
    historyTitle: 'Move History',
    historyEmpty: 'No moves have been played in this match yet.',
    historyMovesCount: (count) => `${count} ${count === 1 ? 'move' : 'moves'}`,
    historyCloseAria: 'Close move history',
    replayCaptureBtn: 'Replay Capture',
    replayingCaptureBtn: 'Replaying...',
    controlsBtn: 'Controls',
    closeBtn: 'Close',
    closeWithIcon: 'Close ✕',
    mobileGameActions: 'Game Actions',
    mobileCameraViews: 'Camera Views',
    mobileTapToFlip: 'Tap active view to flip',
    mobileDisplaySection: 'Display & Help',
    mobileLanguageSection: 'Language',
    languageLabel: 'Interface language',
    tooltips: {
      sideToggle: 'Switch between Playing as White and Playing as Black',
      aiMove: 'Let the AI make the next move immediately',
      reset: 'Start a fresh game on the altar',
      camPlayer: 'Player Camera (Click again to flip White / Black view)',
      camTop: 'Overhead Board View (Click again to flip White / Black orientation)',
      camSide: 'Side Profile View (Click again to switch East / West side)',
      camWide: 'Wide Cathedral View (Click again to switch North Rose / South Narthex)',
      hideUI: 'Toggle HUD visibility (Shortcut: H)',
      showUI: 'Show HUD Controls',
      manual: 'Open the User Manual (Shortcut: M)',
      history: 'Show or hide the live move history for the current match',
      replayCapture: 'Replay the last cinematic capture on the altar',
      aiDifficulty: 'Choose the AI difficulty level (changeable before or during a match)',
    },
    desktopHintPrefix: 'Controls:',
    desktopHintItems: [
      'Click Piece to Move',
      'Left-Drag: Orbit',
      'Right-Drag: Pan',
      'Scroll: Zoom',
      'WASD + R/F: Fly Cam',
      'H: Hide UI',
      'M: Manual',
    ],
    mobileHintPrefix: 'Touch:',
    mobileHintItems: [
      'Tap Piece to Move',
      '1-Finger Drag: Orbit',
      '2-Finger Drag: Pan',
      'Pinch: Zoom',
    ],
    capturedSummary: (w, b) => `Captured — White: ${w} | Black: ${b}`,
    aiThinkingSuffix: '(AI thinking...)',
    drawTurn: 'Draw — Insufficient Material',
    aiDifficultyLabel: 'AI Level',
    mobileDifficultySection: 'AI Difficulty',
    aiLevels: {
      beginner: {
        name: 'Beginner',
        shortName: 'Beginner',
        eloLabel: 'ELO ~800',
        desc: 'Fast replies with frequent oversights and shallow search — ideal for learning.',
      },
      apprentice: {
        name: 'Apprentice',
        shortName: 'Apprent.',
        eloLabel: 'ELO ~1100',
        desc: 'Solid fundamentals with occasional tactical slips that reward alert play.',
      },
      intermediate: {
        name: 'Intermediate',
        shortName: 'Interm.',
        eloLabel: 'ELO ~1400',
        desc: 'Balanced play that capitalizes on safe captures, development, and center control.',
      },
      advanced: {
        name: 'Advanced',
        shortName: 'Advanced',
        eloLabel: 'ELO ~1750',
        desc: 'Deeper Minimax/Alpha-Beta search, positional pressure, and active King defense.',
      },
      grandmaster: {
        name: 'Grandmaster',
        shortName: 'G. Master',
        eloLabel: 'ELO ~2100',
        desc: 'Maximum time-sliced async analysis with strict positional evaluation and smooth FPS.',
      },
    },
    checkmateOrnament: '✦   Sanctum Judgment   ✦',
    checkmateTitle: 'Checkmate',
    checkmateSubtitle: (winner, defeated) =>
      `${winner === 'w' ? 'White' : 'Black'} Triumphs • The ${
        defeated === 'w' ? 'White' : 'Black'
      } King Has Fallen`,
    stalemateTitle: 'Stalemate',
    stalemateSubtitle: 'Draw in the Sanctum • No legal moves remaining',
    drawTitle: 'Draw',
    drawSubtitle: 'Official tie • Neither side can force checkmate',
    checkmateReplay: 'Replay Fatality',
    checkmateNewGame: 'New Game',
    checkmateDismiss: 'Dismiss',
    fatality: {
      kickerFinish: 'SANCTUM SENTENCE',
      finishHimTitle: 'FINISH HIM!',
      finishHimSub: 'THE KING IS DOOMED',
      kickerFatality: 'ROYAL OBLITERATION',
      fatalityTitle: 'FATALITY',
      fatalitySub: 'CHECKMATE',
    },
    resignationTitle: 'Resignation',
    resignationSubtitle: (winner, defeated) =>
      `${winner === 'w' ? 'White' : 'Black'} Wins • ${
        defeated === 'w' ? 'White' : 'Black'
      } Resigned`,
    abandonmentTitle: 'Victory by Abandonment',
    abandonmentSubtitle: (winner) =>
      `${winner === 'w' ? 'White' : 'Black'} Wins • Opponent Left the Room`,
    online: {
      hudBtn: 'Online 1v1',
      hudBtnActive: (code) => `Room ${code.replace('SANTUARIO-', '')}`,
      hudTooltip: 'Online 1v1 Private Rooms Multiplayer',
      mobileSectionLabel: 'Online Multiplayer (1v1)',
      modalTitle: 'Online Multiplayer',
      modalSubtitle: 'Create a private room or join with a code for a turn-based 1v1 Sanctum duel.',
      closeAria: 'Close multiplayer panel',
      createTabTitle: 'Create private room',
      createDesc: 'Generate a short Sanctum code, pick your side, and share the invite link with your rival.',
      sidePickLabel: 'Starting side',
      sideWhite: 'White',
      sideBlack: 'Black',
      sideAuto: 'Random',
      createBtn: 'Create Room',
      creatingBtn: 'Creating room...',
      joinTabTitle: 'Join room',
      joinDesc: 'Enter a shared room code to claim the remaining side and start the match.',
      codeInputLabel: 'Room code',
      codeInputPlaceholder: 'SANTUARIO-7K4',
      joinBtn: 'Join Room',
      joiningBtn: 'Connecting...',
      activeRoomTitle: 'Active private room',
      roomCodeLabel: 'Room code',
      yourSideLabel: 'Your side',
      copyCodeBtn: 'Copy code',
      copyLinkBtn: 'Copy link',
      copiedFeedback: 'Copied to clipboard',
      enterBoardBtn: 'View board',
      returnToAiBtn: 'Return to AI Mode',
      resignBtn: 'Resign',
      resignConfirmPrompt: 'Confirm resignation from this match?',
      resignConfirmYes: 'Yes, resign',
      resignConfirmCancel: 'Cancel',
      rematchBtn: 'Request rematch',
      rematchPendingBtn: 'Waiting for opponent to accept...',
      rematchOpponentAsked: 'Your opponent requested a rematch. Click to accept.',
      statusWaiting: 'Waiting for the second player to join...',
      statusWaitingTurn: 'Waiting for opponent...',
      statusConnectedBoth: 'Both players connected • Match in progress',
      statusYourTurn: 'Your turn',
      statusOpponentTurn: "Opponent's turn",
      statusOpponentDisconnected: 'Opponent disconnected — waiting for reconnect (15s)...',
      statusReconnecting: 'Connection interrupted — reconnecting to room...',
      statusConnectionLost: 'Lost connection to the room server.',
      statusFinished: 'Match finished in this room',
      modeBadgeOnline: (code, side) =>
        `${code.replace('SANTUARIO-', '')} · ${side === 'w' ? 'White' : 'Black'}`,
      ratingOpponentLabel: 'Opponent',
      ratingOpponentOnlineValue: 'Online 1v1',
      authChecking: 'Checking Sanctum session...',
      authTitle: 'Sign in to play Online 1v1',
      authDesc:
        'Sign in with your Google account to create or join private rooms synced in real time with Firestore.',
      authGoogleBtn: 'Sign in with Google',
      authSigningInBtn: 'Signing in...',
      authSignedInLabel: 'Signed in as',
      authSignOutBtn: 'Sign out',
      authErrorPopup:
        'Could not complete Google sign-in. Make sure pop-ups are allowed and try again.',
      errors: {
        ROOM_NOT_FOUND: 'That room code does not exist or has expired.',
        ROOM_FULL: 'This room already has 2 players.',
        INVALID_CODE: 'Enter a valid room code (e.g. SANTUARIO-7K4).',
        NOT_YOUR_TURN: 'It is not your turn yet.',
        WAITING_OPPONENT: 'Wait until the second player joins before moving.',
        ILLEGAL_MOVE: 'Move rejected by server rules validation.',
        GAME_ALREADY_OVER: 'The match in this room has already ended.',
        CONNECTION_LOST: 'Could not reach the room server. Check your connection.',
        SERVER_BUSY: 'Could not allocate a free room code. Please try again shortly.',
        FIREBASE_NOT_CONFIGURED:
          'Online 1v1 requires configuring the VITE_FIREBASE_* environment variables for Firebase Firestore.',
        AUTH_REQUIRED: 'Sign in with Google to create or join a private room.',
        UNKNOWN: 'An unexpected network error occurred.',
      },
    },
    rating: {
      sectionTitle: 'Player Performance Rating',
      eloLabel: 'Estimated ELO',
      vsAiLabel: 'Against AI',
      movesLabel: 'Moves',
      accuracyLabel: 'Accuracy',
      materialLabel: 'Material',
      ranks: {
        novice: 'Sanctum Novice',
        strategist: 'Strategist',
        tactician: 'Tactician',
        master: 'Master',
        grandmaster: 'Grandmaster',
      },
      feedbacks: {
        win_brilliant: 'Masterful victory: you commanded the altar with crisp calculation and a decisive finish.',
        win_solid: 'Solid triumph in the Sanctum: you converted your advantages cleanly through checkmate.',
        draw_balanced: 'Tightly contested match: you defended resolutely and neutralized every threat.',
        loss_resilient: 'Valiant resistance: you fought deep into the game; sharpen one tactical turn for the rematch.',
        loss_learning: "Valuable training match: apply Stephen's Golden Rules to shelter your King and control the center.",
      },
      historyTitle: 'Local match history',
      historyToggleShow: (count) => `Local history (${count})`,
      historyToggleHide: 'Hide history',
      historyEmpty: 'No finished matches recorded in this browser yet.',
      historyClear: 'Clear history',
      outcomes: {
        win: 'Victory',
        draw: 'Draw',
        stalemate: 'Stalemate',
        loss: 'Defeat',
      },
    },
    visualThemes: {
      hudBtn: '3D Themes',
      hudTooltip: 'Switch board, piece craftsmanship, and lighting theme without resetting the match',
      mobileSectionLabel: '3D Visual Theme',
      modalTitle: 'Sanctum 3D Sculpted Sets',
      modalSubtitle:
        '6 cohesive collections featuring distinct 3D piece sculptures, custom architectural board frames, and balanced lighting for every camera.',
      closeAria: 'Close 3D set selector',
      activeLabel: 'Active set',
      applyLabel: 'Apply set',
      preserveMatchNote:
        'Switching sets hot-swaps the 3D piece models and board architecture immediately without resetting the position, turn, or move history.',
      whiteArmyLabel: 'Light side',
      blackArmyLabel: 'Dark side',
      boardCraftLabel: '3D Board',
      tabSetsLabel: '3D Sets (6)',
      tabBoardsLabel: '3D Tables & Boards (12)',
      newBadgeLabel: 'New',
      boardSyncTitle: 'Synced with 3D Set',
      boardSyncDesc:
        'Automatically matches the chess table to your selected piece set. Pick any sculpted 3D table below to mix and match freely.',
      boardSyncActiveLabel: 'Synced',
      boardSyncApplyLabel: 'Use synced',
      boardTilesLabel: 'Squares',
      boardFrameLabel: '3D Table',
      boardActiveNotePrefix: 'Custom 3D table active:',
      items: {
        sanctum_ebony_gold: {
          name: 'Classic Sanctum Ebony & Gold',
          shortName: 'Ebony & Gold',
          tagline: 'Stephen’s original rigged Gothic statues atop the polished obsidian altar and gilded filigree frame.',
          whiteCraft: 'Classic sculpted alabaster statues',
          blackCraft: 'Carved obsidian with gilded trim',
          boardCraft: 'Warm ivory & obsidian Gothic frame',
        },
        lion_throne: {
          name: 'Throne of Lions',
          shortName: 'Throne of Lions',
          tagline: 'Ornate marquetry table with crimson-enamel channels, lion medallions, paw corners, and noble heraldic silhouettes.',
          whiteCraft: 'Ivory boxwood with heraldic shields & crowns',
          blackCraft: 'Smoked ebony with antique gold finials',
          boardCraft: 'Oak & walnut marquetry with lion medallions',
        },
        citadel_cascades: {
          name: 'Citadel & Cascades',
          shortName: 'Citadel',
          tagline: 'Miniature fortress base tucked beneath the board with arched walls, stairways, corner watchtowers, cascades, and octagonal pieces.',
          whiteCraft: 'Monumental limestone with carved battlements',
          blackCraft: 'Fortress basalt with aged bronze trim',
          boardCraft: 'Carved citadel skirt with arches & cascades',
        },
        royal_court_sculpture: {
          name: 'Royal Court & Sculpture',
          shortName: 'Royal Court',
          tagline: 'Renaissance figurines on fluted pedestals: sword-bearing King, mantled Queen, crosier Bishop, and spire Watchtower.',
          whiteCraft: 'Cream ivory court sculptures on pedestals',
          blackCraft: 'Patinated bronze with gilded royal mantles',
          boardCraft: 'Silver-filigree gallery with corner scrolls',
        },
        imperial_marble_ruby: {
          name: 'Imperial Marble & Ruby',
          shortName: 'Marble & Ruby',
          tagline: 'High-contrast palatial elegance: gold-veined ivory marble against crimson ruby porphyry with triple rings and jeweled domes.',
          whiteCraft: 'Gold-veined ivory marble with triple collars',
          blackCraft: 'Imperial ruby porphyry with jeweled crowns',
          boardCraft: 'Travertine & garnet stone with ruby bezel',
        },
        clockwork_lapis_royal: {
          name: 'Clockwork & Royal Lapis',
          shortName: 'Clockwork Lapis',
          tagline: 'Horological brass & pyrite-veined lapis pieces with cogwheel bases, turbine Rook, astrolabe Bishop, and automaton Pawn.',
          whiteCraft: 'Horological champagne brass & cog bases',
          blackCraft: 'Royal lapis lazuli with pyrite & gold gears',
          boardCraft: 'Riveted bezel with corner clockwork gears',
        },
      },
      boardItems: {
        citadel_cascades: {
          name: 'Citadel & Cascades Castle Table',
          tagline: 'Full-height floor-to-board carved fortress table with conical corner watchtowers, crenellated ramparts, arched gates, staircases, and 8 waterfalls.',
          tilesCraft: 'Courtyard limestone & aged dark walnut',
          frameCraft: 'Full castle pedestal with towers, stairs & cascades',
        },
        lion_throne: {
          name: 'Baroque Throne of Lions Table',
          tagline: 'Monumental marquetry table atop a crimson-and-gold X-frame pedestal with four sculpted gilded guardian lions, medallions, and paw corners.',
          tilesCraft: 'Honey oak parquet & carved dark walnut',
          frameCraft: 'Crimson-gold X-pedestal with 4 guardian lions',
        },
        colosseum_carved: {
          name: 'Carved Imperial Colosseum Table',
          tagline: 'Sculpted Roman amphitheater chess table in warm oak with three stacked arched tiers, carved pilasters, grand portals, and stone staircases.',
          tilesCraft: 'Honey oak parquet & imperial dark walnut',
          frameCraft: '3-tier carved Roman arcades & stone staircases',
        },
        emerald_malachite: {
          name: 'Imperial Emerald & Malachite Table',
          tagline: 'Art-Deco stepped ziggurat pedestal with fluted gilded brass columns, swirling emerald malachite panels, and octagonal cabochons.',
          tilesCraft: 'Veined alabaster & emerald malachite stone',
          frameCraft: 'Art-Deco ziggurat with fluted columns & malachite',
        },
        glacial_crystal: {
          name: 'Glacial Crystal & Boreal Silver Table',
          tagline: 'Sculpted ice-palace pedestal with towering translucent crystal spires, boreal plinth, and platinum-silver beveled rim.',
          tilesCraft: 'Frosted silver quartz & arctic sapphire slate',
          frameCraft: 'Glacial palace with translucent crystal spires',
        },
        jade_dynasty: {
          name: 'Imperial Jade & Lacquer Temple Table',
          tagline: 'Eastern pavilion table with cinnabar lacquer pagoda columns, upturned eaves, gilded fretwork, and central celadon jade bi-discs.',
          tilesCraft: 'Polished celadon jade & gilt cinnabar lacquer',
          frameCraft: 'Cinnabar pagoda pillars & celadon jade discs',
        },
        volcanic_obsidian: {
          name: 'Volcanic Forge & Golden Ember Table',
          tagline: 'Battered dark basalt forge pedestal with glowing molten-amber magma channels, forged bronze clamps, and corner ember braziers.',
          tilesCraft: 'Smoked travertine & basalt with amber fissures',
          frameCraft: 'Basalt forge with glowing magma channels & bronze',
        },
        celestial_orrery: {
          name: 'Celestial Observatory & Brass Table',
          tagline: 'Astronomical observatory dais with curved quadrant struts cradling a giant central gilded armillary sphere beneath starfield tiles.',
          tilesCraft: 'Starlit parchment & cosmic indigo starfields',
          frameCraft: 'Monumental brass armillary sphere & astrolabe',
        },
        royal_court_sculpture: {
          name: 'Royal Silver-Filigree Gallery Table',
          tagline: 'Renaissance burnished silver table with turned baluster legs, crossed stretchers, and a sculpted gilded royal urn at center.',
          tilesCraft: 'Brushed light pewter & silvered obsidian',
          frameCraft: 'Turned silver baluster legs & gilded royal urn',
        },
        imperial_marble_ruby: {
          name: 'Imperial Marble & Ruby Colonnade Table',
          tagline: 'Classical colonnade pedestal with twelve fluted ivory marble columns, crimson ruby porphyry core, and polished gold moldings.',
          tilesCraft: 'Gold-veined ivory marble & garnet porphyry',
          frameCraft: 'Fluted marble colonnade, ruby porphyry & gold',
        },
        clockwork_lapis_royal: {
          name: 'Clockwork & Royal Lapis Table',
          tagline: 'Horological lapis lazuli pedestal with turbine legs and giant interlocking gilded brass escapement cogwheels under the board.',
          tilesCraft: 'Champagne ochre & pyrite-flecked lapis',
          frameCraft: 'Lapis pedestal with giant interlocking cogwheels',
        },
        gothic_sanctum: {
          name: 'Gothic Sanctum Obsidian Altar',
          tagline: 'Stephen’s signature Cathedral obsidian altar with etched golden runes, pyramid corner bosses, and classic ivory-obsidian contrast.',
          tilesCraft: 'Warm alabaster marble & polished obsidian',
          frameCraft: 'Classic Cathedral obsidian altar with golden runes',
        },
      },
    },
    webglLostTitle: 'Graphics context paused',
    webglLostBody: 'Restoring the 3D cathedral scene...',
    manual: {
      title: 'User Manual',
      subtitle: 'Complete guide to gameplay, camera controls, piece rules, and shortcuts',
      closeAria: 'Close user manual',
      backToTop: 'Back to top',
      jumpToLabel: 'Jump to:',
      anchors: {
        gameplay: [
          { id: 'manual-sec-steps', label: 'Moves & Indicators' },
          { id: 'manual-sec-conditions', label: 'Check & Mate' },
          { id: 'manual-sec-ai-levels', label: 'AI Levels & ELO' },
          { id: 'manual-sec-multiplayer', label: 'Online 1v1' },
          { id: 'manual-sec-themes', label: '3D Themes' },
          { id: 'manual-sec-modes', label: 'Actions' },
        ],
        controls: [
          { id: 'manual-sec-mouse', label: 'Mouse & Keyboard' },
          { id: 'manual-sec-touch', label: 'Touch' },
          { id: 'manual-sec-presets', label: 'Camera Views' },
        ],
        pieces: [
          { id: 'manual-sec-pieces-list', label: 'Pieces' },
          { id: 'manual-sec-special', label: 'Special Moves' },
        ],
        stephenTips: [
          { id: 'manual-sec-golden', label: 'Golden Rules' },
          { id: 'manual-sec-training', label: 'Daniela vs. Emiliano' },
          { id: 'manual-sec-strategies', label: 'Key Plays' },
        ],
      },
      tabs: {
        gameplay: 'How to Play',
        controls: 'Controls & Camera',
        pieces: 'Piece Guide',
        stephenTips: "Stephen's Tips",
        tips: 'Performance',
      },
      gameplay: {
        introTitle: 'Welcome to Stephen Chess 3D',
        introBody:
          'Battle an AI opponent atop an obsidian altar inside a towering Gothic cathedral. Every capture triggers an animated melee clash with physical stone shatter debris.',
        stepsTitle: 'Making a move',
        steps: [
          'Click (or tap on touchscreens) any of your stone pieces to select it.',
          'The board highlights legal destinations in blue and enemy pieces you can capture in crimson.',
          'Click a highlighted destination square to march or unleash a melee strike.',
          'After your move finishes, the AI calculates and plays its reply automatically.',
        ],
        indicatorsTitle: 'Board highlight indicators',
        indicators: [
          {
            colorClass: 'manual-swatch-gold',
            label: 'Gold ring',
            desc: 'Marks the piece currently selected.',
          },
          {
            colorClass: 'manual-swatch-blue',
            label: 'Blue disc',
            desc: 'Empty square that the selected piece can legally move to.',
          },
          {
            colorClass: 'manual-swatch-red',
            label: 'Crimson ring',
            desc: 'Available capture — clicking initiates a cinematic melee clash.',
          },
          {
            colorClass: 'manual-swatch-check',
            label: 'Crimson & gold double ring',
            desc: 'Warns that your King is in Check and must be protected immediately.',
          },
          {
            colorClass: 'manual-swatch-defender',
            label: 'Cyan response ring',
            desc: 'Highlights pieces that have legal moves to escape, block, or capture out of Check.',
          },
        ],
        conditionsTitle: 'Check, Checkmate, Stalemate & Draws',
        conditionsSubtitle: 'See at a glance when a King is threatened and every way a match can end.',
        conditions: [
          {
            id: 'check',
            title: 'Check',
            statusTag: 'King under attack · Can escape',
            desc: 'Your King is directly attacked. You must move the King to safety, interpose a piece, or capture the attacker.',
            callout: 'Safe escape',
          },
          {
            id: 'checkmate',
            title: 'Checkmate',
            statusTag: 'Game over · Victory',
            desc: 'The King is in check with no legal escape square, block, or capture available. The defeated King topples across the altar.',
            callout: 'No escape',
          },
          {
            id: 'stalemate',
            title: 'Stalemate',
            statusTag: 'Draw · No legal moves',
            desc: 'The King is NOT in check, yet the side to move has zero legal moves remaining. The match ends immediately in a draw.',
            callout: 'Not in check',
          },
          {
            id: 'draw',
            title: 'Draw Conditions',
            statusTag: 'Tie · Neither side wins',
            desc: 'Beyond stalemate, chess recognizes three classic conditions where neither side can force victory.',
            callout: 'Official draw',
          },
        ],
        drawKinds: [
          { title: 'Insufficient material', detail: 'e.g. King vs King, or King + lone Bishop/Knight.' },
          { title: 'Threefold repetition', detail: 'The exact same position repeats 3 times.' },
          { title: '50-move rule', detail: '50 turns with no capture or pawn advance.' },
        ],
        modesTitle: 'Top bar game actions',
        modes: [
          {
            title: 'Play as White / Black',
            desc: 'Switch sides at any time, rotate the camera behind your army, and start a fresh match.',
          },
          {
            title: 'AI Move',
            desc: 'Have the AI immediately play the best move for the current turn (great for hints or spectating).',
          },
          {
            title: 'New Game',
            desc: 'Restores all 32 statues onto the altar and resets the capture tallies.',
          },
        ],
        aiDifficultyTitle: 'The 5 AI Difficulty Levels',
        aiDifficultyBody:
          'The game starts on Beginner (ELO ~800), and you can switch AI strength anytime from the top bar selector (or mobile sheet) — before or mid-match.',
        ratingGuideTitle: 'Sanctum Performance Rating System',
        ratingGuideBody:
          'When any match finishes (Checkmate, Stalemate, or Draw), the "Sanctum Judgment" modal computes your estimated rank and stores the result in your browser’s local history.',
        ratingGuideFactors: [
          'AI difficulty faced (base ELO from ~800 up to ~2100).',
          'Match outcome (Victory, Draw/Stalemate, or Defeat) and total move count.',
          'Final material balance and accumulated tactical accuracy on your moves.',
          'Rank ladder: Sanctum Novice → Strategist → Tactician → Master → Grandmaster.',
        ],
        multiplayerGuideTitle: 'Online 1v1 Private Rooms',
        multiplayerGuideBody:
          'Challenge another player in real time using a short Sanctum code. Only validated turn moves and presence are synced over the network—each browser enforces the chess rules locally and renders its own 3D animations smoothly.',
        multiplayerGuideSteps: [
          'Click "Online 1v1" in the top bar (or mobile controls sheet) and choose "Create Room" as White, Black, or Random.',
          'Copy the room code (e.g. SANTUARIO-7K4) or invite link and send it to your opponent so they claim the remaining side.',
          'The camera orients automatically behind your army. While waiting for your rival or during their turn, piece selection is locked while camera navigation and move history stay completely free.',
          'Matches ending in checkmate, stalemate, draw, resignation, or abandonment update the Sanctum Judgment rating and local history. Return to AI mode at any time.',
        ],
        themesGuideTitle: '3D Sculpted Sets & Monumental Tables',
        themesGuideBody:
          'Open "3D Themes" in the top bar (or mobile controls drawer) to choose from 6 sculpted 3D piece sets and 12 full-height monumental 3D chess tables — including the Citadel & Cascades Castle Table, Baroque Throne of Lions Table, and Carved Imperial Colosseum.',
        themesGuidePoints: [
          'Every set rebuilds all 3D piece silhouettes, and you can freely mix and match any board design from the "Board Designs" tab with clear tactical contrast from every camera.',
          'Switch sets or boards before or mid-game (against the AI or in Online 1v1) while preserving the exact board state, turn, check alerts, and move history.',
          'Previous procedural geometries, materials, and textures are cleanly disposed on GPU during every switch to maintain smooth FPS with zero memory leaks.',
        ],
      },
      controls: {
        mouseTitle: 'Mouse (Desktop)',
        mouseHint: 'Hover or tap an action to highlight the matching control on the diagram.',
        mousePartLabels: { left: 'Left', right: 'Right', wheel: 'Wheel' },
        mouseRows: [
          { id: 'left-click', input: 'Left Click', action: 'Select piece or destination square' },
          { id: 'left-drag', input: 'Left-Click Drag', action: 'Orbit camera around the chessboard' },
          { id: 'right-drag', input: 'Right-Click Drag', action: 'Pan camera target across the sanctum' },
          { id: 'shift-drag', input: 'Shift + Drag', action: 'Lock orbit or pan movement to one axis (X or Y)' },
          { id: 'wheel', input: 'Mouse Wheel', action: 'Zoom in or out' },
        ],
        keyboardTitle: 'Keyboard & Free-Fly Camera',
        keyboardGroups: {
          move: 'Free-fly',
          elevation: 'Elevation',
          look: 'Look direction',
          ui: 'Quick shortcuts',
        },
        keyboardRows: [
          { id: 'wasd', input: 'W A S D', action: 'Fly smoothly through the cathedral nave' },
          { id: 'rf', input: 'R / F', action: 'Raise or lower camera elevation' },
          { id: 'arrows', input: '↑ ↓ ← →', action: 'Rotate camera look direction' },
          { id: 'hu', input: 'H / U', action: 'Toggle Cinema Mode (hide all HUD elements)' },
          { id: 'm', input: 'M', action: 'Open or close this User Manual' },
          { id: 'esc', input: 'Esc', action: 'Close open dialogs or mobile panels' },
        ],
        touchTitle: 'Touch Gestures (Mobile & Tablet)',
        touchRows: [
          { id: 'tap', input: 'Single Tap', action: 'Select piece or move to highlighted square' },
          { id: 'drag1', input: '1-Finger Drag', action: 'Orbit camera around the altar' },
          { id: 'drag2', input: '2-Finger Drag', action: 'Pan view across the board' },
          { id: 'pinch', input: '2-Finger Pinch', action: 'Zoom in or out' },
        ],
        presetsTitle: 'Camera presets',
        presetsNote:
          'Tip: Click an already-active camera preset a second time to flip seamlessly to the opposite perspective.',
        presets: [
          { id: 'player', name: 'Player Cam', desc: 'Classic seat behind your pieces.', flipLabel: 'Flips White / Black' },
          { id: 'top', name: 'Overhead', desc: 'Tactical top-down view for diagonals and files.', flipLabel: 'Rotates orientation 180°' },
          { id: 'side', name: 'Side', desc: 'Dramatic low profile along the obsidian altar.', flipLabel: 'Switches East / West' },
          { id: 'wide', name: 'Cathedral', desc: 'Wide architectural view of the Gothic nave.', flipLabel: 'North Rose / South Triptych' },
        ],
      },
      pieces: {
        intro:
          'Each card displays a mini chessboard with valid destinations illuminated in gold, directional movement arrows, and capture patterns.',
        valueHeader: 'Value',
        legendMove: 'Valid move',
        legendCapture: 'Capture / threat',
        legendSpecial: 'Special move',
        specialRulesTitle: 'Special chess moves',
        specialRulesSubtitle: 'Toggle between the starting position and the completed move on each diagram to see how it works.',
        specialRules: [
          {
            id: 'castling',
            title: 'Castling (Kingside & Queenside)',
            desc: 'When neither King nor Rook has moved, squares between them are clear, and the King is not in or passing through check, the King moves two squares and the Rook leaps beside it.',
            beforeLabel: 'Before',
            afterLabel: 'Castled',
          },
          {
            id: 'en_passant',
            title: 'En Passant Capture',
            desc: 'When an enemy pawn leaps two squares from its starting rank and lands beside yours, you may capture it diagonally on the very next turn.',
            beforeLabel: 'Double step',
            afterLabel: 'En passant',
          },
          {
            id: 'promotion',
            title: 'Pawn Promotion',
            desc: 'When a Pawn reaches the far eighth rank, it promotes into a sculpted Queen (performed automatically on the 3D board).',
            beforeLabel: 'On 7th rank',
            afterLabel: 'Promoted',
          },
        ],
        items: [
          {
            id: 'king',
            symbol: '♔',
            name: 'King',
            value: 'Vital',
            movement: 'Moves 1 square in any direction.',
            special: 'Must never remain in check. Can castle with an unmoved Rook.',
          },
          {
            id: 'queen',
            symbol: '♕',
            name: 'Queen',
            value: '9 pts',
            movement: 'Any number of unobstructed squares horizontally, vertically, or diagonally.',
            special: 'The strongest piece for both direct attacks and defense.',
          },
          {
            id: 'rook',
            symbol: '♖',
            name: 'Rook',
            value: '5 pts',
            movement: 'Any number of unobstructed squares horizontally or vertically.',
            special: 'Controls open files and pairs with the King to castle.',
          },
          {
            id: 'bishop',
            symbol: '♗',
            name: 'Bishop',
            value: '3 pts',
            movement: 'Any number of unobstructed squares diagonally.',
            special: 'Always stays on squares of its starting color.',
          },
          {
            id: 'knight',
            symbol: '♘',
            name: 'Knight',
            value: '3 pts',
            movement: 'Jumps in an L-shape (2 squares on one axis and 1 on the other).',
            special: 'The only piece that can leap over other pieces.',
          },
          {
            id: 'pawn',
            symbol: '♙',
            name: 'Pawn',
            value: '1 pt',
            movement: 'Advances 1 square forward (or 2 on its opening move).',
            special: 'Captures diagonally forward and promotes to a Queen on the final rank.',
          },
        ],
      },
      stephenTips: {
        introTitle: "Stephen's Tips: Classic Strategic Plays",
        introBody:
          'Step through each play on its interactive mini chessboard — study the attack arrows, key pieces, and critical squares before trying them on the 3D altar.',
        filterAll: 'All strategies',
        notationLabel: 'Sequence',
        goalLabel: 'Goal',
        tipLabel: "Stephen's Advice",
        stepLabel: (current, total) => `Step ${current} / ${total}`,
        prevStepAria: 'Previous step',
        nextStepAria: 'Next step',
        legendAttack: 'Attack / threat',
        legendMove: 'Key move',
        legendCritical: 'Critical square',
        goldenRulesTitle: "Stephen's 3 Golden Rules for Beginners",
        goldenRules: [
          {
            title: '01. Control the Center',
            desc: 'Occupy and influence e4, d4, e5, and d5 from move one so every piece has maximum reach.',
          },
          {
            title: '02. Develop Before Attacking',
            desc: 'Bring Knights and Bishops to active squares before launching premature solo Queen raids.',
          },
          {
            title: '03. Shelter Your King Early',
            desc: 'Castle early to tuck your King away safely and connect your two Rooks on the back rank.',
          },
        ],
        categories: [
          {
            id: 'openings',
            title: 'Classic Openings',
            subtitle: 'Time-tested setups to start every game with safe king shelter and active pieces.',
            plays: [
              {
                id: 'italian',
                name: 'Italian Game (Giuoco Piano)',
                notation: '1. e4 e5  2. Nf3 Nc6  3. Bc4',
                level: 'Beginner',
                side: 'White',
                goal: 'Control the center quickly, aim directly at the vulnerable f7 square, and prepare fast kingside castling.',
                stephenNote: 'The ideal starter opening: every single move develops a fresh piece cleanly without risky traps.',
                stepCaptions: [
                  '1. e4 e5 — Both sides stake a claim in the center.',
                  '2. Nf3 Nc6 — Knight attacks e5 while Black defends it.',
                  '3. Bc4 — Bishop takes direct aim at the weak f7 square.',
                ],
              },
              {
                id: 'ruy_lopez',
                name: 'Ruy Lopez (Spanish Opening)',
                notation: '1. e4 e5  2. Nf3 Nc6  3. Bb5',
                level: 'Intermediate',
                side: 'White',
                goal: 'Pressure the c6 Knight that defends the e5 pawn to build lasting central initiative.',
                stephenNote: 'Do not rush to trade the Bishop on c6; keeping the tension forces Black to defend carefully.',
                stepCaptions: [
                  '1. e4 e5 — Classic battle for the central squares.',
                  '2. Nf3 Nc6 — Early pressure against the e5 pawn.',
                  '3. Bb5 — Bishop pressures the c6 defender (indirectly targeting e5).',
                ],
              },
              {
                id: 'queens_gambit',
                name: "Queen's Gambit",
                notation: '1. d4 d5  2. c4',
                level: 'Beginner',
                side: 'White',
                goal: 'Temporarily offer the c4 flank pawn to deflect Black’s central d5 pawn and dominate the board.',
                stephenNote: 'Not a true sacrifice: if Black accepts with dxc4, you regain the pawn with superior central control.',
                stepCaptions: [
                  '1. d4 d5 — Symmetrical foothold on the central d-file.',
                  '2. c4 — Flank pawn challenges d5 to claim the e4–d4 center.',
                ],
              },
              {
                id: 'sicilian',
                name: 'Sicilian Defense',
                notation: '1. e4 c5',
                level: 'Intermediate',
                side: 'Black',
                goal: 'Fight for the center asymmetrically from the flank to spark dynamic counterattacks.',
                stephenNote: 'Great when playing Black and aiming for active counterplay: look to open the c-file for your Rook.',
                stepCaptions: [
                  '1. e4 — White claims the center with the king pawn.',
                  '1... c5 — Black contests d4 from the flank to spark counterplay.',
                ],
              },
            ],
          },
          {
            id: 'tactics',
            title: 'Core Tactical Patterns',
            subtitle: 'High-impact patterns that appear in nearly every match and win decisive material.',
            plays: [
              {
                id: 'fork',
                name: 'The Fork (Double Attack)',
                notation: 'e.g. Nc7+ (attacks King & Rook)',
                level: 'Beginner',
                side: 'Both sides',
                goal: 'Threaten two or more valuable targets at once with one piece so the opponent can only rescue one.',
                stephenNote: 'Knights excel at forks because they leap over blockers and cannot be interposed.',
                stepCaptions: [
                  'Setup: the Knight on b5 eyes the critical c7 landing square.',
                  'Nc7+ — Royal fork checking the King on e8 and hitting the Rook on a8.',
                ],
              },
              {
                id: 'pin',
                name: 'The Pin',
                notation: 'e.g. Bg5 pinning Nf6 to Qd8',
                level: 'Beginner',
                side: 'Both sides',
                goal: 'Immobilize an enemy piece because moving it would expose the King or a higher-value piece behind it.',
                stephenNote: 'Resist capturing the pinned piece right away — pile extra attackers (like a pawn or knight) onto it.',
                stepCaptions: [
                  'Black’s Knight on f6 shields the Queen sitting behind it on d8.',
                  'Bg5 — The Bishop pins the f6 Knight directly to the Black Queen.',
                ],
              },
              {
                id: 'discovered',
                name: 'Discovered Attack',
                notation: 'e.g. Bh7+ unleashes Re1 onto Qe7',
                level: 'Intermediate',
                side: 'Both sides',
                goal: 'Move one piece out of the way to reveal a hidden attack from a Rook, Bishop, or Queen behind it.',
                stephenNote: 'When the moving piece also gives check, your opponent cannot answer both threats in one turn.',
                stepCaptions: [
                  'Hidden battery: the Bishop on e5 masks the Rook on e1.',
                  'Bh7+ — The Bishop steps aside with check, exposing Qe7 to the Rook.',
                ],
              },
              {
                id: 'skewer',
                name: 'The Skewer (X-Ray)',
                notation: 'e.g. Rh1+ forces King away from the Queen behind',
                level: 'Intermediate',
                side: 'Both sides',
                goal: 'The reverse of a pin: attack the more valuable piece first so when it steps aside you capture the piece behind.',
                stephenNote: 'Watch ranks and diagonals in endgames — a single Rook or Bishop skewer often decides the match.',
                stepCaptions: [
                  'Black’s King and Queen stand lined up on the open h-file.',
                  'Rh1+ — The King must step off the file, abandoning the Queen on h8.',
                ],
              },
            ],
          },
          {
            id: 'checkmates',
            title: 'Famous Checkmates & Key Defenses',
            subtitle: 'Recognize these classic finishes to close out games cleanly and avoid early pitfalls.',
            plays: [
              {
                id: 'scholars_mate',
                name: "Scholar's Mate",
                notation: '1. e4 e5  2. Bc4 Nc6  3. Qh5 Nf6?  4. Qxf7#',
                level: 'Beginner',
                side: 'Attack / Defense',
                goal: 'Aim both Queen and Bishop at f7, the weakest square protected only by the King at game start.',
                stephenNote: 'To defend it, protect e5 with Nc6 and meet Qh5 with g6 followed by Nf6 — you will chase the Queen around.',
                stepCaptions: [
                  '2. Bc4 Nc6 — White’s Bishop targets the vulnerable f7 pawn.',
                  '3. Qh5 Nf6? — Black misses the double threat on f7.',
                  '4. Qxf7# — Checkmate: the Queen is guarded by the c4 Bishop.',
                ],
              },
              {
                id: 'back_rank',
                name: 'Back-Rank Mate',
                notation: 'e.g. Re8# (King trapped behind f7-g7-h7)',
                level: 'Beginner',
                side: 'Middlegame / Endgame',
                goal: 'Deliver checkmate along the last rank when a castled King is boxed in by its own unmoved pawns.',
                stephenNote: 'Once the middlegame begins, create an escape square ("luft") by nudging h3 or g3 (h6 or g6).',
                stepCaptions: [
                  'Black’s castled King is boxed in behind its own f7–g7–h7 pawns.',
                  'Re8# — The Rook invades the 8th rank for an unstoppable mate.',
                ],
              },
              {
                id: 'ladder_mate',
                name: 'Ladder Mate (Two Rooks)',
                notation: 'Two Rooks stepping rank by rank to the edge',
                level: 'Beginner',
                side: 'Endgame',
                goal: 'Systematically herd a lone enemy King toward the edge of the board by cutting off one rank at a time.',
                stephenNote: 'Keep your Rooks staggered on separate files so the enemy King cannot attack both at once.',
                stepCaptions: [
                  'Ra7 seals off the 7th rank so the Black King cannot step down.',
                  'Rb8# — The second Rook delivers mate along the edge.',
                ],
              },
              {
                id: 'fools_mate',
                name: "Fool's Mate (Trap to Avoid)",
                notation: '1. f3 e5  2. g4?? Qh4#',
                level: 'Beginner',
                side: 'Essential defense',
                goal: 'The fastest possible checkmate in chess (2 moves) caused by exposing the e1–h4 diagonal.',
                stephenNote: 'Never push both f- and g-pawns carelessly in the opening — they shield your King’s most exposed diagonal.',
                stepCaptions: [
                  '1. f3 e5  2. g4?? — White fatally weakens the e1–h4 diagonal.',
                  '2... Qh4# — Black’s Queen delivers checkmate in just two moves.',
                ],
              },
            ],
          },
        ],
        trainingMatch: {
          title: 'Training Match: Daniela Sophia vs. Emiliano',
          subtitle: 'Walk move by move through a complete instructional game covering opening control, king safety, central breakthrough, and tactical finish.',
          playersMeta: 'White: Daniela Sophia · Black: Emiliano · Guided practice (8 steps)',
          prevLabel: 'Previous',
          nextLabel: 'Next',
          resetLabel: 'Reset',
          movesHeading: 'Move sequence',
          lessonLabel: "Stephen's Key Point",
          keyLearningTitle: 'Key Lesson from the Match',
          keyLearningBody:
            "Daniela Sophia followed all 3 Golden Rules: she controlled the center, developed swiftly, and castled early. Emiliano chased an early pin before sheltering his King, allowing the f7 sacrifice and a decisive tactical counter-blow with check.",
          boardAriaPrefix: 'Training match Daniela Sophia versus Emiliano',
          steps: [
            {
              moveLabel: '1. e4 e5',
              phase: 'Center control',
              title: 'Immediate contest for the center',
              commentary:
                'Daniela Sophia (White) claims the center with e4, opening diagonals for her Queen and Bishop. Emiliano (Black) replies symmetrically with e5 to contest central space.',
              lesson: 'From move one, fight for the four central squares (e4, d4, e5, d5).',
            },
            {
              moveLabel: '2. Nf3 Nc6',
              phase: 'Development & defense',
              title: 'Attacking and defending while developing',
              commentary:
                'Daniela brings out her Knight to f3 attacking e5. Emiliano stays composed and defends the pawn naturally by developing his own Knight to c6.',
              lesson: 'Whenever possible, defend threatened pawns by developing a new piece rather than retreating.',
            },
            {
              moveLabel: '3. Bc4 Bc5',
              phase: 'Italian Game',
              title: 'Active diagonals targeting f7 and f2',
              commentary:
                'Both Bishops step onto prime diagonals eyeing the weakest opening pawns (f7 and f2) while clearing the back rank for kingside castling.',
              lesson: 'Square f7 (and f2 for White) starts protected only by the King — watch it closely.',
            },
            {
              moveLabel: '4. O-O d6',
              phase: 'King safety',
              title: 'Early castling vs. solid pawn defense',
              commentary:
                'Daniela tucks her King away safely with kingside castling and activates her Rook on the f-file. Emiliano reinforces e5 with d6 and frees his light-squared Bishop.',
              lesson: 'Castling early safeguards your King and brings your Rooks toward the central files.',
            },
            {
              moveLabel: '5. c3 Bg4?',
              phase: 'Plans & relative pin',
              title: 'Central buildup and a tempting pin',
              commentary:
                'Daniela prepares the d4 pawn push with c3. Emiliano pins the f3 Knight via Bg4, but delays kingside development and leaves his King stranded in the center.',
              lesson: 'A pin against the Queen is relative — the pinned piece can still legally move if it creates a stronger threat.',
            },
            {
              moveLabel: '6. d4 exd4 7. cxd4 Bb6',
              phase: 'Central breakthrough',
              title: 'Seizing the center with tempo',
              commentary:
                'Daniela breaks open the center with d4; after the trade she builds an ideal d4+e4 pawn duo while forcing Emiliano’s Bishop back to b6.',
              lesson: 'When your King is castled and your opponent’s King is still in the center, opening lines favors you.',
            },
            {
              moveLabel: '8. Bxf7+! Kxf7',
              phase: 'Tactical strike on f7',
              title: 'Deflection sacrifice against an exposed King',
              commentary:
                'Daniela spots the weak point and sacrifices her Bishop on f7 with check. Emiliano must capture with his King (Kxf7), walking straight into a coordinated Knight-and-Queen strike.',
              lesson: 'A sacrifice on f7 works when a follow-up check immediately regains material and strips the King’s shelter.',
            },
            {
              moveLabel: '9. Ng5+ Ke8 10. Qxg4',
              phase: 'Tactical finish',
              title: 'Breaking the pin with check to win cleanly',
              commentary:
                'With Ng5+, Daniela breaks the pin by checking the King on f7 (her Knight is guarded by the c1 Bishop). After Ke8, White’s Queen captures the undefended g4 Bishop with an extra pawn and a winning attack.',
              lesson: 'An in-between check gives total initiative: your opponent must save their King before reacting anywhere else.',
            },
          ],
        },
      },
      tips: {
        performanceTitle: 'Built-in optimizations',
        performanceItems: [
          'Parallel 3D asset loading: the cathedral and all 6 sculpted piece models download and decompress concurrently.',
          'Zero-allocation render loop: square highlights, stone shards, and camera vectors are pooled and reused with no per-frame garbage collection.',
          'Smart power saving: 3D rendering automatically pauses when you switch browser tabs.',
          'Adaptive pixel ratio and shadow resolution tuned to your GPU capabilities.',
        ],
        cinematicTitle: 'Cinema Mode & exploration',
        cinematicBody:
          'Press H (or click "Hide UI") to clear all overlays and admire the Gothic architecture, volumetric brazier flames, and clashes unobstructed. Solid pillar and altar collision keeps the camera gliding cleanly around obstacles.',
        strategyTitle: 'Quick tips to beat the AI',
        strategyItems: [
          'Contest the four central squares (e4, d4, e5, d5) early in the opening.',
          'Develop Knights and Bishops before bringing your Queen out too early.',
          'Castle early to shelter your King and keep pieces mutually defended.',
        ],
      },
    },
  },
};

const STORAGE_KEY = 'stephen_chess_lang';

export function detectInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'es' || saved === 'ca' || saved === 'en') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }

  const navLang = (
    typeof navigator !== 'undefined' ? navigator.language || '' : ''
  ).toLowerCase();

  if (navLang.startsWith('ca')) return 'ca';
  if (navLang.startsWith('es')) return 'es';
  if (navLang.startsWith('en')) return 'es'; // Default to Spanish as requested, with instant CA/EN toggle
  return 'es';
}

let currentLanguage: Language = detectInitialLanguage();
const listeners = new Set<(lang: Language) => void>();

export function getCurrentLanguage(): Language {
  return currentLanguage;
}

export function getTranslations(lang: Language = currentLanguage): TranslationBundle {
  return TRANSLATIONS[lang] || TRANSLATIONS.es;
}

export function setCurrentLanguage(lang: Language): void {
  if (!TRANSLATIONS[lang]) return;
  currentLanguage = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
  applyDocumentLanguage(lang);
  listeners.forEach((cb) => cb(lang));
}

export function subscribeLanguage(cb: (lang: Language) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function applyDocumentLanguage(lang: Language = currentLanguage): void {
  if (typeof document === 'undefined') return;
  const t = getTranslations(lang);
  document.documentElement.lang = t.htmlLang;
  document.title = t.pageTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', t.pageDescription);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', t.pageTitle);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', t.pageDescription);
}
