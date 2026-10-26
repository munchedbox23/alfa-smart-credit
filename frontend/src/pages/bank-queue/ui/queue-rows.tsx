import { useNavigate } from "react-router-dom";

import { type IStaffRow, modelChip, rowLabel, rowTone } from "@entities/staff-application";
import { formatMonths, formatRubles, getInitials } from "@shared/lib";
import { BANK_PATHS } from "@shared/routes";
import { WorkTag } from "@shared/ui";

import { QUEUE_COPY } from "../constants";
import { ClaimButton } from "./claim-button";
import { SlaMeter } from "./sla-meter";
import {
  CardItem,
  CardMeta,
  CardTop,
  Cards,
  Cell,
  HeadCell,
  Inline,
  Owner,
  OwnerAvatar,
  Primary,
  Row,
  RowLink,
  Secondary,
  Stack,
  Table,
  TableWrap,
} from "./styles";

interface IProps {
  rows: readonly IStaffRow[];
  now: number;
}

function terms(row: IStaffRow) {
  if (row.requestedAmount === undefined) {
    return "—";
  }

  return formatRubles(row.requestedAmount);
}

function OwnerCell(props: { row: IStaffRow }) {
  const { row } = props;

  if (row.assignedManagerId) {
    return (
      <Owner>
        <OwnerAvatar $me={row.mine} aria-hidden="true">
          {getInitials(row.assignedTo ?? "?")}
        </OwnerAvatar>
        {row.mine ? QUEUE_COPY.you : row.assignedTo}
      </Owner>
    );
  }
  if (row.primaryAction === "claim") {
    return <ClaimButton id={row.id} />;
  }

  return <Secondary>{row.group === "done" ? "—" : QUEUE_COPY.unassigned}</Secondary>;
}

function Badges(props: { row: IStaffRow }) {
  const { row } = props;
  const model = modelChip(row);

  return (
    <Inline>
      {model && (
        <WorkTag $tone={model.tone} title={model.title}>
          {model.label}
        </WorkTag>
      )}
      {row.unreadChat > 0 && <WorkTag $tone="blue">{QUEUE_COPY.unread(row.unreadChat)}</WorkTag>}
      {row.technicalError && <WorkTag $tone="red">{QUEUE_COPY.technical}</WorkTag>}
    </Inline>
  );
}

export function QueueRows(props: IProps) {
  const { rows, now } = props;
  const navigate = useNavigate();
  const open = (id: string) => void navigate(BANK_PATHS.application(id));

  return (
    <>
      <TableWrap>
        <Table>
          <thead>
            <tr>
              <HeadCell>{QUEUE_COPY.columns.application}</HeadCell>
              <HeadCell>{QUEUE_COPY.columns.company}</HeadCell>
              <HeadCell>{QUEUE_COPY.columns.terms}</HeadCell>
              <HeadCell>{QUEUE_COPY.columns.status}</HeadCell>
              <HeadCell>{QUEUE_COPY.columns.owner}</HeadCell>
              <HeadCell>{QUEUE_COPY.columns.waiting}</HeadCell>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <Row key={row.id} $alert={row.slaBreached} onClick={() => open(row.id)}>
                <Cell>
                  <Stack>
                    <RowLink to={BANK_PATHS.application(row.id)}>№ {row.number}</RowLink>
                    <Secondary>{row.productName}</Secondary>
                    <Badges row={row} />
                  </Stack>
                </Cell>
                <Cell>
                  <Stack>
                    <Primary>{row.companyName}</Primary>
                    <Secondary>ИНН {row.companyInn}</Secondary>
                  </Stack>
                </Cell>
                <Cell>
                  <Stack>
                    <Primary>{terms(row)}</Primary>
                    <Secondary>
                      {row.requestedTermMonths ? formatMonths(row.requestedTermMonths) : "—"}
                    </Secondary>
                  </Stack>
                </Cell>
                <Cell>
                  <WorkTag $tone={rowTone(row)} $dot>
                    {rowLabel(row)}
                  </WorkTag>
                </Cell>
                <Cell>
                  <OwnerCell row={row} />
                </Cell>
                <Cell>
                  <SlaMeter
                    since={row.statusChangedAt}
                    now={now}
                    showSla={row.status === "MANUAL_REVIEW"}
                    breached={row.slaBreached}
                  />
                </Cell>
              </Row>
            ))}
          </tbody>
        </Table>
      </TableWrap>
      <Cards aria-label="Заявки">
        {rows.map((row) => (
          <CardItem key={row.id} $alert={row.slaBreached}>
            <CardTop>
              <RowLink to={BANK_PATHS.application(row.id)}>№ {row.number}</RowLink>
              <WorkTag $tone={rowTone(row)} $dot>
                {rowLabel(row)}
              </WorkTag>
            </CardTop>
            <Stack>
              <Primary>{row.companyName}</Primary>
              <Secondary>
                ИНН {row.companyInn} · {row.productName}
              </Secondary>
            </Stack>
            <CardMeta>
              <Primary>{terms(row)}</Primary>
              <Secondary>
                {row.requestedTermMonths ? formatMonths(row.requestedTermMonths) : ""}
              </Secondary>
              <Badges row={row} />
            </CardMeta>
            <CardMeta>
              <OwnerCell row={row} />
              <SlaMeter
                since={row.statusChangedAt}
                now={now}
                showSla={row.status === "MANUAL_REVIEW"}
                breached={row.slaBreached}
              />
            </CardMeta>
          </CardItem>
        ))}
      </Cards>
    </>
  );
}
