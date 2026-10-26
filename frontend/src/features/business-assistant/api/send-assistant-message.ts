import { apiClient } from "@shared/api";

export type Provenance = "bank_data" | "client_input" | "bank_rules";

export interface IEvidenceDto {
  versions: Record<string, string>;
  facts: { id: string; label: string; value: string; provenance: Provenance; source?: string }[];
  reasons: { code: string; label: string; provenance: Provenance }[];
  actions: {
    code: "prepare_application";
    label: string;
    product_id: string;
    amount: string;
    term_months: number;
  }[];
}

export interface IAssistantReply {
  reply: string;
  session_id?: string;
  source: "mock" | "demo_stub" | "fallback";
  fallback: boolean;
  evidence?: IEvidenceDto;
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

export interface IAssistantHistoryDto {
  items: {
    id: string;
    role: "user" | "assistant";
    text: string;
    source?: IAssistantReply["source"];
    evidence?: IEvidenceDto;
  }[];
  session_id?: string;
}

export async function getAssistantHistory(signal?: AbortSignal) {
  const { data } = await apiClient.get<IAssistantHistoryDto>("/v1/assistant/history", { signal });

  return data;
}

export async function clearAssistantHistory() {
  await apiClient.delete("/v1/assistant/history");
}
