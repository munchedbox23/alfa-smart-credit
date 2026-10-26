import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  type ICreditApplication,
  applicationsQueryKey,
  handOffOffer,
  mapCreditApplication,
  signApplicationOffer,
} from "@entities/credit-application";

function useApplicationMutation(
  application: ICreditApplication,
  action: (id: string) => ReturnType<typeof handOffOffer>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => mapCreditApplication(await action(application.id)),
    onSuccess: (next) => {
      queryClient.setQueryData([...applicationsQueryKey, application.id], next);
      void queryClient.invalidateQueries({ queryKey: applicationsQueryKey, exact: true });
      void queryClient.invalidateQueries({ queryKey: ["application-files", application.id] });
    },
  });
}

export function useHandOff(application: ICreditApplication) {
  return useApplicationMutation(application, handOffOffer);
}

export function useSignOffer(application: ICreditApplication) {
  return useApplicationMutation(application, signApplicationOffer);
}
