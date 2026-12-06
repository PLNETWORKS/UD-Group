import { memo, useState } from 'react';
import {
  CameraPresetId,
  ControlRow,
  GameConditionId,
  PieceId,
  SpecialRuleId,
  StrategyPlayId,
  TrainingMatchData,
} from './i18n';

/* ============================================================================
 * Core SVG Chess Piece Silhouettes (Staunton-inspired, crisp at any size)
 * ============================================================================ */

type PieceCode =
  | 'wK'
  | 'wQ'
  | 'wR'
  | 'wB'
  | 'wN'
  | 'wP'
  | 'bK'
  | 'bQ'
  | 'bR'
  | 'bB'
  | 'bN'
  | 'bP';

interface BoardPiece {
  col: number;
  row: number;
  code: PieceCode;
}

type HighlightKind = 'gold' | 'critical' | 'attack' | 'safe' | 'blocked';

interface SquareHighlight {
  col: number;
  row: number;
  kind: HighlightKind;
  marker?: 'dot' | 'x' | 'check' | 'mate' | 'star';
}

interface BoardArrow {
  from: [number, number];
  to: [number, number];
  color: 'gold' | 'crimson' | 'blue';
  dashed?: boolean;
  style?: 'straight' | 'l-shape' | 'arc';
}

interface BoardConfig {
  size: 5 | 8;
  pieces: BoardPiece[];
  highlights?: SquareHighlight[];
  arrows?: BoardArrow[];
  showCoords?: boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function sq(alg: string): [number, number] {
  const file = alg.charCodeAt(0) - 97; // 'a' = 0
  const rank = 8 - parseInt(alg[1], 10); // '8' = 0, '1' = 7
  return [file, rank];
}

function p8(alg: string, code: PieceCode): BoardPiece {
  const [col, row] = sq(alg);
  return { col, row, code };
}

function h8(
  alg: string,
  kind: HighlightKind,
  marker?: SquareHighlight['marker']
): SquareHighlight {
  const [col, row] = sq(alg);
  return { col, row, kind, marker };
}

function a8(
  fromAlg: string,
  toAlg: string,
  color: BoardArrow['color'],
  opts?: { dashed?: boolean; style?: BoardArrow['style'] }
): BoardArrow {
  return {
    from: sq(fromAlg),
    to: sq(toAlg),
    color,
    dashed: opts?.dashed,
    style: opts?.style,
  };
}

function ChessPieceGlyph({
  code,
  x,
  y,
  cellSize,
}: {
  code: PieceCode;
  x: number;
  y: number;
  cellSize: number;
}) {
  const isWhite = code[0] === 'w';
  const type = code[1];
  const fill = isWhite ? '#f6f0dc' : '#121723';
  const stroke = isWhite ? '#1a1610' : '#dfc166';
  const accent = isWhite ? '#c9a230' : '#8c99b3';
  const scale = cellSize / 36;

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      stroke={stroke}
      strokeWidth={isWhite ? 1.55 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === 'P' && (
        <>
          <circle cx="18" cy="11.5" r="4.3" fill={fill} />
          <path d="M13.5 16.5h9l-1.5 3.5c1.8 2 3.2 4.5 3.6 7.5H11.4c.4-3 1.8-5.5 3.6-7.5l-1.5-3.5z" fill={fill} />
          <rect x="9.5" y="27.5" width="17" height="3.2" rx="1.2" fill={fill} />
        </>
      )}

      {type === 'R' && (
        <>
          <path
            d="M10.5 8.5h3.2v3h2.8v-3h3v3h2.8v-3h3.2v5.8l-2.3 2v9.7H12.8v-9.7l-2.3-2V8.5z"
            fill={fill}
          />
          <line x1="12.8" y1="16.3" x2="23.2" y2="16.3" stroke={accent} strokeWidth="1.2" />
          <rect x="9" y="26.3" width="18" height="4.2" rx="1.2" fill={fill} />
        </>
      )}

      {type === 'N' && (
        <>
          <path
            d="M11 26.8c.4-4.2 2.2-6.5 3.8-8.2-1.8.4-3.7 1.3-4.8 2.4-.7-.8-.9-2.2-.2-3.4l3.6-5.5c.8-1.4 2.4-2.8 4.4-3.4l1.1-2.2c1.4.6 2.3 1.7 2.8 2.8 3.1 1.6 4.8 4.8 4.8 9.2 0 3.3-.7 6.1-1.6 8.3H11z"
            fill={fill}
          />
          <circle cx="16.2" cy="13.2" r="1.15" fill={stroke} stroke="none" />
          <rect x="9" y="26.8" width="18" height="3.8" rx="1.2" fill={fill} />
        </>
      )}

      {type === 'B' && (
        <>
          <circle cx="18" cy="7.2" r="2.1" fill={fill} />
          <path
            d="M18 9.5c-4 2.5-6.2 6.2-5.4 10.6.4 2.1 1.5 3.8 2.5 5.6h5.8c1-1.8 2.1-3.5 2.5-5.6.8-4.4-1.4-8.1-5.4-10.6z"
            fill={fill}
          />
          <line x1="15.8" y1="14.2" x2="20.2" y2="18.6" stroke={accent} strokeWidth="1.35" />
          <line x1="20.2" y1="14.2" x2="15.8" y2="18.6" stroke={accent} strokeWidth="1.35" />
          <rect x="9.5" y="25.8" width="17" height="4.4" rx="1.3" fill={fill} />
        </>
      )}

      {type === 'Q' && (
        <>
          <circle cx="7.8" cy="11.2" r="1.8" fill={fill} />
          <circle cx="13" cy="8.5" r="1.8" fill={fill} />
          <circle cx="18" cy="7.2" r="2" fill={fill} />
          <circle cx="23" cy="8.5" r="1.8" fill={fill} />
          <circle cx="28.2" cy="11.2" r="1.8" fill={fill} />
          <path
            d="M8.8 13l4.2 5.4L13.5 10.5l4.5 7.4 4.5-7.4.5 7.9 4.2-5.4-2.8 12.8H11.6L8.8 13z"
            fill={fill}
          />
          <rect x="9.2" y="26" width="17.6" height="4.4" rx="1.3" fill={fill} />
        </>
      )}

      {type === 'K' && (
        <>
          <line x1="18" y1="5.2" x2="18" y2="11.5" stroke={isWhite ? '#c9a230' : '#f5d76e'} strokeWidth="2.1" />
          <line x1="15" y1="7.8" x2="21" y2="7.8" stroke={isWhite ? '#c9a230' : '#f5d76e'} strokeWidth="2.1" />
          <path
            d="M11.6 25.8C9.2 21.8 8 18.2 9.4 15.2c1.2-2.6 4.4-3.3 6.9-1.7l1.7 1.3 1.7-1.3c2.5-1.6 5.7-.9 6.9 1.7 1.4 3 .2 6.6-2.2 10.6H11.6z"
            fill={fill}
          />
          <line x1="12.2" y1="22.8" x2="23.8" y2="22.8" stroke={accent} strokeWidth="1.2" />
          <rect x="9.2" y="26" width="17.6" height="4.4" rx="1.3" fill={fill} />
        </>
      )}
    </g>
  );
}

function getArrowPalette(color: BoardArrow['color']): string {
  if (color === 'crimson') return '#f05460';
  if (color === 'blue') return '#5ab4eb';
  return '#f5d76e';
}

