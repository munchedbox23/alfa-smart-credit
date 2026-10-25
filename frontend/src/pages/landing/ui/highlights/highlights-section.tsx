import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";
import { Link } from "react-router-dom";

import {
  AssistantMessagesIllustration,
  BusinessDataIllustration,
  LandingIcon,
} from "@shared/assets";
import { BUTTON_SIZE, LANDING_SECTION_IDS } from "@shared/constants";

import { Section } from "../styles";
import {
  HighlightCard,
  HighlightContent,
  HighlightGrid,
  HighlightIllustration,
  HighlightText,
} from "./styles";

interface IProps {
  cabinetPath: string;
}

export function HighlightsSection(props: IProps) {
  const { cabinetPath } = props;

  return (
    <Section id={LANDING_SECTION_IDS.assistant}>
      <HighlightGrid>
        <HighlightCard $view="violet">
          <HighlightIllustration>
            <BusinessDataIllustration />
          </HighlightIllustration>
          <HighlightContent>
            <Typography.Title tag="h3" view="small" font="system" weight="medium">
              Данные бизнеса уже под рукой
            </Typography.Title>
            <HighlightText>
              Реквизиты подставятся из профиля банка <br />
              Останется проверить их и описать задачу
            </HighlightText>
          </HighlightContent>
        </HighlightCard>
        <HighlightCard $view="peach">
          <HighlightIllustration>
            <AssistantMessagesIllustration />
          </HighlightIllustration>
          <HighlightContent>
            <Typography.Title tag="h3" view="small" font="system" weight="medium">
              Поможем разобраться
            </Typography.Title>
            <HighlightText>
              Войдите в кабинет: ассистент объяснит <br />
              условия и подскажет, как подать заявку
            </HighlightText>
            <Button
              Component={Link}
              href={cabinetPath}
              view="text"
              size={BUTTON_SIZE.small}
              rightAddons={<LandingIcon name="arrow" />}
            >
              Войти и получить помощь
            </Button>
          </HighlightContent>
        </HighlightCard>
      </HighlightGrid>
    </Section>
  );
}
