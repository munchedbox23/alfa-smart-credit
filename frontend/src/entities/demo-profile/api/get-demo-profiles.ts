import { apiClient } from "@shared/api";

import type { IDemoProfilesResponseDto } from "./types";

export async function getDemoProfiles(signal?: AbortSignal) {
  const { data } = await apiClient.get<IDemoProfilesResponseDto>("/v1/demo-profiles", { signal });

  return data;
}
