import { type IRecommendation, getProductTitle } from "@entities/credit-product";
import { formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink } from "@shared/ui";

import { OVERVIEW_COPY } from "../constants";
import {
  SecondaryAmount,
  SecondaryBox,
  SecondaryHint,
  SecondaryLink,
  SecondaryName,
  SecondaryTerms,
} from "./styles";

interface IProps {
  recommendation: IRecommendation;
}

export function SecondaryCard(props: IProps) {
  const { recommendation } = props;
  const { product, amount, termMonths, hint } = recommendation;

  return (
    <SecondaryBox>
      <SecondaryName>{getProductTitle(product, "showcase")}</SecondaryName>
      <SecondaryAmount>{formatRubles(amount)}</SecondaryAmount>
      <SecondaryTerms>
        Договор {termMonths} мес. · {product.rate}% годовых
      </SecondaryTerms>
      {hint && <SecondaryHint>{hint}</SecondaryHint>}
      <SecondaryLink>
        <ActionLink
          variant="link"
          to={CABINET_PATHS.newApplication({ productId: product.id, amount, term: termMonths })}
        >
          {OVERVIEW_COPY.personalization.secondaryAction}
        </ActionLink>
      </SecondaryLink>
    </SecondaryBox>
  );
}
