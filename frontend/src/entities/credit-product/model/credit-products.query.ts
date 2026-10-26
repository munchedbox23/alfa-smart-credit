import { useQuery } from "@tanstack/react-query";

import { getCreditProducts, getPersonalOffers } from "../api";
import { mapCreditProduct, mapPersonalOffers } from "../lib";

const CATALOG_STALE_TIME = 5 * 60_000;

export const creditProductsQueryKey = ["credit-products", "catalog"] as const;

export function useCreditProducts() {
  return useQuery({
    queryKey: creditProductsQueryKey,
    queryFn: async ({ signal }) => {
      const { items } = await getCreditProducts(signal);

      return items.map(mapCreditProduct);
    },
    staleTime: CATALOG_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}

export const personalOffersQueryKey = ["credit-products", "personal-offers"] as const;

export function usePersonalOffers() {
  return useQuery({
    queryKey: personalOffersQueryKey,
    queryFn: async ({ signal }) => mapPersonalOffers(await getPersonalOffers(signal)),
    staleTime: CATALOG_STALE_TIME,
    refetchOnWindowFocus: false,
  });
}
