import type {
  CaseDocument,
  CaseInvoice,
  CaseStatus,
  ClientCase,
  InvoiceStatus,
} from './cases.types';

type Raw = Record<string, unknown>;

function asRecord(value: unknown): Raw | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : null;
}

function str(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}

function isoDate(value: unknown): string | undefined {
  const raw = str(value);
  if (!raw) {
    return undefined;
  }
  return Number.isNaN(Date.parse(raw)) ? undefined : raw;
}

const STATUS_ALIASES: Record<string, CaseStatus> = {
  new: 'new',
  pending: 'new',
  submitted: 'new',
  under_review: 'under_review',
  in_review: 'under_review',
  reviewing: 'under_review',
  quoted: 'quoted',
  awaiting_payment: 'awaiting_payment',
  paid: 'paid',
  in_progress: 'in_progress',
  processing: 'in_progress',
  pending_docs: 'pending_docs',
  waiting_client: 'pending_docs',
  action_required: 'pending_docs',
  completed: 'completed',
  closed: 'completed',
  done: 'completed',
  resolved: 'completed',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  rejected: 'cancelled',
};

/** Maps backend + legacy status spellings (`IN_PROGRESS`, `in-progress`) onto CaseStatus. */
export function normalizeCaseStatus(raw: unknown): CaseStatus {
  const key = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return STATUS_ALIASES[key] ?? 'unknown';
}

const INVOICE_STATUSES = new Set<InvoiceStatus>(['draft', 'unpaid', 'pending_verification', 'paid', 'rejected']);

export function normalizeInvoice(raw: unknown): CaseInvoice | null {
  const record = asRecord(raw);
  const id = record ? str(record.id) : undefined;
  if (!record || !id) {
    return null;
  }
  const amountRaw = typeof record.amount === 'string' ? Number(record.amount) : record.amount;
  if (typeof amountRaw !== 'number' || !Number.isFinite(amountRaw)) {
    return null;
  }
  const status = String(record.status ?? '').toLowerCase() as InvoiceStatus;
  return {
    id,
    // API stores amounts in the smallest unit (satang); admin UI divides by 100.
    amount: amountRaw / 100,
    currency: str(record.currency) ?? 'THB',
    status: INVOICE_STATUSES.has(status) ? status : 'unknown',
    dueDate: isoDate(record.dueDate),
  };
}

export function normalizeCaseDocument(raw: unknown): CaseDocument | null {
  const record = asRecord(raw);
  const id = record ? str(record.id) : undefined;
  if (!record || !id) {
    return null;
  }
  const candidateUrl = str(record.url) ?? str(record.fileUrl) ?? str(record.downloadUrl) ?? str(record.storageKey);
  return {
    id,
    name: str(record.name) ?? str(record.fileName) ?? 'document',
    mimeType: str(record.mimeType),
    documentType: str(record.documentType) ?? str(record.type),
    createdAt: isoDate(record.createdAt) ?? isoDate(record.uploadedAt),
    // Only real https links are openable; `mock://` keys from dev storage are not.
    url: candidateUrl && /^https:\/\//i.test(candidateUrl) ? candidateUrl : undefined,
  };
}

function compact<T>(items: (T | null)[]): T[] {
  return items.filter((item): item is T => item !== null);
}

/** Accepts the current Prisma-shaped case and the legacy flat shape. */
export function normalizeCase(raw: unknown): ClientCase | null {
  const record = asRecord(raw);
  const id = record ? str(record.id) : undefined;
  if (!record || !id) {
    return null;
  }
  const service = asRecord(record.service);
  const serviceName = service ? str(service.name) ?? str(service.title) : undefined;
  const caseNumber = str(record.caseNumber) ?? str(record.referenceNumber);
  const title = str(record.title) ?? serviceName ?? caseNumber ?? id;
  const updatedAt = isoDate(record.updatedAt) ?? isoDate(record.createdAt) ?? new Date(0).toISOString();

  return {
    id,
    caseNumber,
    title,
    serviceType: str(record.serviceType) ?? serviceName ?? '',
    serviceSlug: service ? str(service.slug) : str(record.serviceSlug),
    status: normalizeCaseStatus(record.status),
    createdAt: isoDate(record.createdAt),
    updatedAt,
    completedAt: isoDate(record.completedAt),
    documents: Array.isArray(record.documents) ? compact(record.documents.map(normalizeCaseDocument)) : [],
    invoices: Array.isArray(record.invoices) ? compact(record.invoices.map(normalizeInvoice)) : [],
  };
}

export function normalizeCases(raw: unknown): ClientCase[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return compact(raw.map(normalizeCase));
}

/** Unpaid / rejected invoices — what the customer still owes. */
export function outstandingInvoices(item: Pick<ClientCase, 'invoices'>): CaseInvoice[] {
  return item.invoices.filter((invoice) => invoice.status === 'unpaid' || invoice.status === 'rejected');
}
