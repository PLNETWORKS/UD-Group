import { useState } from 'react';
import { getTranslations, Language } from './i18n';
import {
  BOARD_DESIGN_ORDER,
  BOARD_DESIGNS,
  BoardDesignConfig,
  BoardDesignId,
  OrnamentMotif,
  VISUAL_THEME_ORDER,
  VISUAL_THEMES,
  VisualThemeConfig,
  VisualThemeId,
} from './visualThemes';

interface VisualThemeModalProps {
  open: boolean;
  lang: Language;
  activeTheme: VisualThemeId;
  activeBoardDesign: BoardDesignId;
  onSelectTheme: (id: VisualThemeId) => void;
  onSelectBoardDesign: (id: BoardDesignId) => void;
  onClose: () => void;
}

type ModalTab = 'sets' | 'boards';

function CornerMotifMark({
  cx,
  cy,
  motif,
  color,
  accent,
  trim,
}: {
  cx: number;
  cy: number;
  motif: OrnamentMotif;
  color: string;
  accent: string;
  trim: string;
}) {
  if (motif === 'emerald_malachite') {
    return (
      <g>
        <polygon
          points={`${cx - 2.2},${cy - 4.6} ${cx + 2.2},${cy - 4.6} ${cx + 4.6},${cy - 2.2} ${cx + 4.6},${cy + 2.2} ${cx + 2.2},${cy + 4.6} ${cx - 2.2},${cy + 4.6} ${cx - 4.6},${cy + 2.2} ${cx - 4.6},${cy - 2.2}`}
          fill={trim}
          stroke={color}
          strokeWidth="0.9"
        />
        <circle cx={cx} cy={cy} r="2.2" fill={accent} />
      </g>
    );
  }
  if (motif === 'glacial_crystal') {
    return (
      <g>
        <polygon
          points={`${cx},${cy - 5.2} ${cx + 4.4},${cy} ${cx},${cy + 5.2} ${cx - 4.4},${cy}`}
          fill={accent}
          stroke={trim}
          strokeWidth="1"
        />
        <circle cx={cx} cy={cy} r="1.4" fill="#ffffff" />
      </g>
    );
  }
  if (motif === 'jade_dynasty') {
    return (
      <g>
        <rect x={cx - 4.4} y={cy - 4.4} width="8.8" height="8.8" rx="1.4" fill={color} stroke={trim} strokeWidth="0.95" />
        <rect x={cx - 2.6} y={cy - 2.6} width="5.2" height="5.2" rx="0.8" fill={accent} />
      </g>
    );
  }
  if (motif === 'volcanic_obsidian') {
    return (
      <g>
        <polygon
          points={`${cx - 4.4},${cy - 2.5} ${cx},${cy - 5} ${cx + 4.4},${cy - 2.5} ${cx + 4.4},${cy + 2.5} ${cx},${cy + 5} ${cx - 4.4},${cy + 2.5}`}
          fill="#262124"
          stroke={trim}
          strokeWidth="0.9"
        />
        <circle cx={cx} cy={cy} r="2.2" fill={accent} />
      </g>
    );
  }
  if (motif === 'celestial_orrery') {
    return (
      <g>
        <circle cx={cx} cy={cy} r="4.8" fill="none" stroke={trim} strokeWidth="1.05" />
        <ellipse cx={cx} cy={cy} rx="4.6" ry="2.1" fill="none" stroke={trim} strokeWidth="0.85" />
        <circle cx={cx} cy={cy} r="1.9" fill={accent} />
      </g>
    );
  }
  if (motif === 'lion_throne') {
    return (
      <g>
        <circle cx={cx} cy={cy} r="4.8" fill={color} stroke={accent} strokeWidth="1.05" />
        <circle cx={cx} cy={cy} r="2.2" fill={accent} />
        <circle cx={cx} cy={cy} r="0.9" fill={trim} />
      </g>
    );
  }
  if (motif === 'citadel_cascades') {
    return (
      <g>
        <rect
          x={cx - 4}
          y={cy - 4}
          width="8"
          height="8"
          rx="1.2"
          fill={color}
          stroke={trim}
          strokeWidth="0.9"
        />
        <circle cx={cx} cy={cy} r="1.9" fill={accent} />
      </g>
    );
  }
  if (motif === 'royal_court_sculpture') {
    return (
      <g>
        <polygon
          points={`${cx},${cy - 4.8} ${cx + 4.8},${cy} ${cx},${cy + 4.8} ${cx - 4.8},${cy}`}
          fill={color}
          stroke={trim}
          strokeWidth="0.9"
        />
        <circle cx={cx} cy={cy} r="1.5" fill={accent} />
      </g>
    );
  }
  if (motif === 'imperial_marble_ruby') {
    return (
      <g>
        <circle cx={cx} cy={cy} r="4.3" fill={trim} stroke={color} strokeWidth="1" />
        <circle cx={cx} cy={cy} r="2.2" fill={accent} />
      </g>
    );
  }
  if (motif === 'clockwork_lapis_royal') {
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r="4.7"
          fill={color}
          stroke={trim}
          strokeWidth="1.2"
          strokeDasharray="2 1.4"
        />
        <circle cx={cx} cy={cy} r="1.8" fill={accent} stroke={trim} strokeWidth="0.7" />
      </g>
    );
  }
  if (motif === 'colosseum_carved') {
    return (
      <g>
        <rect x={cx - 4.2} y={cy - 4.2} width="8.4" height="8.4" rx="1.2" fill={color} stroke={trim} strokeWidth="0.95" />
        <path d={`M${cx - 2.1} ${cy + 2.5} V${cy - 0.5} A2.1 2.1 0 0 1 ${cx + 2.1} ${cy - 0.5} V${cy + 2.5} Z`} fill={accent} />
      </g>
    );
  }
  return (
    <circle cx={cx} cy={cy} r="3.5" fill={color} stroke={trim} strokeWidth="0.95" />
  );
}

