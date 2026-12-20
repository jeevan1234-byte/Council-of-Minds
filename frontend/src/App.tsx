import { useCallback, useEffect, useRef, useState } from 'react';
import { buildDemoSession, DEMO_SCENARIOS } from './data/demoSessions';
import { CouncilApiError, runCouncilDebate } from './services/api';
import type {
  AgentId,
  ApiErrorInfo,
  AppRoute,
  CouncilSession,
  DataSourceMode,
  DebateRequest,
} from './types/council';
import { ApiSettingsModal } from './components/layout/ApiSettingsModal';
import { DemoBanner } from './components/layout/DemoBanner';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { SessionTabs } from './components/layout/SessionTabs';
import { CouncilDashboardPage } from './pages/CouncilDashboardPage';
import { DebateRoomPage } from './pages/DebateRoomPage';
import { LandingPage } from './pages/LandingPage';
import { LoadingAssemblyPage } from './pages/LoadingAssemblyPage';
import { SubmitDecisionPage } from './pages/SubmitDecisionPage';
import { VerdictDashboardPage } from './pages/VerdictDashboardPage';

const DEFAULT_DEMO_MODE =
  String(import.meta.env.VITE_DEFAULT_DEMO_MODE ?? '').toLowerCase() === 'true';

const VALID_ROUTES: AppRoute[] = ['home', 'submit', 'loading', 'council', 'debate', 'verdict'];

