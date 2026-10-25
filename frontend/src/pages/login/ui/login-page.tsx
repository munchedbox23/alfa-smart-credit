import { useState } from "react";

import { Navigate, useLocation } from "react-router-dom";

import { useSession } from "@entities/session";
import { LoginForm } from "@features/login-form";
import { UiIcon } from "@shared/assets";
import type { UserRole } from "@shared/types";
import { BrandLogo, PageLoader } from "@shared/ui";

import type { LoginTab } from "../model/constants";
import { ClientPanel } from "./client-panel";
import { RoleTabs } from "./role-tabs";
import { StaffPanel } from "./staff-panel";
import { StaffSecurityNote } from "./staff-security-note";
import {
  BackLink,
  BackLinkLabel,
  Card,
  DesktopText,
  Header,
  Heading,
  Lead,
  Main,
  MobileText,
  Page,
  Subtitle,
  Title,
} from "./styles";

interface IProps {
  homePath: string;
  privacyPath: string;
  rolePaths: Record<UserRole, string>;
}

interface ILocationState {
  from?: string;
}

export function LoginPage(props: IProps) {
  const { homePath, privacyPath, rolePaths } = props;
  const { user, status } = useSession();
  const location = useLocation();
  const from = (location.state as ILocationState | null)?.from;
  const [tab, setTab] = useState<LoginTab>(() =>
    from?.startsWith(rolePaths.MANAGER) ? "staff" : "client",
  );

  if (status === "loading") {
    return <PageLoader label="Проверяем вход…" fullPage />;
  }

  if (user) {
    const homeForRole = rolePaths[user.role];
    const target = from?.startsWith(homeForRole) ? from : homeForRole;

    return <Navigate to={target} replace />;
  }

  const isStaff = tab === "staff";

  return (
    <Page>
      <Header>
        <BrandLogo />
        <BackLink to={homePath}>
          <UiIcon name="arrowLeft" />
          <BackLinkLabel>Вернуться на главную</BackLinkLabel>
        </BackLink>
      </Header>
      <Main>
        {isStaff ? <StaffPanel /> : <ClientPanel />}
        <Card aria-labelledby="login-title">
          <Heading>
            <Title id="login-title">
              <DesktopText>Вход в кабинет</DesktopText>
              <MobileText>{isStaff ? "Вход для сотрудника" : "Вход для бизнеса"}</MobileText>
            </Title>
            <Subtitle>
              <DesktopText>
                {isStaff ? "Войдите в рабочий кабинет" : "Войдите как представитель бизнеса"}
              </DesktopText>
              <MobileText>
                {isStaff
                  ? "Доступ только для сотрудников Альфа-Банка"
                  : "Для ИП, руководителя или уполномоченного представителя компании"}
              </MobileText>
            </Subtitle>
          </Heading>
          <RoleTabs value={tab} onChange={setTab} />
          {!isStaff && <Lead>Для ИП, руководителя или уполномоченного представителя компании</Lead>}
          <LoginForm key={tab} variant={tab} privacyPath={privacyPath} />
          {isStaff && <StaffSecurityNote />}
        </Card>
      </Main>
    </Page>
  );
}
