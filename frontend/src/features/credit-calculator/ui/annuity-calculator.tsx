import { Button } from "@alfalab/core-components-button";
import { Input } from "@alfalab/core-components-input";

import type { ICreditProduct } from "@entities/credit-product";
import { formatCompactMoney, formatMoney } from "@shared/lib";
import { Container } from "@shared/styles";

import { CALCULATOR_LIMITS } from "../constants";
import { type CalculatorAction, useCreditCalculator } from "../model";
import {
  Controls,
  DetailList,
  Disclaimer,
  FieldGrid,
  Grid,
  Heading,
  Range,
  RangeLabels,
  Result,
  StaticField,
  TermField,
  Value,
} from "./styles";

const INPUT_SIZE = 56;
const BUTTON_SIZE = 48;

interface IProps {
  product: ICreditProduct;
  action?: CalculatorAction;
}

export function AnnuityCalculator(props: IProps) {
  const { product, action } = props;
  const { form, calculation, amountError, selection, setAmount, setTerm, calculate } =
    useCreditCalculator(product);

  return (
    <Grid>
      <Controls>
        <Heading>{product.name}</Heading>
        <Input
          block
          size={INPUT_SIZE}
          label={product.amountLabel}
          labelView="outer"
          value={new Intl.NumberFormat("ru-RU").format(form.amount)}
          inputMode="numeric"
          rightAddons="₽"
          error={amountError}
          onChange={(_, payload) => setAmount(Number(payload.value.replace(/\D/g, "")))}
        />
        <Range
          type="range"
          min={product.minAmount}
          max={product.maxAmount}
          step={CALCULATOR_LIMITS.amountStep}
          value={form.amount}
          aria-label="Изменить сумму кредита"
          onChange={(event) => setAmount(Number(event.currentTarget.value))}
        />
        <RangeLabels>
          <span>{formatCompactMoney(product.minAmount)}</span>
          <span>{formatCompactMoney(product.maxAmount)}</span>
        </RangeLabels>
        <FieldGrid>
          <TermField>
            <span>{product.termLabel}</span>
            <select
              value={form.term}
              onChange={(event) => setTerm(Number(event.currentTarget.value))}
            >
              {product.terms.map((term) => (
                <option key={term} value={term}>
                  {term} мес.
                </option>
              ))}
            </select>
          </TermField>
          <StaticField>
            <span>Ставка по продукту</span>
            <strong>от {product.rate}% годовых</strong>
          </StaticField>
        </FieldGrid>
        <Button view="secondary" size={BUTTON_SIZE} block onClick={calculate}>
          Рассчитать
        </Button>
      </Controls>
      <Result aria-live="polite">
        <span>Примерный платёж в месяц</span>
        <Value>{formatMoney(calculation.payment)}</Value>
        <DetailList>
          <span>Сумма платежей</span>
          <strong>{formatMoney(calculation.total)}</strong>
          <span>Переплата</span>
          <strong>{formatMoney(calculation.overpayment)}</strong>
        </DetailList>
        <Container>
          {action?.(selection)}
          <Disclaimer>
            Предварительный расчёт без комиссий и страхования
            <br />
            Точные условия банк определит после рассмотрения заявки
          </Disclaimer>
        </Container>
      </Result>
    </Grid>
  );
}
