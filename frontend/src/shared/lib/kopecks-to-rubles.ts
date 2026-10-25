const KOPECKS_IN_RUBLE = 100;

export function kopecksToRubles(value: string) {
  const kopecks = Number(value);

  if (!Number.isSafeInteger(kopecks) || kopecks < 0) {
    throw new Error("Backend вернул некорректную денежную сумму");
  }

  return kopecks / KOPECKS_IN_RUBLE;
}

export function rublesToKopecks(value: number) {
  return String(Math.round(value * KOPECKS_IN_RUBLE));
}
