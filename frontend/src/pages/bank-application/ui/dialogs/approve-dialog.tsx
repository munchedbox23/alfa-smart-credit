import { useState } from "react";

import { type IStaffCase, useDecide } from "@entities/staff-application";
import { formatMonths, formatRubles } from "@shared/lib";
import { ActionButton, Dialog, FormField, SelectInput, TextAreaInput } from "@shared/ui";

import { APPROVE_REASONS, DIALOG_COPY } from "../../constants";
import { calcPayment } from "../../lib";
import { FormGrid, Tile, TileLabel, TileValue, Tiles } from "../styles";
import { apiMessages, isOverride, justificationError } from "./lib";
import { FormError, OverrideNotice } from "./shared";

interface IProps {
  item: IStaffCase;
  onClose: () => void;
}

export function ApproveDialog(props: IProps) {
  const { item, onClose } = props;
  const copy = DIALOG_COPY.approve;
  const decide = useDecide(item.id);
  const [reason, setReason] = useState(APPROVE_REASONS[0].value);
  const [explanation, setExplanation] = useState(APPROVE_REASONS[0].explanation);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const amountRaw = String(item.form.requested_amount ?? "0");
  const term = Number(item.form.requested_term_months ?? 0);
  const amount = Number(amountRaw) / 100;
  const rate = item.advice?.terms?.annualRate;
  const override = isOverride({ recommended: item.advice?.action, chosen: "APPROVE" });
  const messages = apiMessages(decide.error);
  const commentError = submitted
    ? justificationError(override, comment, messages?.fields.internal_comment)
    : messages?.fields.internal_comment;

  const submit = () => {
    setSubmitted(true);
    if (justificationError(override, comment) || explanation.trim().length === 0) {
      return;
    }
    decide.mutate(
      {
        expectedVersion: item.version,
        outcome: "APPROVED",
        reasonCode: reason,
        clientExplanation: explanation.trim(),
        internalComment: comment.trim(),
        terms: { amountKopecks: amountRaw, termMonths: term },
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
        <Tiles>
          <Tile>
            <TileLabel>Сумма</TileLabel>
            <TileValue>{formatRubles(amount)}</TileValue>
          </Tile>
          <Tile>
            <TileLabel>Срок</TileLabel>
            <TileValue>{formatMonths(term)}</TileValue>
          </Tile>
          {rate !== undefined && (
            <>
              <Tile>
                <TileLabel>Ставка</TileLabel>
                <TileValue>{rate}%</TileValue>
              </Tile>
              {item.advice?.terms?.monthlyPayment !== undefined && (
                <Tile>
                  <TileLabel>Платёж в месяц</TileLabel>
                  <TileValue>{formatRubles(Math.round(calcPayment(amount, term, rate)))}</TileValue>
                </Tile>
              )}
            </>
          )}
        </Tiles>
        <OverrideNotice recommended={item.advice?.action} chosen="APPROVE" />
        <FormField id="approve-reason" label={DIALOG_COPY.reason}>
          <SelectInput
            id="approve-reason"
            value={reason}
            options={APPROVE_REASONS}
            onChange={(event) => {
              const preset = APPROVE_REASONS.find((entry) => entry.value === event.target.value);

              setReason(event.target.value);
              setExplanation(preset?.explanation ?? "");
            }}
          />
        </FormField>
        <FormField
          id="approve-explanation"
          label={DIALOG_COPY.clientExplanation}
          hint={DIALOG_COPY.clientHint}
          error={
            submitted && explanation.trim() === ""
              ? "Напишите пояснение для клиента"
              : messages?.fields.client_explanation
          }
        >
          <TextAreaInput
            id="approve-explanation"
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
          />
        </FormField>
        <FormField
          id="approve-comment"
          label={DIALOG_COPY.internalComment}
          hint={DIALOG_COPY.internalHint}
          error={commentError}
        >
          <TextAreaInput
            id="approve-comment"
            invalid={Boolean(commentError)}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
        </FormField>
        <FormError message={messages?.general} />
      </FormGrid>
    </Dialog>
  );
}
