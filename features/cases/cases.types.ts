/**
 * Case model as the app uses it.
 *
 * The SiamEZ web API (`GET /api/cases`, `GET /api/cases/:id`) returns Prisma
 * `Case` records: `caseNumber`, lowercase `status`, nested `service`,
 * `invoices` and `documents`. Older builds of the API returned a flat
 * `{ title, serviceType, status: 'IN_PROGRESS' }` shape. `normalizeCase`
 * (case-normalize.ts) accepts both and produces this type.
 */

/** Backend `CaseStatus` enum (prisma/schema.prisma). */
export type CaseStatus =
  | 'new'
  | 'under_review'
  | 'quoted'
  | 'awaiting_payment'
  | 'paid'
  | 'in_progress'
  | 'pending_docs'
  | 'completed'
  | 'cancelled'
  | 'unknown';

export type CaseDocument = {
  id: string;
  name: string;
  mimeType?: string;
  documentType?: string;
  createdAt?: string;
  /** Public https URL when the backend stores files in blob storage. */
  url?: string;
};

export type InvoiceStatus = 'draft' | 'unpaid' | 'pending_verification' | 'paid' | 'rejected' | 'unknown';

export type CaseInvoice = {
  id: string;
  /** Major currency units (THB), converted from the API's satang. */
  amount: number;
  currency: string;
  status: InvoiceStatus;
  dueDate?: string;
};

export type ClientCase = {
  id: string;
  /** Human reference, e.g. `SE-2026-00001`. */
  caseNumber?: string;
  /** Service name (falls back to legacy `title`). */
  title: string;
  /** Legacy free-text service label; equals `title` on the current API. */
  serviceType: string;
  serviceSlug?: string;
  status: CaseStatus;
  createdAt?: string;
  updatedAt: string;
  completedAt?: string;
  documents: CaseDocument[];
  invoices: CaseInvoice[];
};
