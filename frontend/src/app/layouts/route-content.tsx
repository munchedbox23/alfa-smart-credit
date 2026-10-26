import { Suspense } from "react";

import { Outlet, useNavigation } from "react-router-dom";

import { PageLoader } from "@shared/ui";

export function RouteContent() {
  const navigation = useNavigation();

  if (navigation.state !== "idle") {
    return <PageLoader />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  );
}
