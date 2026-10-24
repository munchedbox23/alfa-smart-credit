import type { ProductFamily } from "@entities/credit-product";

export interface IProcessStep {
  title: string;
  description: string;
}

export interface IProductFamilyFilter {
  id: ProductFamily;
  label: string;
  count: number;
}
