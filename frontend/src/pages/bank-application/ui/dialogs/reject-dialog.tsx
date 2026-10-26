import { useState } from "react";

import { type IStaffCase, useDecide } from "@entities/staff-application";
import { ActionButton, Dialog, FormField, SelectInput, TextAreaInput } from "@shared/ui";

import { DIALOG_COPY, REJECT_REASONS } from "../../constants";
import { FormGrid } from "../styles";
import { apiMessages, isOverride, justificationError } from "./lib";
import { FormError, OverrideNotice } from "./shared";

interface IProps {
  item: IStaffCase;
  onClose: () => void;
}

export function RejectDialog(props: IProps) {
  const { item, onClose } = props;
  const copy = DIALOG_COPY.reject;
  const decide = useDecide(item.id);
  const [reason, setReason] = useState(REJECT_REASONS[0].value);
  const [explanation, setExplanation] = useState(REJECT_REASONS[0].explanation);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const override = isOverride({ recommended: item.advice?.action, chosen: "REJECT" });
  const messages = apiMessages(decide.error);
  const commentError = submitted
    ? justificationError(override, comment, messages?.fields.internal_comment)
    : messages?.fields.internal_comment;
  const explanationError =
    submitted && explanation.trim() === ""
      ? "Объясните клиенту причину отказа"
      : messages?.fields.client_explanation;

  const submit = () => {
    setSubmitted(true);
    if (justificationError(override, comment) || explanation.trim() === "") {
      return;
    }
    decide.mutate(
      {
        expectedVersion: item.version,
        outcome: "REJECTED",
        reasonCode: reason,
        clientExplanation: explanation.trim(),
        internalComment: comment.trim(),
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
        <OverrideNotice recommended={item.advice?.action} chosen="REJECT" />
        <FormField id="reject-reason" label={DIALOG_COPY.reason}>
          <SelectInput
            id="reject-reason"
            value={reason}
            options={REJECT_REASONS}
            onChange={(event) => {
              const preset = REJECT_REASONS.find((entry) => entry.value === event.target.value);

              setReason(event.target.value);
              setExplanation(preset?.explanation ?? "");
            }}
          />
        </FormField>
        <FormField
          id="reject-explanation"
          label={DIALOG_COPY.clientExplanation}
          hint={DIALOG_COPY.clientHint}
          error={explanationError}
        >
          <TextAreaInput
            id="reject-explanation"
            invalid={Boolean(explanationError)}
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
          />
        </FormField>
        <FormField
          id="reject-comment"
          label={DIALOG_COPY.internalComment}
          hint={DIALOG_COPY.internalHint}
          error={commentError}
        >
          <TextAreaInput
            id="reject-comment"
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
