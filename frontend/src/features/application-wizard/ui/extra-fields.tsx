import { COLLATERAL_TYPES, type IApplicationForm } from "@entities/credit-application";
import type { ICreditProduct } from "@entities/credit-product";
import { addDays, formatMonths, toDateInputValue } from "@shared/lib";
import { CheckField, DateInput, FormField, MoneyInput, SelectInput } from "@shared/ui";

import { TRANCHE_TERMS, WIZARD_COPY } from "../constants";
import { type FormErrors, hasExtraField } from "../lib";
import { FieldNote, FieldRow, InlineNote, Note } from "./styles";

type SetField = <Key extends keyof IApplicationForm>(
  field: Key,
  value: IApplicationForm[Key],
) => void;

interface IProps {
  form: IApplicationForm;
  errors: FormErrors;
  product: ICreditProduct;
  setField: SetField;
}

export function ExtraFields(props: IProps) {
  const { form, errors, product, setField } = props;
  const { params } = WIZARD_COPY;
  const hasCollateral = hasExtraField(product, "collateral_available");
  const hasTranche = hasExtraField(product, "tranche_term_months");
  const hasReceipt = hasExtraField(product, "expected_receipt_amount");
  const tomorrow = toDateInputValue(addDays(1));

  if (!hasCollateral && !hasTranche && !hasReceipt) {
    return <Note>{params.noExtraFields}</Note>;
  }

  return (
    <>
      {hasCollateral && (
        <>
          <FieldRow>
            <FormField
              id="wizard-collateral-type"
              label={params.collateralType}
              error={errors.collateralType}
            >
              <SelectInput
                id="wizard-collateral-type"
                value={form.collateralType ?? ""}
                invalid={Boolean(errors.collateralType)}
                options={COLLATERAL_TYPES.map((type) => ({ value: type, label: type }))}
                onChange={(event) => setField("collateralType", event.target.value)}
              />
            </FormField>
            <FormField
              id="wizard-collateral-value"
              label={params.collateralValue}
              error={errors.estimatedCollateralValue}
            >
              <MoneyInput
                id="wizard-collateral-value"
                value={form.estimatedCollateralValue}
                invalid={Boolean(errors.estimatedCollateralValue)}
                onChange={(value) => setField("estimatedCollateralValue", value)}
              />
            </FormField>
          </FieldRow>
          <CheckField
            label={params.collateralAvailable}
            checked={form.collateralAvailable ?? false}
            onChange={(event) => setField("collateralAvailable", event.target.checked)}
          />
        </>
      )}
      {hasTranche && (
        <FieldRow>
          <FormField
            id="wizard-tranche"
            label={params.trancheTerm}
            error={errors.trancheTermMonths}
          >
            <SelectInput
              id="wizard-tranche"
              value={form.trancheTermMonths ?? ""}
              invalid={Boolean(errors.trancheTermMonths)}
              options={TRANCHE_TERMS.map((term) => ({
                value: String(term),
                label: formatMonths(term),
              }))}
              onChange={(event) => setField("trancheTermMonths", Number(event.target.value))}
            />
          </FormField>
          <FieldNote>{params.trancheHint}</FieldNote>
        </FieldRow>
      )}
      {hasReceipt && (
        <>
          <FieldRow>
            <FormField
              id="wizard-receipt-amount"
              label={params.receiptAmount}
              error={errors.expectedReceiptAmount}
            >
              <MoneyInput
                id="wizard-receipt-amount"
                value={form.expectedReceiptAmount}
                invalid={Boolean(errors.expectedReceiptAmount)}
                onChange={(value) => setField("expectedReceiptAmount", value)}
              />
            </FormField>
            <FormField
              id="wizard-receipt-date"
              label={params.receiptDate}
              error={errors.expectedReceiptDate}
            >
              <DateInput
                id="wizard-receipt-date"
                min={tomorrow}
                value={form.expectedReceiptDate}
                invalid={Boolean(errors.expectedReceiptDate)}
                onChange={(value) => setField("expectedReceiptDate", value)}
              />
            </FormField>
          </FieldRow>
          <InlineNote>{params.receiptHint}</InlineNote>
        </>
      )}
    </>
  );
}
