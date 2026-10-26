import { type IEmployee, useRevokeEmployee } from "@entities/company-team";
import { ActionButton, Dialog } from "@shared/ui";

import { TEAM_COPY } from "../constants";
import { errorText } from "../lib";
import { Form, FormError } from "./styles";

interface IProps {
  employee: IEmployee;
  onClose: () => void;
}

export function RevokeDialog(props: IProps) {
  const { employee, onClose } = props;
  const copy = TEAM_COPY.revokeDialog;
  const revoke = useRevokeEmployee();

  return (
    <Dialog
      open
      title={copy.title(employee.fullName)}
      description={copy.description}
      onClose={onClose}
      actions={
        <>
          <ActionButton variant="secondary" onClick={onClose}>
            {copy.cancel}
          </ActionButton>
          <ActionButton
            loading={revoke.isPending}
            onClick={() => revoke.mutate(employee.id, { onSuccess: onClose })}
          >
            {copy.confirm}
          </ActionButton>
        </>
      }
    >
      {revoke.isError && (
        <Form onSubmit={(event) => event.preventDefault()}>
          <FormError role="alert">{errorText(revoke.error)}</FormError>
        </Form>
      )}
    </Dialog>
  );
}