function BoardArrowElement({
  arrow,
  cellSize,
  padX,
  padY,
}: {
  arrow: BoardArrow;
  cellSize: number;
  padX: number;
  padY: number;
}) {
  const stroke = getArrowPalette(arrow.color);
  const cx = (c: number) => padX + (c + 0.5) * cellSize;
  const cy = (r: number) => padY + (r + 0.5) * cellSize;

  const x1 = cx(arrow.from[0]);
  const y1 = cy(arrow.from[1]);
  const x2 = cx(arrow.to[0]);
  const y2 = cy(arrow.to[1]);

  const headLen = Math.max(5.5, cellSize * 0.27);
  const headHalfW = headLen * 0.52;
  const strokeW = Math.max(2.1, cellSize * 0.095);

  const renderHead = (tipX: number, tipY: number, angleRad: number) => {
    const bx = tipX - headLen * Math.cos(angleRad);
    const by = tipY - headLen * Math.sin(angleRad);
    const lx = bx - headHalfW * Math.sin(angleRad);
    const ly = by + headHalfW * Math.cos(angleRad);
    const rx = bx + headHalfW * Math.sin(angleRad);
    const ry = by - headHalfW * Math.cos(angleRad);
    return <polygon points={`${tipX},${tipY} ${lx},${ly} ${rx},${ry}`} fill={stroke} />;
  };

  if (arrow.style === 'l-shape') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    // Bend along longer axis first, then perpendicular
    const midX = Math.abs(dx) >= Math.abs(dy) ? x2 : x1;
    const midY = Math.abs(dx) >= Math.abs(dy) ? y1 : y2;

    const seg1Len = Math.hypot(midX - x1, midY - y1);
    const startTrim = Math.min(cellSize * 0.24, seg1Len * 0.4);
    const sx = x1 + ((midX - x1) / (seg1Len || 1)) * startTrim;
    const sy = y1 + ((midY - y1) / (seg1Len || 1)) * startTrim;

    const seg2Angle = Math.atan2(y2 - midY, x2 - midX);
    const endTrim = cellSize * 0.16;
    const tipX = x2 - Math.cos(seg2Angle) * endTrim;
    const tipY = y2 - Math.sin(seg2Angle) * endTrim;
    const shaftEndX = tipX - Math.cos(seg2Angle) * (headLen * 0.75);
    const shaftEndY = tipY - Math.sin(seg2Angle) * (headLen * 0.75);

    return (
      <g opacity="0.92">
        <polyline
          points={`${sx},${sy} ${midX},${midY} ${shaftEndX},${shaftEndY}`}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={arrow.dashed ? '4 3.5' : undefined}
        />
        {renderHead(tipX, tipY, seg2Angle)}
      </g>
    );
  }

  if (arrow.style === 'arc') {
    const mx = (x1 + x2) / 2;
    const my = Math.min(y1, y2) - cellSize * 0.78;
    const startY = y1 - cellSize * 0.22;
    const tipY = y2 - cellSize * 0.22;
    const angle = Math.atan2(tipY - my, x2 - mx);
    const shaftEndX = x2 - Math.cos(angle) * (headLen * 0.7);
    const shaftEndY = tipY - Math.sin(angle) * (headLen * 0.7);
    return (
      <g opacity="0.95">
        <path
          d={`M ${x1} ${startY} Q ${mx} ${my} ${shaftEndX} ${shaftEndY}`}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeDasharray={arrow.dashed ? '4 3' : undefined}
        />
        {renderHead(x2, tipY, angle)}
      </g>
    );
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return null;
  const angle = Math.atan2(dy, dx);
  const startOffset = Math.min(cellSize * 0.28, dist * 0.25);
  const endOffset = Math.min(cellSize * 0.2, dist * 0.2);

  const sx = x1 + Math.cos(angle) * startOffset;
  const sy = y1 + Math.sin(angle) * startOffset;
  const tipX = x2 - Math.cos(angle) * endOffset;
  const tipY = y2 - Math.sin(angle) * endOffset;
  const shaftEndX = tipX - Math.cos(angle) * (headLen * 0.72);
  const shaftEndY = tipY - Math.sin(angle) * (headLen * 0.72);

  return (
    <g opacity="0.92">
      <line
        x1={sx}
        y1={sy}
        x2={shaftEndX}
        y2={shaftEndY}
        stroke={stroke}
        strokeWidth={strokeW}
        strokeLinecap="round"
        strokeDasharray={arrow.dashed ? '4.5 3.5' : undefined}
      />
      {renderHead(tipX, tipY, angle)}
    </g>
  );
}

export const MiniBoardSvg = memo(function MiniBoardSvg({
  config,
  ariaLabel,
  className = 'mini-board-svg',
}: {
  config: BoardConfig;
  ariaLabel: string;
  className?: string;
}) {
  const n = config.size;
  const showCoords = config.showCoords ?? n === 8;
  const padLeft = showCoords ? 16 : 3;
  const padBottom = showCoords ? 16 : 3;
  const padTop = 3;
  const padRight = 3;
  const boardPx = 192;
  const cell = boardPx / n;
  const viewW = padLeft + boardPx + padRight;
  const viewH = padTop + boardPx + padBottom;

  return (
    <svg
      viewBox={`0 0 ${viewW} ${viewH}`}
      className={className}
      role="img"
      aria-label={ariaLabel}
    >
      {/* Outer obsidian frame */}
      <rect
        x={padLeft - 1.5}
        y={padTop - 1.5}
        width={boardPx + 3}
        height={boardPx + 3}
        rx="4"
        fill="#090c13"
        stroke="rgba(212, 175, 55, 0.42)"
        strokeWidth="1.2"
      />

      {/* Chessboard grid */}
      {Array.from({ length: n * n }, (_, idx) => {
        const col = idx % n;
        const row = Math.floor(idx / n);
        const isLight = (col + row) % 2 === 0;
        return (
          <rect
            key={idx}
            x={padLeft + col * cell}
            y={padTop + row * cell}
            width={cell}
            height={cell}
            fill={isLight ? '#232c3f' : '#101521'}
          />
        );
      })}

      {/* Square highlights */}
      {config.highlights?.map((h, i) => {
        const x = padLeft + h.col * cell;
        const y = padTop + h.row * cell;
        const cx = x + cell / 2;
        const cy = y + cell / 2;

        if (h.kind === 'gold') {
          return (
            <g key={`h-${i}`}>
              <rect
                x={x + 0.8}
                y={y + 0.8}
                width={cell - 1.6}
                height={cell - 1.6}
                fill="rgba(212, 175, 55, 0.28)"
                stroke="rgba(245, 215, 110, 0.65)"
                strokeWidth="1"
              />
              {h.marker === 'dot' && (
                <circle cx={cx} cy={cy} r={cell * 0.14} fill="#f5d76e" opacity="0.92" />
              )}
            </g>
          );
        }

        if (h.kind === 'critical') {
          return (
            <g key={`h-${i}`}>
              <rect
                x={x + 1}
                y={y + 1}
                width={cell - 2}
                height={cell - 2}
                fill="rgba(245, 215, 110, 0.22)"
                stroke="#f5d76e"
                strokeWidth="1.4"
                strokeDasharray="3.5 2.5"
              />
              {h.marker === 'star' && (
                <circle cx={cx} cy={cy} r={cell * 0.13} fill="#f5d76e" />
              )}
            </g>
          );
        }

        if (h.kind === 'attack') {
          return (
            <g key={`h-${i}`}>
              <rect
                x={x + 0.8}
                y={y + 0.8}
                width={cell - 1.6}
                height={cell - 1.6}
                fill="rgba(230, 57, 70, 0.34)"
                stroke="#f05460"
                strokeWidth="1.35"
              />
              {h.marker === 'x' && (
                <g stroke="#ff858f" strokeWidth="1.8" strokeLinecap="round">
                  <line x1={cx - cell * 0.2} y1={cy - cell * 0.2} x2={cx + cell * 0.2} y2={cy + cell * 0.2} />
                  <line x1={cx + cell * 0.2} y1={cy - cell * 0.2} x2={cx - cell * 0.2} y2={cy + cell * 0.2} />
                </g>
              )}
            </g>
          );
        }

        if (h.kind === 'safe') {
          return (
            <g key={`h-${i}`}>
              <rect
                x={x + 0.8}
                y={y + 0.8}
                width={cell - 1.6}
                height={cell - 1.6}
                fill="rgba(78, 168, 222, 0.24)"
                stroke="rgba(96, 182, 235, 0.72)"
                strokeWidth="1.15"
              />
              {h.marker === 'dot' && (
                <circle cx={cx} cy={cy} r={cell * 0.14} fill="#60b6eb" />
              )}
            </g>
          );
        }

        // blocked
        return (
          <g key={`h-${i}`}>
            <rect
              x={x + 0.8}
              y={y + 0.8}
              width={cell - 1.6}
              height={cell - 1.6}
              fill="rgba(230, 57, 70, 0.16)"
            />
            <g stroke="#e6626d" strokeWidth="1.7" strokeLinecap="round" opacity="0.85">
              <line x1={cx - cell * 0.18} y1={cy - cell * 0.18} x2={cx + cell * 0.18} y2={cy + cell * 0.18} />
              <line x1={cx + cell * 0.18} y1={cy - cell * 0.18} x2={cx - cell * 0.18} y2={cy + cell * 0.18} />
            </g>
          </g>
        );
      })}

      {/* Coordinates (a-h / 1-8) */}
      {showCoords && (
        <g
          fill="#96a0b2"
          fontSize="8.5"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          textAnchor="middle"
        >
          {Array.from({ length: n }, (_, i) => (
            <text
              key={`f-${i}`}
              x={padLeft + (i + 0.5) * cell}
              y={padTop + boardPx + 12}
              dominantBaseline="middle"
            >
              {FILES[i]}
            </text>
          ))}
          {Array.from({ length: n }, (_, i) => (
            <text
              key={`r-${i}`}
              x={padLeft - 8}
              y={padTop + (i + 0.5) * cell}
              dominantBaseline="central"
            >
              {n - i}
            </text>
          ))}
        </g>
      )}

      {/* Pieces */}
      {config.pieces.map((p, i) => (
        <ChessPieceGlyph
          key={`p-${i}`}
          code={p.code}
          x={padLeft + p.col * cell}
          y={padTop + p.row * cell}
          cellSize={cell}
        />
      ))}

      {/* Arrows rendered cleanly over highlights/pieces with trimmed tips */}
      {config.arrows?.map((arrow, i) => (
        <BoardArrowElement
          key={`a-${i}`}
          arrow={arrow}
          cellSize={cell}
          padX={padLeft}
          padY={padTop}
        />
      ))}
    </svg>
  );
});

/* ============================================================================
 * 1. PIECE MOVEMENT MINI-BOARDS (5x5) & SPECIAL RULES (Interactive Toggle)
 * ============================================================================ */

