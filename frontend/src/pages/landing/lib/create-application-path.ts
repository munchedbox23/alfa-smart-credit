import type { ICalculatorSelection } from "@features/credit-calculator";

export function createApplicationPath(
  cabinetPath: string,
  selection: ICalculatorSelection,
): string {
  const searchParams = new URLSearchParams({
    product: selection.productId,
    amount: String(selection.amount),
    term: String(selection.term),
  });

  return `${cabinetPath}?${searchParams.toString()}`;
}
