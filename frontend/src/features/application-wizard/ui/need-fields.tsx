import {
  APPLICATION_PURPOSES,
  APPLICATION_PURPOSE_LABELS,
  type ApplicationPurpose,
  type IApplicationForm,
} from "@entities/credit-application";
import type { ICreditProduct } from "@entities/credit-product";
import { formatMonths, toDateInputValue } from "@shared/lib";
import { CheckField, DateInput, FormField, MoneyInput, SelectInput } from "@shared/ui";

import { WIZARD_COPY } from "../constants";
import type { FormErrors } from "../lib";
import { FieldRow } from "./styles";

type SetField = <Key extends keyof IApplicationForm>(
  field: Key,
  value: IApplicationForm[Key],
) => void;

interface IProps {
  form: IApplicationForm;
  errors: FormErrors;
  product: ICreditProduct;
  simple: boolean;
  taskTitle?: string;
  purposeLabel: string;
  setField: SetField;
}

function purposeOptions(simple: boolean, taskTitle?: string) {
  return APPLICATION_PURPOSES.map((value) => ({
    value,
    label:
      simple && value === "WORKING_CAPITAL" && taskTitle
        ? taskTitle
        : APPLICATION_PURPOSE_LABELS[value],
  }));
}

export function NeedFields(props: IProps) {
  const { form, errors, product, simple, taskTitle, purposeLabel, setField } = props;
  const { simple: simpleCopy } = WIZARD_COPY;
  const today = toDateInputValue(new Date());

  return (
    <>
      <FormField id="wizard-purpose" label={purposeLabel} error={errors.needPurpose}>
        <SelectInput
          id="wizard-purpose"
          value={form.needPurpose ?? ""}
          invalid={Boolean(errors.needPurpose)}
          options={purposeOptions(simple, taskTitle)}
          onChange={(event) => {
            const purpose = event.target.value as ApplicationPurpose;

            setField("needPurpose", purpose);
            if (simple) {
              setField("needText", purpose === "WORKING_CAPITAL" ? taskTitle : undefined);
            }
          }}
        />
      </FormField>
      <FieldRow>
        <FormField id="wizard-amount" label={product.amountLabel} error={errors.requestedAmount}>
          <MoneyInput
            id="wizard-amount"
            value={form.requestedAmount}
            invalid={Boolean(errors.requestedAmount)}
            onChange={(value) => setField("requestedAmount", value)}
          />
        </FormField>
        <FormField id="wizard-term" label={product.termLabel} error={errors.requestedTermMonths}>
          <SelectInput
            id="wizard-term"
            value={form.requestedTermMonths ?? ""}
            invalid={Boolean(errors.requestedTermMonths)}
            options={product.terms.map((term) => ({
              value: String(term),
              label: formatMonths(term),
            }))}
            onChange={(event) => setField("requestedTermMonths", Number(event.target.value))}
          />
        </FormField>
      </FieldRow>
      <FormField
        id="wizard-needed-by"
        label={WIZARD_COPY.fundsNeededBy}
        hint={simple ? WIZARD_COPY.fundsHint : undefined}
        error={errors.fundsNeededBy}
      >
        <DateInput
          id="wizard-needed-by"
          min={today}
          value={form.notUrgent ? undefined : form.fundsNeededBy}
          disabled={form.notUrgent}
          invalid={Boolean(errors.fundsNeededBy)}
          placeholder={WIZARD_COPY.notUrgent}
          onChange={(value) => setField("fundsNeededBy", value)}
        />
      </FormField>
      {simple && (
        <>
          <CheckField
            label={WIZARD_COPY.notUrgent}
            checked={form.notUrgent ?? false}
            onChange={(event) => setField("notUrgent", event.target.checked)}
          />
          <FormField id="wizard-payment" label={simpleCopy.paymentLabel}>
            <MoneyInput
              id="wizard-payment"
              value={form.desiredMonthlyPayment}
              placeholder={simpleCopy.paymentPlaceholder}
              onChange={(value) => setField("desiredMonthlyPayment", value)}
            />
          </FormField>
        </>
      )}
    </>
  );
}
