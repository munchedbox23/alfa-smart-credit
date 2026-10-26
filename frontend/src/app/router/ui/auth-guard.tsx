import type { PropsWithChildren } from "react";

import { Navigate, Outlet, useLocation } from "react-router-dom";

import { wasSignedOutByUser } from "@entities/session";
import { PagesEnums } from "@shared/types";
import { PageLoader } from "@shared/ui";

import { ROUTER_PATHS } from "../lib";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export type AuthGuardProps = PropsWithChildren<{
  status: AuthStatus;
  redirectTo?: string;
}>;

export function AuthGuard({
  status,
  redirectTo = ROUTER_PATHS[PagesEnums.MAIN],
  children,
}: AuthGuardProps) {
  const location = useLocation();

  if (status === "loading") {
    return <PageLoader label="Проверяем вход…" />;
  }

  if (status !== "authenticated") {
    return (
      <Navigate
        to={redirectTo}
        replace
        state={
          wasSignedOutByUser()
            ? undefined
            : { from: location.pathname + location.search + location.hash }
        }
      />
    );
  }

  return children ?? <Outlet />;
}
