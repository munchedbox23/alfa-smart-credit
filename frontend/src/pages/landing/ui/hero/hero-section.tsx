import { Button } from "@alfalab/core-components-button";

import { type ICreditProduct, calculateCredit } from "@entities/credit-product";
import { INITIAL_CALCULATOR_VALUES } from "@features/credit-calculator";
import { HeroCreditCardsIllustration, LandingIcon } from "@shared/assets";
import { BUTTON_SIZE, LANDING_SECTION_IDS } from "@shared/constants";
import { formatMoney, scrollToSection } from "@shared/lib";

import { Caption } from "../styles";
import {
  Eyebrow,
  Hero,
  HeroAccent,
  HeroActions,
  HeroArt,
  HeroArtCaption,
  HeroContent,
  HeroIllustration,
  HeroLead,
  HeroResult,
  HeroResultCaption,
  HeroResultLabel,
  HeroResultValue,
  HeroTitle,
} from "./styles";

interface IProps {
  featuredProduct?: ICreditProduct;
}

export function HeroSection(props: IProps) {
  const { featuredProduct } = props;
  const calculation = featuredProduct
    ? calculateCredit(
        INITIAL_CALCULATOR_VALUES.amount,
        INITIAL_CALCULATOR_VALUES.term,
        featuredProduct.rate,
      )
    : null;

  return (
    <Hero>
      <HeroContent>
        <Eyebrow>Малому бизнесу и ИП · клиентам банка</Eyebrow>
        <HeroTitle tag="h1" view="xlarge" font="system" weight="medium">
          Ваш бизнес
          <br />
          Ваши планы
          <br />
          <HeroAccent>Наше решение</HeroAccent>
        </HeroTitle>
        <HeroLead>
          Подберите финансирование под свою задачу <br />
          Рассчитайте платёж и продолжите оформление <br />в одном кабинете
        </HeroLead>
        <HeroActions>
          <Button
            view="accent"
            size={BUTTON_SIZE.medium}
            rightAddons={<LandingIcon name="arrow" />}
            onClick={() => scrollToSection(LANDING_SECTION_IDS.calculator)}
          >
            Рассчитать кредит
          </Button>
          <Button
            view="secondary"
            size={BUTTON_SIZE.medium}
            onClick={() => scrollToSection(LANDING_SECTION_IDS.products)}
          >
            Все продукты
          </Button>
        </HeroActions>
        <Caption>Предварительный расчёт доступен без входа</Caption>
      </HeroContent>
      <HeroArt aria-label="Пример предварительного расчёта кредита">
        <HeroArtCaption>От идеи — к следующему шагу</HeroArtCaption>
        <HeroIllustration>
          <HeroCreditCardsIllustration />
        </HeroIllustration>
        <HeroResult>
          <HeroResultLabel>
            {featuredProduct
              ? `${formatMoney(INITIAL_CALCULATOR_VALUES.amount, 0)} · ${INITIAL_CALCULATOR_VALUES.term} месяца · ставка от ${featuredProduct.rate}%`
              : "Загружаем условия продукта"}
          </HeroResultLabel>
          <HeroResultValue>{calculation ? formatMoney(calculation.payment) : "—"}</HeroResultValue>
          <HeroResultCaption>
            Примерный ежемесячный платёж
            <br />
            Расчёт по выбранным параметрам
          </HeroResultCaption>
        </HeroResult>
      </HeroArt>
    </Hero>
  );
}
