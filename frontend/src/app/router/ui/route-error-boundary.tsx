import { useNavigate } from "react-router-dom";

import { PagesEnums } from "@shared/types";
import { ErrorFallback } from "@shared/ui";

import { ROUTER_PATHS } from "../lib";

function RouteError({ fullPage = false }: { fullPage?: boolean }) {
  const navigate = useNavigate();

  return (
    <ErrorFallback
      fullPage={fullPage}
      retryLabel="Обновить страницу"
      onRetry={() => window.location.reload()}
      onGoHome={() => void navigate(ROUTER_PATHS[PagesEnums.MAIN])}
    />
  );
}

export function RouteErrorBoundary() {
  return <RouteError />;
}

export function RootRouteErrorBoundary() {
  return <RouteError fullPage />;
}