const PIECE_BOARDS: Record<PieceId, BoardConfig> = {
  king: {
    size: 5,
    pieces: [{ col: 2, row: 2, code: 'wK' }],
    highlights: [
      { col: 1, row: 1, kind: 'gold', marker: 'dot' },
      { col: 2, row: 1, kind: 'gold', marker: 'dot' },
      { col: 3, row: 1, kind: 'gold', marker: 'dot' },
      { col: 1, row: 2, kind: 'gold', marker: 'dot' },
      { col: 3, row: 2, kind: 'gold', marker: 'dot' },
      { col: 1, row: 3, kind: 'gold', marker: 'dot' },
      { col: 2, row: 3, kind: 'gold', marker: 'dot' },
      { col: 3, row: 3, kind: 'gold', marker: 'dot' },
    ],
    arrows: [
      { from: [2, 2], to: [2, 1], color: 'gold' },
      { from: [2, 2], to: [3, 1], color: 'gold' },
      { from: [2, 2], to: [3, 2], color: 'gold' },
      { from: [2, 2], to: [3, 3], color: 'gold' },
      { from: [2, 2], to: [2, 3], color: 'gold' },
      { from: [2, 2], to: [1, 3], color: 'gold' },
      { from: [2, 2], to: [1, 2], color: 'gold' },
      { from: [2, 2], to: [1, 1], color: 'gold' },
    ],
  },
  queen: {
    size: 5,
    pieces: [{ col: 2, row: 2, code: 'wQ' }],
    highlights: [
      { col: 2, row: 0, kind: 'gold' },
      { col: 2, row: 1, kind: 'gold' },
      { col: 2, row: 3, kind: 'gold' },
      { col: 2, row: 4, kind: 'gold' },
      { col: 0, row: 2, kind: 'gold' },
      { col: 1, row: 2, kind: 'gold' },
      { col: 3, row: 2, kind: 'gold' },
      { col: 4, row: 2, kind: 'gold' },
      { col: 0, row: 0, kind: 'gold' },
      { col: 1, row: 1, kind: 'gold' },
      { col: 3, row: 3, kind: 'gold' },
      { col: 4, row: 4, kind: 'gold' },
      { col: 4, row: 0, kind: 'gold' },
      { col: 3, row: 1, kind: 'gold' },
      { col: 1, row: 3, kind: 'gold' },
      { col: 0, row: 4, kind: 'gold' },
    ],
    arrows: [
      { from: [2, 2], to: [2, 0], color: 'gold' },
      { from: [2, 2], to: [4, 0], color: 'gold' },
      { from: [2, 2], to: [4, 2], color: 'gold' },
      { from: [2, 2], to: [4, 4], color: 'gold' },
      { from: [2, 2], to: [2, 4], color: 'gold' },
      { from: [2, 2], to: [0, 4], color: 'gold' },
      { from: [2, 2], to: [0, 2], color: 'gold' },
      { from: [2, 2], to: [0, 0], color: 'gold' },
    ],
  },
  rook: {
    size: 5,
    pieces: [{ col: 2, row: 2, code: 'wR' }],
    highlights: [
      { col: 2, row: 0, kind: 'gold' },
      { col: 2, row: 1, kind: 'gold' },
      { col: 2, row: 3, kind: 'gold' },
      { col: 2, row: 4, kind: 'gold' },
      { col: 0, row: 2, kind: 'gold' },
      { col: 1, row: 2, kind: 'gold' },
      { col: 3, row: 2, kind: 'gold' },
      { col: 4, row: 2, kind: 'gold' },
    ],
    arrows: [
      { from: [2, 2], to: [2, 0], color: 'gold' },
      { from: [2, 2], to: [4, 2], color: 'gold' },
      { from: [2, 2], to: [2, 4], color: 'gold' },
      { from: [2, 2], to: [0, 2], color: 'gold' },
    ],
  },
  bishop: {
    size: 5,
    pieces: [{ col: 2, row: 2, code: 'wB' }],
    highlights: [
      { col: 0, row: 0, kind: 'gold' },
      { col: 1, row: 1, kind: 'gold' },
      { col: 3, row: 3, kind: 'gold' },
      { col: 4, row: 4, kind: 'gold' },
      { col: 4, row: 0, kind: 'gold' },
      { col: 3, row: 1, kind: 'gold' },
      { col: 1, row: 3, kind: 'gold' },
      { col: 0, row: 4, kind: 'gold' },
    ],
    arrows: [
      { from: [2, 2], to: [0, 0], color: 'gold' },
      { from: [2, 2], to: [4, 0], color: 'gold' },
      { from: [2, 2], to: [4, 4], color: 'gold' },
      { from: [2, 2], to: [0, 4], color: 'gold' },
    ],
  },
  knight: {
    size: 5,
    pieces: [{ col: 2, row: 2, code: 'wN' }],
    highlights: [
      { col: 1, row: 0, kind: 'gold', marker: 'dot' },
      { col: 3, row: 0, kind: 'gold', marker: 'dot' },
      { col: 4, row: 1, kind: 'gold', marker: 'dot' },
      { col: 4, row: 3, kind: 'gold', marker: 'dot' },
      { col: 3, row: 4, kind: 'gold', marker: 'dot' },
      { col: 1, row: 4, kind: 'gold', marker: 'dot' },
      { col: 0, row: 3, kind: 'gold', marker: 'dot' },
      { col: 0, row: 1, kind: 'gold', marker: 'dot' },
    ],
    arrows: [
      { from: [2, 2], to: [3, 0], color: 'gold', style: 'l-shape' },
      { from: [2, 2], to: [4, 3], color: 'gold', style: 'l-shape' },
      { from: [2, 2], to: [0, 1], color: 'gold', style: 'l-shape' },
    ],
  },
  pawn: {
    size: 5,
    pieces: [
      { col: 2, row: 3, code: 'wP' },
      { col: 1, row: 2, code: 'bP' },
      { col: 3, row: 2, code: 'bP' },
    ],
    highlights: [
      { col: 2, row: 2, kind: 'gold', marker: 'dot' },
      { col: 2, row: 1, kind: 'critical', marker: 'dot' },
      { col: 1, row: 2, kind: 'attack' },
      { col: 3, row: 2, kind: 'attack' },
    ],
    arrows: [
      { from: [2, 3], to: [2, 1], color: 'gold' },
      { from: [2, 3], to: [1, 2], color: 'crimson' },
      { from: [2, 3], to: [3, 2], color: 'crimson' },
    ],
  },
};

export function PieceMovementBoard({
  pieceId,
  label,
}: {
  pieceId: PieceId;
  label: string;
}) {
  return (
    <div className="diagram-board-wrap compact">
      <MiniBoardSvg config={PIECE_BOARDS[pieceId]} ariaLabel={label} />
    </div>
  );
}

const SPECIAL_RULE_BOARDS: Record<SpecialRuleId, { before: BoardConfig; after: BoardConfig }> = {
  castling: {
    before: {
      size: 5,
      pieces: [
        { col: 1, row: 4, code: 'wK' },
        { col: 4, row: 4, code: 'wR' },
        { col: 2, row: 3, code: 'wP' },
        { col: 3, row: 3, code: 'wP' },
        { col: 4, row: 3, code: 'wP' },
      ],
      highlights: [
        { col: 3, row: 4, kind: 'gold' },
        { col: 2, row: 4, kind: 'safe' },
      ],
      arrows: [
        { from: [1, 4], to: [3, 4], color: 'gold' },
        { from: [4, 4], to: [2, 4], color: 'blue', style: 'arc' },
      ],
    },
    after: {
      size: 5,
      pieces: [
        { col: 3, row: 4, code: 'wK' },
        { col: 2, row: 4, code: 'wR' },
        { col: 2, row: 3, code: 'wP' },
        { col: 3, row: 3, code: 'wP' },
        { col: 4, row: 3, code: 'wP' },
      ],
      highlights: [
        { col: 3, row: 4, kind: 'gold' },
        { col: 2, row: 4, kind: 'safe' },
      ],
    },
  },
  en_passant: {
    before: {
      size: 5,
      pieces: [
        { col: 2, row: 2, code: 'wP' },
        { col: 1, row: 2, code: 'bP' },
      ],
      highlights: [
        { col: 1, row: 1, kind: 'gold', marker: 'dot' },
        { col: 1, row: 2, kind: 'attack' },
      ],
      arrows: [
        { from: [1, 0], to: [1, 2], color: 'blue', dashed: true },
        { from: [2, 2], to: [1, 1], color: 'crimson' },
      ],
    },
    after: {
      size: 5,
      pieces: [{ col: 1, row: 1, code: 'wP' }],
      highlights: [
        { col: 1, row: 1, kind: 'gold' },
        { col: 1, row: 2, kind: 'attack', marker: 'x' },
      ],
      arrows: [{ from: [2, 2], to: [1, 1], color: 'gold' }],
    },
  },
  promotion: {
    before: {
      size: 5,
      pieces: [
        { col: 2, row: 1, code: 'wP' },
        { col: 4, row: 3, code: 'bK' },
      ],
      highlights: [
        { col: 2, row: 0, kind: 'critical', marker: 'star' },
      ],
      arrows: [{ from: [2, 1], to: [2, 0], color: 'gold' }],
    },
    after: {
      size: 5,
      pieces: [
        { col: 2, row: 0, code: 'wQ' },
        { col: 4, row: 3, code: 'bK' },
      ],
      highlights: [
        { col: 2, row: 0, kind: 'gold' },
        { col: 2, row: 1, kind: 'gold' },
        { col: 3, row: 1, kind: 'gold' },
        { col: 1, row: 1, kind: 'gold' },
      ],
      arrows: [
        { from: [2, 0], to: [2, 3], color: 'gold', dashed: true },
        { from: [2, 0], to: [4, 2], color: 'gold', dashed: true },
      ],
    },
  },
};

