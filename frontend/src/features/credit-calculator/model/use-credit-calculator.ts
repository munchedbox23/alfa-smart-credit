import { useMemo, useState } from "react";

import { type ICreditProduct, calculateCredit } from "@entities/credit-product";
import { formatMoney } from "@shared/lib";

import { createCalculatorSelection, createCalculatorState } from "../lib";
import type { ICalculatorState } from "./types";

export function useCreditCalculator(product: ICreditProduct) {
  const initialState = createCalculatorState(product);
  const [form, setForm] = useState<ICalculatorState>(initialState);
  const [params, setParams] = useState<ICalculatorState>(initialState);

  const calculation = useMemo(
    () => calculateCredit(params.amount, params.term, product.rate),
    [params, product.rate],
  );

  const amountError =
    form.amount < product.minAmount || form.amount > product.maxAmount
      ? `Введите сумму от ${formatMoney(product.minAmount, 0)} до ${formatMoney(product.maxAmount, 0)}`
      : undefined;

  const setAmount = (amount: number) => setForm((current) => ({ ...current, amount }));
  const setTerm = (term: number) => setForm((current) => ({ ...current, term }));

  const calculate = () => {
    if (amountError || !product.terms.includes(form.term)) {
      return;
    }

    setParams(form);
  };

  const isStale =
    Boolean(amountError) || form.amount !== params.amount || form.term !== params.term;

  return {
    form,
    calculation,
    amountError,
    isStale,
    selection: createCalculatorSelection(product, params),
    setAmount,
    setTerm,
    calculate,
  };
}
