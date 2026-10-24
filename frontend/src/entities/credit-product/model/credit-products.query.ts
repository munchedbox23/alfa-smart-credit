import { useQuery } from "@tanstack/react-query";

import { getCreditProducts } from "../api";
import { mapCreditProduct } from "../lib";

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
