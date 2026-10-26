import type { ICreditProduct } from "@entities/credit-product";

import type { ICalculatorSelection, ICalculatorState } from "../model/types";

export function createCalculatorSelection(
  product: ICreditProduct,
  state: ICalculatorState,
): ICalculatorSelection {
  return { ...state, productId: product.id, rate: product.rate };
}
