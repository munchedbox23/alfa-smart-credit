export { getProductTitle } from "./constants";
export { calculateCredit } from "./lib";
export type { ICreditCalculation } from "./lib";
export {
  PRODUCT_FAMILY_LABELS,
  PRODUCT_FAMILY_ORDER,
  creditProductsQueryKey,
  personalOffersQueryKey,
  useCreditProducts,
  usePersonalOffers,
} from "./model";
export type {
  ICreditProduct,
  IFinancingTask,
  IPersonalOffers,
  IRecommendation,
  ProductFamily,
  ProductRoute,
  RecommendationSource,
} from "./model";
export { CreditProductCard } from "./ui/credit-product-card";
