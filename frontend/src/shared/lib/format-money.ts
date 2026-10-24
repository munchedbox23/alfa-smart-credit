export function formatMoney(value: number, fractionDigits = 2) {
  return `${new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value)} ₽`;
}

export function formatCompactMoney(value: number) {
  const divisor = value >= 1_000_000 ? 1_000_000 : 1_000;
  const suffix = value >= 1_000_000 ? "млн" : "тыс.";
  const formatted = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    value / divisor,
  );

  return `${formatted} ${suffix} ₽`;
}
