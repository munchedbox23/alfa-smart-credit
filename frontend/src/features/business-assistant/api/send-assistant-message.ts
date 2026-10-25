import { apiClient } from "@shared/api";

export async function sendAssistantMessage(message: string, applicationId?: string) {
  const { data } = await apiClient.post<{ reply: string }>("/v1/assistant/messages", {
    message,
    application_id: applicationId,
  });

  return data.reply;
}
