const KOPECKS = 100;
const MONTHS_IN_YEAR = 12;
const PERCENT = 100;

export interface IScheduleRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

function round(value: number) {
  return Math.round((value + Number.EPSILON) * KOPECKS) / KOPECKS;
}

export function buildSchedule(
  amount: number,
  termMonths: number,
  annualRate: number,
): IScheduleRow[] {
  if (amount <= 0 || termMonths <= 0 || annualRate < 0) {
    return [];
  }

  const rate = annualRate / PERCENT / MONTHS_IN_YEAR;
  const payment = round(
    rate === 0 ? amount / termMonths : amount * (rate / (1 - (1 + rate) ** -termMonths)),
  );
  const rows: IScheduleRow[] = [];
  let balance = amount;

  for (let month = 1; month <= termMonths; month += 1) {
    const interest = round(balance * rate);
    const isLast = month === termMonths;
    const principal = isLast ? round(balance) : round(payment - interest);

    balance = isLast ? 0 : round(balance - principal);
    rows.push({ month, payment: round(principal + interest), principal, interest, balance });
  }

  return rows;
}
