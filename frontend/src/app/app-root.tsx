import { RouterProvider, type RouterProviderProps } from "react-router-dom";

import { AppErrorBoundary, AppProviders } from "./providers";

interface IProps {
  router: RouterProviderProps["router"];
}

export function AppRoot({ router }: IProps) {
  return (
    <AppErrorBoundary homePath={router.basename ?? "/"}>
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>
    </AppErrorBoundary>
  );
}
