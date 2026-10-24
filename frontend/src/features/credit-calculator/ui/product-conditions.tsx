import type { ICreditProduct } from "@entities/credit-product";
import { formatCompactMoney } from "@shared/lib";
import { Container } from "@shared/styles";

import { NON_ANNUITY_EXPLANATIONS } from "../constants";
import { createCalculatorSelection, createCalculatorState, formatTermRange } from "../lib";
import type { CalculatorAction } from "../model";
import {
  Condition,
  Conditions,
  Controls,
  Disclaimer,
  Grid,
  Heading,
  ProductDescription,
  Result,
  ResultDescription,
  ResultTitle,
} from "./styles";

interface IProps {
  product: ICreditProduct;
  action?: CalculatorAction;
}

export function ProductConditions(props: IProps) {
  const { product, action } = props;
  const explanation =
    product.family === "credit"
      ? "Условия погашения определяются после рассмотрения заявки"
      : NON_ANNUITY_EXPLANATIONS[product.family];
  const selection = createCalculatorSelection(product, createCalculatorState(product));

  return (
    <Grid>
      <Controls>
        <Heading>{product.name}</Heading>
        <ProductDescription>{product.description}</ProductDescription>
        <Conditions>
          <Condition>
            <dt>Доступная сумма</dt>
            <dd>
              {formatCompactMoney(product.minAmount)}–{formatCompactMoney(product.maxAmount)}
            </dd>
          </Condition>
          <Condition>
            <dt>Срок</dt>
            <dd>{formatTermRange(product.terms)}</dd>
          </Condition>
          <Condition>
            <dt>Ставка</dt>
            <dd>от {product.rate}% годовых</dd>
          </Condition>
          <Condition>
            <dt>Тип финансирования</dt>
            <dd>Индивидуальный расчёт</dd>
          </Condition>
        </Conditions>
      </Controls>
      <Result>
        <span>Особенности продукта</span>
        <ResultTitle>Платёж рассчитывается индивидуально</ResultTitle>
        <ResultDescription>{explanation}</ResultDescription>
        <Container>
          {action?.(selection)}
          <Disclaimer>
            Предварительные условия
            <br />
            Точные параметры банк определит после рассмотрения заявки
          </Disclaimer>
        </Container>
      </Result>
    </Grid>
  );
}
