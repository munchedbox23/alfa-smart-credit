import { useState } from "react";

import { type IEmployee, type IRights, useUpdateEmployeeRights } from "@entities/company-team";
import { ActionButton, Dialog } from "@shared/ui";

import { TEAM_COPY } from "../constants";
import { errorText } from "../lib";
import { RightsPicker } from "./rights-picker";
import { Form, FormError } from "./styles";

interface IProps {
  employee: IEmployee;
  onClose: () => void;
}

export function RightsDialog(props: IProps) {
  const { employee, onClose } = props;
  const copy = TEAM_COPY.rightsDialog;
  const update = useUpdateEmployeeRights();
  const [rights, setRights] = useState<IRights>(employee.rights);

  return (
    <Dialog
      open
      title={copy.title(employee.fullName)}
      description={copy.description}
      onClose={onClose}
      actions={
        <>
          <ActionButton variant="secondary" onClick={onClose}>
            {TEAM_COPY.inviteDialog.cancel}
          </ActionButton>
          <ActionButton
            loading={update.isPending}
            onClick={() => update.mutate({ id: employee.id, rights }, { onSuccess: onClose })}
          >
            {copy.save}
          </ActionButton>
        </>
      }
    >
      <Form onSubmit={(event) => event.preventDefault()}>
        <RightsPicker value={rights} onChange={setRights} />
        {update.isError && <FormError role="alert">{errorText(update.error)}</FormError>}
      </Form>
    </Dialog>
  );
}
