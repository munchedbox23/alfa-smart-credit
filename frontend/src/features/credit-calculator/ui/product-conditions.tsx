import type { ICreditProduct } from "@entities/credit-product";
import { formatCompactMoney } from "@shared/lib";
import { Container } from "@shared/styles";

import { NON_ANNUITY_EXPLANATIONS } from "../constants";
import { createCalculatorSelection, createCalculatorState, formatTermRange } from "../lib";
import type { CalculatorAction } from "../model";
import {
  Condition,
  ConditionTerm,
  ConditionValue,
  Conditions,
  Controls,
  Disclaimer,
  Grid,
  Heading,
  ProductDescription,
  Result,
  ResultDescription,
  ResultLabel,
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
            <ConditionTerm>Доступная сумма</ConditionTerm>
            <ConditionValue>
              {formatCompactMoney(product.minAmount)}–{formatCompactMoney(product.maxAmount)}
            </ConditionValue>
          </Condition>
          <Condition>
            <ConditionTerm>Срок</ConditionTerm>
            <ConditionValue>{formatTermRange(product.terms)}</ConditionValue>
          </Condition>
          <Condition>
            <ConditionTerm>Ставка</ConditionTerm>
            <ConditionValue>от {product.rate}% годовых</ConditionValue>
          </Condition>
          <Condition>
            <ConditionTerm>Тип финансирования</ConditionTerm>
            <ConditionValue>Индивидуальный расчёт</ConditionValue>
          </Condition>
        </Conditions>
      </Controls>
      <Result>
        <ResultLabel>Особенности продукта</ResultLabel>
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
