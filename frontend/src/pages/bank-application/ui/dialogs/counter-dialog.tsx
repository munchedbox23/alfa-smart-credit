import { useState } from "react";

import { useCreditProducts } from "@entities/credit-product";
import { type IStaffCase, type ITerms, useDecide } from "@entities/staff-application";
import { formatMonths, formatRubles, rublesToKopecks } from "@shared/lib";
import {
  ActionButton,
  Dialog,
  FormField,
  MoneyInput,
  SelectInput,
  TextAreaInput,
  WorkButton,
  WorkTag,
} from "@shared/ui";

import { COUNTER_REASONS, DIALOG_COPY } from "../../constants";
import { calcPayment, coverageRatio } from "../../lib";
import { FormGrid, FormRow, Muted, OptionChips } from "../styles";
import { apiMessages, isOverride, justificationError } from "./lib";
import { FormError, OverrideNotice } from "./shared";

interface IProps {
  item: IStaffCase;
  initial?: ITerms;
  onClose: () => void;
}

const DEFAULT_THRESHOLD = 1.2;

function pickInitialReason(item: IProps["item"], requestedAmount: number) {
  const find = (value: string) => COUNTER_REASONS.find((entry) => entry.value === value);
  const belowPolicy = item.coverage !== undefined && item.coverage.ratio < item.coverage.threshold;
  const overLimit = item.personalLimit !== undefined && requestedAmount > item.personalLimit;

  return (
    find(belowPolicy ? "COUNTER_COVERAGE" : overLimit ? "COUNTER_LIMIT" : "COUNTER_OTHER") ??
    COUNTER_REASONS[COUNTER_REASONS.length - 1]
  );
}

