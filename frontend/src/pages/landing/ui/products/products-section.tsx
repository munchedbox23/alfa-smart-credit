import { Button } from "@alfalab/core-components-button";

import {
  CreditProductCard,
  type ICreditProduct,
  type ProductFamily,
} from "@entities/credit-product";
import { LandingIcon } from "@shared/assets";
import { BUTTON_SIZE, LANDING_SECTION_IDS } from "@shared/constants";
import { Text } from "@shared/styles";

import type { IProductFamilyFilter } from "../../model";
import {
  Caption,
  CatalogState,
  FilterButton,
  Filters,
  Section,
  SectionHeader,
  SectionSubtitle,
  SectionTitle,
} from "../styles";
import { ProductGrid } from "./styles";

interface IProps {
  products: ICreditProduct[];
  productFamilies: IProductFamilyFilter[];
  activeFamily: ProductFamily;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onFamilyChange: (family: ProductFamily) => void;
  onProductSelect: (product: ICreditProduct) => void;
}

export function ProductsSection(props: IProps) {
  const {
    products,
    productFamilies,
    activeFamily,
    isPending,
    isError,
    onRetry,
    onFamilyChange,
    onProductSelect,
  } = props;

  return (
    <Section id={LANDING_SECTION_IDS.products}>
      <SectionHeader>
        <SectionTitle tag="h2" view="large" font="system" weight="medium">
          Финансирование под вашу задачу
        </SectionTitle>
        <SectionSubtitle>
          Сравните продукты для разовой покупки, регулярных закупок и кассового разрыва
        </SectionSubtitle>
      </SectionHeader>
      {isPending ? (
        <CatalogState role="status">Загружаем кредитные продукты…</CatalogState>
      ) : isError ? (
        <CatalogState role="alert">
          <Text>Не удалось загрузить кредитные продукты</Text>
          <Button view="secondary" size={BUTTON_SIZE.small} onClick={onRetry}>
            Попробовать снова
          </Button>
        </CatalogState>
      ) : (
        <>
          <Filters aria-label="Семейства кредитных продуктов">
            {productFamilies.map((family) => (
              <FilterButton
                key={family.id}
                type="button"
                $active={activeFamily === family.id}
                aria-pressed={activeFamily === family.id}
                onClick={() => onFamilyChange(family.id)}
              >
                {family.label}
                {family.count > 1 ? ` · ${family.count}` : ""}
              </FilterButton>
            ))}
          </Filters>
          <ProductGrid>
            {products.map((product) => (
              <CreditProductCard
                key={product.id}
                product={product}
                action={
                  <Button
                    view="secondary"
                    size={BUTTON_SIZE.medium}
                    block
                    rightAddons={<LandingIcon name="arrow" />}
                    onClick={() => onProductSelect(product)}
                  >
                    {product.hasAnnuity ? "Рассчитать кредит" : "Выбрать продукт"}
                  </Button>
                }
              />
            ))}
          </ProductGrid>
          <Caption>
            Предварительные условия. Итоговые параметры определяются после рассмотрения заявки
          </Caption>
        </>
      )}
    </Section>
  );
}
