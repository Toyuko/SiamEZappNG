import type { ClientDocument, DocumentReviewStatus } from './documents.types';
import { api, ApiError, type ApiEnvelope, type RequestOptions, unwrapApiData } from '../../lib/api';
import { reactNativeFormDataFile } from '../../lib/uploads/form-data-file';
import { normalizeCase, normalizeCaseDocument } from '../cases/case-normalize';

const REVIEW_STATUSES = new Set<DocumentReviewStatus>(['PENDING', 'VERIFIED', 'REJECTED']);

/** Maps any document payload (flat list or case-embedded) onto ClientDocument. */
export function normalizeClientDocument(
  raw: unknown,
  context?: { caseId?: string; caseNumber?: string; caseTitle?: string },
): ClientDocument | null {
  const base = normalizeCaseDocument(raw);
  if (!base) {
    return null;
  }
  const record = raw as Record<string, unknown>;
  const status = String(record.status ?? '').toUpperCase() as DocumentReviewStatus;
  const caseId = typeof record.caseId === 'string' && record.caseId ? record.caseId : context?.caseId;
  return {
    id: base.id,
    name: base.name,
    type: base.documentType ?? base.mimeType ?? '',
    mimeType: base.mimeType,
    uploadedAt: base.createdAt ?? new Date(0).toISOString(),
    status: REVIEW_STATUSES.has(status) ? status : undefined,
    caseId: caseId ?? undefined,
    caseNumber: context?.caseNumber,
    caseTitle: context?.caseTitle,
    url: base.url,
  };
}

/**
 * The web API has no `GET /api/documents` today (only POST + upload); documents
 * arrive embedded in `GET /api/cases`. Try the list endpoint first so a future
 * backend route is picked up automatically, then fall back to the cases payload.
 */
export async function getMyDocuments(options?: RequestOptions): Promise<ClientDocument[]> {
  try {
    const response = await api.get<unknown[] | ApiEnvelope<unknown[]>>('/api/documents', options);
    const list = unwrapApiData<unknown[]>(response);
    if (Array.isArray(list)) {
      return list.map((item) => normalizeClientDocument(item)).filter((doc): doc is ClientDocument => doc !== null);
    }
  } catch (error) {
    if (!(error instanceof ApiError) || ![404, 405].includes(error.status)) {
      throw error;
    }
  }

  const casesResponse = await api.get<unknown[] | ApiEnvelope<unknown[]>>('/api/cases', options);
  const rawCases = unwrapApiData<unknown[]>(casesResponse);
  const documents: ClientDocument[] = [];
  const seen = new Set<string>();
  for (const rawCase of Array.isArray(rawCases) ? rawCases : []) {
    const parsed = normalizeCase(rawCase);
    const embedded = (rawCase as { documents?: unknown[] } | null)?.documents;
    if (!parsed || !Array.isArray(embedded)) {
      continue;
    }
    for (const item of embedded) {
      const doc = normalizeClientDocument(item, {
        caseId: parsed.id,
        caseNumber: parsed.caseNumber,
        caseTitle: parsed.title,
      });
      if (doc && !seen.has(doc.id)) {
        seen.add(doc.id);
        documents.push(doc);
      }
    }
  }
  return documents;
}

export type UploadDocumentPayload = {
  uri: string;
  name: string;
  mimeType?: string;
  /** Attach directly to a case (supported by POST /api/documents/upload). */
  caseId?: string;
  documentType?: string;
};

/**
 * Uploads can be up to 10 MB; on Thai mobile networks that regularly takes
 * longer than the 15 s default request timeout.
 */
export const DOCUMENT_UPLOAD_TIMEOUT_MS = 120_000;

export async function uploadDocument(payload: UploadDocumentPayload) {
  const form = new FormData();
  const file = reactNativeFormDataFile(payload.uri, payload.name, payload.mimeType);
  form.append('file', file as unknown as Blob);
  if (payload.caseId) {
    form.append('caseId', payload.caseId);
  }
  if (payload.documentType) {
    form.append('documentType', payload.documentType);
  }

  const response = await api.post<unknown | ApiEnvelope<unknown>>('/api/documents/upload', form, {
    timeoutMs: DOCUMENT_UPLOAD_TIMEOUT_MS,
  });
  const created = normalizeClientDocument(unwrapApiData<unknown>(response), { caseId: payload.caseId });
  if (!created) {
    throw new Error('Upload response was not understood. Please refresh to check your documents.');
  }
  return created;
}

export function documentPreviewUrl(document: ClientDocument) {
  return document.url ?? document.downloadUrl ?? document.fileUrl ?? null;
}

export async function fetchDocumentPreviewUrl(id: string) {
  try {
    const response = await api.get<
      | { url?: string; downloadUrl?: string }
      | ApiEnvelope<{ url?: string; downloadUrl?: string }>
    >(`/api/documents/${encodeURIComponent(id)}/url`);
    const data = unwrapApiData(response);
    return data.url ?? data.downloadUrl ?? null;
  } catch {
    return null;
  }
}
