import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, AssistantMark } from "@shared/ui";

import { OVERVIEW_COPY } from "../constants";
import {
  AsideAction,
  AsideBox,
  AsideHead,
  AsideHeadline,
  AsideLink,
  AsideName,
  AsideText,
  CardTitle,
  WhyBox,
  WhyLine,
  WhyText,
} from "./styles";

const MARK_SIZE = 36;
const WHY_QUESTION = "?ask=why";

export function AssistantAside() {
  const { assistant, why } = OVERVIEW_COPY;

  return (
    <>
      <AsideBox>
        <AsideHead>
          <AssistantMark size={MARK_SIZE} />
          <AsideName>{assistant.title}</AsideName>
        </AsideHead>
        <AsideHeadline>{assistant.headline}</AsideHeadline>
        <AsideText>{assistant.description}</AsideText>
        <AsideAction>
          <ActionLink to={CABINET_PATHS.assistant} block>
            {assistant.action}
          </ActionLink>
        </AsideAction>
        <AsideLink>
          <ActionLink to={`${CABINET_PATHS.assistant}${WHY_QUESTION}`} variant="link">
            {assistant.why}
          </ActionLink>
        </AsideLink>
      </AsideBox>
      <WhyBox>
        <CardTitle as="h3">{why.title}</CardTitle>
        <WhyText>
          {why.lines.map((line) => (
            <WhyLine key={line}>{line}</WhyLine>
          ))}
        </WhyText>
      </WhyBox>
    </>
  );
}
