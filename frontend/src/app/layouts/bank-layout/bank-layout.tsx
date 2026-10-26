import { type FormEvent, useState } from "react";

import "@fontsource/inter/cyrillic-400.css";
import "@fontsource/inter/cyrillic-700.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import { useLocation, useNavigate } from "react-router-dom";

import { useSession } from "@entities/session";
import { useLiveUpdates } from "@features/live-updates";
import { NotificationCenter } from "@features/notification-center";
import { UiIcon } from "@shared/assets";
import { BANK_SEARCH_PARAM } from "@shared/routes";
import { BankSidebar, type IBankNavItem } from "@widgets/bank-sidebar";

import { RouteContent } from "../route-content";
import {
  Column,
  Content,
  Greeting,
  Menu,
  Search,
  SearchIcon,
  SearchInput,
  Shell,
  Tools,
  Topbar,
} from "./styles";

interface IProps {
  homePath: string;
  navigation: readonly IBankNavItem[];
}

const ICON_SIZE = 18;
const EVENING_HOUR = 18;
const NIGHT_HOUR = 5;
const MORNING_HOUR = 12;

function greeting(fullName?: string) {
  const hour = new Date().getHours();
  const name = fullName?.split(" ")[0] ?? "";
  const phrase =
    hour >= EVENING_HOUR || hour < NIGHT_HOUR
      ? "Добрый вечер"
      : hour < MORNING_HOUR
        ? "Доброе утро"
        : "Добрый день";

  return name ? `${phrase}, ${name}` : phrase;
}

export function BankLayout(props: IProps) {
  const { homePath, navigation } = props;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useSession();
  const onQueue = pathname === homePath;
  useLiveUpdates();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  const search = (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    void navigate(text ? `${homePath}?${BANK_SEARCH_PARAM}=${encodeURIComponent(text)}` : homePath);
    setMenuOpen(false);
  };

  return (
    <Shell>
      <BankSidebar
        homePath={homePath}
        items={navigation}
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
      />
      <Column>
        <Topbar>
          <Menu
            type="button"
            aria-label="Открыть меню"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <UiIcon name="menu" size={ICON_SIZE} />
          </Menu>
          {onQueue ? (
            <Greeting>{greeting(user?.fullName)}</Greeting>
          ) : (
            <Search role="search" onSubmit={search}>
              <SearchIcon>
                <UiIcon name="search" size={ICON_SIZE} />
              </SearchIcon>
              <SearchInput
                type="search"
                value={query}
                placeholder="Найти заявку: номер, компания или ИНН"
                aria-label="Поиск заявки"
                onChange={(event) => setQuery(event.target.value)}
              />
            </Search>
          )}
          <Tools>
            <NotificationCenter audience="staff" />
          </Tools>
        </Topbar>
        <Content>
          <RouteContent />
        </Content>
      </Column>
    </Shell>
  );
}
