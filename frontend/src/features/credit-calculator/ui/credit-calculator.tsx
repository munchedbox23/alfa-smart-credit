import type { ICreditProduct } from "@entities/credit-product";

import type { CalculatorAction } from "../model";
import { AnnuityCalculator } from "./annuity-calculator";
import { ProductConditions } from "./product-conditions";

interface IProps {
  product: ICreditProduct;
  action?: CalculatorAction;
}

export function CreditCalculator(props: IProps) {
  const { product, action } = props;

  return product.hasAnnuity ? (
    <AnnuityCalculator product={product} action={action} />
  ) : (
    <ProductConditions product={product} action={action} />
  );
}
