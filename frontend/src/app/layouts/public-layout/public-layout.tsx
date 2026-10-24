import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";
import { Link } from "react-router-dom";

import { RouteContent } from "../route-content";
import { Container, Content, Footer, Header } from "./styles";

interface IProps {
  homePath: string;
}

export function PublicLayout(props: IProps) {
  const { homePath } = props;
  return (
    <Container>
      <Header>
        <Button Component={Link} href={homePath} view="text" size={40}>
          <Typography.Text color="accent" weight="bold">
            Альфа · Для бизнеса
          </Typography.Text>
        </Button>
        <Typography.Text view="primary-small" color="secondary">
          Кредитный кабинет
        </Typography.Text>
      </Header>
      <Content>
        <RouteContent />
      </Content>
      <Footer>
        <Typography.Text view="primary-small" color="secondary">
          Финансирование для вашего бизнеса
        </Typography.Text>
      </Footer>
    </Container>
  );
}
