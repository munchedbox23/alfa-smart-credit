import { useState } from "react";

import {
  type IEmployee,
  type IInvitation,
  type IInviteResult,
  useCancelInvitation,
  useResendInvitation,
  useTeam,
} from "@entities/company-team";
import { formatLongDate, formatPhone, getInitials } from "@shared/lib";
import { ActionButton, Chip } from "@shared/ui";

import { TEAM_COPY } from "../constants";
import { describeRights, errorText } from "../lib";
import { InviteDialog } from "./invite-dialog";
import { LinkDialog } from "./link-dialog";
import { RevokeDialog } from "./revoke-dialog";
import { RightsDialog } from "./rights-dialog";
import {
  Actions,
  Avatar,
  Box,
  Empty,
  FormError,
  Head,
  HeadText,
  Lead,
  Meta,
  Name,
  Person,
  RightChips,
  Row,
  Rows,
  SmallButton,
  Subheading,
  Title,
} from "./styles";

function InvitationRow(props: {
  invitation: IInvitation;
  onLink: (result: IInviteResult) => void;
}) {
  const { invitation, onLink } = props;
  const resend = useResendInvitation();
  const cancel = useCancelInvitation();
  const expired = invitation.status === "EXPIRED";

  return (
    <Row>
      <Avatar $muted aria-hidden="true">
        {getInitials(invitation.fullName)}
      </Avatar>
      <Person>
        <Name>
          {invitation.fullName}
          <Chip tone={expired ? "neutral" : "warning"}>
            {expired ? TEAM_COPY.expired : TEAM_COPY.pending(formatLongDate(invitation.expiresAt))}
          </Chip>
        </Name>
        <Meta>
          {[invitation.position, formatPhone(invitation.phone)].filter(Boolean).join(" · ")}
        </Meta>
        <RightChips>
          {describeRights(invitation.rights).map((title) => (
            <li key={title}>
              <Chip tone="neutral">{title}</Chip>
            </li>
          ))}
        </RightChips>
        {(resend.isError || cancel.isError) && (
          <FormError role="alert">{errorText(resend.error ?? cancel.error)}</FormError>
        )}
      </Person>
      <Actions>
        <SmallButton
          type="button"
          disabled={resend.isPending}
          onClick={() => resend.mutate(invitation.id, { onSuccess: onLink })}
        >
          {TEAM_COPY.resend}
        </SmallButton>
        <SmallButton
          type="button"
          $danger
          disabled={cancel.isPending}
          onClick={() => cancel.mutate(invitation.id)}
        >
          {TEAM_COPY.cancel}
        </SmallButton>
      </Actions>
    </Row>
  );
}

export function TeamManagement() {
  const team = useTeam();
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<IEmployee | null>(null);
  const [revoking, setRevoking] = useState<IEmployee | null>(null);
  const [link, setLink] = useState<string | null>(null);

  const showLink = (result: IInviteResult) => {
    setInviting(false);
    setLink(result.token);
  };

  return (
    <Box>
      <Head>
        <HeadText>
          <Title>{TEAM_COPY.title}</Title>
          <Lead>{TEAM_COPY.lead}</Lead>
        </HeadText>
        {team.data?.canManage && (
          <ActionButton onClick={() => setInviting(true)}>{TEAM_COPY.invite}</ActionButton>
        )}
      </Head>
      {team.isError && (
        <FormError role="alert">
          {TEAM_COPY.loadError}{" "}
          <SmallButton type="button" onClick={() => void team.refetch()}>
            {TEAM_COPY.retry}
          </SmallButton>
        </FormError>
      )}
      {team.data && (
        <>
          <Rows aria-label={TEAM_COPY.title}>
            {team.data.employees.map((employee) => (
              <Row key={employee.id}>
                <Avatar aria-hidden="true">{getInitials(employee.fullName)}</Avatar>
                <Person>
                  <Name>
                    {employee.fullName}
                    {employee.isMe && <Chip tone="success">{TEAM_COPY.me}</Chip>}
                  </Name>
                  <Meta>
                    {[employee.position, formatPhone(employee.phone)].filter(Boolean).join(" · ")}
                  </Meta>
                  <RightChips>
                    {describeRights(employee.rights).map((title) => (
                      <li key={title}>
                        <Chip tone="neutral">{title}</Chip>
                      </li>
                    ))}
                  </RightChips>
                </Person>
                {team.data.canManage && !employee.isMe && (
                  <Actions>
                    <SmallButton type="button" onClick={() => setEditing(employee)}>
                      {TEAM_COPY.edit}
                    </SmallButton>
                    <SmallButton type="button" $danger onClick={() => setRevoking(employee)}>
                      {TEAM_COPY.revoke}
                    </SmallButton>
                  </Actions>
                )}
              </Row>
            ))}
          </Rows>
          {team.data.canManage && (
            <>
              <Subheading>{TEAM_COPY.invitations}</Subheading>
              {team.data.invitations.length === 0 ? (
                <Empty>{TEAM_COPY.emptyInvitations}</Empty>
              ) : (
                <Rows aria-label={TEAM_COPY.invitations}>
                  {team.data.invitations.map((invitation) => (
                    <InvitationRow key={invitation.id} invitation={invitation} onLink={showLink} />
                  ))}
                </Rows>
              )}
            </>
          )}
        </>
      )}
      <InviteDialog open={inviting} onClose={() => setInviting(false)} onCreated={showLink} />
      {editing && <RightsDialog employee={editing} onClose={() => setEditing(null)} />}
      {revoking && <RevokeDialog employee={revoking} onClose={() => setRevoking(null)} />}
      {link && <LinkDialog token={link} onClose={() => setLink(null)} />}
    </Box>
  );
}
