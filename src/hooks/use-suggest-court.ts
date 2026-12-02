import { useMutation, useQueryClient } from '@tanstack/react-query';

import { suggestCourt } from '@/api/courts';
import { courtsKey } from '@/hooks/use-courts';
import type { CourtSuggestionInput } from '@/lib/validation/court';

/** Gönderilen öneri, o şehrin listesinde "İnceleniyor" olarak hemen görünsün. */
export function useSuggestCourt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CourtSuggestionInput) => suggestCourt(input),
    onSuccess: (court) => queryClient.invalidateQueries({ queryKey: courtsKey(court.city) }),
  });
}
