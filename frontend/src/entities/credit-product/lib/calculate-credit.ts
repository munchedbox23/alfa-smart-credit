export interface ICreditCalculation {
  payment: number;
  total: number;
  overpayment: number;
}

function roundToKopecks(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateCredit(
  amount: number,
  term: number,
  annualRate: number,
): ICreditCalculation {
  if (amount <= 0 || term <= 0 || annualRate < 0) {
    return { payment: 0, total: 0, overpayment: 0 };
  }

  const monthlyRate = annualRate / 100 / 12;
  const payment = roundToKopecks(
    monthlyRate === 0 ? amount / term : amount * (monthlyRate / (1 - (1 + monthlyRate) ** -term)),
  );
  const total = roundToKopecks(payment * term);

  return {
    payment,
    total,
    overpayment: roundToKopecks(total - amount),
  };
}
