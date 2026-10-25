import { useQuery } from "@tanstack/react-query";

import { getApplication, getApplications } from "../api";
import { mapApplicationListItem, mapCreditApplication } from "../lib/mappers";
import { POLLING_INTERVAL_MS } from "./constants";
import type { ICreditApplication } from "./types";

export const applicationsQueryKey = ["applications"] as const;

export function useApplications() {
  return useQuery({
    queryKey: applicationsQueryKey,
    queryFn: async ({ signal }) => {
      const { items } = await getApplications(signal);

      return items.map(mapApplicationListItem);
    },
  });
}

function isChanging(application?: ICreditApplication) {
  if (!application) {
    return false;
  }

  return (
    application.status === "SUBMITTED" ||
    application.status === "AUTO_REVIEW" ||
    application.status === "MANUAL_REVIEW" ||
    application.disbursement?.status === "SIGNED"
  );
}

export function useApplication(id?: string) {
  return useQuery({
    queryKey: [...applicationsQueryKey, id],
    queryFn: async ({ signal }) => mapCreditApplication(await getApplication(id ?? "", signal)),
    enabled: Boolean(id),
    refetchInterval: ({ state }) => (isChanging(state.data) ? POLLING_INTERVAL_MS : false),
  });
}
