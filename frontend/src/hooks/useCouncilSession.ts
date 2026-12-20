import { useCallback, useEffect, useReducer, useRef } from 'react';
import { buildDemoResponse } from '../data/demoCouncil';
import { runDebate, toCouncilError } from '../services/councilApi';
import type {
  CouncilErrorInfo,
  DebateMessage,
  DebateRequest,
  DebateResponse,
  DebateResultMeta,
  ResponseSource,
  SessionPhase,
} from '../types/council';

/**
 * Session state machine for the debate room.
 *
 *   idle → assembling → preparing → replaying → verdict
 *               └──────────→ error (Retry / Edit)
 *
 * Live:  assembling lasts until POST /api/debate resolves. Only then are the
 *        transcript and verdict available; `preparing` holds the completed
 *        assembly summary briefly before replay begins.
 * Demo:  assembling is a short, clearly labelled simulated progression.
 * Replay: messages are revealed one by one from the already-complete response.
 */

export const SPEEDS = [1, 1.5, 2] as const;

const DEMO_STEP_MS = 520;
const DEMO_STEPS_BEFORE_RECEIVE = 4;
const LIVE_PREPARING_MS = 1400;
const DEMO_PREPARING_MS = 800;

interface State {
  phase: SessionPhase;
  source: ResponseSource | null;
  response: DebateResponse | null;
  activeRequest: DebateRequest | null;
  replayIndex: number;
  error: CouncilErrorInfo | null;
  /** Number of assembly steps completed while a demo is assembling (0–4). */
  demoStep: number;
  speed: number;
  meta: DebateResultMeta | null;
}

const INITIAL_STATE: State = {
  phase: 'idle',
  source: null,
  response: null,
  activeRequest: null,
  replayIndex: 0,
  error: null,
  demoStep: 0,
  speed: 1,
  meta: null,
};

type Action =
  | { type: 'START'; source: ResponseSource; request: DebateRequest }
  | { type: 'DEMO_STEP'; step: number }
  | { type: 'RECEIVE'; response: DebateResponse; meta: DebateResultMeta | null }
  | { type: 'BEGIN_REPLAY' }
  | { type: 'ADVANCE' }
  | { type: 'SHOW_VERDICT' }
  | { type: 'SKIP' }
  | { type: 'FAIL'; error: CouncilErrorInfo }
  | { type: 'RESET' }
  | { type: 'CYCLE_SPEED' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'START':
      return {
        ...state,
        phase: 'assembling',
        source: action.source,
        activeRequest: action.request,
        response: null,
        replayIndex: 0,
        error: null,
        demoStep: 0,
        meta: null,
      };
    case 'DEMO_STEP':
      if (state.phase !== 'assembling' || state.source !== 'demo') return state;
      return { ...state, demoStep: Math.min(4, action.step) };
    case 'RECEIVE':
      if (state.phase !== 'assembling') return state;
      return {
        ...state,
        phase: 'preparing',
        response: action.response,
        meta: action.meta,
        demoStep: 4,
      };
    case 'BEGIN_REPLAY':
      if (state.phase !== 'preparing') return state;
      return { ...state, phase: 'replaying', replayIndex: 0 };
    case 'ADVANCE': {
      if (state.phase !== 'replaying' || !state.response) return state;
      const total = state.response.debate.length;
      return { ...state, replayIndex: Math.min(total, state.replayIndex + 1) };
    }
    case 'SHOW_VERDICT':
      if (state.phase !== 'replaying' || !state.response) return state;
      return { ...state, phase: 'verdict', replayIndex: state.response.debate.length };
    case 'SKIP':
      if (
        !state.response ||
        (state.phase !== 'preparing' && state.phase !== 'replaying')
      ) {
        return state;
      }
      return { ...state, phase: 'verdict', replayIndex: state.response.debate.length };
    case 'FAIL':
      if (state.phase !== 'assembling') return state;
      return { ...state, phase: 'error', error: action.error, response: null };
    case 'RESET':
      return { ...INITIAL_STATE, speed: state.speed };
    case 'CYCLE_SPEED': {
      const index = SPEEDS.indexOf(state.speed as (typeof SPEEDS)[number]);
      return { ...state, speed: SPEEDS[(index + 1) % SPEEDS.length] };
    }
    default:
      return state;
  }
}

/** How long a revealed message stays on screen before the next one replays. */
function readingDelay(message: DebateMessage, source: ResponseSource, speed: number): number {
  const demo = source === 'demo';
  const base = demo
    ? 900 + message.message.length * 1.5
    : 1050 + message.message.length * 2.2;
  const min = demo ? 1150 : 1550;
  const max = demo ? 2300 : 3300;
  return Math.min(max, Math.max(min, base)) / speed;
}

