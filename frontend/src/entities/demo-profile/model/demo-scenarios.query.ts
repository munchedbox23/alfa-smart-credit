import { useQuery } from "@tanstack/react-query";

import { getDemoScenarios } from "../api";
import { mapDemoScenario } from "../lib";

const demoScenariosQueryKey = ["demo-scenarios"] as const;

export function useDemoScenarios() {
  return useQuery({
    queryKey: demoScenariosQueryKey,
    queryFn: async ({ signal }) => {
      const { items } = await getDemoScenarios(signal);

      return items.map(mapDemoScenario);
    },
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}
