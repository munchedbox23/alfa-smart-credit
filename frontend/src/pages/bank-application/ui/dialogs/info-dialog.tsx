import { useState } from "react";

import {
  type IStaffCase,
  REQUESTABLE_FIELDS,
  useRequestInformation,
} from "@entities/staff-application";
import { ActionButton, Dialog, FormField, SelectInput, TextAreaInput } from "@shared/ui";

import { DIALOG_COPY, INFO_REASONS } from "../../constants";
import { Choice, ChoiceLegend, ChoiceList, ChoiceText, FormGrid } from "../styles";
import { apiMessages } from "./lib";
import { FormError } from "./shared";

interface IProps {
  item: IStaffCase;
  onClose: () => void;
}

function defaultMessage(fields: readonly string[]) {
  const titles = REQUESTABLE_FIELDS.filter(({ key }) => fields.includes(key)).map(({ title }) =>
    title.toLowerCase(),
  );

  return titles.length === 0
    ? ""
    : `Для рассмотрения заявки нужны дополнительные сведения: ${titles.join(", ")}. Заполните их в кабинете — после ответа мы продолжим рассмотрение.`;
}

export function InfoDialog(props: IProps) {
  const { item, onClose } = props;
  const copy = DIALOG_COPY.info;
  const request = useRequestInformation(item.id);
  const initial = item.advice?.action === "REQUEST_INFO" ? item.advice.fields : [];
  const [fields, setFields] = useState<readonly string[]>(initial);
  const [reason, setReason] = useState(INFO_REASONS[0].value);
  const [typed, setTyped] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const message = typed ?? defaultMessage(fields);
  const messages = apiMessages(request.error);
  const fieldsError = submitted && fields.length === 0 ? copy.needFields : messages?.fields.fields;

  const toggle = (key: string, checked: boolean) =>
    setFields((current) =>
      checked ? [...current, key] : current.filter((value) => value !== key),
    );

  const submit = () => {
    setSubmitted(true);
    if (fields.length === 0 || message.trim() === "") {
      return;
    }
    request.mutate(
      {
        expectedVersion: item.version,
        fields: [...fields],
        reasonCode: reason,
        message: message.trim(),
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
          <ActionButton loading={request.isPending} onClick={submit}>
            {copy.submit}
          </ActionButton>
        </>
      }
    >
      <FormGrid onSubmit={(event) => event.preventDefault()} noValidate>
        <ChoiceList>
          <ChoiceLegend>{copy.fields}</ChoiceLegend>
          {REQUESTABLE_FIELDS.map(({ key, title, hint }) => {
            const checked = fields.includes(key);

            return (
              <Choice key={key} $checked={checked}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => toggle(key, event.target.checked)}
                />
                <ChoiceText>
                  {title}
                  <small>{hint}</small>
                </ChoiceText>
              </Choice>
            );
          })}
        </ChoiceList>
        <FormError message={fieldsError} />
        <FormField id="info-reason" label={DIALOG_COPY.reason}>
          <SelectInput
            id="info-reason"
            value={reason}
            options={INFO_REASONS}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
        <FormField
          id="info-message"
          label={copy.message}
          hint={DIALOG_COPY.clientHint}
          error={
            submitted && message.trim() === ""
              ? "Напишите сообщение клиенту"
              : messages?.fields.message
          }
        >
          <TextAreaInput
            id="info-message"
            value={message}
            onChange={(event) => setTyped(event.target.value)}
          />
        </FormField>
        <FormError message={messages?.general} />
      </FormGrid>
    </Dialog>
  );
}
