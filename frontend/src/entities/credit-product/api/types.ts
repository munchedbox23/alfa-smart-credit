export type ApiProductRoute = "AUTO_ELIGIBLE" | "MANAGER_ONLY";

export type ApiProductFamily = "CREDIT" | "CREDIT_LINE" | "OVERDRAFT" | "BUSINESS_CARD";

export interface ICreditProductDto {
  product_id: string;
  family: ApiProductFamily;
  name: string;
  description: string;
  secured: boolean;
  revolving?: boolean;
  min_amount: string;
  max_amount: string;
  personal_limit?: string;
  limit_note?: string;
  allowed_terms_months: number[];
  annual_rate: number;
  route: ApiProductRoute;
  extra_fields: string[];
  has_annuity: boolean;
  amount_label: string;
  term_label: string;
  demo: boolean;
}

export interface ICreditProductsResponseDto {
  items: ICreditProductDto[];
}

export interface IFinancingTaskDto {
  title: string;
  short_title: string;
  summary: string;
}

export interface IRecommendationDto {
  product_id: string;
  rank: number;
  badge: string;
  purpose?: string;
  hint?: string;
  reason: string;
  suggested_amount: string;
  suggested_term_months: number;
  approval_probability?: number;
  eligible?: boolean;
}

export type ApiRecommendationSource = "ML" | "RULES";

export interface IPersonalOffersResponseDto {
  items: ICreditProductDto[];
  task?: IFinancingTaskDto;
  recommendations: IRecommendationDto[];
  source?: ApiRecommendationSource;
  model_id?: string;
  approval_threshold?: number;
}