export function CounterDialog(props: IProps) {
  const { item, initial, onClose } = props;
  const copy = DIALOG_COPY.counter;
  const decide = useDecide(item.id);
  const catalog = useCreditProducts();
  const product = catalog.data?.find((entry) => entry.id === item.productId);
  const requestedAmount = Number(item.form.requested_amount ?? 0) / 100;
  const requestedTerm = Number(item.form.requested_term_months ?? 0);
  const start = initial ?? item.advice?.terms;
  const [amount, setAmount] = useState<number | undefined>(start?.amount ?? requestedAmount);
  const [term, setTerm] = useState<number>(start?.termMonths ?? requestedTerm);
  const [productId, setProductId] = useState<string>(start?.productId ?? item.productId);
  const initialReason = pickInitialReason(item, requestedAmount);
  const [reason, setReason] = useState(initialReason.value);
  const [explanation, setExplanation] = useState(initialReason.explanation);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const alternative = item.alternatives.find((entry) => entry.id === productId);
  const rate =
    alternative?.annualRate ??
    product?.rate ??
    item.advice?.terms?.annualRate ??
    item.decision?.terms?.annualRate ??
    0;
  const maxAmount = alternative
    ? Math.min(alternative.maxAmount, alternative.personalLimit)
    : Math.min(product?.maxAmount ?? Infinity, item.personalLimit ?? Infinity);
  const minAmount = alternative?.minAmount ?? product?.minAmount ?? 0;
  const terms = alternative
    ? [...alternative.terms]
    : product
      ? [...product.terms]
      : [requestedTerm];
  const productOptions = [
    { value: item.productId, label: item.productName },
    ...item.alternatives.map((entry) => ({ value: entry.id, label: entry.name })),
  ];
  const changedProduct = productId !== item.productId;
  const payment = amount ? calcPayment(amount, term, rate) : 0;
  const ratio = amount ? coverageRatio(item.bankFinancials, payment) : undefined;
  const threshold = item.coverage?.threshold ?? DEFAULT_THRESHOLD;
  const same = amount === requestedAmount && term === requestedTerm && !changedProduct;
  const override = isOverride({ recommended: item.advice?.action, chosen: "COUNTER_OFFER" });
  const messages = apiMessages(decide.error);
  const amountError =
    amount === undefined
      ? "Укажите сумму"
      : amount < minAmount || amount > maxAmount
        ? copy.limits(formatRubles(minAmount), formatRubles(maxAmount))
        : undefined;
  const commentError = submitted
    ? justificationError(override, comment, messages?.fields.internal_comment)
    : messages?.fields.internal_comment;
  const options = (item.advice?.items ?? []).filter(
    (entry) => entry.kind === "OPTION" && entry.terms,
  );

  const submit = () => {
    setSubmitted(true);
    if (amountError || same || justificationError(override, comment) || explanation.trim() === "") {
      return;
    }
    decide.mutate(
      {
        expectedVersion: item.version,
        outcome: "APPROVED",
        reasonCode: reason,
        clientExplanation: explanation.trim(),
        internalComment: comment.trim(),
        terms: { amountKopecks: rublesToKopecks(amount ?? 0), termMonths: term },
        productId: changedProduct ? productId : undefined,
      },
      { onSuccess: onClose },
    );
  };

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
            {DIALOG_COPY.cancel}
          </ActionButton>
          <ActionButton loading={decide.isPending} onClick={submit}>
            {copy.submit}
          </ActionButton>
        </>
      }
    >
      <FormGrid onSubmit={(event) => event.preventDefault()} noValidate>
        <Muted>
          Запрошено: {formatRubles(requestedAmount)} · {formatMonths(requestedTerm)}
        </Muted>
        {options.length > 0 && (
          <div>
            <Muted>{copy.options}</Muted>
            <OptionChips>
              {options.map((option) => (
                <WorkButton
                  key={option.code}
                  $kind="ghost"
                  type="button"
                  onClick={() => {
                    setAmount(option.terms?.amount);
                    setTerm(option.terms?.termMonths ?? term);
                  }}
                >
                  {formatRubles(option.terms?.amount ?? 0)} ·{" "}
                  {formatMonths(option.terms?.termMonths ?? 0)}
                </WorkButton>
              ))}
            </OptionChips>
          </div>
        )}
        {item.alternatives.length > 0 && (
          <FormField id="counter-product" label={copy.product} hint={copy.productHint}>
            <SelectInput
              id="counter-product"
              value={productId}
              options={productOptions}
              onChange={(event) => {
                const next = item.alternatives.find((entry) => entry.id === event.target.value);

                setProductId(event.target.value);
                if (next) {
                  setAmount((value) =>
                    Math.min(value ?? next.maxAmount, next.maxAmount, next.personalLimit),
                  );
                  setTerm(next.terms.includes(term) ? term : (next.terms[0] ?? term));
                }
              }}
            />
          </FormField>
        )}
        <FormRow>
          <FormField
            id="counter-amount"
            label={copy.amount}
            hint={copy.limits(formatRubles(minAmount), formatRubles(maxAmount))}
            error={submitted ? amountError : undefined}
          >
            <MoneyInput
              id="counter-amount"
              value={amount}
              invalid={submitted && Boolean(amountError)}
              onChange={setAmount}
            />
          </FormField>
          <FormField id="counter-term" label={copy.term}>
            <SelectInput
              id="counter-term"
              value={String(term)}
              options={terms.map((value) => ({ value: String(value), label: formatMonths(value) }))}
              onChange={(event) => setTerm(Number(event.target.value))}
            />
          </FormField>
        </FormRow>
        {amount !== undefined && payment > 0 && (
          <FormRow>
            <div>
              <Muted>{copy.payment}</Muted>
              <strong>{formatRubles(Math.round(payment))}</strong>
            </div>
            {ratio !== undefined && (
              <div>
                <WorkTag $tone={ratio >= threshold ? "green" : "red"} $dot>
                  {ratio >= threshold
                    ? copy.coverageOk(ratio.toFixed(2))
                    : copy.coverageBad(ratio.toFixed(2), threshold.toFixed(2))}
                </WorkTag>
              </div>
            )}
          </FormRow>
        )}
        {submitted && same && <FormError message={copy.sameAsRequested} />}
        <OverrideNotice recommended={item.advice?.action} chosen="COUNTER_OFFER" />
        <FormField id="counter-reason" label="Почему изменилось">
          <SelectInput
            id="counter-reason"
            value={reason}
            options={COUNTER_REASONS}
            onChange={(event) => {
              const preset = COUNTER_REASONS.find((entry) => entry.value === event.target.value);

              setReason(event.target.value);
              setExplanation(preset?.explanation ?? "");
            }}
          />
        </FormField>
        <FormField
          id="counter-explanation"
          label={DIALOG_COPY.clientExplanation}
          hint={DIALOG_COPY.clientHint}
          error={
            submitted && explanation.trim() === ""
              ? "Объясните клиенту, почему условия изменились"
              : messages?.fields.client_explanation
          }
        >
          <TextAreaInput
            id="counter-explanation"
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
          />
        </FormField>
        <FormField
          id="counter-comment"
          label={DIALOG_COPY.internalComment}
          hint={DIALOG_COPY.internalHint}
          error={commentError}
        >
          <TextAreaInput
            id="counter-comment"
            invalid={Boolean(commentError)}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        </FormField>
        <FormError
          message={messages?.general ?? messages?.fields.amount ?? messages?.fields.term_months}
        />
      </FormGrid>
    </Dialog>
  );
}
