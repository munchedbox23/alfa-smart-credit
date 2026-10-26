import { useState } from "react";

import { logoutEverywhere, useSession } from "@entities/session";
import { ActionButton, Dialog } from "@shared/ui";

import { SECURITY_COPY } from "../constants";
import { PasswordForm } from "./password-form";
import { Box, Divider, Everywhere, EverywhereText, EverywhereTitle, Lead, Title } from "./styles";

export function AccountSecurity() {
  const { signOut } = useSession();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const copy = SECURITY_COPY.everywhere;

  const leaveEverywhere = () => {
    setPending(true);
    void logoutEverywhere().finally(signOut);
  };

  return (
    <Box>
      <div>
        <Title>{SECURITY_COPY.title}</Title>
        <Lead>{SECURITY_COPY.lead}</Lead>
      </div>
      <PasswordForm />
      <Divider />
      <Everywhere>
        <EverywhereText>
          <EverywhereTitle>{copy.title}</EverywhereTitle>
          <Lead>{copy.text}</Lead>
        </EverywhereText>
        <ActionButton variant="secondary" onClick={() => setConfirming(true)}>
          {copy.action}
        </ActionButton>
      </Everywhere>
      <Dialog
        open={confirming}
        title={copy.confirm}
        description={copy.confirmText}
        onClose={() => setConfirming(false)}
        actions={
          <>
            <ActionButton variant="secondary" onClick={() => setConfirming(false)}>
              {copy.no}
            </ActionButton>
            <ActionButton loading={pending} onClick={leaveEverywhere}>
              {copy.yes}
            </ActionButton>
          </>
        }
      >
        <span />
      </Dialog>
    </Box>
  );
}
