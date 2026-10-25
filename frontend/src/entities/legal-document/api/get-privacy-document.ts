import { apiClient } from "@shared/api";

import type { IPrivacyDocumentDto } from "./types";

export async function getPrivacyDocument(signal?: AbortSignal) {
  const { data } = await apiClient.get<IPrivacyDocumentDto>("/v1/documents/privacy", { signal });

  return data;
}
