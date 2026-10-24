export function kopecksToRubles(value: string) {
  const kopecks = Number(value);

  if (!Number.isSafeInteger(kopecks) || kopecks < 0) {
    throw new Error("Backend вернул некорректную денежную сумму");
  }

  return kopecks / 100;
}
