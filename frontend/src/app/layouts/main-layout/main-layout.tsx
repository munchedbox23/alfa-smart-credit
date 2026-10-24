import { Typography } from "@alfalab/core-components-typography";

import { AppSidebar, type ISidebarItem } from "@widgets/sidebar";

import { RouteContent } from "../route-content";
import { Container, Content, Header, Workspace } from "./styles";

interface IProps {
  title: string;
  homePath: string;
  navigation: readonly ISidebarItem[];
}

export function MainLayout(props: IProps) {
  const { title, homePath, navigation } = props;
  return (
    <Container>
      <AppSidebar title={title} homePath={homePath} items={navigation} />
      <Workspace>
        <Header>
          <Typography.Text view="primary-medium" weight="medium">
            {title}
          </Typography.Text>
        </Header>
        <Content>
          <RouteContent />
        </Content>
      </Workspace>
    </Container>
  );
}
