import { useState } from "react";

import {
  PRODUCT_FAMILY_LABELS,
  PRODUCT_FAMILY_ORDER,
  type ProductFamily,
  useCreditProducts,
} from "@entities/credit-product";

import { FEATURED_PRODUCT_ID, INITIAL_PRODUCT_FAMILY } from "./constants";
import type { IProductFamilyFilter } from "./types";

export function useLandingCatalog() {
  const { data: creditProducts = [], isPending, isError, refetch } = useCreditProducts();
  const [activeFamily, setActiveFamily] = useState<ProductFamily>(INITIAL_PRODUCT_FAMILY);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const products = creditProducts.filter((product) => product.family === activeFamily);
  const productFamilies: IProductFamilyFilter[] = PRODUCT_FAMILY_ORDER.map((family) => ({
    id: family,
    label: PRODUCT_FAMILY_LABELS[family],
    count: creditProducts.filter((product) => product.family === family).length,
  })).filter((family) => family.count > 0);
  const selectedProduct =
    creditProducts.find((product) => product.id === selectedProductId) ??
    creditProducts.find((product) => product.hasAnnuity) ??
    creditProducts[0];
  const featuredProduct =
    creditProducts.find((product) => product.id === FEATURED_PRODUCT_ID) ?? selectedProduct;

  return {
    creditProducts,
    products,
    productFamilies,
    activeFamily,
    selectedProduct,
    featuredProduct,
    isPending,
    isError,
    refetch,
    setActiveFamily,
    selectProduct: setSelectedProductId,
  };
}
