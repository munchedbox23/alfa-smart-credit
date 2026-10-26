import { useState } from "react";

import { ActionButton, Dialog } from "@shared/ui";

import { INVITATION_LINK_PATH, TEAM_COPY } from "../constants";
import { Form, LinkField } from "./styles";

interface IProps {
  token: string;
  onClose: () => void;
}

export function LinkDialog(props: IProps) {
  const { token, onClose } = props;
  const copy = TEAM_COPY.linkDialog;
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}${INVITATION_LINK_PATH}#${token}`;

  const copyLink = () => {
    void navigator.clipboard.writeText(link).then(() => setCopied(true));
  };

  return (
    <Dialog
      open
      title={copy.title}
      description={copy.description}
      onClose={onClose}
      closeLabel={copy.done}
      actions={
        <>
          <ActionButton variant="secondary" onClick={copyLink}>
            {copied ? copy.copied : copy.copy}
          </ActionButton>
          <ActionButton onClick={onClose}>{copy.done}</ActionButton>
        </>
      }
    >
      <Form onSubmit={(event) => event.preventDefault()}>
        <LinkField
          readOnly
          value={link}
          aria-label={copy.title}
          onFocus={(event) => event.target.select()}
        />
      </Form>
    </Dialog>
  );
}
