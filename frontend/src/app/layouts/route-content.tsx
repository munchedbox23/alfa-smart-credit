import { Suspense } from "react";

import { Outlet, useNavigation } from "react-router-dom";

import { PageLoader } from "@shared/ui";

export function RouteContent() {
  const navigation = useNavigation();

  return (
    <>
      {navigation.state !== "idle" && <PageLoader />}
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </>
  );
}
