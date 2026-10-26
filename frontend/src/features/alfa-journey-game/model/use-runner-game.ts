import { useCallback, useEffect, useRef, useState } from "react";

import { SESSION_MS, STORAGE_PREFIX } from "../constants";
import { type IStoredGameSession, restoreGameSession } from "./game-session";
import { type IEntity, RunnerWorld } from "./runner-world";

export type GameStatus = "running" | "paused" | "finished";

interface IParams {
  applicationId: string;
  onFrame: (world: RunnerWorld) => void;
}

const MS_IN_SECOND = 1000;

function readSession(key: string): IStoredGameSession | undefined {
  try {
    return restoreGameSession(window.localStorage.getItem(key), Date.now(), SESSION_MS);
  } catch {
    return undefined;
  }
}

function writeSession(key: string, session: IStoredGameSession) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ ...session, updatedAt: Date.now() }));
  } catch {
    return;
  }
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useRunnerGame(params: IParams) {
  const { applicationId, onFrame } = params;
  const storageKey = `${STORAGE_PREFIX}${applicationId}`;
  const [initial] = useState(() => {
    const stored = readSession(storageKey);
    const remainingMs = stored?.remainingMs ?? SESSION_MS;
    const status: GameStatus =
      remainingMs <= 0
        ? "finished"
        : !stored || stored.paused || prefersReducedMotion()
          ? "paused"
          : "running";

    return { remainingMs, status };
  });
  const worldRef = useRef<RunnerWorld>(new RunnerWorld());
  const frameRef = useRef(onFrame);
  const remainingRef = useRef(initial.remainingMs);
  const [requestedStatus, setStatus] = useState<GameStatus>(initial.status);
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(initial.remainingMs / MS_IN_SECOND));
  const [entities, setEntities] = useState<readonly IEntity[]>([]);
  const [milestoneIndex, setMilestoneIndex] = useState(0);
  const [isStumbling, setIsStumbling] = useState(false);

  const status = requestedStatus;

  useEffect(() => {
    frameRef.current = onFrame;
  });

  const persist = useCallback(
    (paused: boolean) => writeSession(storageKey, { remainingMs: remainingRef.current, paused }),
    [storageKey],
  );

  useEffect(() => {
    if (status === "running") {
      persist(false);
    }
  }, [persist, status]);

  const pause = useCallback(() => {
    setStatus((current) => (current === "running" ? "paused" : current));
    persist(true);
  }, [persist]);

  const resume = useCallback(() => {
    if (remainingRef.current <= 0) {
      return;
    }
    setStatus("running");
    persist(false);
  }, [persist]);

  const restart = useCallback(() => {
    remainingRef.current = SESSION_MS;
    worldRef.current = new RunnerWorld();
    setSecondsLeft(Math.ceil(SESSION_MS / MS_IN_SECOND));
    setEntities([]);
    setMilestoneIndex(0);
    setStatus("running");
    persist(false);
  }, [persist]);

  const jump = useCallback(() => {
    if (status === "running") {
      worldRef.current.jump();
    }
  }, [status]);

  useEffect(() => {
    const interrupt = () => pause();
    const handleVisibility = () => {
      if (document.hidden) {
        pause();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.matches("input, textarea, select, [contenteditable]");

      if (!isTyping && (event.code === "Space" || event.code === "ArrowUp")) {
        event.preventDefault();
        jump();
      }
    };

    window.addEventListener("blur", interrupt);
    window.addEventListener("pagehide", interrupt);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("blur", interrupt);
      window.removeEventListener("pagehide", interrupt);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [jump, pause]);

  useEffect(() => {
    if (status !== "running") {
      return;
    }

    let frameId = 0;
    let previous: number | undefined;
    let shownSeconds = Math.ceil(remainingRef.current / MS_IN_SECOND);
    let wasStumbling = false;

    const tick = (time: number) => {
      const delta = previous === undefined ? 0 : time - previous;
      previous = time;
      const world = worldRef.current;
      const events = world.update(delta);

      remainingRef.current = Math.max(0, remainingRef.current - Math.min(delta, MS_IN_SECOND));
      frameRef.current(world);

      if (events.structureChanged) {
        setEntities([...world.entities]);
      }
      if (events.milestoneChanged) {
        setMilestoneIndex(world.milestoneIndex);
      }
      const stumbling = world.stumbleMs > 0;

      if (stumbling !== wasStumbling) {
        wasStumbling = stumbling;
        setIsStumbling(stumbling);
      }
      const seconds = Math.ceil(remainingRef.current / MS_IN_SECOND);

      if (seconds !== shownSeconds) {
        shownSeconds = seconds;
        setSecondsLeft(seconds);
        persist(false);
      }
      if (remainingRef.current <= 0) {
        setStatus("finished");
        persist(true);

        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(frameId);
  }, [persist, status]);

  return {
    status,
    secondsLeft,
    entities,
    milestoneIndex,
    isStumbling,
    isReducedMotion: prefersReducedMotion(),
    pause,
    resume,
    restart,
    jump,
  };
}
