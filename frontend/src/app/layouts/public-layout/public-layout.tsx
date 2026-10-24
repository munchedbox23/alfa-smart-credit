import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";
import { Link } from "react-router-dom";

import { BRAND_TEXT, LANDING_SECTION_IDS } from "@shared/constants";
import { useSectionNavigation } from "@shared/hooks";

import { RouteContent } from "../route-content";
import {
  Brand,
  BrandLetter,
  BrandName,
  Container,
  Content,
  Footer,
  FooterInner,
  Header,
  HeaderInner,
  Navigation,
} from "./styles";

interface IProps {
  homePath: string;
  cabinetPath: string;
  bankPath: string;
}

export function PublicLayout(props: IProps) {
  const { homePath, cabinetPath, bankPath } = props;
  const goToSection = useSectionNavigation(homePath);

  return (
    <Container>
      <Header>
        <HeaderInner>
          <Brand Component={Link} href={homePath} view="text" size={48}>
            <BrandLetter aria-hidden="true">А</BrandLetter>
            <BrandName>
              {BRAND_TEXT.headerName}
              <small>{BRAND_TEXT.headerCaption}</small>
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
          <Button Component={Link} href={cabinetPath} view="secondary" size={48}>
            Войти в кабинет
          </Button>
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
          <Button Component={Link} href={bankPath} view="text" size={40}>
            Вход для сотрудника банка ↗
          </Button>
        </FooterInner>
      </Footer>
    </Container>
  );
}
