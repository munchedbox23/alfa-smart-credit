import { type ICreditProduct, getProductTitle } from "@entities/credit-product";
import { formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, Chip } from "@shared/ui";

import { FAMILY_BACKGROUNDS, OFFERS_COPY } from "../constants";
import { Amount, Card, CardAction, Name, Reason, Terms } from "./styles";

interface IProps {
  product: ICreditProduct;
  badge: string;
  reason: string;
  amount: number;
  termMonths: number;
}

export function OfferCard(props: IProps) {
  const { product, badge, reason, amount, termMonths } = props;
  return (
    <Card $background={FAMILY_BACKGROUNDS[product.family]}>
      <Chip>{badge}</Chip>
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
