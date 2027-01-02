import type { StatusTone } from '../../lib/theme/tokens';
import { normalizeCaseStatus } from './case-normalize';
import type { CaseStatus, ClientCase } from './cases.types';

export { normalizeCaseStatus };

/**
 * Customer-facing progress model over the backend `CaseStatus` enum.
 *
 *   submitted ── review ── payment ── processing ── completed
 *   new          under_review  awaiting_payment  in_progress   completed
 *                quoted        paid              pending_docs
 *
 * Fixed-price services skip review (new → awaiting_payment); the timeline
 * still renders every stage so customers see the whole journey.
 */

export type CaseStageId = 'submitted' | 'review' | 'payment' | 'processing' | 'completed';

export const CASE_STAGES: readonly CaseStageId[] = [
  'submitted',
  'review',
  'payment',
  'processing',
  'completed',
] as const;

export type CaseStageState = 'done' | 'current' | 'upcoming';

const STAGE_INDEX: Record<CaseStatus, number> = {
  new: 0,
  under_review: 1,
  quoted: 1,
  awaiting_payment: 2,
  paid: 3,
  in_progress: 3,
  pending_docs: 3,
  completed: 4,
  cancelled: 0,
  unknown: 0,
};

/** Statuses where the customer must act (accept quote, pay, send documents). */
const CLIENT_ACTION = new Set<CaseStatus>(['quoted', 'awaiting_payment', 'pending_docs']);

export function isClosedCase(raw: unknown) {
  const status = normalizeCaseStatus(raw);
  return status === 'completed' || status === 'cancelled';
}

export function needsClientAction(raw: unknown) {
  return CLIENT_ACTION.has(normalizeCaseStatus(raw));
}

export function currentStageIndex(raw: unknown): number {
  return STAGE_INDEX[normalizeCaseStatus(raw)];
}

export function stageState(stageIndex: number, raw: unknown): CaseStageState {
  const status = normalizeCaseStatus(raw);
  if (status === 'completed') {
    return 'done';
  }
  const current = STAGE_INDEX[status];
  if (stageIndex < current) {
    return 'done';
  }
  return stageIndex === current ? 'current' : 'upcoming';
}

/** 0–1 progress for compact bars. Cancelled / unknown show no progress. */
export function caseProgressFraction(raw: unknown): number {
  const status = normalizeCaseStatus(raw);
  if (status === 'cancelled' || status === 'unknown') {
    return 0;
  }
  if (status === 'completed') {
    return 1;
  }
  // Midpoint of the current stage so a fresh case is visibly "started".
  return (STAGE_INDEX[status] + 0.5) / CASE_STAGES.length;
}

export function caseStatusTone(raw: unknown): StatusTone {
  const status = normalizeCaseStatus(raw);
  if (status === 'completed' || status === 'paid') {
    return 'success';
  }
  if (CLIENT_ACTION.has(status)) {
    return 'error';
  }
  if (status === 'in_progress' || status === 'under_review') {
    return 'pending';
  }
  if (status === 'new') {
    return 'info';
  }
  return 'neutral';
}

/** i18n key for the customer-facing status label. */
export function caseStatusLabelKey(raw: unknown): string {
  return `caseStatus.${normalizeCaseStatus(raw)}`;
}

/** i18n key for "what happens next" copy. */
export function caseNextStepKey(raw: unknown): string {
  return `caseNext.${normalizeCaseStatus(raw)}`;
}

/** Backend case number when present, otherwise a short id (never invented). */
export function caseReference(item: Pick<ClientCase, 'id'> & { caseNumber?: string }): string {
  if (item.caseNumber) {
    return item.caseNumber;
  }
  const id = String(item.id ?? '');
  return id.length > 10 ? `#${id.slice(-8).toUpperCase()}` : `#${id.toUpperCase()}`;
}

export function sortCasesByRecent<T extends { updatedAt: string }>(cases: readonly T[]): T[] {
  return [...cases].sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0));
}
