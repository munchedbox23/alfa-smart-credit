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
import { Card, Description, Facts, Illustration } from "./styles";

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
          <small>Сумма до</small>
          <strong>{formatCompactMoney(product.maxAmount)}</strong>
        </Container>
        <Container>
          <small>Срок до</small>
          <strong>{maxTerm} мес.</strong>
        </Container>
        <Container>
          <small>Ставка от</small>
          <strong>{product.rate}%</strong>
        </Container>
      </Facts>
      {action}
    </Card>
  );
}
