import { Container, NavItem, Navigation, Note } from "./styles";

export interface ICabinetNavItem {
  title: string;
  to: string;
  end?: boolean;
  muted?: boolean;
}

interface IProps {
  items: readonly ICabinetNavItem[];
  note: string;
}

export function CabinetSidebar(props: IProps) {
  const { items, note } = props;

  return (
    <Container>
      <Navigation aria-label="Меню кабинета">
        {items.map(({ title, to, end, muted = false }) => (
          <NavItem key={to} to={to} end={end} $muted={muted}>
            {title}
          </NavItem>
        ))}
      </Navigation>
      <Note>{note}</Note>
    </Container>
  );
}
