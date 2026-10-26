import { type ICreditProduct, getProductTitle } from "@entities/credit-product";
import { formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, Chip } from "@shared/ui";

import { FAMILY_BACKGROUNDS, OFFERS_COPY } from "../constants";
import { Amount, Card, CardAction, Chips, Name, Reason, Terms } from "./styles";

const HIGH_CHANCE = 0.7;

interface IProps {
  product: ICreditProduct;
  badge: string;
  reason: string;
  amount: number;
  termMonths: number;
  approvalProbability?: number;
  eligible?: boolean;
}

function describeChance(probability: number) {
  return probability >= HIGH_CHANCE ? OFFERS_COPY.chanceHigh : OFFERS_COPY.chanceFair;
}

export function OfferCard(props: IProps) {
  const { product, badge, reason, amount, termMonths, approvalProbability, eligible } = props;
  const showApproval = approvalProbability !== undefined;

  return (
    <Card $background={FAMILY_BACKGROUNDS[product.family]}>
      <Chips>
        <Chip>{badge}</Chip>
        {showApproval && (
          <Chip tone={eligible === false ? "warning" : "success"}>
            {eligible === false ? OFFERS_COPY.manualReview : describeChance(approvalProbability)}
          </Chip>
        )}
      </Chips>
      <Name>{getProductTitle(product, "showcase")}</Name>
      <Amount>{formatRubles(amount)}</Amount>
      <Terms>
        {termMonths} мес. · {product.rate}% годовых
      </Terms>
      <Reason>{reason}</Reason>
      <CardAction>
        <ActionLink
          block
          to={CABINET_PATHS.newApplication({ productId: product.id, amount, term: termMonths })}
        >
          {OFFERS_COPY.action}
        </ActionLink>
      </CardAction>
    </Card>
  );
}
