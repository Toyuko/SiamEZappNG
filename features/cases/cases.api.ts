import { api, type ApiEnvelope, type RequestOptions, unwrapApiData } from '../../lib/api';
import { normalizeCase, normalizeCases } from './case-normalize';
import type { ClientCase } from './cases.types';

export async function getMyCases(options?: RequestOptions): Promise<ClientCase[]> {
  const response = await api.get<unknown[] | ApiEnvelope<unknown[]>>('/api/cases', options);
  return normalizeCases(unwrapApiData<unknown[]>(response));
}

export async function getCaseById(id: string, options?: RequestOptions): Promise<ClientCase> {
  const response = await api.get<unknown | ApiEnvelope<unknown>>(`/api/cases/${encodeURIComponent(id)}`, options);
  const normalized = normalizeCase(unwrapApiData<unknown>(response));
  if (!normalized) {
    throw new Error('Case not found');
  }
  return normalized;
}
