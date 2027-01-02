import { describe, expect, it } from 'vitest';

import {
  CASE_STAGES,
  caseProgressFraction,
  caseReference,
  caseStatusTone,
  isClosedCase,
  needsClientAction,
  sortCasesByRecent,
  stageState,
} from '../../features/cases/case-progress';

describe('case progress model', () => {
  it('marks earlier stages done and the current one active', () => {
    const states = CASE_STAGES.map((_, index) => stageState(index, 'paid'));
    expect(states).toEqual(['done', 'done', 'done', 'current', 'upcoming']);
  });

  it('marks every stage done for completed cases', () => {
    expect(CASE_STAGES.map((_, index) => stageState(index, 'completed'))).toEqual(
      CASE_STAGES.map(() => 'done'),
    );
  });

  it('flags statuses that need the customer', () => {
    expect(needsClientAction('quoted')).toBe(true);
    expect(needsClientAction('awaiting_payment')).toBe(true);
    expect(needsClientAction('pending_docs')).toBe(true);
    expect(needsClientAction('in_progress')).toBe(false);
    expect(caseStatusTone('pending_docs')).toBe('error');
  });

  it('treats completed and cancelled as closed', () => {
    expect(isClosedCase('completed')).toBe(true);
    expect(isClosedCase('CANCELLED')).toBe(true);
    expect(isClosedCase('new')).toBe(false);
  });

  it('produces monotonic progress and zero for cancelled', () => {
    const order = ['new', 'under_review', 'awaiting_payment', 'in_progress', 'completed'];
    const values = order.map(caseProgressFraction);
    expect([...values].sort((a, b) => a - b)).toEqual(values);
    expect(values.at(-1)).toBe(1);
    expect(caseProgressFraction('cancelled')).toBe(0);
  });

  it('prefers the backend case number and never invents one', () => {
    expect(caseReference({ id: 'x', caseNumber: 'SE-2026-00001' })).toBe('SE-2026-00001');
    expect(caseReference({ id: 'clq1234567890abcdef' })).toBe('#90ABCDEF');
  });

  it('sorts by most recent update', () => {
    const sorted = sortCasesByRecent([
      { id: 'a', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'b', updatedAt: '2026-03-01T00:00:00Z' },
      { id: 'c', updatedAt: 'not-a-date' },
    ]);
    expect(sorted.map((item) => item.id)).toEqual(['b', 'a', 'c']);
  });
});
