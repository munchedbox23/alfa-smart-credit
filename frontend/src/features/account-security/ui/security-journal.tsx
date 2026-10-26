import { useCompanyAudit } from "@entities/company-team";
import { formatDayMonthTime } from "@shared/lib";

import { AUDIT_ACTIONS, SECURITY_COPY } from "../constants";
import {
  Box,
  Empty,
  Entry,
  EntryDot,
  EntryMeta,
  EntryText,
  EntryTime,
  EntryTitle,
  Journal,
  Lead,
  Message,
  Title,
} from "./styles";

const WARNING_ACTIONS = new Set(["auth.login_failed", "employee.revoked"]);

export function SecurityJournal() {
  const audit = useCompanyAudit(true);
  const copy = SECURITY_COPY.journal;

  return (
    <Box>
      <div>
        <Title>{copy.title}</Title>
        <Lead>{copy.lead}</Lead>
      </div>
      {audit.isError && (
        <Message $tone="error" role="alert">
          {copy.error}
        </Message>
      )}
      {audit.data && audit.data.length === 0 && <Empty>{copy.empty}</Empty>}
      {audit.data && audit.data.length > 0 && (
        <Journal aria-label={copy.title}>
          {audit.data.map((entry) => (
            <Entry key={entry.id}>
              <EntryDot $warn={WARNING_ACTIONS.has(entry.action)} aria-hidden="true" />
              <EntryText>
                <EntryTitle>{AUDIT_ACTIONS[entry.action] ?? entry.action}</EntryTitle>
                {entry.actor && <EntryMeta>{entry.actor}</EntryMeta>}
              </EntryText>
              <EntryTime dateTime={entry.at}>{formatDayMonthTime(entry.at)}</EntryTime>
            </Entry>
          ))}
        </Journal>
      )}
    </Box>
  );
}
