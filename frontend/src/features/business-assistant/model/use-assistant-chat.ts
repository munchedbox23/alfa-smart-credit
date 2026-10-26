import { useRef, useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  clearAssistantHistory,
  getAssistantHistory,
  sendAssistantMessage,
} from "../api/send-assistant-message";
import { ASSISTANT_COPY } from "../constants";
import { type IEvidence, mapEvidence } from "../lib/map-evidence";

export interface IChatMessage {
  id: string;
  author: "user" | "assistant";
  text: string;
  source?: "mock" | "demo_stub" | "fallback";
  evidence?: IEvidence;
}

const historyQueryKey = ["assistant", "history"] as const;

let nextId = 0;

function message(
  author: IChatMessage["author"],
  text: string,
  source?: IChatMessage["source"],
  evidence?: IEvidence,
): IChatMessage {
  nextId += 1;

  return { id: `message-${nextId}`, author, text, source, evidence };
}

export function useAssistantChat(applicationId?: string) {
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const sessionId = useRef<string | undefined>(undefined);
  const history = useQuery({
    queryKey: historyQueryKey,
    queryFn: ({ signal }) => getAssistantHistory(signal),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const past: IChatMessage[] = (history.data?.items ?? []).map((item) => ({
    id: `history-${item.id}`,
    author: item.role,
    text: item.text,
    source: item.source,
    evidence: mapEvidence(item.evidence),
  }));

  const markHistoryStale = () =>
    queryClient.invalidateQueries({ queryKey: historyQueryKey, refetchType: "none" });

  const send = useMutation({
    mutationFn: (text: string) =>
      sendAssistantMessage(text, applicationId, sessionId.current ?? history.data?.session_id),
    onSuccess: (result) => {
      sessionId.current = result.fallback ? undefined : result.session_id;
      setMessages((current) => [
        ...current,
        message("assistant", result.reply, result.source, mapEvidence(result.evidence)),
      ]);
      void markHistoryStale();
    },
    onError: () =>
      setMessages((current) => [
        ...current,
        message("assistant", ASSISTANT_COPY.failure, "fallback"),
      ]),
  });

  const clear = useMutation({
    mutationFn: clearAssistantHistory,
    onSuccess: () => {
      sessionId.current = undefined;
      setMessages([]);
      queryClient.setQueryData(historyQueryKey, { items: [] });
    },
  });

  const ask = (text: string) => {
    const trimmed = text.trim();

    if (!trimmed || send.isPending) {
      return false;
    }
    setMessages((current) => [...current, message("user", trimmed)]);
    send.mutate(trimmed);

    return true;
  };

  const addExchange = (question: string, answer: string) =>
    setMessages((current) => [...current, message("user", question), message("assistant", answer)]);

  return {
    messages: [...past, ...messages],
    hasHistory: past.length > 0,
    isSending: send.isPending,
    isClearing: clear.isPending,
    ask,
    addExchange,
    clearHistory: () => clear.mutate(),
  };
}
