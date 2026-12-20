import { type FormEvent, type KeyboardEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Code2,
  FlaskConical,
  Plus,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { AGENT_ORDER, AGENTS_META } from '../config/agents';
import { DEMO_SCENARIOS } from '../data/demoSessions';
import { getDebateEndpoint } from '../services/api';
import type { DataSourceMode, DebateRequest } from '../types/council';
import { AgentAvatar } from '../components/common/AgentAvatar';

interface SubmitDecisionPageProps {
  mode: DataSourceMode;
  initialDraft: DebateRequest | null;
  onChangeMode: (mode: DataSourceMode) => void;
  onSubmit: (request: DebateRequest, preferredScenarioId?: string) => void;
}

const SUGGESTED_CONSTRAINTS = [
  'Budget: ₹50,000',
  'Timeline: 60 days',
  'Zero debt',
  'Solo founder',
  'Limited weekly hours',
  'Reversible decision',
];

const MAX_DECISION_CHARS = 320;
const MAX_CONTEXT_CHARS = 1200;

export function SubmitDecisionPage({
  mode,
  initialDraft,
  onChangeMode,
  onSubmit,
}: SubmitDecisionPageProps) {
  const [decision, setDecision] = useState(initialDraft?.decision ?? '');
  const [context, setContext] = useState(initialDraft?.context ?? '');
  const [constraints, setConstraints] = useState<string[]>(initialDraft?.constraints ?? []);
  const [constraintInput, setConstraintInput] = useState('');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | undefined>(undefined);
  const [showPayloadPreview, setShowPayloadPreview] = useState(false);

  const [errors, setErrors] = useState<{ decision?: string; context?: string; constraint?: string }>({});

  useEffect(() => {
    if (initialDraft) {
      setDecision(initialDraft.decision);
      setContext(initialDraft.context);
      setConstraints(initialDraft.constraints);
      const match = DEMO_SCENARIOS.find(
        (s) => s.request.decision.trim().toLowerCase() === initialDraft.decision.trim().toLowerCase(),
      );
      setSelectedScenarioId(match?.id);
      setErrors({});
    }
  }, [initialDraft]);

  const addConstraint = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (cleaned.length > 80) {
      setErrors((prev) => ({ ...prev, constraint: 'Keep each constraint under 80 characters.' }));
      return;
    }
    if (constraints.length >= 10) {
      setErrors((prev) => ({ ...prev, constraint: 'Maximum 10 constraints per session.' }));
      return;
    }
    if (constraints.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
      setConstraintInput('');
      return;
    }
    setConstraints((prev) => [...prev, cleaned]);
    setConstraintInput('');
    setErrors((prev) => ({ ...prev, constraint: undefined }));
  };

  const removeConstraint = (index: number) => {
    setConstraints((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConstraintKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addConstraint(constraintInput);
    }
  };

  const applyTemplate = (scenarioId: string) => {
    const found = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!found) return;
    setDecision(found.request.decision);
    setContext(found.request.context);
    setConstraints([...found.request.constraints]);
    setSelectedScenarioId(found.id);
    setErrors({});
  };

  const validate = (): boolean => {
    const nextErrors: { decision?: string; context?: string } = {};
    const trimmedDecision = decision.trim();
    if (!trimmedDecision) {
      nextErrors.decision = 'Enter the decision or question you want the council to evaluate.';
    } else if (trimmedDecision.length < 10) {
      nextErrors.decision = 'Please provide at least 10 characters so the council has enough to analyze.';
    } else if (trimmedDecision.length > MAX_DECISION_CHARS) {
      nextErrors.decision = `Keep the decision question under ${MAX_DECISION_CHARS} characters.`;
    }

    if (context.length > MAX_CONTEXT_CHARS) {
      nextErrors.context = `Additional context must stay under ${MAX_CONTEXT_CHARS} characters.`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (constraintInput.trim()) {
      addConstraint(constraintInput);
    }
    if (!validate()) return;

    const finalConstraints = [...constraints];
    const pending = constraintInput.trim();
    if (pending && !finalConstraints.some((c) => c.toLowerCase() === pending.toLowerCase())) {
      finalConstraints.push(pending);
    }

    onSubmit(
      {
        decision: decision.trim(),
        context: context.trim(),
        constraints: finalConstraints,
      },
      selectedScenarioId,
    );
  };

  const payloadPreview = {
    decision: decision.trim() || 'Should I launch a startup with ₹50,000?',
    context: context.trim(),
    constraints,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Heading */}
      <div className="mb-8 max-w-2xl animate-fade-in-up">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
          New Council Session
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
          Submit a Decision Brief
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Provide clear context and hard constraints. Every council agent evaluates the exact same
          brief before debating trade-offs and delivering a verdict.
        </p>
      </div>

      {/* Example Templates */}
      <div className="mb-7 space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
          Quick-fill sample templates
        </p>
        <div className="flex flex-wrap gap-2">
          {DEMO_SCENARIOS.map((s) => {
            const active = selectedScenarioId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => applyTemplate(s.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  active
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                    : 'border-slate-800 bg-obsidian-900/75 text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <Sparkles className={`h-3.5 w-3.5 ${active ? 'text-cyan-300' : 'text-slate-500'}`} />
                <span>{s.shortLabel}</span>
                <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {s.category}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-8" noValidate>
          {/* Execution Mode Selector */}
          <div className="mb-6 rounded-2xl border border-slate-800/90 bg-obsidian-950/60 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-200">Session Source</p>
                <p className="text-[11px] text-slate-400">
                  {mode === 'live'
                    ? `Sends live request to ${getDebateEndpoint()}`
                    : 'Loads clearly labelled simulated output (no live AI backend required).'}
                </p>
              </div>
              <div className="inline-flex shrink-0 rounded-xl border border-slate-800 bg-obsidian-900 p-1">
                <button
                  type="button"
                  onClick={() => onChangeMode('live')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    mode === 'live'
                      ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Radio className="h-3.5 w-3.5" />
                  Live API
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('demo')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    mode === 'demo'
                      ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Demo Mode
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Decision input */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="decision-input" className="text-sm font-medium text-slate-200">
                  Decision or Question <span className="text-rose-400">*</span>
                </label>
                <span
                  className={`font-mono text-[11px] ${
                    decision.length > MAX_DECISION_CHARS ? 'text-rose-400' : 'text-slate-500'
                  }`}
                >
                  {decision.length}/{MAX_DECISION_CHARS}
                </span>
              </div>
              <textarea
                id="decision-input"
                rows={3}
                value={decision}
                onChange={(e) => {
                  setDecision(e.target.value);
                  setSelectedScenarioId(undefined);
                  if (errors.decision) setErrors((prev) => ({ ...prev, decision: undefined }));
                }}
                placeholder="Should I launch a startup with ₹50,000?"
                className={`input-field resize-none text-base ${
                  errors.decision ? '!border-rose-500/70 focus:!ring-rose-500/20' : ''
                }`}
              />
              {errors.decision && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.decision}
                </p>
              )}
            </div>

            {/* Additional Context */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="context-input" className="text-sm font-medium text-slate-200">
                  Additional Context <span className="text-xs font-normal text-slate-500">(optional)</span>
                </label>
                <span
                  className={`font-mono text-[11px] ${
                    context.length > MAX_CONTEXT_CHARS ? 'text-rose-400' : 'text-slate-500'
                  }`}
                >
                  {context.length}/{MAX_CONTEXT_CHARS}
                </span>
              </div>
              <textarea
                id="context-input"
                rows={4}
                value={context}
                onChange={(e) => {
                  setContext(e.target.value);
                  if (errors.context) setErrors((prev) => ({ ...prev, context: undefined }));
                }}
                placeholder="Describe your background, resources, timeline, stakeholders, or what success looks like..."
                className="input-field resize-y"
              />
              {errors.context && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.context}
                </p>
              )}
            </div>

            {/* Constraints tag input */}
            <div>
              <label htmlFor="constraints-input" className="mb-2 block text-sm font-medium text-slate-200">
                Constraints & Boundaries{' '}
                <span className="text-xs font-normal text-slate-500">(press Enter to add)</span>
              </label>

              <div className="flex gap-2">
                <input
                  id="constraints-input"
                  type="text"
                  value={constraintInput}
                  onChange={(e) => {
                    setConstraintInput(e.target.value);
                    if (errors.constraint) setErrors((prev) => ({ ...prev, constraint: undefined }));
                  }}
                  onKeyDown={handleConstraintKeyDown}
                  placeholder="e.g., Total capital: ₹50,000, No debt..."
                  className="input-field"
                />
                <button
                  type="button"
                  onClick={() => addConstraint(constraintInput)}
                  className="btn-secondary shrink-0 !px-4"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>

              {errors.constraint && (
                <p className="mt-1.5 text-xs text-rose-400">{errors.constraint}</p>
              )}

              {/* Active chips */}
              {constraints.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {constraints.map((c, idx) => (
                    <span
                      key={`${c}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-100"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => removeConstraint(idx)}
                        className="rounded-full p-0.5 text-cyan-300/70 transition hover:bg-cyan-500/20 hover:text-white"
                        aria-label={`Remove constraint ${c}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Suggested quick-add constraints */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] text-slate-500">Quick add:</span>
                {SUGGESTED_CONSTRAINTS.filter(
                  (item) => !constraints.some((c) => c.toLowerCase() === item.toLowerCase()),
                ).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => addConstraint(item)}
                    className="rounded-full border border-slate-800 bg-obsidian-950/60 px-2.5 py-0.5 text-[11px] text-slate-400 transition hover:border-slate-600 hover:text-slate-200"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Demo notice if custom input */}
            {mode === 'demo' && decision.trim() && !selectedScenarioId && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                <strong>Heads up:</strong> Demo Mode is active. Submitting a custom question will
                display a clearly labelled sample simulation — switch to <strong>Live API</strong>{' '}
                to send this prompt to your real backend.
              </div>
            )}

            {/* Submit */}
            <div className="flex flex-col gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setShowPayloadPreview((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-cyan-300"
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>{showPayloadPreview ? 'Hide' : 'Inspect'} Request Payload</span>
                {showPayloadPreview ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              <button type="submit" className="btn-primary !px-7 !py-3 !text-sm">
                <span>
                  {mode === 'live' ? 'Convene the Council' : 'Run Demo Simulation'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {showPayloadPreview && (
              <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-obsidian-950 p-4 font-mono text-[11px] leading-relaxed text-cyan-200/90">
                {`POST ${getDebateEndpoint()}\n\n${JSON.stringify(payloadPreview, null, 2)}`}
              </pre>
            )}
          </div>
        </form>

        {/* Right Sidebar: Standing-By Council */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="glass-panel rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-slate-200">
                Council Standing By
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                5/5 Ready
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {AGENT_ORDER.map((id) => {
                const meta = AGENTS_META[id];
                return (
                  <div
                    key={id}
                    className="flex items-start gap-3 rounded-xl border border-slate-800/75 bg-obsidian-950/55 p-3"
                  >
                    <AgentAvatar agentId={id} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100">{meta.name}</p>
                      <p className={`text-[11px] ${meta.text}`}>{meta.lens}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 text-xs leading-relaxed text-slate-400">
            <p className="font-semibold text-slate-200">Tips for sharper debates</p>
            <ul className="mt-2.5 space-y-2 list-disc pl-4">
              <li>Frame the question as a concrete choice rather than an open brainstorm.</li>
              <li>Include real deadlines, budget ceilings, or non-negotiable trade-offs.</li>
              <li>Mention your risk tolerance or what “failure” would actually cost.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