function FrameArchitectureOverlay({
  motif,
  boardX,
  boardY,
  boardW,
  boardH,
  trim,
  accent,
}: {
  motif: OrnamentMotif;
  boardX: number;
  boardY: number;
  boardW: number;
  boardH: number;
  trim: string;
  accent: string;
}) {
  const midX = boardX + boardW / 2;
  const midY = boardY + boardH / 2;

  if (motif === 'emerald_malachite') {
    return (
      <g>
        <rect
          x={boardX - 4.4}
          y={boardY - 4.4}
          width={boardW + 8.8}
          height={boardH + 8.8}
          rx="3"
          fill="none"
          stroke={accent}
          strokeWidth="2.3"
        />
        {[-44, -22, 0, 22, 44].map((dx) => (
          <g key={dx}>
            <line x1={midX + dx} y1={boardY - 6.5} x2={midX + dx} y2={boardY - 2.5} stroke={trim} strokeWidth="1.4" />
            <line
              x1={midX + dx}
              y1={boardY + boardH + 2.5}
              x2={midX + dx}
              y2={boardY + boardH + 6.5}
              stroke={trim}
              strokeWidth="1.4"
            />
          </g>
        ))}
      </g>
    );
  }

  if (motif === 'glacial_crystal') {
    return (
      <g>
        <rect
          x={boardX - 4.2}
          y={boardY - 4.2}
          width={boardW + 8.4}
          height={boardH + 8.4}
          rx="2.5"
          fill="none"
          stroke={accent}
          strokeWidth="1.4"
          strokeOpacity="0.85"
        />
        {[-36, 0, 36].map((dx) => (
          <g key={dx}>
            <polygon
              points={`${midX + dx},${boardY - 7} ${midX + dx + 3},${boardY - 4.5} ${midX + dx},${boardY - 2} ${midX + dx - 3},${boardY - 4.5}`}
              fill={accent}
            />
            <polygon
              points={`${midX + dx},${boardY + boardH + 2} ${midX + dx + 3},${boardY + boardH + 4.5} ${midX + dx},${boardY + boardH + 7} ${midX + dx - 3},${boardY + boardH + 4.5}`}
              fill={accent}
            />
          </g>
        ))}
      </g>
    );
  }

  if (motif === 'jade_dynasty') {
    return (
      <g>
        <rect
          x={boardX - 4.4}
          y={boardY - 4.4}
          width={boardW + 8.8}
          height={boardH + 8.8}
          rx="2"
          fill="none"
          stroke={trim}
          strokeWidth="1.4"
        />
        <rect x={midX - 11} y={boardY - 6.6} width="22" height="4.2" rx="1" fill={accent} stroke={trim} strokeWidth="0.9" />
        <rect x={midX - 11} y={boardY + boardH + 2.4} width="22" height="4.2" rx="1" fill={accent} stroke={trim} strokeWidth="0.9" />
        <rect x={boardX - 6.6} y={midY - 9} width="4.2" height="18" rx="1" fill={accent} stroke={trim} strokeWidth="0.9" />
        <rect x={boardX + boardW + 2.4} y={midY - 9} width="4.2" height="18" rx="1" fill={accent} stroke={trim} strokeWidth="0.9" />
      </g>
    );
  }

  if (motif === 'volcanic_obsidian') {
    return (
      <g>
        <rect
          x={boardX - 3.6}
          y={boardY - 3.6}
          width={boardW + 7.2}
          height={boardH + 7.2}
          rx="2"
          fill="none"
          stroke={accent}
          strokeWidth="1.9"
          strokeOpacity="0.92"
        />
        {[-44, 0, 44].map((dx) => (
          <g key={dx}>
            <rect x={midX + dx - 3.5} y={boardY - 7} width="7" height="4.5" rx="1" fill={trim} />
            <rect x={midX + dx - 3.5} y={boardY + boardH + 2.5} width="7" height="4.5" rx="1" fill={trim} />
          </g>
        ))}
      </g>
    );
  }

  if (motif === 'celestial_orrery') {
    return (
      <g>
        <rect
          x={boardX - 4.4}
          y={boardY - 4.4}
          width={boardW + 8.8}
          height={boardH + 8.8}
          rx="3"
          fill="none"
          stroke={trim}
          strokeWidth="1.15"
          strokeDasharray="2 3"
        />
        <circle cx={midX} cy={boardY - 4.8} r="3.1" fill={accent} stroke={trim} strokeWidth="1" />
        <circle cx={midX} cy={boardY + boardH + 4.8} r="3.1" fill={accent} stroke={trim} strokeWidth="1" />
        <circle cx={boardX - 4.8} cy={midY} r="3.1" fill={accent} stroke={trim} strokeWidth="1" />
        <circle cx={boardX + boardW + 4.8} cy={midY} r="3.1" fill={accent} stroke={trim} strokeWidth="1" />
      </g>
    );
  }

  if (motif === 'lion_throne') {
    return (
      <g>
        <rect
          x={boardX - 4.2}
          y={boardY - 4.2}
          width={boardW + 8.4}
          height={boardH + 8.4}
          rx="3"
          fill="none"
          stroke={accent}
          strokeWidth="2.1"
          strokeOpacity="0.88"
        />
        <ellipse cx={midX} cy={boardY - 5} rx="8" ry="2.8" fill={trim} stroke={accent} strokeWidth="0.8" />
        <ellipse cx={midX} cy={boardY + boardH + 5} rx="8" ry="2.8" fill={trim} stroke={accent} strokeWidth="0.8" />
        <ellipse cx={boardX - 5} cy={midY} rx="2.8" ry="7" fill={trim} stroke={accent} strokeWidth="0.8" />
        <ellipse cx={boardX + boardW + 5} cy={midY} rx="2.8" ry="7" fill={trim} stroke={accent} strokeWidth="0.8" />
      </g>
    );
  }

  if (motif === 'citadel_cascades') {
    return (
      <g>
        <path
          d={`M${boardX - 5} ${boardY + 6} L${boardX - 5} ${boardY + 15} M${boardX + boardW + 5} ${boardY + 6} L${boardX + boardW + 5} ${boardY + 15} M${boardX - 5} ${boardY + boardH - 15} L${boardX - 5} ${boardY + boardH - 6} M${boardX + boardW + 5} ${boardY + boardH - 15} L${boardX + boardW + 5} ${boardY + boardH - 6}`}
          stroke={accent}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <rect x={midX - 10} y={boardY - 6.5} width="20" height="3.2" rx="1" fill={trim} />
        <rect x={midX - 10} y={boardY + boardH + 3.3} width="20" height="3.2" rx="1" fill={trim} />
      </g>
    );
  }

  if (motif === 'colosseum_carved') {
    return (
      <g>
        <rect
          x={boardX - 4.2}
          y={boardY - 4.2}
          width={boardW + 8.4}
          height={boardH + 8.4}
          rx="2.5"
          fill="none"
          stroke={trim}
          strokeWidth="1.5"
          strokeDasharray="4 2.5"
        />
        <rect x={midX - 9} y={boardY - 6.5} width="18" height="3.4" rx="1" fill={accent} />
        <rect x={midX - 9} y={boardY + boardH + 3.1} width="18" height="3.4" rx="1" fill={accent} />
      </g>
    );
  }

  if (motif === 'royal_court_sculpture') {
    return (
      <g>
        <rect
          x={boardX - 4.4}
          y={boardY - 4.4}
          width={boardW + 8.8}
          height={boardH + 8.8}
          rx="3.5"
          fill="none"
          stroke={accent}
          strokeWidth="1.25"
          strokeDasharray="5 2.5"
          strokeOpacity="0.9"
        />
        <circle cx={midX} cy={boardY - 5} r="2.6" fill={accent} stroke={trim} strokeWidth="0.8" />
        <circle cx={midX} cy={boardY + boardH + 5} r="2.6" fill={accent} stroke={trim} strokeWidth="0.8" />
      </g>
    );
  }

  if (motif === 'imperial_marble_ruby') {
    return (
      <g>
        <rect
          x={boardX - 4.2}
          y={boardY - 4.2}
          width={boardW + 8.4}
          height={boardH + 8.4}
          rx="3"
          fill="none"
          stroke={accent}
          strokeWidth="1.8"
          strokeOpacity="0.9"
        />
        <rect x={midX - 7} y={boardY - 5.6} width="14" height="2.6" rx="1.2" fill={trim} />
        <rect x={midX - 7} y={boardY + boardH + 3} width="14" height="2.6" rx="1.2" fill={trim} />
      </g>
    );
  }

  if (motif === 'clockwork_lapis_royal') {
    return (
      <g>
        <rect
          x={boardX - 4.2}
          y={boardY - 4.2}
          width={boardW + 8.4}
          height={boardH + 8.4}
          rx="2.5"
          fill="none"
          stroke={trim}
          strokeWidth="1.15"
          strokeDasharray="3 3"
          strokeOpacity="0.8"
        />
        <circle cx={midX - 24} cy={boardY - 5} r="1.4" fill={trim} />
        <circle cx={midX} cy={boardY - 5} r="1.7" fill={accent} stroke={trim} strokeWidth="0.7" />
        <circle cx={midX + 24} cy={boardY - 5} r="1.4" fill={trim} />
        <circle cx={midX - 24} cy={boardY + boardH + 5} r="1.4" fill={trim} />
        <circle cx={midX} cy={boardY + boardH + 5} r="1.7" fill={accent} stroke={trim} strokeWidth="0.7" />
        <circle cx={midX + 24} cy={boardY + boardH + 5} r="1.4" fill={trim} />
      </g>
    );
  }

  return null;
}