export function SpecialRuleBoard({
  ruleId,
  title,
  beforeLabel,
  afterLabel,
}: {
  ruleId: SpecialRuleId;
  title: string;
  beforeLabel: string;
  afterLabel: string;
}) {
  const [stage, setStage] = useState<'before' | 'after'>('before');
  const pair = SPECIAL_RULE_BOARDS[ruleId];

  return (
    <div className="special-diagram-box">
      <div className="diagram-board-wrap compact">
        <MiniBoardSvg
          config={stage === 'before' ? pair.before : pair.after}
          ariaLabel={`${title} — ${stage === 'before' ? beforeLabel : afterLabel}`}
        />
      </div>
      <div className="diagram-toggle-group" role="group" aria-label={title}>
        <button
          type="button"
          className={`diagram-toggle-btn ${stage === 'before' ? 'active' : ''}`}
          aria-pressed={stage === 'before'}
          onClick={() => setStage('before')}
        >
          {beforeLabel}
        </button>
        <button
          type="button"
          className={`diagram-toggle-btn ${stage === 'after' ? 'active' : ''}`}
          aria-pressed={stage === 'after'}
          onClick={() => setStage('after')}
        >
          {afterLabel}
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. GAMEPLAY CONDITIONS (Check, Checkmate, Stalemate, Draw Conditions)
 * ============================================================================ */

const CONDITION_BOARDS: Record<Exclude<GameConditionId, 'draw'>, BoardConfig> = {
  check: {
    size: 5,
    pieces: [
      { col: 2, row: 0, code: 'bK' },
      { col: 2, row: 4, code: 'wR' },
      { col: 0, row: 4, code: 'wK' },
    ],
    highlights: [
      { col: 2, row: 0, kind: 'attack' },
      { col: 1, row: 0, kind: 'safe', marker: 'dot' },
      { col: 3, row: 0, kind: 'safe', marker: 'dot' },
      { col: 1, row: 1, kind: 'safe', marker: 'dot' },
      { col: 3, row: 1, kind: 'safe', marker: 'dot' },
    ],
    arrows: [
      { from: [2, 4], to: [2, 0], color: 'crimson' },
      { from: [2, 0], to: [1, 0], color: 'blue' },
      { from: [2, 0], to: [3, 0], color: 'blue' },
    ],
  },
  checkmate: {
    size: 5,
    pieces: [
      { col: 4, row: 0, code: 'bK' },
      { col: 3, row: 1, code: 'wQ' },
      { col: 2, row: 2, code: 'wK' },
    ],
    highlights: [
      { col: 4, row: 0, kind: 'attack' },
      { col: 3, row: 0, kind: 'blocked' },
      { col: 4, row: 1, kind: 'blocked' },
      { col: 3, row: 1, kind: 'gold' },
    ],
    arrows: [
      { from: [3, 1], to: [4, 0], color: 'crimson' },
      { from: [2, 2], to: [3, 1], color: 'blue', dashed: true },
    ],
  },
  stalemate: {
    size: 5,
    pieces: [
      { col: 4, row: 0, code: 'bK' },
      { col: 2, row: 1, code: 'wQ' },
      { col: 3, row: 2, code: 'wK' },
    ],
    highlights: [
      { col: 4, row: 0, kind: 'safe' },
      { col: 3, row: 0, kind: 'blocked' },
      { col: 3, row: 1, kind: 'blocked' },
      { col: 4, row: 1, kind: 'blocked' },
    ],
    arrows: [
      { from: [2, 1], to: [4, 1], color: 'crimson', dashed: true },
      { from: [2, 1], to: [3, 0], color: 'crimson', dashed: true },
    ],
  },
};

export function GameplayConditionDiagram({
  conditionId,
  title,
  drawKinds,
}: {
  conditionId: GameConditionId;
  title: string;
  drawKinds: { title: string; detail: string }[];
}) {
  if (conditionId === 'draw') {
    return (
      <div className="draw-schematic-list" aria-label={title}>
        {drawKinds.map((kind, i) => (
          <div key={i} className="draw-schematic-row">
            <div className="draw-icon-box" aria-hidden="true">
              {i === 0 && (
                <svg viewBox="0 0 44 28" className="draw-mini-svg">
                  <ChessPieceGlyph code="wK" x={2} y={2} cellSize={22} />
                  <text
                    x="22"
                    y="17"
                    fill="#d4af37"
                    fontSize="11"
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    =
                  </text>
                  <ChessPieceGlyph code="bK" x={22} y={2} cellSize={22} />
                </svg>
              )}
              {i === 1 && (
                <svg viewBox="0 0 44 28" className="draw-mini-svg">
                  <path
                    d="M15 8a7.5 7.5 0 1 1-4.8 9.2"
                    fill="none"
                    stroke="#f5d76e"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <polygon points="15,4.5 18.5,8.2 13.8,10.5" fill="#f5d76e" />
                  <text
                    x="32"
                    y="18"
                    fill="#f0ece1"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="ui-monospace, monospace"
                    textAnchor="middle"
                  >
                    ×3
                  </text>
                </svg>
              )}
              {i === 2 && (
                <svg viewBox="0 0 44 28" className="draw-mini-svg">
                  <rect
                    x="6"
                    y="4"
                    width="32"
                    height="20"
                    rx="4"
                    fill="rgba(212, 175, 55, 0.12)"
                    stroke="rgba(212, 175, 55, 0.55)"
                    strokeWidth="1.2"
                  />
                  <text
                    x="22"
                    y="18"
                    fill="#f5d76e"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="ui-monospace, monospace"
                    textAnchor="middle"
                  >
                    50
                  </text>
                </svg>
              )}
            </div>
            <div className="draw-schematic-text">
              <div className="draw-schematic-title">{kind.title}</div>
              <div className="draw-schematic-detail">{kind.detail}</div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="diagram-board-wrap compact">
      <MiniBoardSvg config={CONDITION_BOARDS[conditionId]} ariaLabel={title} />
    </div>
  );
}

/* ============================================================================
 * 3. STEPHEN'S TIPS — 12 INTERACTIVE STEP-BY-STEP 8x8 STRATEGY BOARDS
 * ============================================================================ */

const BASE_OPENING_PIECES: BoardPiece[] = [
  p8('a8', 'bR'),
  p8('b8', 'bN'),
  p8('c8', 'bB'),
  p8('d8', 'bQ'),
  p8('e8', 'bK'),
  p8('f8', 'bB'),
  p8('g8', 'bN'),
  p8('h8', 'bR'),
  p8('a7', 'bP'),
  p8('b7', 'bP'),
  p8('c7', 'bP'),
  p8('d7', 'bP'),
  p8('e7', 'bP'),
  p8('f7', 'bP'),
  p8('g7', 'bP'),
  p8('h7', 'bP'),
  p8('a2', 'wP'),
  p8('b2', 'wP'),
  p8('c2', 'wP'),
  p8('d2', 'wP'),
  p8('e2', 'wP'),
  p8('f2', 'wP'),
  p8('g2', 'wP'),
  p8('h2', 'wP'),
  p8('a1', 'wR'),
  p8('b1', 'wN'),
  p8('c1', 'wB'),
  p8('d1', 'wQ'),
  p8('e1', 'wK'),
  p8('f1', 'wB'),
  p8('g1', 'wN'),
  p8('h1', 'wR'),
];

function applyMoves(
  base: BoardPiece[],
  moves: [string, string][]
): BoardPiece[] {
  let list = base.map((p) => ({ ...p }));
  for (const [fromAlg, toAlg] of moves) {
    const [fc, fr] = sq(fromAlg);
    const [tc, tr] = sq(toAlg);
    const mover = list.find((p) => p.col === fc && p.row === fr);
    if (!mover) continue;
    list = list.filter((p) => !(p.col === tc && p.row === tr));
    mover.col = tc;
    mover.row = tr;
  }
  return list;
}

const CENTER_CRITICAL: SquareHighlight[] = [
  h8('e4', 'critical'),
  h8('d4', 'critical'),
  h8('e5', 'critical'),
  h8('d5', 'critical'),
];

const STRATEGY_SEQUENCES: Record<StrategyPlayId, BoardConfig[]> = {
  italian: [
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
      ]),
      highlights: CENTER_CRITICAL,
      arrows: [a8('e2', 'e4', 'gold'), a8('e7', 'e5', 'blue')],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
        ['g1', 'f3'],
        ['b8', 'c6'],
      ]),
      highlights: [h8('e5', 'attack'), h8('d4', 'critical'), h8('e4', 'gold')],
      arrows: [
        a8('g1', 'f3', 'gold', { style: 'l-shape' }),
        a8('f3', 'e5', 'crimson', { dashed: true }),
        a8('c6', 'e5', 'blue', { dashed: true }),
      ],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
        ['g1', 'f3'],
        ['b8', 'c6'],
        ['f1', 'c4'],
      ]),
      highlights: [
        h8('f7', 'attack'),
        h8('c4', 'gold'),
        h8('d4', 'critical'),
        h8('e4', 'critical'),
        h8('e5', 'critical'),
      ],
      arrows: [
        a8('f1', 'c4', 'gold'),
        a8('c4', 'f7', 'crimson'),
        a8('f3', 'e5', 'crimson', { dashed: true }),
      ],
    },
  ],

  ruy_lopez: [
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
      ]),
      highlights: CENTER_CRITICAL,
      arrows: [a8('e2', 'e4', 'gold'), a8('e7', 'e5', 'blue')],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
        ['g1', 'f3'],
        ['b8', 'c6'],
      ]),
      highlights: [h8('e5', 'critical'), h8('c6', 'safe')],
      arrows: [
        a8('f3', 'e5', 'crimson'),
        a8('c6', 'e5', 'blue', { dashed: true }),
      ],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
        ['g1', 'f3'],
        ['b8', 'c6'],
        ['f1', 'b5'],
      ]),
      highlights: [h8('b5', 'gold'), h8('c6', 'attack'), h8('e5', 'critical')],
      arrows: [
        a8('f1', 'b5', 'gold'),
        a8('b5', 'c6', 'crimson'),
        a8('c6', 'e5', 'blue', { dashed: true }),
        a8('f3', 'e5', 'crimson', { dashed: true }),
      ],
    },
  ],

  queens_gambit: [
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['d2', 'd4'],
        ['d7', 'd5'],
      ]),
      highlights: CENTER_CRITICAL,
      arrows: [a8('d2', 'd4', 'gold'), a8('d7', 'd5', 'blue')],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['d2', 'd4'],
        ['d7', 'd5'],
        ['c2', 'c4'],
      ]),
      highlights: [
        h8('c4', 'gold'),
        h8('d5', 'attack'),
        h8('e4', 'critical'),
        h8('d4', 'critical'),
      ],
      arrows: [a8('c2', 'c4', 'gold'), a8('c4', 'd5', 'crimson')],
    },
  ],

  sicilian: [
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [['e2', 'e4']]),
      highlights: CENTER_CRITICAL,
      arrows: [a8('e2', 'e4', 'gold')],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['c7', 'c5'],
      ]),
      highlights: [
        h8('c5', 'gold'),
        h8('d4', 'critical'),
        h8('e4', 'safe'),
      ],
      arrows: [a8('c7', 'c5', 'gold'), a8('c5', 'd4', 'crimson')],
    },
  ],

  fork: [
    {
      size: 8,
      pieces: [
        p8('a8', 'bR'),
        p8('e8', 'bK'),
        p8('a7', 'bP'),
        p8('b7', 'bP'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'bP'),
        p8('b5', 'wN'),
        p8('g1', 'wK'),
        p8('f2', 'wP'),
        p8('g2', 'wP'),
        p8('h2', 'wP'),
      ],
      highlights: [
        h8('c7', 'critical', 'star'),
        h8('e8', 'attack'),
        h8('a8', 'attack'),
      ],
      arrows: [a8('b5', 'c7', 'gold', { style: 'l-shape' })],
    },
    {
      size: 8,
      pieces: [
        p8('a8', 'bR'),
        p8('e8', 'bK'),
        p8('a7', 'bP'),
        p8('b7', 'bP'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'bP'),
        p8('c7', 'wN'),
        p8('g1', 'wK'),
        p8('f2', 'wP'),
        p8('g2', 'wP'),
        p8('h2', 'wP'),
      ],
      highlights: [
        h8('c7', 'gold'),
        h8('e8', 'attack'),
        h8('a8', 'attack'),
      ],
      arrows: [
        a8('c7', 'e8', 'crimson', { style: 'l-shape' }),
        a8('c7', 'a8', 'crimson', { style: 'l-shape' }),
      ],
    },
  ],

  pin: [
    {
      size: 8,
      pieces: [
        p8('e8', 'bK'),
        p8('d8', 'bQ'),
        p8('f6', 'bN'),
        p8('d7', 'bP'),
        p8('e7', 'bP'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'bP'),
        p8('c1', 'wB'),
        p8('d4', 'wP'),
        p8('e4', 'wP'),
        p8('g1', 'wK'),
      ],
      highlights: [h8('g5', 'critical'), h8('f6', 'safe'), h8('d8', 'critical')],
      arrows: [a8('c1', 'g5', 'gold')],
    },
    {
      size: 8,
      pieces: [
        p8('e8', 'bK'),
        p8('d8', 'bQ'),
        p8('f6', 'bN'),
        p8('d7', 'bP'),
        p8('e7', 'bP'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'bP'),
        p8('g5', 'wB'),
        p8('d4', 'wP'),
        p8('e4', 'wP'),
        p8('g1', 'wK'),
      ],
      highlights: [h8('g5', 'gold'), h8('f6', 'attack'), h8('d8', 'critical')],
      arrows: [
        a8('g5', 'f6', 'crimson'),
        a8('f6', 'd8', 'crimson', { dashed: true }),
      ],
    },
  ],

  discovered: [
    {
      size: 8,
      pieces: [
        p8('g8', 'bK'),
        p8('e7', 'bQ'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'bP'),
        p8('e5', 'wB'),
        p8('e1', 'wR'),
        p8('g1', 'wK'),
      ],
      highlights: [
        h8('e5', 'gold'),
        h8('e1', 'gold'),
        h8('e7', 'critical'),
        h8('h7', 'critical'),
      ],
      arrows: [
        a8('e5', 'h7', 'gold'),
        a8('e1', 'e7', 'crimson', { dashed: true }),
      ],
    },
    {
      size: 8,
      pieces: [
        p8('g8', 'bK'),
        p8('e7', 'bQ'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'wB'),
        p8('e1', 'wR'),
        p8('g1', 'wK'),
      ],
      highlights: [
        h8('h7', 'gold'),
        h8('g8', 'attack'),
        h8('e7', 'attack'),
        h8('e1', 'gold'),
      ],
      arrows: [
        a8('e5', 'h7', 'gold'),
        a8('h7', 'g8', 'crimson'),
        a8('e1', 'e7', 'crimson'),
      ],
    },
  ],

  skewer: [
    {
      size: 8,
      pieces: [
        p8('h8', 'bQ'),
        p8('h5', 'bK'),
        p8('a1', 'wR'),
        p8('f2', 'wK'),
      ],
      highlights: [h8('h1', 'critical'), h8('h5', 'attack'), h8('h8', 'critical')],
      arrows: [a8('a1', 'h1', 'gold')],
    },
    {
      size: 8,
      pieces: [
        p8('h8', 'bQ'),
        p8('h5', 'bK'),
        p8('h1', 'wR'),
        p8('f2', 'wK'),
      ],
      highlights: [h8('h1', 'gold'), h8('h5', 'attack'), h8('h8', 'attack')],
      arrows: [
        a8('h1', 'h5', 'crimson'),
        a8('h5', 'h8', 'crimson', { dashed: true }),
        a8('h5', 'g5', 'blue', { dashed: true }),
      ],
    },
  ],

  scholars_mate: [
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
        ['f1', 'c4'],
        ['b8', 'c6'],
      ]),
      highlights: [h8('c4', 'gold'), h8('f7', 'critical')],
      arrows: [a8('c4', 'f7', 'crimson', { dashed: true })],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
        ['f1', 'c4'],
        ['b8', 'c6'],
        ['d1', 'h5'],
        ['g8', 'f6'],
      ]),
      highlights: [h8('h5', 'gold'), h8('c4', 'gold'), h8('f7', 'attack')],
      arrows: [
        a8('d1', 'h5', 'gold'),
        a8('h5', 'f7', 'crimson'),
        a8('c4', 'f7', 'crimson'),
      ],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['e2', 'e4'],
        ['e7', 'e5'],
        ['f1', 'c4'],
        ['b8', 'c6'],
        ['d1', 'h5'],
        ['g8', 'f6'],
        ['h5', 'f7'],
      ]),
      highlights: [
        h8('f7', 'gold'),
        h8('e8', 'attack'),
        h8('e7', 'blocked'),
        h8('d8', 'blocked'),
      ],
      arrows: [
        a8('h5', 'f7', 'gold'),
        a8('c4', 'f7', 'blue', { dashed: true }),
        a8('f7', 'e8', 'crimson'),
      ],
    },
  ],

  back_rank: [
    {
      size: 8,
      pieces: [
        p8('g8', 'bK'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'bP'),
        p8('e1', 'wR'),
        p8('g1', 'wK'),
        p8('f2', 'wP'),
        p8('g2', 'wP'),
        p8('h3', 'wP'),
      ],
      highlights: [
        h8('e8', 'critical', 'star'),
        h8('f7', 'blocked'),
        h8('g7', 'blocked'),
        h8('h7', 'blocked'),
      ],
      arrows: [a8('e1', 'e8', 'gold')],
    },
    {
      size: 8,
      pieces: [
        p8('g8', 'bK'),
        p8('f7', 'bP'),
        p8('g7', 'bP'),
        p8('h7', 'bP'),
        p8('e8', 'wR'),
        p8('g1', 'wK'),
        p8('f2', 'wP'),
        p8('g2', 'wP'),
        p8('h3', 'wP'),
      ],
      highlights: [
        h8('e8', 'gold'),
        h8('g8', 'attack'),
        h8('f8', 'blocked'),
        h8('h8', 'blocked'),
      ],
      arrows: [a8('e1', 'e8', 'gold'), a8('e8', 'g8', 'crimson')],
    },
  ],

  ladder_mate: [
    {
      size: 8,
      pieces: [
        p8('e8', 'bK'),
        p8('a7', 'wR'),
        p8('b6', 'wR'),
        p8('g2', 'wK'),
      ],
      highlights: [
        h8('a7', 'safe'),
        h8('b8', 'critical', 'star'),
        h8('d7', 'blocked'),
        h8('e7', 'blocked'),
        h8('f7', 'blocked'),
      ],
      arrows: [
        a8('a7', 'h7', 'blue', { dashed: true }),
        a8('b6', 'b8', 'gold'),
      ],
    },
    {
      size: 8,
      pieces: [
        p8('e8', 'bK'),
        p8('a7', 'wR'),
        p8('b8', 'wR'),
        p8('g2', 'wK'),
      ],
      highlights: [
        h8('b8', 'gold'),
        h8('e8', 'attack'),
        h8('d7', 'blocked'),
        h8('e7', 'blocked'),
        h8('f7', 'blocked'),
      ],
      arrows: [
        a8('b8', 'e8', 'crimson'),
        a8('a7', 'h7', 'blue', { dashed: true }),
      ],
    },
  ],

  fools_mate: [
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['f2', 'f3'],
        ['e7', 'e5'],
        ['g2', 'g4'],
      ]),
      highlights: [
        h8('h4', 'critical', 'star'),
        h8('g3', 'attack'),
        h8('f2', 'attack'),
        h8('e1', 'attack'),
      ],
      arrows: [a8('d8', 'h4', 'crimson', { dashed: true })],
    },
    {
      size: 8,
      pieces: applyMoves(BASE_OPENING_PIECES, [
        ['f2', 'f3'],
        ['e7', 'e5'],
        ['g2', 'g4'],
        ['d8', 'h4'],
      ]),
      highlights: [
        h8('h4', 'gold'),
        h8('e1', 'attack'),
        h8('f2', 'blocked'),
      ],
      arrows: [a8('d8', 'h4', 'gold'), a8('h4', 'e1', 'crimson')],
    },
  ],
};

