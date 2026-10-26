import { type IRecommendation, getProductTitle } from "@entities/credit-product";
import { formatMoney, formatMonths, formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, Chip } from "@shared/ui";

import { OVERVIEW_COPY } from "../constants";
import {
  FeaturedAction,
  FeaturedAmount,
  FeaturedBox,
  FeaturedMain,
  FeaturedNote,
  FeaturedPayment,
  FeaturedSide,
  FeaturedTerms,
  FeaturedTitle,
} from "./styles";

interface IProps {
  recommendation: IRecommendation;
  taskTitle?: string;
}

export function FeaturedCard(props: IProps) {
  const { recommendation, taskTitle } = props;
  const { product, amount, termMonths, monthlyPayment, purpose } = recommendation;

  return (
    <FeaturedBox>
      <FeaturedMain>
        {purpose && <Chip>{purpose}</Chip>}
        <FeaturedTitle>{getProductTitle(product, "form")}</FeaturedTitle>
        <FeaturedAmount>{formatRubles(amount)}</FeaturedAmount>
        {taskTitle && <FeaturedNote>Ориентир под задачу «{taskTitle}».</FeaturedNote>}
      </FeaturedMain>
      <FeaturedSide>
        <FeaturedTerms>
          {formatMonths(termMonths)} · {product.rate}% годовых
        </FeaturedTerms>
        {monthlyPayment !== undefined && (
          <FeaturedPayment>Предварительно {formatMoney(monthlyPayment)} / мес.</FeaturedPayment>
        )}
        <FeaturedAction>
          <ActionLink
            to={CABINET_PATHS.newApplication({ productId: product.id, amount, term: termMonths })}
            block
          >
            {OVERVIEW_COPY.personalization.featuredAction}
          </ActionLink>
        </FeaturedAction>
      </FeaturedSide>
    </FeaturedBox>
  );
}
