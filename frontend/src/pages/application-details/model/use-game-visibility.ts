import { useCallback, useState } from "react";

const STORAGE_PREFIX = "alfa-journey-hidden:";

function read(key: string) {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function useGameVisibility(applicationId: string) {
  const key = `${STORAGE_PREFIX}${applicationId}`;
  const [isHidden, setIsHidden] = useState(() => read(key));

  const setHidden = useCallback(
    (hidden: boolean) => {
      setIsHidden(hidden);
      try {
        window.localStorage.setItem(key, hidden ? "1" : "0");
      } catch {
        return;
      }
    },
    [key],
  );

  return { isHidden, hide: () => setHidden(true), show: () => setHidden(false) };
}
