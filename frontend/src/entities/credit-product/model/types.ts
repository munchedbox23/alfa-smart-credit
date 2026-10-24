export type ProductFamily = "credit" | "line" | "overdraft" | "card";

export type ProductRoute = "AUTO_ELIGIBLE" | "MANAGER_ONLY";

export interface ICreditProduct {
  id: string;
  family: ProductFamily;
  name: string;
  description: string;
  secured: boolean;
  revolving?: boolean;
  minAmount: number;
  maxAmount: number;
  terms: readonly number[];
  rate: number;
  route: ProductRoute;
  extraFields: readonly string[];
  hasAnnuity: boolean;
  amountLabel: string;
  termLabel: string;
  demo: boolean;
}

export type ProductIllustration =
  "growth" | "secured" | "line" | "lineSecured" | "overdraft" | "card";
