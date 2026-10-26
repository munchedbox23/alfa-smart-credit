import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { creditProductsQueryKey } from "@entities/credit-product";
import { notificationsQueryKey } from "@entities/notification";

import {
  type IDecideParams,
  type IPolicyParams,
  type IProductParams,
  type IQueueParams,
  type IRequestInfoParams,
  claimApplication,
  createPolicy,
  decideApplication,
  getAnalytics,
  getEvents,
  getPolicies,
  getProductVersions,
  getQueuePage,
  getStaffCase,
  getStaffProducts,
  requestInformation,
  retryStage,
  updateProduct,
} from "../api";
import {
  mapAnalytics,
  mapEvent,
  mapPolicy,
  mapProductVersion,
  mapQueuePage,
  mapStaffCase,
  mapStaffProduct,
} from "../lib";

const QUEUE_REFRESH_MS = 10_000;
const MS_IN_DAY = 86_400_000;

export const staffQueryKey = ["staff"] as const;
const caseKey = (id: string) => [...staffQueryKey, "case", id] as const;

export function useQueuePage(params: IQueueParams) {
  return useQuery({
    queryKey: [...staffQueryKey, "queue", params],
    queryFn: async ({ signal }) => mapQueuePage(await getQueuePage(params, signal)),
    placeholderData: keepPreviousData,
    refetchInterval: QUEUE_REFRESH_MS,
  });
}

export function useStaffCase(id: string) {
  return useQuery({
    queryKey: caseKey(id),
    queryFn: async ({ signal }) => mapStaffCase(await getStaffCase(id, signal)),
    refetchInterval: QUEUE_REFRESH_MS,
  });
}

export function useStaffEvents(id: string) {
  return useQuery({
    queryKey: [...staffQueryKey, "events", id],
    queryFn: async ({ signal }) => (await getEvents(id, signal)).map(mapEvent),
  });
}

function useAfterCaseChange(id: string) {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: [...staffQueryKey] }),
      queryClient.invalidateQueries({ queryKey: notificationsQueryKey }),
      queryClient.invalidateQueries({ queryKey: caseKey(id) }),
    ]);
}

export function useClaim(id: string) {
  const refresh = useAfterCaseChange(id);

  return useMutation({
    mutationFn: (expectedVersion: number) => claimApplication(id, expectedVersion),
    onSuccess: refresh,
  });
}

export function useRequestInformation(id: string) {
  const refresh = useAfterCaseChange(id);

  return useMutation({
    mutationFn: (params: Omit<IRequestInfoParams, "id">) => requestInformation({ id, ...params }),
    onSuccess: refresh,
  });
}

export function useDecide(id: string) {
  const refresh = useAfterCaseChange(id);

  return useMutation({
    mutationFn: (params: Omit<IDecideParams, "id">) => decideApplication({ id, ...params }),
    onSuccess: refresh,
  });
}

export function useRetryStage(id: string) {
  const refresh = useAfterCaseChange(id);

  return useMutation({ mutationFn: () => retryStage(id), onSuccess: refresh });
}

export function useAnalytics(days: number) {
  return useQuery({
    queryKey: [...staffQueryKey, "analytics", days],
    queryFn: async ({ signal }) => {
      const to = new Date();
      const from = new Date(to.getTime() - days * MS_IN_DAY);

      return mapAnalytics(await getAnalytics(from.toISOString(), to.toISOString(), signal));
    },
  });
}

export function usePolicies() {
  return useQuery({
    queryKey: [...staffQueryKey, "policies"],
    queryFn: async ({ signal }) => (await getPolicies(signal)).map(mapPolicy),
  });
}

export function useCreatePolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: IPolicyParams) => createPolicy(params),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...staffQueryKey] }),
  });
}

export function useStaffProducts() {
  return useQuery({
    queryKey: [...staffQueryKey, "products"],
    queryFn: async ({ signal }) => (await getStaffProducts(signal)).map(mapStaffProduct),
  });
}

export function useProductVersions(id: string | undefined) {
  return useQuery({
    queryKey: [...staffQueryKey, "product-versions", id],
    queryFn: async ({ signal }) =>
      (await getProductVersions(id ?? "", signal)).map(mapProductVersion),
    enabled: Boolean(id),
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: IProductParams) => updateProduct(params),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: [...staffQueryKey] }),
        queryClient.invalidateQueries({ queryKey: [...creditProductsQueryKey] }),
      ]),
  });
}
