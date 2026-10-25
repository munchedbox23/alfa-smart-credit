import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";
import { Link, NavLink } from "react-router-dom";

import { useSession } from "@entities/session";
import { BRAND_TEXT } from "@shared/constants";

import { Container, Navigation, NavigationButton } from "./styles";

const BUTTON_SIZE = {
  small: 40,
  medium: 48,
} as const;

export interface ISidebarItem {
  title: string;
  to: string;
}

interface IProps {
  title: string;
  homePath: string;
  items: readonly ISidebarItem[];
}

export function AppSidebar(props: IProps) {
  const { title, homePath, items } = props;
  const { user, signOut } = useSession();

  return (
    <Container>
      <Button Component={Link} href={homePath} view="text" size={BUTTON_SIZE.small}>
        <Typography.Text color="accent" weight="bold">
          {BRAND_TEXT.sidebarName}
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
            size={BUTTON_SIZE.medium}
            block
            textResizing="fill"
          >
            {itemTitle}
          </NavigationButton>
        ))}
      </Navigation>
      <Button Component={Link} href={homePath} view="text" size={BUTTON_SIZE.small}>
        На главную
      </Button>
      {user && (
        <>
          <Typography.Text view="primary-small" color="secondary">
            {user.fullName}
          </Typography.Text>
          <Button view="secondary" size={BUTTON_SIZE.small} onClick={signOut}>
            Выйти
          </Button>
        </>
      )}
    </Container>
  );
}
