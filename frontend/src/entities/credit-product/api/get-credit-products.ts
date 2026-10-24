import { apiClient } from "@shared/api";

import type { ICreditProductsResponseDto } from "./types";

export async function getCreditProducts(signal?: AbortSignal) {
  const { data } = await apiClient.get<ICreditProductsResponseDto>("/v1/catalog", { signal });

  return data;
}
