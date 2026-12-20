import type { DebateRequest } from '../types/council';

export const DECISION_MIN = 5;
export const DECISION_MAX = 2000;
export const CONTEXT_MAX = 5000;
export const MAX_CONSTRAINTS = 10;
export const CONSTRAINT_MAX = 200;

export interface RequestErrors {
  decision?: string;
  context?: string;
  constraints?: string;
}

export interface ValidationResult {
  errors: RequestErrors;
  valid: boolean;
  request: DebateRequest;
}

/** Mirror of the backend contract rules so obvious mistakes never leave the browser. */
export function validateRequest(input: {
  decision: string;
  context: string;
  constraints: string[];
}): ValidationResult {
  const errors: RequestErrors = {};
  const decision = input.decision.trim();
  const context = input.context.trim();
  const constraints = input.constraints.map((item) => item.trim()).filter(Boolean);

  if (!decision) {
    errors.decision = 'Describe the decision you want the council to examine.';
  } else if (decision.length < DECISION_MIN) {
    errors.decision = `Give the council a little more to work with (at least ${DECISION_MIN} characters).`;
  } else if (decision.length > DECISION_MAX) {
    errors.decision = `Keep the decision to ${DECISION_MAX.toLocaleString()} characters or fewer.`;
  }

  if (context.length > CONTEXT_MAX) {
    errors.context = `Keep the context to ${CONTEXT_MAX.toLocaleString()} characters or fewer.`;
  }

  if (constraints.length > MAX_CONSTRAINTS) {
    errors.constraints = `Add at most ${MAX_CONSTRAINTS} constraints.`;
  } else if (constraints.some((item) => item.length > CONSTRAINT_MAX)) {
    errors.constraints = `Each constraint must be ${CONSTRAINT_MAX} characters or fewer.`;
  }

  return {
    errors,
    valid: Object.keys(errors).length === 0,
    request: { decision, context, constraints },
  };
}

export function constraintError(value: string, existing: string[]): string | null {
  const text = value.trim();
  if (!text) return null;
  if (existing.length >= MAX_CONSTRAINTS) {
    return `You can add up to ${MAX_CONSTRAINTS} constraints.`;
  }
  if (text.length > CONSTRAINT_MAX) {
    return `Keep each constraint to ${CONSTRAINT_MAX} characters or fewer.`;
  }
  if (existing.some((item) => item.toLowerCase() === text.toLowerCase())) {
    return 'That constraint is already on the list.';
  }
  return null;
}
