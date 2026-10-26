import type { PropsWithChildren } from "react";

import { ErrorBoundary } from "react-error-boundary";

import { ErrorFallback } from "@shared/ui";

interface IProps extends PropsWithChildren {
  homePath: string;
}

export function AppErrorBoundary(props: IProps) {
  const { children, homePath } = props;

  return (
    <ErrorBoundary
      fallbackRender={({ resetErrorBoundary }) => (
        <ErrorFallback
          fullPage
          onRetry={resetErrorBoundary}
          onGoHome={() => window.location.assign(homePath)}
        />
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
