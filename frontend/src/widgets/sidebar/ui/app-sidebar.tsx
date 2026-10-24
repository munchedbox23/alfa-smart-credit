import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";
import { Link, NavLink } from "react-router-dom";

import { Container, Navigation, NavigationButton } from "./styles";

export type SidebarItem = {
  title: string;
  to: string;
};

type AppSidebarProps = {
  title: string;
  homePath: string;
  items: readonly SidebarItem[];
};

export function AppSidebar({ title, homePath, items }: AppSidebarProps) {
  return (
    <Container>
      <Button Component={Link} href={homePath} view="text" size={40}>
        <Typography.Text color="accent" weight="bold">
          Альфа · Для бизнеса
        </Typography.Text>
      </Button>
      <Typography.Text view="primary-small" color="secondary">
        {title}
      </Typography.Text>
      <Navigation aria-label="Меню кабинета">
        {items.map(({ title: itemTitle, to }) => (
          <NavigationButton
            key={to}
            Component={NavLink}
            href={to}
            view="transparent"
            size={48}
            block
            textResizing="fill"
          >
            {itemTitle}
          </NavigationButton>
        ))}
      </Navigation>
      <Button Component={Link} href={homePath} view="text" size={40}>
        На главную
      </Button>
    </Container>
  );
}
