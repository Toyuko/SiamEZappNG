import { describe, expect, it } from 'vitest';

import {
  normalizeCase,
  normalizeCaseStatus,
  normalizeCases,
  outstandingInvoices,
} from '../../features/cases/case-normalize';

/** Shape returned by SiamEZ web `GET /api/cases` (Prisma Case + includes). */
const prismaCase = {
  id: 'ck_case_1',
  caseNumber: 'SE-2026-00042',
  status: 'awaiting_payment',
  createdAt: '2026-11-01T08:00:00.000Z',
  updatedAt: '2026-11-03T10:30:00.000Z',
  completedAt: null,
  service: { id: 'svc', slug: 'visa-services', name: 'Visa Services' },
  invoices: [
    { id: 'inv1', amount: 150000, currency: 'THB', status: 'unpaid', dueDate: '2026-11-10T00:00:00.000Z' },
    { id: 'inv2', amount: 50000, currency: 'THB', status: 'paid' },
  ],
  documents: [
    { id: 'doc1', name: 'passport.pdf', storageKey: 'https://blob.example/p.pdf', mimeType: 'application/pdf', createdAt: '2026-11-02T00:00:00.000Z' },
    { id: 'doc2', name: 'photo.jpg', storageKey: 'mock://documents/x/photo.jpg' },
  ],
};

describe('normalizeCase', () => {
  it('maps the Prisma case payload', () => {
    const result = normalizeCase(prismaCase);
    expect(result).toMatchObject({
      id: 'ck_case_1',
      caseNumber: 'SE-2026-00042',
      title: 'Visa Services',
      serviceType: 'Visa Services',
      serviceSlug: 'visa-services',
      status: 'awaiting_payment',
      updatedAt: '2026-11-03T10:30:00.000Z',
    });
    expect(result?.completedAt).toBeUndefined();
  });

  it('converts invoice amounts from satang and keeps only https document URLs', () => {
    const result = normalizeCase(prismaCase)!;
    expect(result.invoices[0]).toMatchObject({ amount: 1500, status: 'unpaid' });
    expect(result.documents[0]?.url).toBe('https://blob.example/p.pdf');
    expect(result.documents[1]?.url).toBeUndefined();
    expect(outstandingInvoices(result).map((invoice) => invoice.id)).toEqual(['inv1']);
  });

  it('still accepts the legacy flat shape', () => {
    const result = normalizeCase({
      id: 'abc',
      title: 'Case Title',
      serviceType: 'Visa',
      status: 'IN_PROGRESS',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(result).toMatchObject({ title: 'Case Title', serviceType: 'Visa', status: 'in_progress' });
    expect(result?.documents).toEqual([]);
  });

  it('drops records without an id and tolerates non-arrays', () => {
    expect(normalizeCases([{ status: 'new' }, null, prismaCase])).toHaveLength(1);
    expect(normalizeCases({ not: 'an array' })).toEqual([]);
  });
});

describe('normalizeCaseStatus', () => {
  it.each([
    ['new', 'new'],
    ['UNDER_REVIEW', 'under_review'],
    ['pending-docs', 'pending_docs'],
    ['WAITING_CLIENT', 'pending_docs'],
    ['Completed', 'completed'],
    ['canceled', 'cancelled'],
    [undefined, 'unknown'],
    ['something_else', 'unknown'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeCaseStatus(input)).toBe(expected);
  });
});