export interface CouncilSession {
  phase: SessionPhase;
  source: ResponseSource | null;
  response: DebateResponse | null;
  activeRequest: DebateRequest | null;
  error: CouncilErrorInfo | null;
  /** Number of transcript messages currently revealed (0..debate.length). */
  replayIndex: number;
  demoStep: number;
  speed: number;
  meta: DebateResultMeta | null;
  /** The turn currently being spoken during replay, if any. */
  activeMessage: DebateMessage | null;
  convene: (request: DebateRequest, demo: boolean) => void;
  cancel: () => void;
  reset: () => void;
  retry: () => void;
  skipToVerdict: () => void;
  cycleSpeed: () => void;
  dismissError: () => void;
}

export function useCouncilSession(): CouncilSession {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const stateRef = useRef(state);
  stateRef.current = state;

  const runIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) window.clearTimeout(timer);
    timersRef.current = [];
  }, []);

  const invalidateRun = useCallback(() => {
    runIdRef.current += 1;
    clearTimers();
    abortRef.current?.abort();
    abortRef.current = null;
  }, [clearTimers]);

  const runLive = useCallback(async (request: DebateRequest) => {
    invalidateRun();
    const runId = runIdRef.current;
    dispatch({ type: 'START', source: 'live', request });

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const { data, meta } = await runDebate(request, { signal: controller.signal });
      if (runIdRef.current !== runId) return;
      dispatch({ type: 'RECEIVE', response: data, meta });
    } catch (error) {
      if (runIdRef.current !== runId) return;
      const info = toCouncilError(error);
      if (info.code === 'cancelled') return;
      dispatch({ type: 'FAIL', error: info });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }, [invalidateRun]);

  const runDemo = useCallback((request: DebateRequest) => {
    invalidateRun();
    const runId = runIdRef.current;
    dispatch({ type: 'START', source: 'demo', request });

    let step = 0;
    const tick = () => {
      if (runIdRef.current !== runId) return;
      step += 1;
      if (step < DEMO_STEPS_BEFORE_RECEIVE) {
        dispatch({ type: 'DEMO_STEP', step });
        timersRef.current.push(window.setTimeout(tick, DEMO_STEP_MS));
      } else {
        dispatch({ type: 'RECEIVE', response: buildDemoResponse(), meta: null });
      }
    };
    timersRef.current.push(window.setTimeout(tick, DEMO_STEP_MS));
  }, [invalidateRun]);

  const convene = useCallback(
    (request: DebateRequest, demo: boolean) => {
      if (demo) runDemo(request);
      else void runLive(request);
    },
    [runDemo, runLive],
  );

  const cancel = useCallback(() => {
    invalidateRun();
    dispatch({ type: 'RESET' });
  }, [invalidateRun]);

  const reset = useCallback(() => {
    invalidateRun();
    dispatch({ type: 'RESET' });
  }, [invalidateRun]);

  const retry = useCallback(() => {
    const { activeRequest, source } = stateRef.current;
    if (!activeRequest) return;
    if (source === 'demo') runDemo(activeRequest);
    else void runLive(activeRequest);
  }, [runDemo, runLive]);

  const skipToVerdict = useCallback(() => {
    clearTimers();
    dispatch({ type: 'SKIP' });
  }, [clearTimers]);

  const cycleSpeed = useCallback(() => dispatch({ type: 'CYCLE_SPEED' }), []);

  const dismissError = useCallback(() => {
    invalidateRun();
    dispatch({ type: 'RESET' });
  }, [invalidateRun]);

  // Once the response is in, hold the completed assembly summary briefly.
  useEffect(() => {
    if (state.phase !== 'preparing' || !state.response) return;
    const wait = state.source === 'demo' ? DEMO_PREPARING_MS : LIVE_PREPARING_MS;
    const timer = window.setTimeout(() => dispatch({ type: 'BEGIN_REPLAY' }), wait);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.response, state.source]);

  // Sequential transcript replay, driven by the already-complete response.
  useEffect(() => {
    if (state.phase !== 'replaying' || !state.response) return;
    const messages = state.response.debate;
    const source = state.source ?? 'live';
    const speed = state.speed;

    if (state.replayIndex >= messages.length) {
      const last = messages[messages.length - 1];
      const wait = last
        ? Math.max(source === 'demo' ? 1000 : 1300, readingDelay(last, source, speed) * 0.75)
        : 350;
      const timer = window.setTimeout(() => dispatch({ type: 'SHOW_VERDICT' }), wait);
      return () => window.clearTimeout(timer);
    }

    const wait =
      state.replayIndex === 0
        ? (source === 'demo' ? 650 : 800) / speed
        : readingDelay(messages[state.replayIndex - 1], source, speed);

    const timer = window.setTimeout(() => dispatch({ type: 'ADVANCE' }), wait);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.replayIndex, state.response, state.source, state.speed]);

  // Abort in-flight work when the room unmounts.
  useEffect(
    () => () => {
      runIdRef.current += 1;
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
      abortRef.current?.abort();
      abortRef.current = null;
    },
    [],
  );

  const activeMessage =
    state.phase === 'replaying' && state.response && state.replayIndex > 0
      ? state.response.debate[state.replayIndex - 1] ?? null
      : null;

  return {
    ...state,
    activeMessage,
    convene,
    cancel,
    reset,
    retry,
    skipToVerdict,
    cycleSpeed,
    dismissError,
  };
}
