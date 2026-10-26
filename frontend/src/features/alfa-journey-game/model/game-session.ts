export interface IStoredGameSession {
  remainingMs: number;
  paused: boolean;
  updatedAt?: number;
}

export function restoreGameSession(
  raw: string | null,
  now: number,
  sessionMs: number,
): IStoredGameSession | undefined {
  if (!raw) {
    return undefined;
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") {
      return undefined;
    }
    const session = value as Partial<IStoredGameSession>;
    if (
      typeof session.remainingMs !== "number" ||
      !Number.isFinite(session.remainingMs) ||
      session.remainingMs < 0 ||
      session.remainingMs > sessionMs ||
      typeof session.paused !== "boolean"
    ) {
      return undefined;
    }
    const elapsed =
      !session.paused && typeof session.updatedAt === "number" && Number.isFinite(session.updatedAt)
        ? Math.max(0, now - session.updatedAt)
        : 0;

    return { remainingMs: Math.max(0, session.remainingMs - elapsed), paused: session.paused };
  } catch {
    return undefined;
  }
}
