export function formatMoney(value: number, fractionDigits = 2) {
  return `${new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value)} ₽`;
}

export function formatRubles(value: number) {
  return formatMoney(value, 0);
}

const MILLION = 1_000_000;
const THOUSAND = 1_000;

export function formatCompactMoney(value: number, maxFractionDigits = 0) {
  const isMillions = value >= MILLION;
  const divisor = isMillions ? MILLION : THOUSAND;
  const suffix = isMillions ? "млн" : "тыс.";
  const formatted = new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: maxFractionDigits,
  }).format(value / divisor);

  return `${formatted} ${suffix} ₽`;
}
