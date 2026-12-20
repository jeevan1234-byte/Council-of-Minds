import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  FlaskConical,
  Loader2,
  Radio,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { AGENT_ORDER, AGENTS_META } from '../config/agents';
import type { ApiErrorInfo, DataSourceMode, DebateRequest } from '../types/council';
import { formatElapsed } from '../utils/format';
import { AgentAvatar } from '../components/common/AgentAvatar';
import { BrandMark } from '../components/common/BrandMark';

interface LoadingAssemblyPageProps {
  request: DebateRequest;
  mode: DataSourceMode;
  error: ApiErrorInfo | null;
  onCancel: () => void;
  onRetry: () => void;
  onEdit: () => void;
  onFallbackToDemo: () => void;
}

export function LoadingAssemblyPage({
  request,
  mode,
  error,
  onCancel,
  onRetry,
  onEdit,
  onFallbackToDemo,
}: LoadingAssemblyPageProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (error) return;
    setElapsedMs(0);
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => window.clearInterval(timer);
  }, [error, request, mode]);

  if (error) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-2xl items-center px-4 py-12 sm:px-6">
        <div className="glass-panel w-full rounded-3xl border-rose-500/30 p-7 sm:p-9 animate-fade-in-up">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/15 text-rose-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <span className="font-mono text-[10px] uppercase tracking-widest text-rose-300">
                {error.statusCode ? `HTTP ${error.statusCode}` : error.kind.toUpperCase()} · LIVE API
              </span>
              <h1 className="mt-1 font-display text-2xl font-bold text-white">{error.title}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{error.message}</p>
            </div>
          </div>

          <div className="mt-6 space-y-2 rounded-2xl border border-slate-800 bg-obsidian-950/80 p-4 font-mono text-[11px]">
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <span>Endpoint</span>
              <span className="truncate text-cyan-300">{error.endpoint}</span>
            </div>
            {error.details && (
              <div className="border-t border-slate-800 pt-2 text-slate-400 break-words">
                {error.details}
              </div>
            )}
          </div>

          <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-100">
            No fake AI results were generated. You can retry the live request, edit your prompt, or
            explicitly preview a clearly labelled <strong>Demo Mode</strong> simulation instead.
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onRetry} className="btn-primary">
              <RotateCcw className="h-4 w-4" />
              Retry Request
            </button>
            <button type="button" onClick={onEdit} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" />
              Edit Decision
            </button>
            <button
              type="button"
              onClick={onFallbackToDemo}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-sm font-medium text-amber-200 transition hover:bg-amber-500/20"
            >
              <FlaskConical className="h-4 w-4" />
              Preview Demo Mode
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Honest pre-response assembly states: never claim an agent has returned analysis early.
  return (
    <div className="mx-auto flex min-h-[76vh] max-w-5xl flex-col items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full space-y-10 text-center">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 font-mono text-xs text-cyan-200">
          {mode === 'live' ? (
            <>
              <Radio className="h-3.5 w-3.5 animate-pulse text-cyan-300" />
              <span>Awaiting response from POST /api/debate</span>
            </>
          ) : (
            <>
              <FlaskConical className="h-3.5 w-3.5 text-amber-300" />
              <span className="text-amber-200">Preparing simulated demo session</span>
            </>
          )}
          <span className="text-slate-500">·</span>
          <span className="text-slate-100">{formatElapsed(elapsedMs)}</span>
        </div>

        {/* Central Assembly Orbital */}
        <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
          <div className="absolute inset-0 animate-spin-slow rounded-full border border-dashed border-cyan-500/35" />
          <div className="absolute inset-4 animate-spin-reverse rounded-full border border-violet-400/30" />
          <div className="absolute inset-8 animate-pulse-slow rounded-full bg-cyan-500/15 blur-xl" />
          <div className="glass-panel relative flex h-24 w-24 flex-col items-center justify-center rounded-full border-cyan-400/40">
            <BrandMark className="h-11 w-11 animate-pulse-slow" />
          </div>
        </div>

        <div className="mx-auto max-w-2xl space-y-2.5">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Assembling the Council
          </h1>
          <p className="text-sm text-slate-300 sm:text-base">“{request.decision}”</p>
          <p className="text-xs text-slate-500">
            {mode === 'live'
              ? 'All five agents remain in preparation until the backend completes and returns verified responses.'
              : 'Loading a clearly labelled curated dataset for interactive walkthrough.'}
          </p>
        </div>

        {/* Five Honest Agent Preparation Cards */}
        <div className="grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-5">
          {AGENT_ORDER.map((id, idx) => {
            const meta = AGENTS_META[id];
            const isActivePulse = Math.floor(elapsedMs / 900) % AGENT_ORDER.length === idx;
            return (
              <div
                key={id}
                className={`glass-panel relative overflow-hidden rounded-2xl p-4 transition-all duration-500 ${
                  isActivePulse ? 'border-slate-500/60' : 'border-slate-800/80'
                }`}
              >
                {/* Animated subtle shimmer bar indicating active standby */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-slate-800">
                  <div
                    className="h-full w-1/2 animate-scan"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${meta.color}, transparent)`,
                      animationDelay: `${idx * 0.35}s`,
                    }}
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <AgentAvatar agentId={id} size="sm" pulse={isActivePulse} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{meta.name}</p>
                    <p className={`truncate text-[10px] ${meta.text}`}>{meta.archetype}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 font-mono text-[10px] text-slate-400">
                  <Loader2 className="h-3 w-3 animate-spin" style={{ color: meta.color }} />
                  <span className="truncate">
                    {mode === 'live' ? 'Preparing analysis…' : 'Loading demo seat…'}
                  </span>
                </div>
                <p className="mt-1 truncate text-[10px] text-slate-500">{meta.loadingStage}</p>
              </div>
            );
          })}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary !py-2 !text-xs text-slate-400 hover:text-white"
          >
            <XCircle className="h-3.5 w-3.5" />
            Cancel Session
          </button>
        </div>
      </div>
    </div>
  );
}
