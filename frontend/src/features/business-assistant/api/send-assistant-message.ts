import { apiClient } from "@shared/api";

export interface IAssistantReply {
  reply: string;
  session_id?: string;
  source: "mock" | "demo_stub" | "fallback";
  fallback: boolean;
}

export async function sendAssistantMessage(
  message: string,
  applicationId?: string,
  sessionId?: string,
) {
  const { data } = await apiClient.post<IAssistantReply>("/v1/assistant/messages", {
    message,
    application_id: applicationId,
    session_id: sessionId,
  });

  return data;
}
