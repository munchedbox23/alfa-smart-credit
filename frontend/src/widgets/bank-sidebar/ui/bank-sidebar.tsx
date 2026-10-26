import { staffRole, useSession } from "@entities/session";
import { UiIcon, type UiIconName } from "@shared/assets";
import { getInitials } from "@shared/lib";

import { STAFF_RIGHTS, STAFF_ROLE_TITLES } from "../constants";
import {
  Account,
  Avatar,
  Brand,
  BrandCaption,
  BrandLetter,
  BrandName,
  BrandText,
  Logout,
  NavCount,
  NavItem,
  NavTitle,
  Navigation,
  Person,
  PersonName,
  PersonRole,
  PersonText,
  Rail,
  RightTag,
  Rights,
} from "./styles";

export interface IBankNavItem {
  title: string;
  to: string;
  icon: UiIconName;
  end?: boolean;
  count?: number;
}

interface IProps {
  homePath: string;
  items: readonly IBankNavItem[];
  open: boolean;
  onNavigate: () => void;
}

const NAV_ICON_SIZE = 20;
const LOGOUT_ICON_SIZE = 18;

export function BankSidebar(props: IProps) {
  const { homePath, items, open, onNavigate } = props;
  const { user, signOut } = useSession();

  return (
    <Rail $open={open} aria-label="Меню рабочего места">
      <Brand to={homePath} onClick={onNavigate} aria-label="Альфа · Бизнес — рабочее место банка">
        <BrandLetter aria-hidden="true">А</BrandLetter>
        <BrandText>
          <BrandName>Альфа · Бизнес</BrandName>
          <BrandCaption>Рабочее место банка</BrandCaption>
        </BrandText>
      </Brand>
      <Navigation aria-label="Разделы">
        <NavTitle>Разделы</NavTitle>
        {items.map(({ title, to, icon, end, count }) => (
          <NavItem key={to} to={to} end={end} onClick={onNavigate}>
            <UiIcon name={icon} size={NAV_ICON_SIZE} />
            {title}
            {count !== undefined && count > 0 && <NavCount>{count}</NavCount>}
          </NavItem>
        ))}
      </Navigation>
      {user && (
        <Account>
          <Person>
            <Avatar aria-hidden="true">{getInitials(user.fullName)}</Avatar>
            <PersonText>
              <PersonName>{user.fullName}</PersonName>
              <PersonRole>{STAFF_ROLE_TITLES[staffRole(user)]}</PersonRole>
            </PersonText>
          </Person>
          <Rights aria-label="Ваши полномочия">
            {STAFF_RIGHTS.filter(({ key }) =>
              key === "decide" ? user.canDecide : key === "policy" ? user.canManagePolicy : true,
            ).map(({ key, title }) => (
              <RightTag key={key}>{title}</RightTag>
            ))}
          </Rights>
          <Logout type="button" onClick={signOut}>
            <UiIcon name="logout" size={LOGOUT_ICON_SIZE} />
            Выйти
          </Logout>
        </Account>
      )}
    </Rail>
  );
}
