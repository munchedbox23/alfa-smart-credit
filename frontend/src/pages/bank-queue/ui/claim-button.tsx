import { useNavigate } from "react-router-dom";

import { useClaim } from "@entities/staff-application";
import { BANK_PATHS } from "@shared/routes";

import { QUEUE_COPY } from "../constants";
import { ClaimButton as StyledClaim } from "./styles";

interface IProps {
  id: string;
}

export function ClaimButton(props: IProps) {
  const { id } = props;
  const navigate = useNavigate();
  const claim = useClaim(id);

  return (
    <StyledClaim
      type="button"
      disabled={claim.isPending}
      onClick={(event) => {
        event.stopPropagation();
        claim.mutate(0, { onSuccess: () => void navigate(BANK_PATHS.application(id)) });
      }}
    >
      {claim.isPending ? QUEUE_COPY.claiming : QUEUE_COPY.claim}
    </StyledClaim>
  );
}
