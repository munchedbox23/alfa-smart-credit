import type { ReactElement, ReactNode } from "react";

import { Typography } from "@alfalab/core-components-typography";

import {
  ProductBusinessCardIllustration,
  ProductGrowthIllustration,
  ProductLineIllustration,
  ProductOverdraftIllustration,
  ProductSecuredIllustration,
} from "@shared/assets";
import { formatCompactMoney } from "@shared/lib";
import { Container } from "@shared/styles";

import { getProductIllustration } from "../lib";
import type { ICreditProduct, ProductIllustration } from "../model";
import { Card, Description, FactLabel, FactValue, Facts, Illustration } from "./styles";

const ILLUSTRATIONS: Record<ProductIllustration, () => ReactElement> = {
  growth: () => <ProductGrowthIllustration />,
  secured: () => <ProductSecuredIllustration />,
  line: () => <ProductLineIllustration />,
  lineSecured: () => <ProductLineIllustration secured />,
  overdraft: () => <ProductOverdraftIllustration />,
  card: () => <ProductBusinessCardIllustration />,
};

interface IProps {
  product: ICreditProduct;
  action?: ReactNode;
}

export function CreditProductCard(props: IProps) {
  const { product, action } = props;
  const maxTerm = Math.max(...product.terms);
  const ProductIllustrationView = ILLUSTRATIONS[getProductIllustration(product)];

  return (
    <Card>
      <Illustration>
        <ProductIllustrationView />
      </Illustration>
      <Typography.Title tag="h3" view="small" font="system" weight="medium">
        {product.name}
      </Typography.Title>
      <Description>{product.description}</Description>
      <Facts>
        <Container>
          <FactLabel>Сумма до</FactLabel>
          <FactValue>{formatCompactMoney(product.maxAmount)}</FactValue>
        </Container>
        <Container>
          <FactLabel>Срок до</FactLabel>
          <FactValue>{maxTerm} мес.</FactValue>
        </Container>
        <Container>
          <FactLabel>Ставка от</FactLabel>
          <FactValue>{product.rate}%</FactValue>
        </Container>
      </Facts>
      {action}
    </Card>
  );
}
