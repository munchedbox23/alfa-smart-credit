import { type FormEvent, useState } from "react";

import { type IInviteResult, type IRights, useInviteEmployee } from "@entities/company-team";
import { ActionButton, Dialog, FormField, TextInput } from "@shared/ui";

import { TEAM_COPY } from "../constants";
import { errorText, fieldMessage } from "../lib";
import { RightsPicker } from "./rights-picker";
import { Form, FormError } from "./styles";

const EMPTY_RIGHTS: IRights = {
  canPrepare: true,
  canSubmit: false,
  canAccept: false,
  canSign: false,
};

interface IProps {
  open: boolean;
  onClose: () => void;
  onCreated: (result: IInviteResult) => void;
}

export function InviteDialog(props: IProps) {
  const { open, onClose, onCreated } = props;
  const copy = TEAM_COPY.inviteDialog;
  const invite = useInviteEmployee();
  const [fullName, setFullName] = useState("");
  const [position, setPosition] = useState("");
  const [phone, setPhone] = useState("");
  const [rights, setRights] = useState<IRights>(EMPTY_RIGHTS);

  const reset = () => {
    setFullName("");
    setPosition("");
    setPhone("");
    setRights(EMPTY_RIGHTS);
    invite.reset();
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    invite.mutate(
      { fullName, position, phone, rights },
      {
        onSuccess: (result) => {
          reset();
          onCreated(result);
        },
      },
    );
  };

  const rightsError = fieldMessage(invite.error, "permissions");

  return (
    <Dialog
      open={open}
      title={copy.title}
      description={copy.description}
      onClose={close}
      actions={
        <>
          <ActionButton variant="secondary" onClick={close}>
            {copy.cancel}
          </ActionButton>
          <ActionButton type="submit" form="invite-form" loading={invite.isPending}>
            {copy.submit}
          </ActionButton>
        </>
      }
    >
      <Form id="invite-form" onSubmit={submit} noValidate>
        <FormField
          id="invite-name"
          label={copy.fullName}
          error={fieldMessage(invite.error, "full_name")}
        >
          <TextInput
            id="invite-name"
            autoComplete="off"
            value={fullName}
            invalid={Boolean(fieldMessage(invite.error, "full_name"))}
            onChange={(event) => setFullName(event.target.value)}
          />
        </FormField>
        <FormField
          id="invite-position"
          label={copy.position}
          error={fieldMessage(invite.error, "position")}
        >
          <TextInput
            id="invite-position"
            autoComplete="off"
            placeholder={copy.positionPlaceholder}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
          />
        </FormField>
        <FormField id="invite-phone" label={copy.phone} error={fieldMessage(invite.error, "phone")}>
          <TextInput
            id="invite-phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder={copy.phonePlaceholder}
            value={phone}
            invalid={Boolean(fieldMessage(invite.error, "phone"))}
            onChange={(event) => setPhone(event.target.value)}
          />
        </FormField>
        <RightsPicker legend={copy.rights} value={rights} onChange={setRights} />
        {rightsError && <FormError role="alert">{rightsError}</FormError>}
        {invite.isError && !rightsError && !invite.error?.message.startsWith("Проверьте") && (
          <FormError role="alert">{errorText(invite.error)}</FormError>
        )}
      </Form>
    </Dialog>
  );
}
