import { useQuery } from "@tanstack/react-query";

import { getPrivacyDocument } from "../api";
import { mapPrivacyDocument } from "../lib";

export const privacyDocumentQueryKey = ["documents", "privacy"] as const;

export function usePrivacyDocument() {
  return useQuery({
    queryKey: privacyDocumentQueryKey,
    queryFn: async ({ signal }) => mapPrivacyDocument(await getPrivacyDocument(signal)),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}
