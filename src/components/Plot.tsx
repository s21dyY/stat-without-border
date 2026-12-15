import { useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { niceTicks } from '../math/util';

export type Pt = [number, number];

export interface Series {
  points: Pt[];
  color: string;
  label?: string;
  dashed?: boolean;
  width?: number;
  markers?: boolean;
  opacity?: number;
}

export interface Scales {
  sx: (x: number) => number;
  sy: (y: number) => number;
}

interface PlotProps {
  xDomain: [number, number];
  yDomain: [number, number];
  series?: Series[];
  /** Direction field: arrows along (dx, dy) at a grid of points. */
  field?: (x: number, y: number) => [number, number];
  fieldGrid?: number;
  xLabel?: string;
  yLabel?: string;
  width?: number;
  height?: number;
  /** Called with data coordinates when the plot area is clicked. */
  onClick?: (x: number, y: number) => void;
  /** Extra SVG drawn on top, in pixel space via the provided scales. */
  overlay?: (s: Scales) => ReactNode;
  /** Explicit x tick positions (overrides automatic ticks). */
  xTicks?: number[];
  xTickFormat?: (v: number) => string;
  yTickFormat?: (v: number) => string;
  ariaLabel?: string;
}

const M = { l: 54, r: 14, t: 14, b: 44 };
const clampPx = (v: number) => Math.max(-1e4, Math.min(1e4, v));

/** A small, dependency-free SVG plot: axes, lines, markers, direction fields. */
export function Plot({
  xDomain,
  yDomain,
  series = [],
  field,
  fieldGrid = 20,
  xLabel,
  yLabel,
  width = 640,
  height = 360,
  onClick,
  overlay,
  xTicks,
  xTickFormat = (v) => String(+v.toPrecision(6)),
  yTickFormat = (v) => String(+v.toPrecision(6)),
  ariaLabel,
}: PlotProps) {
  const W = width;
  const H = height;
  const iw = W - M.l - M.r;
  const ih = H - M.t - M.b;
  const [x0, x1] = xDomain;
  const [y0, y1] = yDomain;
  const sx = (x: number) => M.l + ((x - x0) / (x1 - x0)) * iw;
  const sy = (y: number) => M.t + ih - ((y - y0) / (y1 - y0)) * ih;
  const clipId = 'clip' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const ref = useRef<SVGSVGElement>(null);

  const xt = xTicks ?? niceTicks(x0, x1, Math.max(2, Math.round(iw / 90)));
  const yt = niceTicks(y0, y1, Math.max(2, Math.round(ih / 55)));

  const handleClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!onClick || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const py = ((e.clientY - r.top) / r.height) * H;
    if (px < M.l || px > W - M.r || py < M.t || py > H - M.b) return;
    onClick(x0 + ((px - M.l) / iw) * (x1 - x0), y0 + ((M.t + ih - py) / ih) * (y1 - y0));
  };

  const toPath = (pts: Pt[]) => {
    let d = '';
    let pen = false;
    for (const [x, y] of pts) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${clampPx(sx(x)).toFixed(2)} ${clampPx(sy(y)).toFixed(2)}`;
      pen = true;
    }
    return d;
  };

  const arrows: ReactNode[] = [];
  if (field) {
    const cols = fieldGrid;
    const rows = Math.max(2, Math.round((fieldGrid * ih) / iw));
    const cw = iw / cols;
    const ch = ih / rows;
    const len = Math.min(cw, ch) * 0.38;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const px = M.l + (i + 0.5) * cw;
        const py = M.t + (j + 0.5) * ch;
        const x = x0 + ((px - M.l) / iw) * (x1 - x0);
        const y = y0 + ((M.t + ih - py) / ih) * (y1 - y0);
        const [dx, dy] = field(x, y);
        let vx = (dx * iw) / (x1 - x0);
        let vy = (-dy * ih) / (y1 - y0);
        const n = Math.hypot(vx, vy);
        if (!(n > 0)) continue;
        vx = (vx / n) * len;
        vy = (vy / n) * len;
        arrows.push(
          <line key={`${i}-${j}`} x1={px - vx} y1={py - vy} x2={px + vx} y2={py + vy} className="field-arrow" />,
        );
      }
    }
  }

  const legend = series.filter((s) => s.label);

  return (
    <figure className="plot" style={{ maxWidth: W }}>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={ariaLabel ?? [yLabel, xLabel].filter(Boolean).join(' vs ')}
        onClick={handleClick}
        style={{ cursor: onClick ? 'crosshair' : undefined }}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={M.l} y={M.t} width={iw} height={ih} />
          </clipPath>
        </defs>
        <rect x={M.l} y={M.t} width={iw} height={ih} className="plot-bg" />
        {xt.map((t) => (
          <g key={`x${t}`}>
            <line x1={sx(t)} x2={sx(t)} y1={M.t} y2={M.t + ih} className={t === 0 ? 'axis-zero' : 'grid'} />
            <text x={sx(t)} y={M.t + ih + 16} textAnchor="middle" className="tick">
              {xTickFormat(t)}
            </text>
          </g>
        ))}
        {yt.map((t) => (
          <g key={`y${t}`}>
            <line x1={M.l} x2={M.l + iw} y1={sy(t)} y2={sy(t)} className={t === 0 ? 'axis-zero' : 'grid'} />
            <text x={M.l - 6} y={sy(t) + 4} textAnchor="end" className="tick">
              {yTickFormat(t)}
            </text>
          </g>
        ))}
        {xLabel && (
          <text x={M.l + iw / 2} y={H - 6} textAnchor="middle" className="axis-label">
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text transform={`translate(14 ${M.t + ih / 2}) rotate(-90)`} textAnchor="middle" className="axis-label">
            {yLabel}
          </text>
        )}
        <g clipPath={`url(#${clipId})`}>
          {arrows}
          {series.map((s, i) => (
            <g key={i} opacity={s.opacity ?? 1}>
              {(s.width ?? 2) > 0 && (
                <path
                  d={toPath(s.points)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.width ?? 2}
                  strokeDasharray={s.dashed ? '6 5' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {s.markers &&
                s.points
                  .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
                  .map(([x, y], k) => (
                    <circle key={k} cx={clampPx(sx(x))} cy={clampPx(sy(y))} r={4} fill={s.color} stroke="#fff" strokeWidth={1.5} />
                  ))}
            </g>
          ))}
          {overlay?.({ sx, sy })}
        </g>
      </svg>
      {legend.length > 0 && (
        <figcaption className="legend">
          {legend.map((s, i) => (
            <span key={i}>
              <i style={{ background: s.color, opacity: s.dashed ? 0.6 : 1 }} />
              {s.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