function interpQuad(
  u: number,
  v: number,
  tlX: number,
  trX: number,
  blX: number,
  brX: number,
  topY: number,
  botY: number
): [number, number] {
  const xTop = tlX + (trX - tlX) * u;
  const xBot = blX + (brX - blX) * u;
  return [xTop + (xBot - xTop) * v, topY + (botY - topY) * v];
}

function TablePedestalElevation({
  motif,
  frame,
  trim,
  accent,
  darkSq,
  lightSq,
}: {
  motif: OrnamentMotif;
  frame: string;
  trim: string;
  accent: string;
  darkSq: string;
  lightSq: string;
}) {
  if (motif === 'citadel_cascades') {
    return (
      <g>
        {/* Craggy wooden cliff core */}
        <polygon points="36,44 172,44 182,94 26,94" fill={darkSq} stroke={frame} strokeWidth="0.9" />
        {/* Cornice dentils */}
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={24 + i * 11.8} y="43.5" width="6" height="3.2" fill={trim} opacity="0.78" />
        ))}
        {/* Crenellated curtain walls */}
        <rect x="40" y="61" width="128" height="29" fill={frame} stroke={darkSq} strokeWidth="0.9" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={42 + i * 10.6} y="57" width="6.2" height="4.5" fill={trim} stroke={darkSq} strokeWidth="0.6" />
        ))}
        {/* Inner gatehouse turrets */}
        {[72, 136].map((tx) => (
          <g key={tx}>
            <rect x={tx - 7} y="52" width="14" height="36" fill={frame} stroke={darkSq} strokeWidth="0.9" />
            <polygon points={`${tx - 9},52 ${tx},41 ${tx + 9},52`} fill={trim} stroke={darkSq} strokeWidth="0.7" />
          </g>
        ))}
        {/* Central dark-oak arched fortress gate + wooden staircase */}
        <path d="M93 88 V71 A11 11 0 0 1 115 71 V88 Z" fill="#1b1109" stroke={trim} strokeWidth="1.2" />
        <polygon points="92,86 116,86 125,97 83,97" fill={trim} stroke={darkSq} strokeWidth="0.8" />
        {[88.5, 91, 93.5, 95.8].map((sy) => (
          <line key={sy} x1="88" y1={sy} x2="120" y2={sy} stroke={darkSq} strokeWidth="0.9" />
        ))}
        {/* Flanking tall corner watchtowers with conical roofs & flags */}
        {[31, 177].map((tx) => (
          <g key={tx}>
            <rect x={tx - 10} y="47" width="20" height="45" rx="1.5" fill={frame} stroke={darkSq} strokeWidth="1" />
            <rect x={tx - 11.5} y="45" width="23" height="4" fill={trim} />
            <polygon points={`${tx - 12},45 ${tx},30 ${tx + 12},45`} fill={trim} stroke={darkSq} strokeWidth="0.8" />
            <line x1={tx} y1="24" x2={tx} y2="30" stroke={trim} strokeWidth="1.1" />
            <polygon points={`${tx},24 ${tx + 6},26 ${tx},28`} fill={accent} />
            <rect x={tx - 2} y="59" width="4" height="7" rx="1.5" fill="#1a1109" />
          </g>
        ))}
        {/* Rocky outcrops & shimmering twin waterfalls */}
        <ellipse cx="52" cy="95.5" rx="16" ry="3.2" fill={accent} opacity="0.6" />
        <ellipse cx="156" cy="95.5" rx="16" ry="3.2" fill={accent} opacity="0.6" />
        <path d="M51 74 Q49 85 52 95" stroke={accent} strokeWidth="3.6" strokeLinecap="round" fill="none" />
        <path d="M51 74 Q49 85 52 95" stroke="#e8fbff" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <path d="M157 74 Q159 85 156 95" stroke={accent} strokeWidth="3.6" strokeLinecap="round" fill="none" />
        <path d="M157 74 Q159 85 156 95" stroke="#e8fbff" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      </g>
    );
  }

  if (motif === 'lion_throne') {
    return (
      <g>
        {/* Stepped baroque floor plinth */}
        <polygon points="44,89 164,89 172,97 36,97" fill={darkSq} stroke={trim} strokeWidth="1.1" />
        <rect x="46" y="85.5" width="116" height="4" fill={frame} stroke={trim} strokeWidth="0.8" />
        {/* Deep mahogany X-pedestal core & crimson relief triangles */}
        <polygon points="56,45 152,45 114,67 94,67" fill={accent} stroke={trim} strokeWidth="1.2" />
        <polygon points="54,86 154,86 114,67 94,67" fill={accent} stroke={trim} strokeWidth="1.2" />
        {/* Crisp gilded X-frame diagonal beams */}
        <line x1="52" y1="45" x2="156" y2="86" stroke={trim} strokeWidth="3.4" strokeLinecap="round" />
        <line x1="156" y1="45" x2="52" y2="86" stroke={trim} strokeWidth="3.4" strokeLinecap="round" />
        <line x1="52" y1="45" x2="156" y2="86" stroke={darkSq} strokeWidth="1.1" />
        <line x1="156" y1="45" x2="52" y2="86" stroke={darkSq} strokeWidth="1.1" />
        {/* Central golden circular lion medallion */}
        <circle cx="104" cy="66.5" r="11.5" fill={darkSq} stroke={trim} strokeWidth="2.1" />
        <circle cx="104" cy="66.5" r="7.5" fill={trim} />
        <circle cx="104" cy="66.5" r="3.6" fill={frame} />
        {/* Two sculpted gilded guardian lions seated in left & right X-cradles */}
        {[-1, 1].map((side) => {
          const lx = 104 + side * 38;
          return (
            <g key={side}>
              {/* Mane & head */}
              <circle cx={lx} cy="62" r="9.5" fill={trim} stroke="#5d3f0d" strokeWidth="0.9" />
              <circle cx={lx + side * 2} cy="61.5" r="5.5" fill="#f7da84" stroke="#7c5614" strokeWidth="0.7" />
              {/* Chest & outstretched front paws */}
              <path
                d={`M${lx - side * 5} 69 Q${lx + side * 6} 73 ${lx + side * 12} 84 L${lx - side * 8} 84 Z`}
                fill={trim}
                stroke="#5d3f0d"
                strokeWidth="0.9"
              />
              <ellipse cx={lx + side * 9} cy="84" rx="5.5" ry="2.6" fill="#f7da84" stroke="#7c5614" strokeWidth="0.7" />
            </g>
          );
        })}
        {/* Corner gilded lion-paw clasps on tabletop corners */}
        <circle cx="15" cy="40" r="4.5" fill={trim} stroke="#5d3f0d" strokeWidth="0.9" />
        <circle cx="193" cy="40" r="4.5" fill={trim} stroke="#5d3f0d" strokeWidth="0.9" />
      </g>
    );
  }

  if (motif === 'colosseum_carved') {
    return (
      <g>
        {/* Cobblestone / rocky floor plinth */}
        <polygon points="32,90 176,90 184,97 24,97" fill={darkSq} stroke={frame} strokeWidth="0.9" />
        {/* 3 stacked Roman Colosseum colonnade tiers */}
        <rect x="34" y="45" width="140" height="46" fill={frame} stroke={darkSq} strokeWidth="1" />
        {[47, 61, 75].map((ty, tierIdx) => (
          <g key={ty}>
            {/* Horizontal carved entablature */}
            <rect x="31" y={ty - 2} width="146" height="2.8" fill={trim} opacity="0.88" />
            {/* Arched bays */}
            {Array.from({ length: 9 }, (_, i) => {
              const ax = 39 + i * 14.5;
              if (tierIdx === 2 && i >= 3 && i <= 5) return null;
              return (
                <path
                  key={i}
                  d={`M${ax} ${ty + 11.5} V${ty + 5} A4.2 4.2 0 0 1 ${ax + 8.4} ${ty + 5} V${ty + 11.5} Z`}
                  fill="#1f140a"
                  stroke={trim}
                  strokeWidth="0.65"
                />
              );
            })}
          </g>
        ))}
        {/* Grand central Roman arched portal + 4-step stone staircase */}
        <path d="M90 91 V74 A14 14 0 0 1 118 74 V91 Z" fill="#170f08" stroke={trim} strokeWidth="1.4" />
        <polygon points="89,89 119,89 126,97 82,97" fill={lightSq} stroke={darkSq} strokeWidth="0.8" />
        {[91.2, 93.3, 95.4].map((sy) => (
          <line key={sy} x1="86" y1={sy} x2="122" y2={sy} stroke={darkSq} strokeWidth="0.85" />
        ))}
      </g>
    );
  }

  if (motif === 'jade_dynasty') {
    return (
      <g>
        {/* Stepped cinnabar base */}
        <rect x="36" y="89" width="136" height="8" rx="1.5" fill={frame} stroke={trim} strokeWidth="1" />
        {/* 4 tall crimson lacquered pagoda columns */}
        {[46, 76, 132, 162].map((cx) => (
          <rect key={cx} x={cx - 4.5} y="45" width="9" height="45" fill={frame} stroke={trim} strokeWidth="0.9" />
        ))}
        {/* Mid-tier gilded lattice eave */}
        <rect x="38" y="65" width="132" height="5" fill={trim} stroke={frame} strokeWidth="0.8" />
        {/* Central glowing celadon jade bi-disc medallion */}
        <circle cx="104" cy="68" r="13.5" fill={accent} stroke={trim} strokeWidth="1.8" />
        <circle cx="104" cy="68" r="4.8" fill="#160908" stroke={trim} strokeWidth="1.1" />
        {/* Upturned pagoda cornice corner eaves */}
        <path d="M12 40 Q18 33 26 39" fill="none" stroke={trim} strokeWidth="2.1" strokeLinecap="round" />
        <path d="M196 40 Q190 33 182 39" fill="none" stroke={trim} strokeWidth="2.1" strokeLinecap="round" />
      </g>
    );
  }

  if (motif === 'volcanic_obsidian') {
    return (
      <g>
        {/* Battered volcanic basalt forge */}
        <polygon points="46,45 162,45 178,96 30,96" fill="#1e1b20" stroke={trim} strokeWidth="1.2" />
        {/* Glowing molten magma channels */}
        <path d="M72 47 L66 68 L74 80 L68 95" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M104 47 L108 66 L100 79 L104 95" fill="none" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M136 47 L142 68 L134 80 L140 95" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
        {/* Forged bronze side clamps & ember core */}
        <rect x="35" y="72" width="138" height="5" fill={trim} opacity="0.82" />
        <circle cx="104" cy="74.5" r="5" fill={accent} stroke="#fff0b8" strokeWidth="1" />
      </g>
    );
  }

  if (motif === 'celestial_orrery') {
    return (
      <g>
        {/* Observatory brass dais */}
        <polygon points="40,89 168,89 175,97 33,97" fill={darkSq} stroke={trim} strokeWidth="1.1" />
        {/* Curved quadrant struts */}
        <path d="M48 45 Q60 72 50 89" fill="none" stroke={trim} strokeWidth="2.8" />
        <path d="M160 45 Q148 72 158 89" fill="none" stroke={trim} strokeWidth="2.8" />
        {/* Giant central interlocking brass armillary sphere */}
        <circle cx="104" cy="67" r="19" fill="none" stroke={trim} strokeWidth="1.9" />
        <ellipse cx="104" cy="67" rx="19" ry="7.5" fill="none" stroke={trim} strokeWidth="1.4" />
        <ellipse cx="104" cy="67" rx="8.5" ry="19" fill="none" stroke={trim} strokeWidth="1.2" />
        <circle cx="104" cy="67" r="4.5" fill={accent} stroke="#ffffff" strokeWidth="0.9" />
      </g>
    );
  }

  if (motif === 'emerald_malachite') {
    return (
      <g>
        {/* Art-Deco ziggurat plinth */}
        <rect x="36" y="89" width="136" height="8" fill={darkSq} stroke={trim} strokeWidth="1.1" />
        <rect x="46" y="45" width="116" height="44" fill={darkSq} stroke={trim} strokeWidth="1" />
        {/* Swirling emerald malachite relief panel */}
        <rect x="64" y="51" width="80" height="32" rx="2" fill={accent} opacity="0.88" stroke={trim} strokeWidth="1.2" />
        <path d="M72 74 Q104 53 136 74" fill="none" stroke={trim} strokeWidth="1.6" />
        {/* Fluted gilded Art-Deco columns */}
        {[46, 56, 152, 162].map((cx) => (
          <rect key={cx} x={cx - 3} y="45" width="6" height="44" fill={trim} stroke={darkSq} strokeWidth="0.7" />
        ))}
      </g>
    );
  }

  if (motif === 'glacial_crystal') {
    return (
      <g>
        {/* Faceted ice-palace plinth */}
        <polygon points="36,90 172,90 180,97 28,97" fill={darkSq} stroke={trim} strokeWidth="1" />
        {/* Towering faceted crystal spires */}
        <polygon points="44,90 54,45 64,90" fill={accent} stroke="#ffffff" strokeWidth="0.9" opacity="0.9" />
        <polygon points="72,90 86,47 100,90" fill={lightSq} stroke={accent} strokeWidth="1" opacity="0.88" />
        <polygon points="92,90 104,45 116,90" fill={accent} stroke="#ffffff" strokeWidth="1.1" />
        <polygon points="108,90 122,47 136,90" fill={lightSq} stroke={accent} strokeWidth="1" opacity="0.88" />
        <polygon points="144,90 154,45 164,90" fill={accent} stroke="#ffffff" strokeWidth="0.9" opacity="0.9" />
      </g>
    );
  }

  if (motif === 'royal_court_sculpture') {
    return (
      <g>
        {/* Silver-filigree apron */}
        <rect x="34" y="45" width="140" height="7" fill={trim} opacity="0.82" />
        {/* 4 turned silver baluster legs */}
        {[44, 72, 136, 164].map((lx) => (
          <g key={lx}>
            <rect x={lx - 3} y="52" width="6" height="43" rx="2" fill={trim} stroke={darkSq} strokeWidth="0.8" />
            <ellipse cx={lx} cy="69" rx="5.2" ry="4" fill={lightSq} stroke={darkSq} strokeWidth="0.7" />
          </g>
        ))}
        {/* Crossed stretchers & gilded royal urn */}
        <line x1="44" y1="84" x2="164" y2="84" stroke={trim} strokeWidth="2.8" />
        <path d="M96 84 Q94 69 104 66 Q114 69 112 84 Z" fill={accent} stroke={trim} strokeWidth="1.1" />
        <circle cx="104" cy="63" r="3" fill={trim} />
      </g>
    );
  }

  if (motif === 'imperial_marble_ruby') {
    return (
      <g>
        {/* Stepped marble floor plinth */}
        <rect x="36" y="89" width="136" height="8" fill={lightSq} stroke={trim} strokeWidth="1.1" />
        {/* Ruby porphyry core */}
        <rect x="46" y="45" width="116" height="44" fill={accent} stroke={trim} strokeWidth="1.1" />
        {/* 6 classical fluted ivory marble columns */}
        {[48, 68, 90, 118, 140, 160].map((cx) => (
          <g key={cx}>
            <rect x={cx - 4.2} y="47" width="8.4" height="42" fill={lightSq} stroke={trim} strokeWidth="0.8" />
            <rect x={cx - 5.5} y="45" width="11" height="3.2" fill={trim} />
          </g>
        ))}
      </g>
    );
  }

  if (motif === 'clockwork_lapis_royal') {
    return (
      <g>
        {/* Lapis-and-brass instrument plinth */}
        <rect x="36" y="89" width="136" height="8" fill={darkSq} stroke={trim} strokeWidth="1.1" />
        {/* Twin horological turbine side legs */}
        {[48, 160].map((lx) => (
          <rect key={lx} x={lx - 6} y="45" width="12" height="44" fill={darkSq} stroke={trim} strokeWidth="1.1" />
        ))}
        {/* Giant interlocking golden escapement cogwheels */}
        {[
          { cx: 80, cy: 68, r: 14 },
          { cx: 108, cy: 65, r: 17 },
          { cx: 134, cy: 71, r: 12 },
        ].map((g, idx) => (
          <g key={idx}>
            <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" stroke={trim} strokeWidth="3.2" strokeDasharray="4 2.4" />
            <circle cx={g.cx} cy={g.cy} r={g.r - 4.5} fill={darkSq} stroke={trim} strokeWidth="1.3" />
            <circle cx={g.cx} cy={g.cy} r="3" fill={accent} />
          </g>
        ))}
      </g>
    );
  }

  // gothic_sanctum: Classic Cathedral Obsidian Altar with golden runes
  return (
    <g>
      <polygon points="34,45 174,45 180,96 28,96" fill="#171923" stroke={trim} strokeWidth="1.1" />
      <rect x="42" y="51" width="124" height="8" rx="1.5" fill="none" stroke={trim} strokeWidth="0.9" strokeDasharray="6 3" opacity="0.85" />
      <line x1="62" y1="62" x2="62" y2="92" stroke={trim} strokeWidth="1" opacity="0.45" />
      <line x1="146" y1="62" x2="146" y2="92" stroke={trim} strokeWidth="1" opacity="0.45" />
      <polygon points="104,64 114,76 104,88 94,76" fill="none" stroke={trim} strokeWidth="1.2" opacity="0.8" />
    </g>
  );
}

