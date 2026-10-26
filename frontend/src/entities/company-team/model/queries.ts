import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  type IInviteParams,
  cancelInvitation,
  getCompanyAudit,
  getTeam,
  inviteEmployee,
  resendInvitation,
  revokeEmployee,
  updateEmployeeRights,
} from "../api";
import { mapAuditEntry, mapInviteResult, mapTeam, toRightsDto } from "../lib";
import type { IRights } from "./types";

const teamQueryKey = ["company-team"] as const;
const auditQueryKey = ["company-audit"] as const;

export function useTeam() {
  return useQuery({
    queryKey: teamQueryKey,
    queryFn: async ({ signal }) => mapTeam(await getTeam(signal)),
  });
}

export function useCompanyAudit(enabled: boolean) {
  return useQuery({
    queryKey: auditQueryKey,
    queryFn: async ({ signal }) => (await getCompanyAudit(signal)).map(mapAuditEntry),
    enabled,
  });
}

function useRefreshTeam() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: teamQueryKey }),
      queryClient.invalidateQueries({ queryKey: auditQueryKey }),
    ]);
}

export function useInviteEmployee() {
  const refresh = useRefreshTeam();

  return useMutation({
    mutationFn: async (params: Omit<IInviteParams, "rights"> & { rights: IRights }) =>
      mapInviteResult(await inviteEmployee({ ...params, rights: toRightsDto(params.rights) })),
    onSuccess: refresh,
  });
}

export function useResendInvitation() {
  const refresh = useRefreshTeam();

  return useMutation({
    mutationFn: async (id: string) => mapInviteResult(await resendInvitation(id)),
    onSuccess: refresh,
  });
}

export function useCancelInvitation() {
  const refresh = useRefreshTeam();

  return useMutation({ mutationFn: cancelInvitation, onSuccess: refresh });
}

export function useUpdateEmployeeRights() {
  const refresh = useRefreshTeam();

  return useMutation({
    mutationFn: ({ id, rights }: { id: string; rights: IRights }) =>
      updateEmployeeRights(id, toRightsDto(rights)),
    onSuccess: refresh,
  });
}

export function useRevokeEmployee() {
  const refresh = useRefreshTeam();

  return useMutation({ mutationFn: revokeEmployee, onSuccess: refresh });
}
