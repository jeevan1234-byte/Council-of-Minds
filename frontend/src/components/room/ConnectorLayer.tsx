import { useLayoutEffect, useState, type RefObject } from 'react';
import { AGENT_META } from '../../config/agents';
import { cx } from '../../lib/council';
import type { AgentRole } from '../../types/council';

export interface ConnectorLayerProps {
  containerRef: RefObject<HTMLDivElement | null>;
  cardEls: RefObject<Partial<Record<AgentRole, HTMLDivElement | null>>>;
  fromRole: AgentRole | null;
  toRole: AgentRole | null;
  layoutTick: number;
  active: boolean;
}

interface ConnectorGeometry {
  d: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
  fromColor: string;
  toColor: string;
}

function edgePoint(
  rect: DOMRect,
  origin: DOMRect,
  toward: { x: number; y: number },
  gap: number,
) {
  const cx = rect.left - origin.left + rect.width / 2;
  const cy = rect.top - origin.top + rect.height / 2;
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return { x: cx, y: cy };
  const tx = Math.abs(dx) > 0.001 ? rect.width / 2 / Math.abs(dx) : Number.POSITIVE_INFINITY;
  const ty = Math.abs(dy) > 0.001 ? rect.height / 2 / Math.abs(dy) : Number.POSITIVE_INFINITY;
  const t = Math.min(tx, ty, 1);
  return {
    x: cx + dx * t + (dx / distance) * gap,
    y: cy + dy * t + (dy / distance) * gap,
  };
}

/**
 * Draws an animated dashed curve from the speaker's card edge to the target's
 * card edge, measured from the real DOM. Purely decorative; the same
 * relationship is always stated in text inside the arena core and transcript.
 */
export function ConnectorLayer({
  containerRef,
  cardEls,
  fromRole,
  toRole,
  layoutTick,
  active,
}: ConnectorLayerProps) {
  const [geometry, setGeometry] = useState<ConnectorGeometry | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const fromEl = fromRole ? cardEls.current?.[fromRole] : null;
    const toEl = toRole ? cardEls.current?.[toRole] : null;

    if (!active || !container || !fromEl || !toEl || !fromRole || !toRole || fromRole === toRole) {
      setGeometry(null);
      return;
    }

    const measure = () => {
      const origin = container.getBoundingClientRect();
      if (origin.width === 0 || origin.height === 0) return;
      const fromRect = fromEl.getBoundingClientRect();
      const toRect = toEl.getBoundingClientRect();
      if (fromRect.width === 0 || toRect.width === 0) return;

      const fromCenter = {
        x: fromRect.left - origin.left + fromRect.width / 2,
        y: fromRect.top - origin.top + fromRect.height / 2,
      };
      const toCenter = {
        x: toRect.left - origin.left + toRect.width / 2,
        y: toRect.top - origin.top + toRect.height / 2,
      };

      const start = edgePoint(fromRect, origin, toCenter, 5);
      const end = edgePoint(toRect, origin, fromCenter, 7);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 12) {
        setGeometry(null);
        return;
      }
      const bow = Math.min(58, Math.max(16, distance * 0.17));
      const nx = -dy / distance;
      const ny = dx / distance;
      const controlX = (start.x + end.x) / 2 + nx * bow;
      const controlY = (start.y + end.y) / 2 + ny * bow;

      setGeometry({
        d: `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${controlX.toFixed(1)} ${controlY.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
        start,
        end,
        fromColor: AGENT_META[fromRole].accent,
        toColor: AGENT_META[toRole].accent,
      });
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(fromEl);
    observer.observe(toEl);
    window.addEventListener('resize', measure);
    // Re-measure after layout settles (fonts, reveal animations, scrollbar changes).
    const raf1 = window.requestAnimationFrame(measure);
    const raf2 = window.setTimeout(measure, 120);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(raf2);
    };
  }, [active, containerRef, cardEls, fromRole, toRole, layoutTick]);

  if (!geometry) return null;

  return (
    <svg className="arena-connector" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="connector-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={geometry.fromColor} />
          <stop offset="100%" stopColor={geometry.toColor} />
        </linearGradient>
        <marker
          id="connector-arrow"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill={geometry.toColor} />
        </marker>
      </defs>
      <path d={geometry.d} stroke={geometry.fromColor} className="connector-halo" />
      <path
        d={geometry.d}
        stroke="url(#connector-stroke)"
        className={cx('connector-path')}
        markerEnd="url(#connector-arrow)"
      />
      <circle cx={geometry.start.x} cy={geometry.start.y} r={3.2} fill={geometry.fromColor} />
      <circle
        cx={geometry.end.x}
        cy={geometry.end.y}
        r={4}
        fill="none"
        stroke={geometry.toColor}
        strokeWidth={1.6}
      />
      <circle r={3.6} fill="#ffffff">
        <animateMotion dur="1.25s" repeatCount="indefinite" path={geometry.d} />
      </circle>
    </svg>
  );
}
