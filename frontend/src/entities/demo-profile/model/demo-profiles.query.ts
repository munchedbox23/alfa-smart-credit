import { useQuery } from "@tanstack/react-query";

import { getDemoProfiles } from "../api";
import { mapDemoProfile } from "../lib";

const demoProfilesQueryKey = ["demo-profiles"] as const;

export function useDemoProfiles() {
  return useQuery({
    queryKey: demoProfilesQueryKey,
    queryFn: async ({ signal }) => {
      const { items } = await getDemoProfiles(signal);

      return items.map(mapDemoProfile);
    },
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}
