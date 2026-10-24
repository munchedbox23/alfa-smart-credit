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