function BoardDesignPreviewSvg({
  config,
  title,
}: {
  config: BoardDesignConfig;
  title: string;
}) {
  const p = config.preview;
  const motif = config.ornamentMotif;
  const gradId = `boardBgGrad-${config.id}`;
  const cols = 6;
  const rows = 3;
  const tlX = 42;
  const trX = 166;
  const blX = 20;
  const brX = 188;
  const topY = 11;
  const botY = 36;

  return (
    <svg
      className="theme-preview-svg"
      viewBox="0 0 240 106"
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={p.bg} />
          <stop offset="100%" stopColor="#06080e" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="240" height="106" rx="8" fill={`url(#${gradId})`} />

      {/* Cathedral floor horizon & cast shadow */}
      <line x1="8" y1="95" x2="198" y2="95" stroke={p.trim} strokeOpacity="0.18" strokeWidth="0.9" />
      <ellipse cx="104" cy="98.5" rx="78" ry="4.4" fill="rgba(0,0,0,0.54)" />

      {/* Full-Height Sculpted 3D Pedestal Elevation */}
      <TablePedestalElevation
        motif={motif}
        frame={p.frame}
        trim={p.trim}
        accent={p.accent}
        darkSq={p.darkSq}
        lightSq={p.lightSq}
      />

      {/* Perspective Overhanging Sculpted Tabletop Frame */}
      <polygon
        points="35,8 173,8 195,39 13,39"
        fill={p.frame}
        stroke={p.trim}
        strokeWidth="1.35"
      />
      {/* Front Cornice Apron */}
      <rect
        x="13"
        y="39"
        width="182"
        height="6"
        rx="1.5"
        fill={p.bg}
        stroke={p.trim}
        strokeWidth="1.05"
      />

      {/* 6x3 Perspective Checkered Playing Surface */}
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3, 4, 5].map((col) => {
          const isLight = (row + col) % 2 === 0;
          const u0 = col / cols;
          const u1 = (col + 1) / cols;
          const v0 = row / rows;
          const v1 = (row + 1) / rows;
          const [x00, y00] = interpQuad(u0, v0, tlX, trX, blX, brX, topY, botY);
          const [x10, y10] = interpQuad(u1, v0, tlX, trX, blX, brX, topY, botY);
          const [x11, y11] = interpQuad(u1, v1, tlX, trX, blX, brX, topY, botY);
          const [x01, y01] = interpQuad(u0, v1, tlX, trX, blX, brX, topY, botY);
          return (
            <polygon
              key={`${row}-${col}`}
              points={`${x00.toFixed(1)},${y00.toFixed(1)} ${x10.toFixed(1)},${y10.toFixed(1)} ${x11.toFixed(1)},${y11.toFixed(1)} ${x01.toFixed(1)},${y01.toFixed(1)}`}
              fill={isLight ? p.lightSq : p.darkSq}
            />
          );
        })
      )}

      {/* Subtle inner brass trim outlining the checkered grid */}
      <polygon
        points={`${tlX},${topY} ${trX},${topY} ${brX},${botY} ${blX},${botY}`}
        fill="none"
        stroke={p.trim}
        strokeWidth="0.9"
        strokeOpacity="0.82"
      />

      {/* Right-side Material Swatches (Light Sq, Dark Sq, Frame, Accent) */}
      <g transform="translate(206, 14)">
        {[
          { color: p.lightSq, stroke: p.frame },
          { color: p.darkSq, stroke: p.frame },
          { color: p.frame, stroke: p.trim },
          { color: p.accent, stroke: p.trim },
        ].map((chip, idx) => (
          <rect
            key={idx}
            x="0"
            y={idx * 20}
            width="22"
            height="15"
            rx="3"
            fill={chip.color}
            stroke={chip.stroke}
            strokeWidth="1"
          />
        ))}
      </g>
    </svg>
  );
}

