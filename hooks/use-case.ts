import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getCaseById } from '../features/cases/cases.api';
import type { ClientCase } from '../features/cases/cases.types';
import { CASES_QUERY_KEY } from './use-cases';
import { useSessionQueryEnabled } from './use-session-query-enabled';

export function useCase(id: string | undefined) {
  const enabled = useSessionQueryEnabled();
  const queryClient = useQueryClient();
  return useQuery<ClientCase>({
    queryKey: ['case', id],
    enabled: enabled && Boolean(id),
    queryFn: ({ signal }) => getCaseById(id!, { signal }),
    staleTime: 30_000,
    // Render instantly from the cases list while the detail request refreshes.
    placeholderData: () =>
      queryClient.getQueryData<ClientCase[]>(CASES_QUERY_KEY)?.find((item) => item.id === id),
  });
}
