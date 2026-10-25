import { type ICreditProduct, calculateCredit } from "@entities/credit-product";
import { getProductTitle } from "@entities/credit-product";
import type { ISessionCompany } from "@entities/session";
import { formatMoney, formatMonths } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, Chip } from "@shared/ui";

import { WIZARD_COPY } from "../constants";
import {
  CalculationCard,
  Caption,
  CardTitle,
  Disclaimer,
  KnownCard,
  KnownName,
  KnownText,
  Payment,
  ProductCard,
  ProductNote,
  ProductNotes,
  ProductTitle,
} from "./styles";

interface ICalculationProps {
  amount: number;
  termMonths: number;
  rate: number;
}

export function CalculationSummary(props: ICalculationProps) {
  const { amount, termMonths, rate } = props;
  const { calculation } = WIZARD_COPY;
  const { payment } = calculateCredit(amount, termMonths, rate);

  return (
    <CalculationCard>
      <CardTitle>{calculation.title}</CardTitle>
      <Payment>{formatMoney(payment)}</Payment>
      <Caption>
        {calculation.perMonth} · {rate}% годовых · {formatMonths(termMonths)}
      </Caption>
      <Disclaimer>
        {calculation.disclaimer.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </Disclaimer>
    </CalculationCard>
  );
}

interface IProductSummaryProps {
  product: ICreditProduct;
}

export function ProductSummary(props: IProductSummaryProps) {
  const { product } = props;
  const { productCard } = WIZARD_COPY;

  return (
    <ProductCard>
      <ProductTitle>{getProductTitle(product, "form")}</ProductTitle>
      <ProductNotes>
        <ProductNote>{productCard.notApproval}</ProductNote>
        <ProductNote>
          {product.secured && product.hasAnnuity ? productCard.collateral : productCard.limit}
        </ProductNote>
      </ProductNotes>
    </ProductCard>
  );
}

interface IKnownCompanyProps {
  company?: ISessionCompany;
}

export function KnownCompany(props: IKnownCompanyProps) {
  const { company } = props;
  const { knownCompany } = WIZARD_COPY;

  return (
    <KnownCard>
      <div>
        <Chip tone="success">{knownCompany.badge}</Chip>
      </div>
      <KnownName>{company?.name}</KnownName>
      <KnownText>
        {knownCompany.description.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </KnownText>
      <div>
        <ActionLink variant="link" to={CABINET_PATHS.company} target="_blank" rel="noreferrer">
          {knownCompany.link}
        </ActionLink>
      </div>
    </KnownCard>
  );
}