function ThemePreviewSvg({
  config,
  title,
}: {
  config: VisualThemeConfig;
  title: string;
}) {
  const p = config.preview;
  const motif = config.ornamentMotif;
  const gradId = `themeBgGrad-${config.id}`;
  const boardX = 16;
  const boardY = 14;
  const sqW = 42;
  const sqH = 38;
  const boardW = sqW * 4;
  const boardH = sqH * 2;
  const isClockwork = motif === 'clockwork_lapis_royal';
  const isRuby = motif === 'imperial_marble_ruby';
  const isRoyalCourt = motif === 'royal_court_sculpture';
  const isCitadel = motif === 'citadel_cascades';
  const isLion = motif === 'lion_throne';

  return (
    <svg
      className="theme-preview-svg"
      viewBox="0 0 240 106"
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.bg} />
          <stop offset="100%" stopColor="#07090f" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="240" height="106" rx="8" fill={`url(#${gradId})`} />

      <rect
        x={boardX - 6}
        y={boardY - 6}
        width={boardW + 12}
        height={boardH + 12}
        rx="5"
        fill={p.bg}
        stroke={p.frame}
        strokeWidth="2.2"
      />
      <rect
        x={boardX - 2}
        y={boardY - 2}
        width={boardW + 4}
        height={boardH + 4}
        rx="2"
        fill="none"
        stroke={p.trim}
        strokeWidth="0.85"
        strokeOpacity="0.65"
      />

      {[0, 1].map((row) =>
        [0, 1, 2, 3].map((col) => {
          const isLight = (row + col) % 2 === 0;
          return (
            <rect
              key={`${row}-${col}`}
              x={boardX + col * sqW}
              y={boardY + row * sqH}
              width={sqW}
              height={sqH}
              fill={isLight ? p.lightSq : p.darkSq}
            />
          );
        })
      )}

      <FrameArchitectureOverlay
        motif={motif}
        boardX={boardX}
        boardY={boardY}
        boardW={boardW}
        boardH={boardH}
        trim={p.trim}
        accent={p.accent}
      />

      <CornerMotifMark cx={boardX - 5} cy={boardY - 5} motif={motif} color={p.frame} accent={p.accent} trim={p.trim} />
      <CornerMotifMark cx={boardX + boardW + 5} cy={boardY - 5} motif={motif} color={p.frame} accent={p.accent} trim={p.trim} />
      <CornerMotifMark cx={boardX - 5} cy={boardY + boardH + 5} motif={motif} color={p.frame} accent={p.accent} trim={p.trim} />
      <CornerMotifMark cx={boardX + boardW + 5} cy={boardY + boardH + 5} motif={motif} color={p.frame} accent={p.accent} trim={p.trim} />

      {/* Light Army Silhouette: King (col 0) */}
      <g transform="translate(37, 25)">
        <ellipse cx="0" cy="54" rx="13" ry="3.8" fill="rgba(0,0,0,0.45)" />
        {isClockwork ? (
          <rect
            x="-12.5"
            y="46.5"
            width="25"
            height="6"
            rx="1.5"
            fill={p.trim}
            stroke={p.accent}
            strokeWidth="1"
            strokeDasharray="2.5 1.2"
          />
        ) : isRoyalCourt ? (
          <path d="M-13 52 L-10 45 L10 45 L13 52 Z" fill={p.accent} stroke={p.trim} strokeWidth="0.9" />
        ) : (
          <rect x="-12" y="47" width="24" height="5.5" rx="2.2" fill={p.trim} />
        )}
        <path
          d={
            isCitadel
              ? 'M-10.5 47 L-8.5 19 L8.5 19 L10.5 47 Z'
              : isRoyalCourt
                ? 'M-9.5 45 C-9 35 -8.5 24 -7 18 L7 18 C8.5 24 9 35 9.5 45 Z'
                : 'M-10 47 C-9 35 -6 25 -5 18 L5 18 C6 25 9 35 10 47 Z'
          }
          fill={p.whitePiece}
          stroke={p.whiteStroke}
          strokeWidth="1.35"
        />
        {isLion && <path d="M-4.5 29 H4.5 L3.5 39 L0 42 L-3.5 39 Z" fill={p.accent} stroke={p.trim} strokeWidth="0.8" />}
        {isRoyalCourt && <path d="M0 22 V42 M-3.5 27 H3.5" stroke={p.trim} strokeWidth="1.6" strokeLinecap="round" />}
        {isRuby && (
          <>
            <line x1="-6.5" y1="21" x2="6.5" y2="21" stroke={p.trim} strokeWidth="1.5" />
            <line x1="-7.5" y1="24.5" x2="7.5" y2="24.5" stroke={p.trim} strokeWidth="1.2" />
          </>
        )}
        {isClockwork && <circle cx="0" cy="31" r="4.2" fill={p.accent} stroke={p.trim} strokeWidth="1.2" />}
        {isRuby ? (
          <>
            <ellipse cx="0" cy="14" rx="7" ry="4.8" fill={p.accent} stroke={p.trim} strokeWidth="1.2" />
            <path d="M-8 18 L-9 11 L0 13 L9 11 L8 18 Z" fill={p.trim} stroke={p.whiteStroke} strokeWidth="0.9" />
          </>
        ) : (
          <path
            d="M-8.5 18 L-10.5 9 L-4.5 12.5 L0 6.5 L4.5 12.5 L10.5 9 L8.5 18 Z"
            fill={isClockwork ? p.trim : p.whitePiece}
            stroke={p.whiteStroke}
            strokeWidth="1.25"
          />
        )}
        <path d="M0 1.2 V7 M-2.8 4 H2.8" stroke={p.trim} strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Light Army Silhouette: Rook (col 1) */}
      <g transform="translate(79, 34)">
        <ellipse cx="0" cy="45" rx="11.5" ry="3.4" fill="rgba(0,0,0,0.42)" />
        <rect
          x="-10.5"
          y="38.5"
          width="21"
          height="5"
          rx={isClockwork ? '1' : '2'}
          fill={isRoyalCourt ? p.accent : p.trim}
        />
        <path
          d={
            isCitadel
              ? 'M-9.5 38.5 L-8.5 16 L8.5 16 L9.5 38.5 Z'
              : 'M-8.5 38.5 L-6.8 17 L6.8 17 L8.5 38.5 Z'
          }
          fill={p.whitePiece}
          stroke={p.whiteStroke}
          strokeWidth="1.3"
        />
        {isClockwork && (
          <>
            <line x1="-4.5" y1="22" x2="4.5" y2="22" stroke={p.accent} strokeWidth="1.5" />
            <line x1="-5" y1="27" x2="5" y2="27" stroke={p.accent} strokeWidth="1.5" />
            <line x1="-5.5" y1="32" x2="5.5" y2="32" stroke={p.accent} strokeWidth="1.5" />
          </>
        )}
        {isCitadel && <rect x="-2" y="24" width="4" height="7" rx="1.5" fill={p.accent} />}
        <path
          d="M-9.5 17 V9.5 H-5.5 V12.5 H-2 V9.5 H2 V12.5 H5.5 V9.5 H9.5 V17 Z"
          fill={isRuby ? p.trim : p.whitePiece}
          stroke={p.whiteStroke}
          strokeWidth="1.25"
        />
        {isRoyalCourt && <polygon points="-4,9.5 0,2.5 4,9.5" fill={p.trim} stroke={p.whiteStroke} strokeWidth="0.9" />}
      </g>

      {/* Dark Army Silhouette: Knight (col 2) */}
      <g transform="translate(121, 30)">
        <ellipse cx="0" cy="49" rx="12" ry="3.5" fill="rgba(0,0,0,0.48)" />
        <rect
          x="-11"
          y="42.5"
          width="22"
          height="5.2"
          rx={isClockwork ? '1' : '2'}
          fill={p.trim}
        />
        <path
          d="M-9 42.5 C-9 31 -7 23 -3 17 L-8 19 L-9.5 15 L-2 8.5 L1.5 5.5 L4.5 9.5 C8.5 13 10.5 22 9.5 42.5 Z"
          fill={p.blackPiece}
          stroke={p.blackStroke}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <circle cx="-1.8" cy="12.5" r="1.25" fill={isClockwork ? p.accent : p.trim} />
        {isClockwork && <circle cx="3.2" cy="28" r="3.4" fill={p.trim} stroke={p.blackStroke} strokeWidth="0.9" />}
        {isRoyalCourt && <path d="M2 10 C6 15 8 23 6.5 34" stroke={p.trim} strokeWidth="1.4" fill="none" />}
      </g>

      {/* Dark Army Silhouette: Queen (col 3) */}
      <g transform="translate(163, 25)">
        <ellipse cx="0" cy="54" rx="13" ry="3.8" fill="rgba(0,0,0,0.5)" />
        <rect x="-12" y="47" width="24" height="5.5" rx="2.2" fill={p.trim} />
        <path
          d="M-10 47 C-8.8 35 -5.8 25 -4.8 18.5 L4.8 18.5 C5.8 25 8.8 35 10 47 Z"
          fill={p.blackPiece}
          stroke={p.blackStroke}
          strokeWidth="1.35"
        />
        {isRoyalCourt && <path d="M-7 22 Q0 29 7 22 L8.5 44 H-8.5 Z" fill={p.trim} fillOpacity="0.32" />}
        {isRuby && <ellipse cx="0" cy="14.2" rx="5.8" ry="3.8" fill={p.accent} stroke={p.trim} strokeWidth="1" />}
        <path
          d="M-9 18.5 L-11 9.5 L-5 13.5 L0 7 L5 13.5 L11 9.5 L9 18.5 Z"
          fill={isRuby || isClockwork ? p.trim : p.blackPiece}
          stroke={p.blackStroke}
          strokeWidth="1.25"
        />
        <circle cx="-11" cy="8.5" r="1.4" fill={p.trim} />
        <circle cx="0" cy="5.5" r="1.8" fill={isRuby ? p.accent : p.trim} stroke={p.trim} strokeWidth="0.6" />
        <circle cx="11" cy="8.5" r="1.4" fill={p.trim} />
      </g>

      <g transform="translate(200, 12)">
        {[
          { color: p.lightSq, stroke: p.frame },
          { color: p.darkSq, stroke: p.frame },
          { color: p.whitePiece, stroke: p.whiteStroke },
          { color: p.blackPiece, stroke: p.blackStroke },
          { color: p.accent, stroke: p.trim },
        ].map((chip, idx) => (
          <rect
            key={idx}
            x="0"
            y={idx * 17}
            width="24"
            height="13"
            rx="3"
            fill={chip.color}
            stroke={chip.stroke}
            strokeWidth="1"
          />
        ))}
      </g>
    </svg>
  );
}

