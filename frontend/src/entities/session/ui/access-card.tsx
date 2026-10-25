import { VisuallyHidden } from "@shared/styles";

import { COMPANY_COPY } from "../constants";
import type { ISessionUser } from "../model/types";
import { AccessBox, AccessNote, AccessTitle, Person, Right, Rights } from "./styles";

interface IProps {
  user: ISessionUser;
}

export function AccessCard(props: IProps) {
  const { user } = props;
  const { access } = COMPANY_COPY;
  const rights = [
    { title: access.submit, allowed: true },
    { title: access.respond, allowed: true },
    { title: access.sign, allowed: user.canSign },
  ];

  return (
    <AccessBox>
      <AccessTitle>{user.canSign ? access.signerTitle : access.representativeTitle}</AccessTitle>
      <Person>
        <span>{user.fullName}</span>
        <span>{user.position}</span>
      </Person>
      <Rights>
        {rights.map(({ title, allowed }) => (
          <Right key={title} $allowed={allowed}>
            <span aria-hidden="true">{allowed ? "✓" : "—"}</span>
            <span>
              {title}
              <VisuallyHidden>{allowed ? " — доступно" : " — недоступно"}</VisuallyHidden>
            </span>
          </Right>
        ))}
      </Rights>
      <AccessNote>{access.note}</AccessNote>
    </AccessBox>
  );
}
