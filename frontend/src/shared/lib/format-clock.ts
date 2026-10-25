const SECONDS_IN_MINUTE = 60;

export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / SECONDS_IN_MINUTE);

  return `${String(minutes).padStart(2, "0")}:${String(seconds % SECONDS_IN_MINUTE).padStart(2, "0")}`;
}
