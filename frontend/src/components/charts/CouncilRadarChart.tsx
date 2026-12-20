import { AGENT_ORDER, AGENTS_META } from '../../config/agents';
import type { AgentAnalysis } from '../../types/council';

interface CouncilRadarChartProps {
  agents: AgentAnalysis[];
}

export function CouncilRadarChart({ agents }: CouncilRadarChartProps) {
  const size = 250;
  const center = size / 2;
  const maxRadius = 82;

  const byId = new Map(agents.map((a) => [a.id, a]));
  const ordered = AGENT_ORDER.map((id) => ({
    id,
    meta: AGENTS_META[id],
    confidence: byId.get(id)?.confidence ?? 0,
  }));

  const pointAt = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / ordered.length - Math.PI / 2;
    return {
      x: center + Math.cos(angle) * maxRadius * ratio,
      y: center + Math.sin(angle) * maxRadius * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const dataPoints = ordered.map((item, i) => pointAt(i, item.confidence / 100));
  const polygonPoints = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[260px]"
        role="img"
        aria-label="Five-agent conviction radar chart"
      >
        <defs>
          <radialGradient id="radar-fill" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.16" />
          </radialGradient>
        </defs>

        {/* Concentric pentagon grid */}
        {rings.map((r) => {
          const pts = ordered
            .map((_, i) => {
              const p = pointAt(i, r);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={r}
              points={pts}
              fill="none"
              stroke="rgba(148,163,184,0.16)"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis spokes */}
        {ordered.map((item, i) => {
          const edge = pointAt(i, 1);
          const labelPos = pointAt(i, 1.24);
          return (
            <g key={item.id}>
              <line
                x1={center}
                y1={center}
                x2={edge.x}
                y2={edge.y}
                stroke="rgba(148,163,184,0.15)"
                strokeWidth="1"
              />
              <text
                x={labelPos.x}
                y={labelPos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-300 text-[10px] font-medium"
              >
                {item.meta.shortName}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 12}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-500 font-mono text-[9px]"
              >
                {item.confidence}%
              </text>
            </g>
          );
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPoints}
          fill="url(#radar-fill)"
          stroke="#38bdf8"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Vertex dots */}
        {ordered.map((item, i) => {
          const pt = dataPoints[i];
          return (
            <circle
              key={`${item.id}-dot`}
              cx={pt.x}
              cy={pt.y}
              r="4.2"
              fill={item.meta.color}
              stroke="#04060c"
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
    </div>
  );
}
