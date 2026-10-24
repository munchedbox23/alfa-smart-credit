import type { ReactNode } from "react";

export interface ICalculatorState {
  amount: number;
  term: number;
}

export interface ICalculatorSelection extends ICalculatorState {
  productId: string;
  rate: number;
}

export type CalculatorAction = (selection: ICalculatorSelection) => ReactNode;
