import { Button } from "@alfalab/core-components-button";
import { Input } from "@alfalab/core-components-input";

import type { ICreditProduct } from "@entities/credit-product";
import { formatCompactMoney, formatMoney } from "@shared/lib";
import { Container, Text } from "@shared/styles";

import { CALCULATOR_LIMITS } from "../constants";
import { type CalculatorAction, useCreditCalculator } from "../model";
import {
  Controls,
  DetailLabel,
  DetailList,
  DetailValue,
  Disclaimer,
  FieldGrid,
  Grid,
  Heading,
  Range,
  RangeLabels,
  Result,
  ResultLabel,
  StaticField,
  StaticLabel,
  StaticValue,
  TermField,
  TermLabel,
  TermSelect,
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
  const { form, calculation, amountError, isStale, selection, setAmount, setTerm, calculate } =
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
          <Text>{formatCompactMoney(product.minAmount)}</Text>
          <Text>{formatCompactMoney(product.maxAmount)}</Text>
        </RangeLabels>
        <FieldGrid>
          <TermField>
            <TermLabel>{product.termLabel}</TermLabel>
            <TermSelect
              value={form.term}
              onChange={(event) => setTerm(Number(event.currentTarget.value))}
            >
              {product.terms.map((term) => (
                <option key={term} value={term}>
                  {term} мес.
                </option>
              ))}
            </TermSelect>
          </TermField>
          <StaticField>
            <StaticLabel>Ставка по продукту</StaticLabel>
            <StaticValue>от {product.rate}% годовых</StaticValue>
          </StaticField>
        </FieldGrid>
        <Button view="secondary" size={BUTTON_SIZE} block onClick={calculate}>
          Рассчитать
        </Button>
      </Controls>
      <Result aria-live="polite">
        <ResultLabel>Примерный платёж в месяц</ResultLabel>
        <Value>{formatMoney(calculation.payment)}</Value>
        <DetailList>
          <DetailLabel>Сумма платежей</DetailLabel>
          <DetailValue>{formatMoney(calculation.total)}</DetailValue>
          <DetailLabel>Переплата</DetailLabel>
          <DetailValue>{formatMoney(calculation.overpayment)}</DetailValue>
        </DetailList>
        <Container>
          {isStale ? (
            <Disclaimer>
              {amountError ?? "Нажмите «Рассчитать», чтобы обновить платёж и перейти к заявке"}
            </Disclaimer>
          ) : (
            action?.(selection)
          )}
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
