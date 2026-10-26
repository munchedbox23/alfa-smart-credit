import { HeroCreditCardsIllustration, LandingIcon } from "@shared/assets";
import { Container } from "@shared/styles";

import { CLIENT_BENEFITS } from "../model/constants";
import {
  BenefitItem,
  BenefitMark,
  Benefits,
  Eyebrow,
  Illustration,
  Panel,
  PanelText,
  PanelTitle,
} from "./styles";

export function ClientPanel() {
  return (
    <Panel $view="client">
      <Eyebrow>Альфа-Бизнес для малого бизнеса</Eyebrow>
      <Container>
        <PanelTitle>
          Финансирование
          <br />
          для ваших планов
        </PanelTitle>
        <PanelText>
          Подберите продукт, оформите заявку <br />и следите за решением в одном кабинете
        </PanelText>
      </Container>
      <Benefits>
        {CLIENT_BENEFITS.map((benefit) => (
          <BenefitItem key={benefit}>
            <BenefitMark>
              <LandingIcon name="check" size={20} />
            </BenefitMark>
            {benefit}
          </BenefitItem>
        ))}
      </Benefits>
      <Illustration>
        <HeroCreditCardsIllustration />
      </Illustration>
    </Panel>
  );
}
