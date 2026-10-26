import "@fontsource/inter/cyrillic-400.css";
import "@fontsource/inter/cyrillic-700.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";

import { useLiveUpdates } from "@features/live-updates";
import { CabinetHeader } from "@widgets/cabinet-header";
import { CabinetSidebar, type ICabinetNavItem } from "@widgets/cabinet-sidebar";

import { RouteContent } from "../route-content";
import { Body, Container, Content, Main } from "./styles";

interface IProps {
  homePath: string;
  assistantPath: string;
  navigation: readonly ICabinetNavItem[];
  navigationNote: string;
}

export function CabinetLayout(props: IProps) {
  const { homePath, assistantPath, navigation, navigationNote } = props;

  useLiveUpdates();

  return (
    <Container>
      <CabinetHeader homePath={homePath} assistantPath={assistantPath} />
      <Body>
        <CabinetSidebar items={navigation} note={navigationNote} />
        <Main>
          <Content>
            <RouteContent />
          </Content>
        </Main>
      </Body>
    </Container>
  );
}
