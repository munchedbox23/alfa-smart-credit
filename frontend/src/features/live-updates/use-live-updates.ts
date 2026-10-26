import { useEffect } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { notificationsQueryKey } from "@entities/notification";

const STREAM_PATH = "/v1/events/stream";
const REFRESH_DEBOUNCE_MS = 250;

const APPLICATION_KEYS = [["applications"], ["conversation"], ["staff"]] as const;

export function useLiveUpdates() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (typeof EventSource === "undefined") {
      return;
    }

    let timer: number | undefined;
    const pending = new Set<string>();

    const flush = () => {
      timer = undefined;

      if (pending.has("notification")) {
        void queryClient.invalidateQueries({ queryKey: notificationsQueryKey });
      }
      if (pending.has("application")) {
        APPLICATION_KEYS.forEach(
          (queryKey) => void queryClient.invalidateQueries({ queryKey: [...queryKey] }),
        );
      }
      pending.clear();
    };

    const schedule = (kind: string) => {
      pending.add(kind);
      timer ??= window.setTimeout(flush, REFRESH_DEBOUNCE_MS);
    };

    const source = new EventSource(`${__API_URL__.replace(/\/$/, "")}${STREAM_PATH}`);
    const onApplication = () => schedule("application");
    const onNotification = () => schedule("notification");
    const onReconnect = () => {
      schedule("application");
      schedule("notification");
    };

    source.addEventListener("application", onApplication);
    source.addEventListener("notification", onNotification);
    source.addEventListener("open", onReconnect);

    return () => {
      source.close();
      window.clearTimeout(timer);
    };
  }, [queryClient]);
}
