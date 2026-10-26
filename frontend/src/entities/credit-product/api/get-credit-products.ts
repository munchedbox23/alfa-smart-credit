import { apiClient } from "@shared/api";

import type { ICreditProductsResponseDto, IPersonalOffersResponseDto } from "./types";

export async function getCreditProducts(signal?: AbortSignal) {
  const { data } = await apiClient.get<ICreditProductsResponseDto>("/v1/catalog", { signal });

  return data;
}

export async function getPersonalOffers(signal?: AbortSignal) {
  const { data } = await apiClient.get<IPersonalOffersResponseDto>("/v1/offers", { signal });

  return data;
}
