import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getConversation, markConversationRead, sendMessage } from "../api";
import { mapConversation } from "../lib";

const CONVERSATION_REFRESH_MS = 8_000;

export const conversationQueryKey = (applicationId: string) =>
  ["conversation", applicationId] as const;

const LISTS_AFFECTED_BY_READ = [["applications"], ["staff"]] as const;

export function useConversation(applicationId: string) {
  return useQuery({
    queryKey: conversationQueryKey(applicationId),
    queryFn: async ({ signal }) => mapConversation(await getConversation(applicationId, signal)),
    refetchInterval: CONVERSATION_REFRESH_MS,
  });
}

function useRefreshAfterChange(applicationId: string) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: conversationQueryKey(applicationId) }),
      ...LISTS_AFFECTED_BY_READ.map((queryKey) =>
        queryClient.invalidateQueries({ queryKey: [...queryKey] }),
      ),
    ]);
}

export function useSendMessage(applicationId: string) {
  const refresh = useRefreshAfterChange(applicationId);

  return useMutation({
    mutationFn: ({ text, files }: { text: string; files: readonly File[] }) =>
      sendMessage(applicationId, text, files),
    onSuccess: refresh,
  });
}

export function useMarkConversationRead(applicationId: string) {
  const refresh = useRefreshAfterChange(applicationId);

  return useMutation({
    mutationFn: () => markConversationRead(applicationId),
    onSuccess: refresh,
  });
}
