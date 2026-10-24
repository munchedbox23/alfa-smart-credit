export const INITIAL_CALCULATOR_VALUES = {
  amount: 1_200_000,
  term: 24,
} as const;

export const CALCULATOR_LIMITS = {
  amountStep: 100_000,
} as const;

export const NON_ANNUITY_EXPLANATIONS = {
  line: "Платёж зависит от фактически использованной суммы, выбранных траншей и графика погашения",
  overdraft: "Проценты начисляются только на использованную часть лимита",
  card: "Платёж зависит от задолженности по карте и условий льготного периода",
} as const;
