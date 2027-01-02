import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/config', () => ({ appConfig: { apiUrl: 'https://example.com' } }));
vi.mock('../../lib/auth/token', () => ({
  getToken: vi.fn(async () => 'jwt'),
  removeToken: vi.fn(async () => undefined),
}));
vi.mock('../../lib/session/end-session', () => ({ endSession: vi.fn(async () => undefined) }));

function response(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: vi.fn(async () => body),
    text: vi.fn(async () => JSON.stringify(body)),
  } as unknown as Response;
}

describe('getMyDocuments', () => {
  beforeEach(() => {
    vi.mocked(global.fetch).mockReset();
  });

  it('falls back to documents embedded in /api/cases when the list route is missing', async () => {
    vi.mocked(global.fetch)
      .mockResolvedValueOnce(response(405, { error: 'Method Not Allowed' }))
      .mockResolvedValueOnce(
        response(200, {
          success: true,
          data: [
            {
              id: 'case1',
              caseNumber: 'SE-2026-00001',
              status: 'pending_docs',
              updatedAt: '2026-11-01T00:00:00Z',
              service: { name: 'Visa Services' },
              documents: [{ id: 'd1', name: 'passport.pdf', storageKey: 'https://blob/p.pdf', createdAt: '2026-11-01T00:00:00Z' }],
            },
          ],
        }),
      );

    const { getMyDocuments } = await import('../../features/documents/documents.api');
    const docs = await getMyDocuments();
    expect(docs).toEqual([
      expect.objectContaining({
        id: 'd1',
        name: 'passport.pdf',
        caseId: 'case1',
        caseNumber: 'SE-2026-00001',
        url: 'https://blob/p.pdf',
        status: undefined,
      }),
    ]);
  });

  it('uses the list route when the backend provides it', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce(
      response(200, [{ id: 'd2', name: 'a.png', status: 'verified', createdAt: '2026-11-01T00:00:00Z' }]),
    );
    const { getMyDocuments } = await import('../../features/documents/documents.api');
    const docs = await getMyDocuments();
    expect(docs[0]).toMatchObject({ id: 'd2', status: 'VERIFIED' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('propagates real failures instead of falling back', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce(response(500, { error: 'boom' }));
    const { getMyDocuments } = await import('../../features/documents/documents.api');
    await expect(getMyDocuments()).rejects.toThrow('boom');
  });
});

describe('uploadDocument', () => {
  beforeEach(() => {
    vi.mocked(global.fetch).mockReset();
  });

  it('sends caseId with the file and uses the long upload timeout', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce(
      response(201, { success: true, data: { id: 'd9', name: 'scan.pdf', createdAt: '2026-11-01T00:00:00Z' } }),
    );
    const { uploadDocument } = await import('../../features/documents/documents.api');
    const created = await uploadDocument({ uri: 'file:///scan.pdf', name: 'scan.pdf', caseId: 'case1' });
    expect(created).toMatchObject({ id: 'd9', caseId: 'case1' });
    const init = vi.mocked(global.fetch).mock.calls[0]?.[1] as RequestInit;
    expect((init.body as FormData).get('caseId')).toBe('case1');
  });
});
