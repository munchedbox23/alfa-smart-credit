import { useState } from "react";

import { type INotificationSettings, useUpdateNotificationSettings } from "@entities/notification";
import { ApiError } from "@shared/api";
import { ActionButton, CheckField, Dialog, FormField, TextInput } from "@shared/ui";

import { MAIL_COPY } from "../constants";
import { MailForm, MailNote } from "./styles";

interface IProps {
  settings: INotificationSettings;
  onClose: () => void;
}

export function MailSettingsDialog(props: IProps) {
  const { settings, onClose } = props;
  const update = useUpdateNotificationSettings();
  const [email, setEmail] = useState(settings.email);
  const [enabled, setEnabled] = useState(settings.emailEnabled);
  const error =
    update.error instanceof ApiError
      ? (update.error.fieldErrors.find((item) => item.field === "email")?.message ??
        update.error.message)
      : undefined;

  const save = () =>
    update.mutate(
      { importantOnly: settings.importantOnly, emailEnabled: enabled, email },
      { onSuccess: onClose },
    );

  return (
    <Dialog
      open
      title={MAIL_COPY.title}
      description={MAIL_COPY.lead}
      onClose={onClose}
      actions={
        <>
          <ActionButton variant="secondary" onClick={onClose}>
            {MAIL_COPY.cancel}
          </ActionButton>
          <ActionButton loading={update.isPending} onClick={save}>
            {MAIL_COPY.save}
          </ActionButton>
        </>
      }
    >
      <MailForm onSubmit={(event) => event.preventDefault()} noValidate>
        <FormField id="mail-address" label={MAIL_COPY.email} error={error}>
          <TextInput
            id="mail-address"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            invalid={Boolean(error)}
            onChange={(event) => setEmail(event.target.value)}
          />
        </FormField>
        <CheckField
          label={MAIL_COPY.enable}
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        <MailNote>{settings.emailAvailable ? MAIL_COPY.note : MAIL_COPY.unavailable}</MailNote>
      </MailForm>
    </Dialog>
  );
}
