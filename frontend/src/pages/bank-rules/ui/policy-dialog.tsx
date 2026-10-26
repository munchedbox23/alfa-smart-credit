import { useState } from "react";

import { type IPolicy, useCreatePolicy } from "@entities/staff-application";
import { ApiError } from "@shared/api";
import { formatRubles, rublesToKopecks } from "@shared/lib";
import { ActionButton, Dialog, FormField, MoneyInput, TextAreaInput, TextInput } from "@shared/ui";

import { RULES_COPY } from "../constants";
import { Diff, ErrorText, Form, Row } from "./styles";

interface IProps {
  current: IPolicy;
  onClose: () => void;
}

export function PolicyDialog(props: IProps) {
  const { current, onClose } = props;
  const copy = RULES_COPY.dialog;
  const create = useCreatePolicy();
  const [autoMax, setAutoMax] = useState<number | undefined>(current.autoMaxAmount);
  const [coverage, setCoverage] = useState(String(current.minCoverageRatio));
  const [tranche, setTranche] = useState(String(current.maxTrancheTermMonths));
  const [receipt, setReceipt] = useState(String(current.maxReceiptDays));
  const [note, setNote] = useState("");
  const coverageValue = Number(coverage.replace(",", "."));
  const fieldErrors =
    create.error instanceof ApiError
      ? Object.fromEntries(create.error.fieldErrors.map((item) => [item.field, item.message]))
      : {};
  const generalError =
    create.isError && Object.keys(fieldErrors).length === 0
      ? create.error instanceof Error
        ? create.error.message
        : "Не удалось сохранить"
      : undefined;
  const changes = [
    autoMax !== current.autoMaxAmount &&
      `${RULES_COPY.params.autoMax.title}: ${formatRubles(current.autoMaxAmount)} → ${formatRubles(autoMax ?? 0)}`,
    coverageValue !== current.minCoverageRatio &&
      `${RULES_COPY.params.coverage.title}: ${current.minCoverageRatio} → ${coverage}`,
    Number(tranche) !== current.maxTrancheTermMonths &&
      `${RULES_COPY.params.tranche.title}: ${current.maxTrancheTermMonths} → ${tranche}`,
    Number(receipt) !== current.maxReceiptDays &&
      `${RULES_COPY.params.receipt.title}: ${current.maxReceiptDays} → ${receipt}`,
  ].filter(Boolean) as string[];

  const submit = () =>
    create.mutate(
      {
        autoMaxAmountKopecks: rublesToKopecks(autoMax ?? 0),
        minCoverageRatio: coverageValue,
        maxTrancheTermMonths: Number(tranche),
        maxReceiptDays: Number(receipt),
        note: note.trim(),
      },
      { onSuccess: onClose },
    );

  return (
    <Dialog
      open
      size="lg"
      title={copy.title}
      description={copy.lead}
      onClose={onClose}
      actions={
        <>
          <ActionButton variant="secondary" onClick={onClose}>
            {copy.cancel}
          </ActionButton>
          <ActionButton loading={create.isPending} disabled={changes.length === 0} onClick={submit}>
            {copy.submit}
          </ActionButton>
        </>
      }
    >
      <Form onSubmit={(event) => event.preventDefault()} noValidate>
        <Row>
          <FormField id="policy-auto" label={copy.autoMax} error={fieldErrors.auto_max_amount}>
            <MoneyInput
              id="policy-auto"
              value={autoMax}
              invalid={Boolean(fieldErrors.auto_max_amount)}
              onChange={setAutoMax}
            />
          </FormField>
          <FormField
            id="policy-coverage"
            label={copy.coverage}
            error={fieldErrors.min_coverage_ratio}
          >
            <TextInput
              id="policy-coverage"
              inputMode="decimal"
              value={coverage}
              invalid={Boolean(fieldErrors.min_coverage_ratio)}
              onChange={(event) => setCoverage(event.target.value)}
            />
          </FormField>
          <FormField
            id="policy-tranche"
            label={copy.tranche}
            error={fieldErrors.max_tranche_term_months}
          >
            <TextInput
              id="policy-tranche"
              inputMode="numeric"
              value={tranche}
              invalid={Boolean(fieldErrors.max_tranche_term_months)}
              onChange={(event) => setTranche(event.target.value.replace(/\D/g, ""))}
            />
          </FormField>
          <FormField id="policy-receipt" label={copy.receipt} error={fieldErrors.max_receipt_days}>
            <TextInput
              id="policy-receipt"
              inputMode="numeric"
              value={receipt}
              invalid={Boolean(fieldErrors.max_receipt_days)}
              onChange={(event) => setReceipt(event.target.value.replace(/\D/g, ""))}
            />
          </FormField>
        </Row>
        {changes.length > 0 ? (
          <Diff aria-label={copy.changes}>
            {changes.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </Diff>
        ) : (
          <Diff>
            <li>{copy.noChanges}</li>
          </Diff>
        )}
        <FormField id="policy-note" label={copy.note} hint={copy.noteHint} error={fieldErrors.note}>
          <TextAreaInput
            id="policy-note"
            invalid={Boolean(fieldErrors.note)}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </FormField>
        {generalError && <ErrorText role="alert">{generalError}</ErrorText>}
      </Form>
    </Dialog>
  );
}
