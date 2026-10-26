import { useState } from "react";

import { type IQueuePage, type IQueueParams, useQueuePage } from "@entities/staff-application";

function signature(page: IQueuePage) {
  return page.items
    .map(
      (item) =>
        `${item.id}:${item.status}:${item.statusChangedAt}:${item.assignedManagerId ?? ""}:${item.unreadChat}`,
    )
    .join("|");
}

export function useDeferredQueue(params: IQueueParams) {
  const query = useQueuePage(params);
  const key = JSON.stringify(params);
  const [shown, setShown] = useState<{ key: string; page: IQueuePage } | null>(null);
  const fresh = query.isPlaceholderData ? undefined : query.data;

  if (fresh && (!shown || shown.key !== key)) {
    setShown({ key, page: fresh });
  }

  const current = shown?.key === key ? shown.page : undefined;
  const hasUpdates = Boolean(fresh && current && signature(fresh) !== signature(current));

  return {
    page: current ?? query.data,
    counts: query.data?.counts,
    mineCount: query.data?.mineCount ?? 0,
    reviewOverdue: query.data?.reviewOverdue ?? 0,
    hasUpdates,
    showUpdates: () => {
      if (fresh) {
        setShown({ key, page: fresh });
      }
    },
    isPending: query.isPending,
    isError: query.isError,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
