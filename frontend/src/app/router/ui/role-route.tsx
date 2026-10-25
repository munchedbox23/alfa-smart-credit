import type { PropsWithChildren } from "react";

import { useSession } from "@entities/session";
import type { UserRole } from "@shared/types";

import { ProtectedRoute } from "./protected-route";

interface IProps extends PropsWithChildren {
  allowedRoles: readonly UserRole[];
  redirectTo: string;
}

export function RoleRoute(props: IProps) {
  const { allowedRoles, redirectTo, children } = props;
  const { user, status } = useSession();

  return (
    <ProtectedRoute
      status={status}
      role={user?.role ?? null}
      allowedRoles={allowedRoles}
      redirectTo={redirectTo}
    >
      {children}
    </ProtectedRoute>
  );
}
