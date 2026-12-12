import { useMutation, useQueryClient } from '@tanstack/react-query';

import { uploadDocument, type UploadDocumentPayload } from '../features/documents/documents.api';

export function useUploadDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UploadDocumentPayload) => uploadDocument(payload),
    // Uploads are not idempotent — never auto-retry (would create duplicates).
    retry: false,
    onSuccess: async (_created, payload) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-documents'] }),
        // Documents are embedded in case payloads — refresh those too.
        queryClient.invalidateQueries({ queryKey: ['my-cases'] }),
        payload.caseId ? queryClient.invalidateQueries({ queryKey: ['case', payload.caseId] }) : Promise.resolve(),
      ]);
    },
  });
}
