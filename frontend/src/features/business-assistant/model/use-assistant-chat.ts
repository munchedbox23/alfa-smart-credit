import { useRef, useState } from "react";

import { useMutation } from "@tanstack/react-query";

import { sendAssistantMessage } from "../api/send-assistant-message";
import { ASSISTANT_COPY } from "../constants";

export interface IChatMessage {
  id: string;
  author: "user" | "assistant";
  text: string;
  source?: "mock" | "demo_stub" | "fallback";
}

let nextId = 0;

function message(
  author: IChatMessage["author"],
  text: string,
  source?: IChatMessage["source"],
): IChatMessage {
  nextId += 1;

  return { id: `message-${nextId}`, author, text, source };
}

export function useAssistantChat(applicationId?: string) {
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const sessionId = useRef<string | undefined>(undefined);

  const send = useMutation({
    mutationFn: (text: string) => sendAssistantMessage(text, applicationId, sessionId.current),
    onSuccess: (result) => {
      sessionId.current = result.fallback ? undefined : result.session_id;
      setMessages((current) => [...current, message("assistant", result.reply, result.source)]);
    },
    onError: () =>
      setMessages((current) => [
        ...current,
        message("assistant", ASSISTANT_COPY.failure, "fallback"),
      ]),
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

  return { messages, isSending: send.isPending, ask, addExchange };
}
