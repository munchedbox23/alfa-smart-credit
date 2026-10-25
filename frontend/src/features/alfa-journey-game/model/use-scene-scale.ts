import { type RefObject, useEffect, useState } from "react";

import { SCENE } from "../constants";

export function useSceneScale(containerRef: RefObject<HTMLElement | null>) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = containerRef.current;

    if (!element) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / SCENE.width));
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [containerRef]);

  return scale;
}
