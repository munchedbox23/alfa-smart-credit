import type { ICreditProduct } from "@entities/credit-product";

import { INITIAL_CALCULATOR_VALUES } from "../constants";
import type { ICalculatorState } from "../model/types";

export function createCalculatorState(product: ICreditProduct): ICalculatorState {
  return {
    amount: Math.min(
      Math.max(INITIAL_CALCULATOR_VALUES.amount, product.minAmount),
      product.maxAmount,
    ),
    term: product.terms.includes(INITIAL_CALCULATOR_VALUES.term)
      ? INITIAL_CALCULATOR_VALUES.term
      : product.terms[0],
  };
}
