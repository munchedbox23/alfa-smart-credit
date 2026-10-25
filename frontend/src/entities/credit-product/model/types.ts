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
  personalLimit?: number;
  limitNote?: string;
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

export interface IFinancingTask {
  title: string;
  shortTitle: string;
  summary: string;
}

export interface IRecommendation {
  product: ICreditProduct;
  rank: number;
  badge: string;
  purpose?: string;
  hint?: string;
  reason: string;
  amount: number;
  termMonths: number;
  monthlyPayment?: number;
  /** Вероятность одобрения от ML-сервиса, 0–1. Нет, если подбор сделан правилами. */
  approvalProbability?: number;
  /** Вероятность не ниже порога витрины. */
  eligible?: boolean;
}

export type RecommendationSource = "ml" | "rules";

export interface IPersonalOffers {
  products: ICreditProduct[];
  task?: IFinancingTask;
  recommendations: IRecommendation[];
  source: RecommendationSource;
  approvalThreshold?: number;
}