export const InteractiveStrategyBoard = memo(function InteractiveStrategyBoard({
  playId,
  playName,
  stepCaptions,
  stepLabel,
  prevStepAria,
  nextStepAria,
}: {
  playId: StrategyPlayId;
  playName: string;
  stepCaptions: string[];
  stepLabel: (current: number, total: number) => string;
  prevStepAria: string;
  nextStepAria: string;
}) {
  const frames = STRATEGY_SEQUENCES[playId];
  // Start on the signature culminating position so every card is immediately informative
  const [stepIndex, setStepIndex] = useState(frames.length - 1);
  const clampedIdx = Math.min(stepIndex, frames.length - 1);
  const activeFrame = frames[clampedIdx];
  const caption = stepCaptions[clampedIdx] || stepCaptions[stepCaptions.length - 1] || '';

  return (
    <div className="strategy-board-shell">
      <div className="diagram-board-wrap strategy">
        <MiniBoardSvg
          config={activeFrame}
          ariaLabel={`${playName} — ${caption}`}
        />
      </div>

      <div className="strategy-stepper">
        <div className="strategy-stepper-controls">
          <button
            type="button"
            className="step-nav-btn"
            aria-label={prevStepAria}
            disabled={clampedIdx === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            ‹
          </button>

          <div className="step-segment-bar" role="group" aria-label={playName}>
            {frames.map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`step-seg-btn ${clampedIdx === idx ? 'active' : ''}`}
                aria-pressed={clampedIdx === idx}
                onClick={() => setStepIndex(idx)}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="step-nav-btn"
            aria-label={nextStepAria}
            disabled={clampedIdx === frames.length - 1}
            onClick={() => setStepIndex((i) => Math.min(frames.length - 1, i + 1))}
          >
            ›
          </button>

          <span className="step-counter-text">
            {stepLabel(clampedIdx + 1, frames.length)}
          </span>
        </div>

        <p className="strategy-step-caption">{caption}</p>
      </div>
    </div>
  );
});

/* ============================================================================
 * 4. CONTROLS & CAMERA VISUAL DIAGRAMS (Mouse SVG, Physical Keycaps, Camera Schematics)
 * ============================================================================ */

export function MouseControlsDeck({
  rows,
  partLabels,
  hint,
}: {
  rows: ControlRow[];
  partLabels: { left: string; right: string; wheel: string };
  hint: string;
}) {
  const [activeId, setActiveId] = useState<string>('left-drag');

  const isLeft = activeId === 'left-click' || activeId === 'left-drag' || activeId === 'shift-drag';
  const isRight = activeId === 'right-drag' || activeId === 'shift-drag';
  const isWheel = activeId === 'wheel';
  const showOrbit = activeId === 'left-drag';
  const showPan = activeId === 'right-drag';
  const showAxis = activeId === 'shift-drag';

  return (
    <div className="controls-visual-card">
      <div className="mouse-diagram-stage">
        <svg
          viewBox="0 0 180 156"
          className="mouse-schematic-svg"
          role="img"
          aria-label="Mouse controls schematic"
        >
          {/* Orbit / Pan / Axis motion arcs */}
          {showOrbit && (
            <g stroke="#f5d76e" strokeWidth="1.6" fill="none" strokeDasharray="3.5 2.5">
              <path d="M 28 76 A 62 42 0 0 1 54 24" />
              <polygon points="56,21 48,23 53,29" fill="#f5d76e" stroke="none" />
              <path d="M 152 76 A 62 42 0 0 1 126 128" />
              <polygon points="124,131 132,129 127,123" fill="#f5d76e" stroke="none" />
            </g>
          )}
          {showPan && (
            <g stroke="#60b6eb" strokeWidth="1.7" fill="none" strokeLinecap="round">
              <line x1="20" y1="78" x2="42" y2="78" />
              <polygon points="16,78 24,74 24,82" fill="#60b6eb" stroke="none" />
              <line x1="138" y1="78" x2="160" y2="78" />
              <polygon points="164,78 156,74 156,82" fill="#60b6eb" stroke="none" />
            </g>
          )}
          {showAxis && (
            <g stroke="#f5d76e" strokeWidth="1.5" fill="none" strokeDasharray="3 2.5">
              <line x1="20" y1="78" x2="160" y2="78" opacity="0.65" />
              <line x1="90" y1="8" x2="90" y2="148" opacity="0.65" />
            </g>
          )}

          {/* Mouse chassis */}
          <rect
            x="52"
            y="18"
            width="76"
            height="118"
            rx="36"
            fill="#0d111b"
            stroke="rgba(212, 175, 55, 0.45)"
            strokeWidth="1.6"
          />

          {/* Left button zone */}
          <path
            d="M 88 20 L 88 68 L 54 68 L 54 54 A 34 34 0 0 1 88 20 Z"
            fill={isLeft ? 'rgba(212, 175, 55, 0.34)' : 'rgba(255, 255, 255, 0.04)'}
            stroke={isLeft ? '#f5d76e' : 'rgba(255, 255, 255, 0.14)'}
            strokeWidth="1.3"
          />

          {/* Right button zone */}
          <path
            d="M 92 20 A 34 34 0 0 1 126 54 L 126 68 L 92 68 Z"
            fill={isRight ? 'rgba(78, 168, 222, 0.32)' : 'rgba(255, 255, 255, 0.04)'}
            stroke={isRight ? '#60b6eb' : 'rgba(255, 255, 255, 0.14)'}
            strokeWidth="1.3"
          />

          {/* Scroll wheel */}
          <rect
            x="84.5"
            y="34"
            width="11"
            height="24"
            rx="5.5"
            fill={isWheel ? '#f5d76e' : '#1b2232'}
            stroke={isWheel ? '#fff3c4' : 'rgba(212, 175, 55, 0.55)'}
            strokeWidth="1.3"
          />
          {isWheel && (
            <g stroke="#f5d76e" strokeWidth="1.6" strokeLinecap="round">
              <line x1="90" y1="24" x2="90" y2="30" />
              <line x1="90" y1="62" x2="90" y2="68" />
            </g>
          )}

          {/* Subtle center divider & palm accent */}
          <line x1="56" y1="68" x2="124" y2="68" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1" />
          <circle cx="90" cy="102" r="9" fill="none" stroke="rgba(212, 175, 55, 0.22)" strokeWidth="1.1" />

          {/* Localized labels */}
          <text x="32" y="42" fill={isLeft ? '#f5d76e' : '#8e96a6'} fontSize="10" fontWeight="600" textAnchor="end">
            {partLabels.left}
          </text>
          <text x="148" y="42" fill={isRight ? '#60b6eb' : '#8e96a6'} fontSize="10" fontWeight="600" textAnchor="start">
            {partLabels.right}
          </text>
          <text x="90" y="148" fill={isWheel ? '#f5d76e' : '#8e96a6'} fontSize="10" fontWeight="600" textAnchor="middle">
            {partLabels.wheel}
          </text>
        </svg>
        <p className="controls-interactive-hint">{hint}</p>
      </div>

      <div className="controls-action-list">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            className={`control-action-item ${activeId === row.id ? 'active' : ''}`}
            onMouseEnter={() => setActiveId(row.id)}
            onFocus={() => setActiveId(row.id)}
            onClick={() => setActiveId(row.id)}
          >
            <span className="control-action-input">{row.input}</span>
            <span className="control-action-desc">{row.action}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function KeyboardControlsDeck({
  rows,
  groups,
}: {
  rows: ControlRow[];
  groups: { move: string; elevation: string; look: string; ui: string };
}) {
  const [activeId, setActiveId] = useState<string>('wasd');

  const keycapClass = (groupId: string, wide = false) =>
    `keycap ${wide ? 'wide' : ''} ${activeId === groupId ? 'active' : ''}`;

  return (
    <div className="controls-visual-card">
      <div className="keyboard-cluster-stage">
        {/* WASD Inverted-T */}
        <div
          className={`key-cluster-box ${activeId === 'wasd' ? 'active' : ''}`}
          onMouseEnter={() => setActiveId('wasd')}
          onClick={() => setActiveId('wasd')}
        >
          <div className="key-cluster-label">{groups.move}</div>
          <div className="key-t-grid">
            <span className="key-spacer" />
            <kbd className={keycapClass('wasd')}>W</kbd>
            <span className="key-spacer" />
            <kbd className={keycapClass('wasd')}>A</kbd>
            <kbd className={keycapClass('wasd')}>S</kbd>
            <kbd className={keycapClass('wasd')}>D</kbd>
          </div>
        </div>

        {/* R / F Elevation */}
        <div
          className={`key-cluster-box ${activeId === 'rf' ? 'active' : ''}`}
          onMouseEnter={() => setActiveId('rf')}
          onClick={() => setActiveId('rf')}
        >
          <div className="key-cluster-label">{groups.elevation}</div>
          <div className="key-col-stack">
            <kbd className={keycapClass('rf')}>R</kbd>
            <kbd className={keycapClass('rf')}>F</kbd>
          </div>
        </div>

        {/* Arrow Keys */}
        <div
          className={`key-cluster-box ${activeId === 'arrows' ? 'active' : ''}`}
          onMouseEnter={() => setActiveId('arrows')}
          onClick={() => setActiveId('arrows')}
        >
          <div className="key-cluster-label">{groups.look}</div>
          <div className="key-t-grid">
            <span className="key-spacer" />
            <kbd className={keycapClass('arrows')}>↑</kbd>
            <span className="key-spacer" />
            <kbd className={keycapClass('arrows')}>←</kbd>
            <kbd className={keycapClass('arrows')}>↓</kbd>
            <kbd className={keycapClass('arrows')}>→</kbd>
          </div>
        </div>

        {/* UI Shortcuts: H, U, M, Esc */}
        <div className="key-cluster-box wide-box">
          <div className="key-cluster-label">{groups.ui}</div>
          <div className="key-shortcut-row">
            <button
              type="button"
              className="keycap-btn"
              onMouseEnter={() => setActiveId('hu')}
              onClick={() => setActiveId('hu')}
            >
              <kbd className={keycapClass('hu')}>H</kbd>
              <kbd className={keycapClass('hu')}>U</kbd>
            </button>
            <button
              type="button"
              className="keycap-btn"
              onMouseEnter={() => setActiveId('m')}
              onClick={() => setActiveId('m')}
            >
              <kbd className={keycapClass('m')}>M</kbd>
            </button>
            <button
              type="button"
              className="keycap-btn"
              onMouseEnter={() => setActiveId('esc')}
              onClick={() => setActiveId('esc')}
            >
              <kbd className={keycapClass('esc', true)}>Esc</kbd>
            </button>
          </div>
        </div>
      </div>

      <div className="controls-action-list">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            className={`control-action-item ${activeId === row.id ? 'active' : ''}`}
            onMouseEnter={() => setActiveId(row.id)}
            onFocus={() => setActiveId(row.id)}
            onClick={() => setActiveId(row.id)}
          >
            <span className="control-action-input">{row.input}</span>
            <span className="control-action-desc">{row.action}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function TouchGestureSvg({ gestureId }: { gestureId: string }) {
  return (
    <svg viewBox="0 0 40 40" className="touch-gesture-svg" aria-hidden="true">
      {gestureId === 'tap' && (
        <g fill="none" stroke="#f5d76e" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="20" cy="18" r="10" stroke="rgba(212, 175, 55, 0.35)" strokeDasharray="3 2.5" />
          <circle cx="20" cy="18" r="5" fill="rgba(212, 175, 55, 0.28)" />
          <circle cx="20" cy="18" r="2" fill="#f5d76e" stroke="none" />
        </g>
      )}
      {gestureId === 'drag1' && (
        <g fill="none" stroke="#f5d76e" strokeWidth="1.6" strokeLinecap="round">
          <path d="M9 20a11 11 0 0 1 20-5" />
          <polygon points="31,17 26,15 29,11" fill="#f5d76e" stroke="none" />
          <circle cx="20" cy="23" r="4" fill="rgba(212, 175, 55, 0.25)" />
        </g>
      )}
      {gestureId === 'drag2' && (
        <g fill="none" stroke="#60b6eb" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="15" cy="22" r="3.4" fill="rgba(78, 168, 222, 0.25)" />
          <circle cx="25" cy="22" r="3.4" fill="rgba(78, 168, 222, 0.25)" />
          <line x1="9" y1="12" x2="31" y2="12" />
          <polygon points="33,12 28,9.5 28,14.5" fill="#60b6eb" stroke="none" />
          <polygon points="7,12 12,9.5 12,14.5" fill="#60b6eb" stroke="none" />
        </g>
      )}
      {gestureId === 'pinch' && (
        <g fill="none" stroke="#f5d76e" strokeWidth="1.6" strokeLinecap="round">
          <line x1="10" y1="30" x2="17" y2="23" />
          <polygon points="19,21 14,22 18,26" fill="#f5d76e" stroke="none" />
          <line x1="30" y1="10" x2="23" y2="17" />
          <polygon points="21,19 26,18 22,14" fill="#f5d76e" stroke="none" />
          <circle cx="10" cy="30" r="2.6" fill="rgba(212, 175, 55, 0.35)" />
          <circle cx="30" cy="10" r="2.6" fill="rgba(212, 175, 55, 0.35)" />
        </g>
      )}
    </svg>
  );
}

export function CameraPresetSvg({
  presetId,
  label,
}: {
  presetId: CameraPresetId;
  label: string;
}) {
  return (
    <svg
      viewBox="0 0 128 74"
      className="camera-preset-svg"
      role="img"
      aria-label={label}
    >
      <rect
        x="1"
        y="1"
        width="126"
        height="72"
        rx="6"
        fill="#0b0f18"
        stroke="rgba(212, 175, 55, 0.24)"
        strokeWidth="1"
      />

      {presetId === 'player' && (
        <g>
          {/* Perspective chessboard trapezoid */}
          <polygon
            points="34,50 94,50 82,24 46,24"
            fill="#192132"
            stroke="rgba(212, 175, 55, 0.65)"
            strokeWidth="1.2"
          />
          <line x1="40" y1="37" x2="88" y2="37" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          <line x1="64" y1="24" x2="64" y2="50" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          {/* Camera frustum behind player side */}
          <polygon points="64,65 44,44 84,44" fill="rgba(212, 175, 55, 0.16)" />
          <rect x="57" y="59" width="14" height="9" rx="2" fill="#d4af37" />
          {/* Flip indicator arrow */}
          <path d="M 102 45 A 16 16 0 0 0 102 22" fill="none" stroke="#60b6eb" strokeWidth="1.3" strokeDasharray="2.5 2" />
          <polygon points="100,20 105,22 101,25" fill="#60b6eb" />
        </g>
      )}

      {presetId === 'top' && (
        <g>
          {/* Flat 4x4 grid centered */}
          <rect
            x="44"
            y="17"
            width="40"
            height="40"
            rx="2"
            fill="#192132"
            stroke="rgba(212, 175, 55, 0.7)"
            strokeWidth="1.3"
          />
          <line x1="54" y1="17" x2="54" y2="57" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <line x1="64" y1="17" x2="64" y2="57" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <line x1="74" y1="17" x2="74" y2="57" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <line x1="44" y1="27" x2="84" y2="27" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <line x1="44" y1="37" x2="84" y2="37" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <line x1="44" y1="47" x2="84" y2="47" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          {/* Zenith crosshair */}
          <circle cx="64" cy="37" r="9" fill="none" stroke="#f5d76e" strokeWidth="1.3" strokeDasharray="3 2" />
          <circle cx="64" cy="37" r="2.2" fill="#f5d76e" />
          {/* 90 deg indicator */}
          <text x="104" y="40" fill="#60b6eb" fontSize="9.5" fontFamily="ui-monospace, monospace" textAnchor="middle">
            90°
          </text>
        </g>
      )}

      {presetId === 'side' && (
        <g>
          {/* Altar & horizontal board profile */}
          <rect x="34" y="47" width="60" height="7" rx="1.5" fill="#232c3f" stroke="rgba(212, 175, 55, 0.65)" strokeWidth="1.2" />
          <rect x="44" y="54" width="40" height="10" fill="#131926" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          {/* Piece silhouettes standing on board */}
          <path d="M46 47l2-11h4l2 11z" fill="#f0ece1" />
          <path d="M74 47l2-13h4l2 13z" fill="#60b6eb" opacity="0.85" />
          {/* Low side camera cone */}
          <polygon points="18,41 44,32 44,50" fill="rgba(212, 175, 55, 0.18)" />
          <rect x="10" y="36.5" width="11" height="9" rx="2" fill="#d4af37" />
          {/* Opposite side indicator */}
          <line x1="98" y1="41" x2="114" y2="41" stroke="#60b6eb" strokeWidth="1.3" strokeDasharray="2.5 2" />
          <polygon points="116,41 111,38.5 111,43.5" fill="#60b6eb" />
        </g>
      )}

      {presetId === 'wide' && (
        <g>
          {/* Gothic pointed cathedral arch + rose window */}
          <path
            d="M 28 64 L 28 34 Q 28 14 64 8 Q 100 14 100 34 L 100 64"
            fill="none"
            stroke="rgba(212, 175, 55, 0.55)"
            strokeWidth="1.4"
          />
          <circle cx="64" cy="24" r="8" fill="rgba(212, 175, 55, 0.14)" stroke="#f5d76e" strokeWidth="1.1" />
          <line x1="64" y1="16" x2="64" y2="32" stroke="rgba(245, 215, 110, 0.55)" strokeWidth="0.9" />
          <line x1="56" y1="24" x2="72" y2="24" stroke="rgba(245, 215, 110, 0.55)" strokeWidth="0.9" />
          {/* Altar in distance */}
          <polygon points="46,58 82,58 76,47 52,47" fill="#1e273a" stroke="rgba(212, 175, 55, 0.7)" strokeWidth="1.1" />
          {/* Wide FOV rays */}
          <line x1="64" y1="68" x2="22" y2="46" stroke="rgba(96, 182, 235, 0.45)" strokeWidth="1.1" strokeDasharray="3 2" />
          <line x1="64" y1="68" x2="106" y2="46" stroke="rgba(96, 182, 235, 0.45)" strokeWidth="1.1" strokeDasharray="3 2" />
          <circle cx="64" cy="66" r="2.8" fill="#d4af37" />
        </g>
      )}
    </svg>
  );
}

/* ============================================================================
 * 5. TRAINING MATCH: DANIELA SOPHIA VS. EMILIANO (8-Step Guided Studio)
 * ============================================================================ */

const DANIELA_VS_EMILIANO_MOVES: [string, string][][] = [
  // 1. e4 e5
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
  ],
  // 2. Nf3 Nc6
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['b8', 'c6'],
  ],
  // 3. Bc4 Bc5
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['b8', 'c6'],
    ['f1', 'c4'],
    ['f8', 'c5'],
  ],
  // 4. O-O d6
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['b8', 'c6'],
    ['f1', 'c4'],
    ['f8', 'c5'],
    ['e1', 'g1'],
    ['h1', 'f1'],
    ['d7', 'd6'],
  ],
  // 5. c3 Bg4?
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['b8', 'c6'],
    ['f1', 'c4'],
    ['f8', 'c5'],
    ['e1', 'g1'],
    ['h1', 'f1'],
    ['d7', 'd6'],
    ['c2', 'c3'],
    ['c8', 'g4'],
  ],
  // 6. d4 exd4 7. cxd4 Bb6
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['b8', 'c6'],
    ['f1', 'c4'],
    ['f8', 'c5'],
    ['e1', 'g1'],
    ['h1', 'f1'],
    ['d7', 'd6'],
    ['c2', 'c3'],
    ['c8', 'g4'],
    ['d2', 'd4'],
    ['e5', 'd4'],
    ['c3', 'd4'],
    ['c5', 'b6'],
  ],
  // 8. Bxf7+! Kxf7
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['b8', 'c6'],
    ['f1', 'c4'],
    ['f8', 'c5'],
    ['e1', 'g1'],
    ['h1', 'f1'],
    ['d7', 'd6'],
    ['c2', 'c3'],
    ['c8', 'g4'],
    ['d2', 'd4'],
    ['e5', 'd4'],
    ['c3', 'd4'],
    ['c5', 'b6'],
    ['c4', 'f7'],
    ['e8', 'f7'],
  ],
  // 9. Ng5+ Ke8 10. Qxg4
  [
    ['e2', 'e4'],
    ['e7', 'e5'],
    ['g1', 'f3'],
    ['b8', 'c6'],
    ['f1', 'c4'],
    ['f8', 'c5'],
    ['e1', 'g1'],
    ['h1', 'f1'],
    ['d7', 'd6'],
    ['c2', 'c3'],
    ['c8', 'g4'],
    ['d2', 'd4'],
    ['e5', 'd4'],
    ['c3', 'd4'],
    ['c5', 'b6'],
    ['c4', 'f7'],
    ['e8', 'f7'],
    ['f3', 'g5'],
    ['f7', 'e8'],
    ['d1', 'g4'],
  ],
];

