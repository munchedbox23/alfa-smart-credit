import { useEffect, useState } from "react";

const TICK_MS = 1000;
const MS_IN_SECOND = 1000;

export function useElapsedSeconds(since?: string) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);

    return () => window.clearInterval(timer);
  }, []);

  if (!since) {
    return 0;
  }

  return Math.max(0, Math.floor((now - new Date(since).getTime()) / MS_IN_SECOND));
}
