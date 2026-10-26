import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";
import { Link } from "react-router-dom";

import { BRAND_TEXT, BUTTON_SIZE, LANDING_SECTION_IDS } from "@shared/constants";
import { useSectionNavigation } from "@shared/hooks";

import { RouteContent } from "../route-content";
import {
  Brand,
  BrandCaption,
  BrandLetter,
  BrandName,
  Container,
  Content,
  Footer,
  FooterInner,
  FooterLinks,
  Header,
  HeaderInner,
  LoginButton,
  Navigation,
} from "./styles";

interface IProps {
  homePath: string;
  cabinetPath: string;
  bankPath: string;
  privacyPath: string;
}

export function PublicLayout(props: IProps) {
  const { homePath, cabinetPath, bankPath, privacyPath } = props;
  const goToSection = useSectionNavigation(homePath);

  return (
    <Container>
      <Header>
        <HeaderInner>
          <Brand Component={Link} href={homePath} view="text" size={48}>
            <BrandLetter aria-hidden="true">А</BrandLetter>
            <BrandName>
              {BRAND_TEXT.headerName}
              <BrandCaption>{BRAND_TEXT.headerCaption}</BrandCaption>
            </BrandName>
          </Brand>
          <Navigation aria-label="Навигация по странице">
            <Button view="text" size={40} onClick={() => goToSection(LANDING_SECTION_IDS.products)}>
              Продукты
            </Button>
            <Button
              view="text"
              size={40}
              onClick={() => goToSection(LANDING_SECTION_IDS.calculator)}
            >
              Рассчитать
            </Button>
            <Button view="text" size={40} onClick={() => goToSection(LANDING_SECTION_IDS.steps)}>
              Как получить
            </Button>
          </Navigation>
          <LoginButton
            Component={Link}
            href={cabinetPath}
            view="secondary"
            size={BUTTON_SIZE.medium}
          >
            Войти в кабинет
          </LoginButton>
        </HeaderInner>
      </Header>
      <Content>
        <RouteContent />
      </Content>
      <Footer>
        <FooterInner>
          <Typography.Text view="primary-small" color="secondary">
            {BRAND_TEXT.footerName}
            <br />
            {BRAND_TEXT.footerCaption}
          </Typography.Text>
          <FooterLinks>
            <Button Component={Link} href={privacyPath} view="text" size={BUTTON_SIZE.small}>
              Обработка персональных данных
            </Button>
            <Button Component={Link} href={bankPath} view="text" size={BUTTON_SIZE.small}>
              Вход для сотрудника банка ↗
            </Button>
          </FooterLinks>
        </FooterInner>
      </Footer>
    </Container>
  );
}
