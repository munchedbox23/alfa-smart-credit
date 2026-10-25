import { type IApplicationListItem, presentApplication } from "@entities/credit-application";
import { formatDayMonthTime, formatMonths, formatRubles } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, Chip } from "@shared/ui";

import { ActionSlot, Info, List, Row, StatusSlot, Summary, Title } from "./styles";

interface IProps {
  items: readonly IApplicationListItem[];
  canSign: boolean;
}

function describeRequest(item: IApplicationListItem) {
  const parts: string[] = [];

  if (item.requestedAmount !== undefined) {
    parts.push(formatRubles(item.requestedAmount));
  }
  if (item.requestedTermMonths !== undefined) {
    parts.push(formatMonths(item.requestedTermMonths));
  }
  if (item.status === "DRAFT") {
    parts.push(`черновик сохранён ${formatDayMonthTime(item.updatedAt)}`);
    return parts.join(" · ");
  }

  return parts.length > 0 ? `Запрошено ${parts.join(" · ")}` : "";
}

export function ApplicationList(props: IProps) {
  const { items, canSign } = props;

  return (
    <List>
      {items.map((item) => {
        const presentation = presentApplication(item, { canSign });
        const path =
          item.status === "DRAFT"
            ? CABINET_PATHS.editApplication(item.id)
            : CABINET_PATHS.application(item.id);

        return (
          <Row key={item.id}>
            <Info>
              <Title>{item.title}</Title>
              <Summary>{describeRequest(item)}</Summary>
            </Info>
            <StatusSlot>
              <Chip tone={presentation.tone}>{presentation.label}</Chip>
            </StatusSlot>
            <ActionSlot>
              <ActionLink to={path} variant="secondary" block>
                {presentation.actionLabel}
              </ActionLink>
            </ActionSlot>
          </Row>
        );
      })}
    </List>
  );
}
