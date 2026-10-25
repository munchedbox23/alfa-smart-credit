import { LandingIcon } from "@shared/assets";
import { ICON_SIZE } from "@shared/constants";
import { Text } from "@shared/styles";

import { Benefit, BenefitIcon, Benefits } from "./styles";

const BENEFITS = [
  "Расчёт без авторизации",
  "Данные из профиля банка",
  "Статус заявки в одном месте",
] as const;

export function BenefitsSection() {
  return (
    <Benefits aria-label="Преимущества кабинета">
      {BENEFITS.map((benefit) => (
        <Benefit key={benefit}>
          <BenefitIcon>
            <LandingIcon name="check" size={ICON_SIZE.small} />
          </BenefitIcon>
          <Text>{benefit}</Text>
        </Benefit>
      ))}
    </Benefits>
  );
}
