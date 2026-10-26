import { apiClient } from "@shared/api";

import type { IDemoScenariosResponseDto } from "./types";

export async function getDemoScenarios(signal?: AbortSignal) {
  const { data } = await apiClient.get<IDemoScenariosResponseDto>("/v1/demo-scenarios", {
    signal,
  });

  return data;
}
