import { Button } from "@alfalab/core-components-button";
import { Link } from "react-router-dom";

import type { ICreditProduct } from "@entities/credit-product";
import { CreditCalculator } from "@features/credit-calculator";
import { LandingIcon } from "@shared/assets";
import { BUTTON_SIZE, LANDING_SECTION_IDS } from "@shared/constants";

import { createApplicationPath } from "../../lib";
import {
  CatalogState,
  FilterButton,
  Filters,
  Section,
  SectionHeader,
  SectionSubtitle,
  SectionTitle,
} from "../styles";

interface IProps {
  cabinetPath: string;
  products: ICreditProduct[];
  selectedProduct?: ICreditProduct;
  isError: boolean;
  onProductChange: (productId: string) => void;
}

export function CalculatorSection(props: IProps) {
  const { cabinetPath, products, selectedProduct, isError, onProductChange } = props;

  return (
    <Section id={LANDING_SECTION_IDS.calculator}>
      <SectionHeader>
        <SectionTitle tag="h2" view="large" font="system" weight="medium">
          Планы в цифрах
        </SectionTitle>
        <SectionSubtitle>
          {selectedProduct?.hasAnnuity
            ? "Предварительный расчёт по условиям выбранного продукта"
            : "Основные условия выбранного продукта"}
        </SectionSubtitle>
      </SectionHeader>
      {selectedProduct ? (
        <>
          <Filters aria-label="Выбор продукта для расчёта">
            {products.map((product) => (
              <FilterButton
                key={product.id}
                type="button"
                $active={selectedProduct.id === product.id}
                aria-pressed={selectedProduct.id === product.id}
                onClick={() => onProductChange(product.id)}
              >
                {product.name}
              </FilterButton>
            ))}
          </Filters>
          <CreditCalculator
            key={selectedProduct.id}
            product={selectedProduct}
            action={(selection) => (
              <Button
                Component={Link}
                href={createApplicationPath(cabinetPath, selection)}
                view="accent"
                size={BUTTON_SIZE.medium}
                block
                rightAddons={<LandingIcon name="arrow" />}
              >
                Перейти к заявке
              </Button>
            )}
          />
        </>
      ) : (
        <CatalogState role={isError ? "alert" : "status"}>
          {isError
            ? "Калькулятор станет доступен после загрузки продуктов"
            : "Подготавливаем калькулятор…"}
        </CatalogState>
      )}
    </Section>
  );
}