export function VisualThemeModal({
  open,
  lang,
  activeTheme,
  activeBoardDesign,
  onSelectTheme,
  onSelectBoardDesign,
  onClose,
}: VisualThemeModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('boards');

  if (!open) return null;

  const t = getTranslations(lang);
  const vt = t.visualThemes;
  const isBoardSynced = activeBoardDesign === 'match_theme';
  const activeCustomBoardCopy =
    !isBoardSynced && activeBoardDesign in vt.boardItems
      ? vt.boardItems[activeBoardDesign]
      : null;

  return (
    <div
      className="theme-modal-backdrop"
      id="visual-theme-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="visual-theme-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="theme-modal-dialog">
        <header className="theme-modal-header">
          <div className="theme-modal-header-text">
            <h2 className="theme-modal-title" id="visual-theme-modal-title">
              {vt.modalTitle}
            </h2>
            <p className="theme-modal-subtitle">{vt.modalSubtitle}</p>
          </div>
          <button
            type="button"
            className="manual-close-btn"
            onClick={onClose}
            aria-label={vt.closeAria}
          >
            {t.closeWithIcon}
          </button>
        </header>

        <div className="theme-modal-tabs" role="tablist" aria-label={vt.modalTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sets'}
            className={`theme-modal-tab ${activeTab === 'sets' ? 'active' : ''}`}
            onClick={() => setActiveTab('sets')}
          >
            {vt.tabSetsLabel}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'boards'}
            className={`theme-modal-tab ${activeTab === 'boards' ? 'active' : ''}`}
            onClick={() => setActiveTab('boards')}
          >
            <span>{vt.tabBoardsLabel}</span>
            <span className="theme-new-tag">{vt.newBadgeLabel}</span>
          </button>
        </div>

        <div className="theme-modal-body">
          <div className="theme-preserve-note" role="note">
            <span>{vt.preserveMatchNote}</span>
            {activeCustomBoardCopy && activeTab === 'sets' && (
              <span className="theme-custom-board-hint">
                {' '}
                {vt.boardActiveNotePrefix} <strong>{activeCustomBoardCopy.name}</strong>
              </span>
            )}
          </div>

          {activeTab === 'sets' ? (
            <div className="theme-cards-grid">
              {VISUAL_THEME_ORDER.map((id) => {
                const config = VISUAL_THEMES[id];
                const copy = vt.items[id];
                const isActive = activeTheme === id;

                return (
                  <button
                    key={id}
                    type="button"
                    className={`theme-card ${isActive ? 'active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => onSelectTheme(id)}
                  >
                    <div className="theme-card-preview-wrap">
                      <ThemePreviewSvg config={config} title={copy.name} />
                    </div>

                    <div className="theme-card-content">
                      <div className="theme-card-head">
                        <span className="theme-card-title">{copy.name}</span>
                        <span className={`theme-card-status ${isActive ? 'active' : ''}`}>
                          {isActive ? vt.activeLabel : vt.applyLabel}
                        </span>
                      </div>

                      <p className="theme-card-tagline">{copy.tagline}</p>

                      <div className="theme-craft-list">
                        <div className="theme-craft-row">
                          <span className="theme-craft-label">{vt.whiteArmyLabel}</span>
                          <span className="theme-craft-val">{copy.whiteCraft}</span>
                        </div>
                        <div className="theme-craft-row">
                          <span className="theme-craft-label">{vt.blackArmyLabel}</span>
                          <span className="theme-craft-val">{copy.blackCraft}</span>
                        </div>
                        <div className="theme-craft-row">
                          <span className="theme-craft-label">{vt.boardCraftLabel}</span>
                          <span className="theme-craft-val">{copy.boardCraft}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <button
                type="button"
                className={`theme-board-sync-btn ${isBoardSynced ? 'active' : ''}`}
                aria-pressed={isBoardSynced}
                onClick={() => onSelectBoardDesign('match_theme')}
              >
                <div className="theme-board-sync-text">
                  <span className="theme-card-title">{vt.boardSyncTitle}</span>
                  <span className="theme-card-tagline">{vt.boardSyncDesc}</span>
                </div>
                <span className={`theme-card-status ${isBoardSynced ? 'active' : ''}`}>
                  {isBoardSynced ? vt.boardSyncActiveLabel : vt.boardSyncApplyLabel}
                </span>
              </button>

              <div className="theme-cards-grid">
                {BOARD_DESIGN_ORDER.map((id) => {
                  const config = BOARD_DESIGNS[id];
                  const copy = vt.boardItems[id];
                  const isActive = activeBoardDesign === id;

                  return (
                    <button
                      key={id}
                      type="button"
                      className={`theme-card ${isActive ? 'active' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => onSelectBoardDesign(id)}
                    >
                      <div className="theme-card-preview-wrap">
                        <BoardDesignPreviewSvg config={config} title={copy.name} />
                      </div>

                      <div className="theme-card-content">
                        <div className="theme-card-head">
                          <span className="theme-card-title-row">
                            <span className="theme-card-title">{copy.name}</span>
                            {config.isNew && (
                              <span className="theme-new-tag">{vt.newBadgeLabel}</span>
                            )}
                          </span>
                          <span className={`theme-card-status ${isActive ? 'active' : ''}`}>
                            {isActive ? vt.activeLabel : vt.applyLabel}
                          </span>
                        </div>

                        <p className="theme-card-tagline">{copy.tagline}</p>

                        <div className="theme-craft-list">
                          <div className="theme-craft-row">
                            <span className="theme-craft-label">{vt.boardTilesLabel}</span>
                            <span className="theme-craft-val">{copy.tilesCraft}</span>
                          </div>
                          <div className="theme-craft-row">
                            <span className="theme-craft-label">{vt.boardFrameLabel}</span>
                            <span className="theme-craft-val">{copy.frameCraft}</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
