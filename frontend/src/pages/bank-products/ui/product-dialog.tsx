import { useState } from "react";

import { type IStaffProduct, useUpdateProduct } from "@entities/staff-application";
import { ApiError } from "@shared/api";
import { formatMonths, rublesToKopecks } from "@shared/lib";
import {
  ActionButton,
  CheckField,
  Dialog,
  FormField,
  MoneyInput,
  SelectInput,
  TextAreaInput,
  TextInput,
  WorkPill,
} from "@shared/ui";

import { PRODUCTS_COPY, TERM_CHOICES } from "../constants";
import { Chips, ErrorText, Form, Row, TermsLegend, TermsSet } from "./styles";

interface IProps {
  product: IStaffProduct;
  onClose: () => void;
}

export function ProductDialog(props: IProps) {
  const { product, onClose } = props;
  const { current } = product;
  const copy = PRODUCTS_COPY.dialog;
  const update = useUpdateProduct();
  const [description, setDescription] = useState(current.description);
  const [min, setMin] = useState<number | undefined>(current.minAmount);
  const [max, setMax] = useState<number | undefined>(current.maxAmount);
  const [rate, setRate] = useState(String(current.annualRate));
  const [terms, setTerms] = useState<readonly number[]>(current.terms);
  const [route, setRoute] = useState<string>(current.route);
  const [active, setActive] = useState(current.active);
  const [note, setNote] = useState("");
  const errors =
    update.error instanceof ApiError
      ? Object.fromEntries(update.error.fieldErrors.map((item) => [item.field, item.message]))
      : {};
  const general =
    update.isError && Object.keys(errors).length === 0 && update.error instanceof Error
      ? update.error.message
      : undefined;
  const choices = [...new Set([...TERM_CHOICES, ...current.terms])].sort((a, b) => a - b);

  const toggle = (term: number) =>
    setTerms((list) =>
      list.includes(term) ? list.filter((value) => value !== term) : [...list, term],
    );

  const submit = () =>
    update.mutate(
      {
        id: product.id,
        description,
        minAmountKopecks: rublesToKopecks(min ?? 0),
        maxAmountKopecks: rublesToKopecks(max ?? 0),
        terms: [...terms],
        annualRate: Number(rate.replace(",", ".")),
        route: route as "AUTO_ELIGIBLE" | "MANAGER_ONLY",
        active,
        note: note.trim(),
      },
      { onSuccess: onClose },
    );

  return (
    <Dialog
      open
      size="lg"
      title={copy.title(current.name)}
      description={copy.lead}
      onClose={onClose}
      actions={
        <>
          <ActionButton variant="secondary" onClick={onClose}>
            {copy.cancel}
          </ActionButton>
          <ActionButton loading={update.isPending} onClick={submit}>
            {copy.submit}
          </ActionButton>
        </>
      }
    >
      <Form onSubmit={(event) => event.preventDefault()} noValidate>
        <FormField id="product-description" label={copy.description}>
          <TextAreaInput
            id="product-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>
        <Row>
          <FormField id="product-min" label={copy.min} error={errors.min_amount}>
            <MoneyInput id="product-min" value={min} onChange={setMin} />
          </FormField>
          <FormField id="product-max" label={copy.max} error={errors.max_amount}>
            <MoneyInput
              id="product-max"
              value={max}
              invalid={Boolean(errors.max_amount)}
              onChange={setMax}
            />
          </FormField>
          <FormField id="product-rate" label={copy.rate} error={errors.annual_rate}>
            <TextInput
              id="product-rate"
              inputMode="decimal"
              value={rate}
              invalid={Boolean(errors.annual_rate)}
              onChange={(event) => setRate(event.target.value)}
            />
          </FormField>
          <FormField id="product-route" label={copy.route} error={errors.route}>
            <SelectInput
              id="product-route"
              value={route}
              options={[
                { value: "AUTO_ELIGIBLE", label: PRODUCTS_COPY.auto },
                { value: "MANAGER_ONLY", label: PRODUCTS_COPY.manual },
              ]}
              onChange={(event) => setRoute(event.target.value)}
            />
          </FormField>
        </Row>
        <TermsSet>
          <TermsLegend>{copy.terms}</TermsLegend>
          <Chips>
            {choices.map((term) => (
              <li key={term}>
                <WorkPill
                  type="button"
                  $active={terms.includes(term)}
                  aria-pressed={terms.includes(term)}
                  onClick={() => toggle(term)}
                >
                  {formatMonths(term)}
                </WorkPill>
              </li>
            ))}
          </Chips>
          {errors.allowed_terms_months && (
            <ErrorText role="alert">{errors.allowed_terms_months}</ErrorText>
          )}
        </TermsSet>
        <CheckField
          label={copy.active}
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
        />
        <FormField id="product-note" label={copy.note} hint={copy.noteHint} error={errors.note}>
          <TextAreaInput
            id="product-note"
            invalid={Boolean(errors.note)}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </FormField>
        {general && <ErrorText role="alert">{general}</ErrorText>}
      </Form>
    </Dialog>
  );
}
