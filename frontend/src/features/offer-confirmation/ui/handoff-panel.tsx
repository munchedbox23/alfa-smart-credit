import type { ICreditApplication } from "@entities/credit-application";
import { UiIcon } from "@shared/assets";
import { ActionButton } from "@shared/ui";

import { OFFER_COPY } from "../constants";
import { useHandOff } from "../model";
import { Alert, HandOffBox, HandOffTitle, LockIcon, Paragraphs } from "./styles";

const ICON_SIZE = 22;

interface IProps {
  application: ICreditApplication;
}

export function HandOffPanel(props: IProps) {
  const { application } = props;
  const { handOff } = OFFER_COPY;
  const mutation = useHandOff(application);

  return (
    <HandOffBox>
      <LockIcon>
        <UiIcon name="lock" size={ICON_SIZE} />
      </LockIcon>
      <HandOffTitle>{handOff.title}</HandOffTitle>
      <Paragraphs>
        <p>
          {handOff.description[0]}
          <br />
          {handOff.description[1]}
        </p>
        <p>
          {handOff.instruction[0]}
          <br />
          {handOff.instruction[1]}
        </p>
      </Paragraphs>
      {mutation.isError && <Alert role="alert">{handOff.failure}</Alert>}
      <ActionButton block loading={mutation.isPending} onClick={() => mutation.mutate()}>
        {handOff.action}
      </ActionButton>
    </HandOffBox>
  );
}
