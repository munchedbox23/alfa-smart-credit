import type { ICreditProduct } from "@entities/credit-product";
import { LANDING_SECTION_IDS } from "@shared/constants";
import { useScrollToRequestedSection } from "@shared/hooks";
import { scrollToSection } from "@shared/lib";
import { Faq } from "@widgets/faq";

import { FAQ_ITEMS, useLandingCatalog } from "../model";
import { BenefitsSection } from "./benefits/benefits-section";
import { CalculatorSection } from "./calculator/calculator-section";
import { HeroSection } from "./hero/hero-section";
import { HighlightsSection } from "./highlights/highlights-section";
import { ProcessSection } from "./process/process-section";
import { ProductsSection } from "./products/products-section";
import { LandingContainer, Section, SectionHeader, SectionTitle } from "./styles";

interface IProps {
  cabinetPath: string;
}

export function LandingPage(props: IProps) {
  const { cabinetPath } = props;
  const catalog = useLandingCatalog();
  useScrollToRequestedSection();

  const handleProductSelection = (product: ICreditProduct) => {
    catalog.selectProduct(product.id);
    scrollToSection(LANDING_SECTION_IDS.calculator);
  };

  return (
    <LandingContainer>
      <HeroSection featuredProduct={catalog.featuredProduct} />
      <BenefitsSection />
      <ProductsSection
        products={catalog.products}
        productFamilies={catalog.productFamilies}
        activeFamily={catalog.activeFamily}
        isPending={catalog.isPending}
        isError={catalog.isError}
        onRetry={() => void catalog.refetch()}
        onFamilyChange={catalog.setActiveFamily}
        onProductSelect={handleProductSelection}
      />
      <CalculatorSection
        cabinetPath={cabinetPath}
        products={catalog.creditProducts}
        selectedProduct={catalog.selectedProduct}
        isError={catalog.isError}
        onProductChange={catalog.selectProduct}
      />
      <HighlightsSection cabinetPath={cabinetPath} />
      <ProcessSection />
      <Section id={LANDING_SECTION_IDS.faq}>
        <SectionHeader>
          <SectionTitle tag="h2" view="large" font="system" weight="medium">
            Частые вопросы
          </SectionTitle>
        </SectionHeader>
        <Faq items={FAQ_ITEMS} />
      </Section>
    </LandingContainer>
  );
}