const DANIELA_VS_EMILIANO_FRAMES: BoardConfig[] = [
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[0]),
    highlights: CENTER_CRITICAL,
    arrows: [a8('e2', 'e4', 'gold'), a8('e7', 'e5', 'blue')],
  },
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[1]),
    highlights: [h8('f3', 'gold'), h8('e5', 'attack'), h8('c6', 'safe'), h8('d4', 'critical')],
    arrows: [
      a8('g1', 'f3', 'gold', { style: 'l-shape' }),
      a8('f3', 'e5', 'crimson', { dashed: true }),
      a8('c6', 'e5', 'blue', { dashed: true }),
    ],
  },
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[2]),
    highlights: [h8('c4', 'gold'), h8('f7', 'critical'), h8('c5', 'safe'), h8('f2', 'critical')],
    arrows: [
      a8('f1', 'c4', 'gold'),
      a8('c4', 'f7', 'crimson', { dashed: true }),
      a8('c5', 'f2', 'blue', { dashed: true }),
    ],
  },
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[3]),
    highlights: [h8('g1', 'gold'), h8('f1', 'safe'), h8('d6', 'safe'), h8('e5', 'safe')],
    arrows: [
      a8('e1', 'g1', 'gold'),
      a8('h1', 'f1', 'blue', { style: 'arc' }),
      a8('d7', 'd6', 'blue'),
    ],
  },
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[4]),
    highlights: [
      h8('d4', 'critical', 'star'),
      h8('g4', 'attack'),
      h8('f3', 'attack'),
      h8('d1', 'critical'),
    ],
    arrows: [
      a8('c2', 'c3', 'gold'),
      a8('g4', 'f3', 'crimson'),
      a8('f3', 'd1', 'crimson', { dashed: true }),
    ],
  },
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[5]),
    highlights: [h8('d4', 'gold'), h8('e4', 'gold'), h8('b6', 'safe'), h8('f7', 'critical')],
    arrows: [
      a8('c3', 'd4', 'gold'),
      a8('c5', 'b6', 'blue'),
      a8('c4', 'f7', 'crimson', { dashed: true }),
    ],
  },
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[6]),
    highlights: [
      h8('f7', 'attack'),
      h8('g5', 'critical', 'star'),
      h8('g4', 'attack'),
      h8('f1', 'gold'),
    ],
    arrows: [
      a8('c4', 'f7', 'crimson'),
      a8('e8', 'f7', 'blue'),
      a8('f3', 'g5', 'gold', { dashed: true, style: 'l-shape' }),
    ],
  },
  {
    size: 8,
    pieces: applyMoves(BASE_OPENING_PIECES, DANIELA_VS_EMILIANO_MOVES[7]),
    highlights: [
      h8('g5', 'gold'),
      h8('g4', 'gold'),
      h8('e8', 'attack'),
      h8('f1', 'safe'),
      h8('d4', 'critical'),
      h8('e4', 'critical'),
    ],
    arrows: [
      a8('f3', 'g5', 'gold', { style: 'l-shape' }),
      a8('d1', 'g4', 'crimson'),
      a8('c1', 'g5', 'blue', { dashed: true }),
    ],
  },
];

