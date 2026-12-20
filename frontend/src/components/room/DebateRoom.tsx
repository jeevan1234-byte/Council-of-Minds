import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEMO_CONSTRAINTS,
  DEMO_CONTEXT,
  DEMO_DECISION,
  DEMO_REQUEST,
} from '../../data/demoCouncil';
import { replaceHash } from '../../hooks/useHashRoute';
import { useBackendHealth } from '../../hooks/useBackendHealth';
import { useCouncilSession } from '../../hooks/useCouncilSession';
import { useElapsedSeconds } from '../../hooks/useElapsed';
import { validateRequest, type RequestErrors } from '../../lib/validation';
import type { DebateRequest } from '../../types/council';
import { AssemblyStage } from './AssemblyStage';
import { ConfigPanel } from './ConfigPanel';
import { CouncilArena } from './CouncilArena';
import { DebateTranscript } from './DebateTranscript';
import { ErrorPanel } from './ErrorPanel';
import { RoomHeader } from './RoomHeader';
import { VerdictDashboard } from './VerdictDashboard';

interface SavedDraft {
  decision: string;
  context: string;
  constraints: string[];
}

export function DebateRoom({
  initialDemo,
  autoStartDemo,
}: {
  initialDemo: boolean;
  autoStartDemo: boolean;
}) {
  const [decision, setDecision] = useState('');
  const [context, setContext] = useState('');
  const [constraints, setConstraints] = useState<string[]>([]);
  const [errors, setErrors] = useState<RequestErrors>({});
  const [demoMode, setDemoMode] = useState(initialDemo || autoStartDemo);
  const savedDraft = useRef<SavedDraft | null>(null);
  const autostartRef = useRef(false);

  const session = useCouncilSession();
  const {
    phase,
    source,
    response,
    error,
    replayIndex,
    demoStep,
    speed,
    meta,
    activeMessage,
    convene,
    cancel,
    reset,
    retry,
    skipToVerdict,
    cycleSpeed,
    dismissError,
  } = session;

  const health = useBackendHealth(true);
  const elapsedSeconds = useElapsedSeconds(phase === 'assembling');

  useEffect(() => {
    const previous = document.title;
    document.title = 'Debate Room — Council of Minds';
    return () => {
      document.title = previous;
    };
  }, []);

  // "Watch Demo" links land here with ?autostart=1&demo=1: run the scripted
  // demo immediately, then drop ?autostart so a refresh does not restart it.
  useEffect(() => {
    if (!autoStartDemo || autostartRef.current) return;
    autostartRef.current = true;
    setDemoMode(true);
    convene(DEMO_REQUEST, true);
    replaceHash('#/council?demo=1');
  }, [autoStartDemo, convene]);

  // The brief shown in the form: scripted values while Demo Mode is on.
  const shownDecision = demoMode ? DEMO_DECISION : decision;
  const shownContext = demoMode ? DEMO_CONTEXT : context;
  const shownConstraints = demoMode ? DEMO_CONSTRAINTS : constraints;
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const focusDecision = () => {
    window.setTimeout(() => {
      const input = document.getElementById('decision-input');
      if (input instanceof HTMLTextAreaElement && !input.disabled && !input.readOnly) {
        input.focus();
      }
    }, 60);
  };

  const handleDecisionChange = (value: string) => {
    if (demoMode) return;
    setDecision(value);
    if (errors.decision) setErrors((prev) => ({ ...prev, decision: undefined }));
  };

  const handleContextChange = (value: string) => {
    if (demoMode) return;
    setContext(value);
    if (errors.context) setErrors((prev) => ({ ...prev, context: undefined }));
  };

  const handleConstraintsChange = (value: string[]) => {
    if (demoMode) return;
    setConstraints(value);
    if (errors.constraints) setErrors((prev) => ({ ...prev, constraints: undefined }));
  };

  const handleConvene = () => {
    if (demoMode) {
      setErrors({});
      convene(DEMO_REQUEST, true);
      return;
    }
    const result = validateRequest({ decision, context, constraints });
    setErrors(result.errors);
    if (!result.valid) {
      focusDecision();
      return;
    }
    convene(result.request, false);
  };

  const handleToggleDemo = () => {
    setErrors({});
    if (!demoMode) {
      savedDraft.current = { decision, context, constraints };
      setDemoMode(true);
      reset();
    } else {
      setDemoMode(false);
      const draft = savedDraft.current;
      if (draft) {
        setDecision(draft.decision);
        setContext(draft.context);
        setConstraints(draft.constraints);
      }
      savedDraft.current = null;
      reset();
    }
  };

  const handleNewSession = useCallback(() => {
    reset();
    setErrors({});
    setDemoMode(false);
    savedDraft.current = null;
    setDecision('');
    setContext('');
    setConstraints([]);
    replaceHash('#/council');
    scrollToTop();
    focusDecision();
  }, [reset]);

  const handleSwitchDemo = () => {
    if (!demoMode) {
      savedDraft.current = { decision, context, constraints };
    }
    setErrors({});
    setDemoMode(true);
    convene(DEMO_REQUEST, true);
  };

  const handleRetry = () => {
    // Re-validate live requests with the current brief before resending.
    if (source === 'live') {
      const draft: DebateRequest = { decision, context, constraints };
      const result = validateRequest(draft);
      if (!result.valid) {
        setErrors(result.errors);
        dismissError();
        focusDecision();
        return;
      }
    }
    retry();
  };

  const handleEdit = () => {
    dismissError();
    focusDecision();
  };

  const handleCancel = () => {
    cancel();
  };

  const busy = phase === 'assembling' || phase === 'preparing';
  const transcriptSource = source ?? (demoMode ? 'demo' : null);
  const sessionId = response?.session_id ?? null;
  const rateLimit = meta?.rateLimit ?? null;

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-night-950 text-slate-200">
      <a href="#room-main" className="skip-link">
        Skip to content
      </a>

      {/* Ambient backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
        <div className="bg-grid absolute inset-0 opacity-45" />
        <div className="absolute -top-40 left-[18%] h-[440px] w-[640px] rounded-full bg-ion-500/[0.11] blur-3xl" />
        <div className="absolute right-[-8%] top-[30%] h-96 w-96 rounded-full bg-cyan-400/[0.06] blur-3xl" />
      </div>

      <RoomHeader
        source={source}
        phase={phase}
        demoMode={demoMode}
        onNewSession={handleNewSession}
      />

      <main
        id="room-main"
        className="relative mx-auto w-full max-w-[1600px] px-4 pb-14 pt-4 sm:px-6 sm:pt-5 lg:px-8"
      >
        <h1 className="sr-only">Council of Minds — Debate Room</h1>

        <div className="room-grid">
          <div className="room-config">
            <ConfigPanel
              decision={shownDecision}
              context={shownContext}
              constraints={shownConstraints}
              onDecisionChange={handleDecisionChange}
              onContextChange={handleContextChange}
              onConstraintsChange={handleConstraintsChange}
              demoMode={demoMode}
              onToggleDemo={handleToggleDemo}
              errors={errors}
              phase={phase}
              source={source}
              elapsedSeconds={elapsedSeconds}
              sessionId={sessionId}
              rateLimit={rateLimit}
              health={health.status}
              onRecheckHealth={health.recheck}
              onConvene={handleConvene}
              onCancel={handleCancel}
            />
          </div>

          {busy ? (
            <div className="room-arena">
              <AssemblyStage
                phase={phase}
                source={source ?? (demoMode ? 'demo' : 'live')}
                demoStep={demoStep}
                elapsedSeconds={elapsedSeconds}
                response={response}
                onCancel={handleCancel}
              />
            </div>
          ) : (
            <CouncilArena
              phase={phase}
              source={source}
              response={response}
              replayIndex={replayIndex}
              activeMessage={activeMessage}
            />
          )}

          <DebateTranscript
            phase={phase}
            source={transcriptSource}
            response={response}
            replayIndex={replayIndex}
            speed={speed}
            onCycleSpeed={cycleSpeed}
            onSkip={skipToVerdict}
          />
        </div>

        {phase === 'error' && error && (
          <div className="mt-4 sm:mt-5">
            <ErrorPanel
              error={error}
              onRetry={handleRetry}
              onSwitchDemo={handleSwitchDemo}
              onEdit={handleEdit}
            />
          </div>
        )}

        {phase === 'verdict' && response && source && (
          <div className="mt-4 sm:mt-6">
            <VerdictDashboard
              response={response}
              source={source}
              meta={meta}
              onNewSession={handleNewSession}
            />
          </div>
        )}

        <p className="mt-6 text-center text-[11.5px] leading-relaxed text-slate-600 sm:text-left">
          <span className="font-mono uppercase tracking-[0.12em]">Replay notice</span> · The
          backend is non-streaming. Live turns and verdict appear only after POST /api/debate
          returns, then replay in order. Demo Mode is scripted locally and never mixed with
          live results. Inputs are unlocked again once the verdict is ready.
        </p>
      </main>
    </div>
  );
}
