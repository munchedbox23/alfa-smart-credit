import { restoreGameSession } from "./game-session";

const SESSION_MS = 120_000;

describe("game session restoration", () => {
  it("subtracts elapsed time after reload during an active run", () => {
    expect(
      restoreGameSession(
        JSON.stringify({ remainingMs: 90_000, paused: false, updatedAt: 1_000 }),
        11_000,
        SESSION_MS,
      ),
    ).toEqual({ remainingMs: 80_000, paused: false });
  });

  it("does not consume time while paused", () => {
    expect(
      restoreGameSession(
        JSON.stringify({ remainingMs: 90_000, paused: true, updatedAt: 1_000 }),
        61_000,
        SESSION_MS,
      ),
    ).toEqual({ remainingMs: 90_000, paused: true });
  });

  it("finishes expired runs and rejects corrupt storage", () => {
    expect(
      restoreGameSession(
        JSON.stringify({ remainingMs: 30_000, paused: false, updatedAt: 1_000 }),
        61_000,
        SESSION_MS,
      )?.remainingMs,
    ).toBe(0);
    expect(restoreGameSession("{bad", 61_000, SESSION_MS)).toBeUndefined();
    expect(
      restoreGameSession('{"remainingMs":999999,"paused":false}', 61_000, SESSION_MS),
    ).toBeUndefined();
  });
});
