type PluralForms = readonly [one: string, few: string, many: string];

const TEEN_MIN = 11;
const TEEN_MAX = 14;
const HUNDRED = 100;
const TEN = 10;

export function pluralize(count: number, forms: PluralForms) {
  const absolute = Math.abs(count);
  const lastTwo = absolute % HUNDRED;
  const last = absolute % TEN;

  if (lastTwo >= TEEN_MIN && lastTwo <= TEEN_MAX) {
    return forms[2];
  }
  if (last === 1) {
    return forms[0];
  }
  if (last >= 2 && last <= 4) {
    return forms[1];
  }

  return forms[2];
}
