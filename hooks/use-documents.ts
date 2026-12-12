import { useQuery } from '@tanstack/react-query';

import { getMyDocuments } from '../features/documents/documents.api';
import { useSessionQueryEnabled } from './use-session-query-enabled';

export const DOCUMENTS_QUERY_KEY = ['my-documents'] as const;

export function useDocuments() {
  const enabled = useSessionQueryEnabled();
  return useQuery({
    queryKey: DOCUMENTS_QUERY_KEY,
    queryFn: ({ signal }) => getMyDocuments({ signal }),
    enabled,
    staleTime: 60_000,
  });
}
