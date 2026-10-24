import { Navigate, Outlet } from "react-router-dom";

import { PagesEnums } from "@shared/types";

import { ROUTER_PATHS } from "../lib";
import { AuthGuard, type AuthGuardProps } from "./auth-guard";

export type ProtectedRouteProps = AuthGuardProps & {
  role: string | null;
  allowedRoles: readonly string[];
};

export function ProtectedRoute({
  status,
  role,
  allowedRoles,
  redirectTo = ROUTER_PATHS[PagesEnums.MAIN],
  children,
}: ProtectedRouteProps) {
  const isAllowed = role !== null && allowedRoles.includes(role);

  return (
    <AuthGuard status={status} redirectTo={redirectTo}>
      {isAllowed ? (children ?? <Outlet />) : <Navigate to={redirectTo} replace />}
    </AuthGuard>
  );
}