export const TrainingMatchStudio = memo(function TrainingMatchStudio({
  data,
  stepLabel,
  sectionId,
}: {
  data: TrainingMatchData;
  stepLabel: (current: number, total: number) => string;
  sectionId?: string;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const total = DANIELA_VS_EMILIANO_FRAMES.length;
  const activeStep = data.steps[stepIndex] || data.steps[0];
  const activeFrame = DANIELA_VS_EMILIANO_FRAMES[stepIndex] || DANIELA_VS_EMILIANO_FRAMES[0];
  const isFinalStep = stepIndex === total - 1;

  return (
    <section id={sectionId} className="training-match-studio" aria-label={data.title}>
      <div className="training-match-header">
        <h3 className="manual-h3">{data.title}</h3>
        <div className="training-match-meta">{data.playersMeta}</div>
        <p className="manual-p-sm">{data.subtitle}</p>
      </div>

      <div className="training-match-grid">
        {/* Left Zone: Interactive 8x8 Mini-Board + Playback Controls */}
        <div className="training-board-col">
          <div className="diagram-board-wrap training">
            <MiniBoardSvg
              config={activeFrame}
              ariaLabel={`${data.boardAriaPrefix} — ${activeStep.moveLabel}`}
            />
          </div>

          <div className="training-controls-bar">
            <button
              type="button"
              className="training-ctrl-btn"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              <span aria-hidden="true">‹</span> {data.prevLabel}
            </button>
            <button
              type="button"
              className="training-ctrl-btn primary"
              disabled={isFinalStep}
              onClick={() => setStepIndex((i) => Math.min(total - 1, i + 1))}
            >
              {data.nextLabel} <span aria-hidden="true">›</span>
            </button>
            <button
              type="button"
              className="training-ctrl-btn"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex(0)}
            >
              <span aria-hidden="true">↺</span> {data.resetLabel}
            </button>
          </div>
          <div className="training-progress-meta">
            <span>{stepLabel(stepIndex + 1, total)}</span>
            <span aria-hidden="true">·</span>
            <span className="training-phase-text">{activeStep.phase}</span>
          </div>
        </div>

        {/* Right Zone: Move Selector, Strategic Commentary & Key Learning */}
        <div className="training-study-col">
          <div className="training-moves-block">
            <div className="training-moves-heading">{data.movesHeading}</div>
            <div className="training-moves-grid" role="group" aria-label={data.movesHeading}>
              {data.steps.map((step, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`training-move-btn ${stepIndex === idx ? 'active' : ''}`}
                  aria-pressed={stepIndex === idx}
                  onClick={() => setStepIndex(idx)}
                >
                  <span className="training-move-num">{idx + 1}.</span>
                  <span className="training-move-alg">{step.moveLabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="training-analysis-card">
            <div className="training-analysis-head">
              <code className="manual-notation">{activeStep.moveLabel}</code>
              <span className="training-analysis-phase">{activeStep.phase}</span>
            </div>
            <h4 className="manual-h4">{activeStep.title}</h4>
            <p className="manual-p-sm">{activeStep.commentary}</p>
            <p className="manual-stephen-note">
              <strong className="manual-stephen-label">{data.lessonLabel}:</strong>{' '}
              {activeStep.lesson}
            </p>
          </div>

          <div className={`training-takeaway-card ${isFinalStep ? 'highlighted' : ''}`}>
            <h5 className="training-takeaway-title">{data.keyLearningTitle}</h5>
            <p className="manual-p-sm">{data.keyLearningBody}</p>
          </div>
        </div>
      </div>
    </section>
  );
});