function parseHashRoute(): AppRoute {
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (VALID_ROUTES.includes(cleaned as AppRoute)) {
    return cleaned as AppRoute;
  }
  return 'home';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => {
    const initial = parseHashRoute();
    // Avoid landing on empty session views directly on reload
    if (initial === 'council' || initial === 'debate' || initial === 'verdict' || initial === 'loading') {
      return 'home';
    }
    return initial;
  });

  const [mode, setMode] = useState<DataSourceMode>(DEFAULT_DEMO_MODE ? 'demo' : 'live');
  const [draftRequest, setDraftRequest] = useState<DebateRequest | null>(null);
  const [activeRequest, setActiveRequest] = useState<DebateRequest | null>(null);
  const [session, setSession] = useState<CouncilSession | null>(null);
  const [apiError, setApiError] = useState<ApiErrorInfo | null>(null);
  const [debateAgentFilter, setDebateAgentFilter] = useState<AgentId | 'all'>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const demoTimerRef = useRef<number | null>(null);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const targetHash = next === 'home' ? '#/' : `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const cancelPendingRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      if ((next === 'council' || next === 'debate' || next === 'verdict') && !session) {
        setRoute('home');
        return;
      }
      if (next === 'loading' && !activeRequest) {
        setRoute('submit');
        return;
      }
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [session, activeRequest]);

  useEffect(() => {
    return () => cancelPendingRequest();
  }, [cancelPendingRequest]);

  const executeDemoSession = useCallback(
    (request: DebateRequest, preferredScenarioId?: string) => {
      cancelPendingRequest();
      setMode('demo');
      setActiveRequest(request);
      setDraftRequest(request);
      setApiError(null);
      setDebateAgentFilter('all');
      navigate('loading');

      // Brief assembly transition for demo walkthrough clarity
      demoTimerRef.current = window.setTimeout(() => {
        demoTimerRef.current = null;
        const demoSession = buildDemoSession(request, preferredScenarioId);
        setSession(demoSession);
        navigate('council');
      }, 1350);
    },
    [cancelPendingRequest, navigate],
  );

  const executeLiveSession = useCallback(
    async (request: DebateRequest) => {
      cancelPendingRequest();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setActiveRequest(request);
      setDraftRequest(request);
      setApiError(null);
      setDebateAgentFilter('all');
      navigate('loading');

      try {
        const result = await runCouncilDebate(request, { signal: controller.signal });
        if (abortControllerRef.current !== controller) return;
        abortControllerRef.current = null;
        setSession({
          request,
          response: result.response,
          source: 'live',
          createdAt: new Date().toISOString(),
          elapsedMs: result.elapsedMs,
        });
        navigate('council');
      } catch (err) {
        if (abortControllerRef.current !== controller) return;
        abortControllerRef.current = null;
        if (err instanceof CouncilApiError) {
          if (err.info.kind === 'aborted') {
            navigate('submit');
            return;
          }
          setApiError(err.info);
          return;
        }
        setApiError({
          title: 'Unexpected Error',
          message: err instanceof Error ? err.message : 'Unable to complete the council session.',
          kind: 'network',
          endpoint: '/api/debate',
        });
      }
    },
    [cancelPendingRequest, navigate],
  );

  const handleSubmitDecision = useCallback(
    (request: DebateRequest, preferredScenarioId?: string) => {
      if (mode === 'demo') {
        executeDemoSession(request, preferredScenarioId);
      } else {
        void executeLiveSession(request);
      }
    },
    [mode, executeDemoSession, executeLiveSession],
  );

  const handleStartSession = useCallback(
    (prefill?: DebateRequest) => {
      if (prefill) {
        setDraftRequest(prefill);
      }
      navigate('submit');
    },
    [navigate],
  );

  const handleLaunchDemoScenario = useCallback(
    (scenarioId: string) => {
      const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId) ?? DEMO_SCENARIOS[0];
      executeDemoSession(scenario.request, scenario.id);
    },
    [executeDemoSession],
  );

  const handleCancelLoading = useCallback(() => {
    cancelPendingRequest();
    setApiError(null);
    navigate('submit');
  }, [cancelPendingRequest, navigate]);

  const handleRetryLive = useCallback(() => {
    if (!activeRequest) return;
    setMode('live');
    void executeLiveSession(activeRequest);
  }, [activeRequest, executeLiveSession]);

  const handleFallbackToDemo = useCallback(() => {
    const req = activeRequest ?? DEMO_SCENARIOS[0].request;
    executeDemoSession(req);
  }, [activeRequest, executeDemoSession]);

  const handleEnterDebate = useCallback(
    (filterAgentId?: AgentId) => {
      setDebateAgentFilter(filterAgentId ?? 'all');
      navigate('debate');
    },
    [navigate],
  );

  const showSessionTabs =
    Boolean(session) && (route === 'council' || route === 'debate' || route === 'verdict');

  return (
    <div className="flex min-h-screen flex-col text-slate-100">
      <Navbar
        route={route}
        mode={mode}
        onNavigate={navigate}
        onToggleMode={setMode}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <DemoBanner
        mode={mode}
        activeSession={showSessionTabs ? session : null}
        onSwitchToLive={() => setMode('live')}
      />

      {showSessionTabs && session && (
        <SessionTabs route={route} session={session} onNavigate={navigate} />
      )}

      <main className="flex-1">
        {route === 'home' && (
          <LandingPage
            onStartSession={handleStartSession}
            onLaunchDemoScenario={handleLaunchDemoScenario}
          />
        )}

        {route === 'submit' && (
          <SubmitDecisionPage
            mode={mode}
            initialDraft={draftRequest}
            onChangeMode={setMode}
            onSubmit={handleSubmitDecision}
          />
        )}

        {route === 'loading' && activeRequest && (
          <LoadingAssemblyPage
            request={activeRequest}
            mode={mode}
            error={apiError}
            onCancel={handleCancelLoading}
            onRetry={handleRetryLive}
            onEdit={() => {
              setApiError(null);
              navigate('submit');
            }}
            onFallbackToDemo={handleFallbackToDemo}
          />
        )}

        {route === 'council' && session && (
          <CouncilDashboardPage
            session={session}
            onEnterDebate={handleEnterDebate}
            onViewVerdict={() => navigate('verdict')}
          />
        )}

        {route === 'debate' && session && (
          <DebateRoomPage
            session={session}
            initialAgentFilter={debateAgentFilter}
            onViewVerdict={() => navigate('verdict')}
          />
        )}

        {route === 'verdict' && session && (
          <VerdictDashboardPage
            session={session}
            onReturnToDebate={() => navigate('debate')}
            onNewSession={() => handleStartSession()}
          />
        )}
      </main>

      <Footer />

      <ApiSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
