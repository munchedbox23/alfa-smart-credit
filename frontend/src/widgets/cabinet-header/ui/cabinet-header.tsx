import { describeAccess, useSession } from "@entities/session";
import { NotificationCenter } from "@features/notification-center";
import { UiIcon } from "@shared/assets";
import { AssistantMark, BrandLogo } from "@shared/ui";

import {
  Account,
  AccountCompany,
  AccountPerson,
  Actions,
  AssistantLabel,
  AssistantLauncher,
  Brand,
  Container,
  LogoutButton,
  LogoutLabel,
} from "./styles";

const LOGOUT_ICON_SIZE = 18;

interface IProps {
  homePath: string;
  assistantPath: string;
}

export function CabinetHeader(props: IProps) {
  const { homePath, assistantPath } = props;
  const { user, signOut } = useSession();

  return (
    <Container>
      <Brand to={homePath} aria-label="Альфа · Бизнес, на главную кабинета">
        <BrandLogo />
      </Brand>
      <Actions>
        <AssistantLauncher to={assistantPath} aria-label="Бизнес-ассистент">
          <AssistantMark />
          <AssistantLabel>Бизнес-ассистент</AssistantLabel>
        </AssistantLauncher>
        <NotificationCenter audience="client" />
        {user && (
          <Account>
            <AccountCompany>{user.companyName}</AccountCompany>
            <AccountPerson>
              {user.fullName} · {describeAccess(user).roleTitle} · {describeAccess(user).rights}
            </AccountPerson>
          </Account>
        )}
        <LogoutButton type="button" onClick={signOut} aria-label="Выйти из кабинета">
          <UiIcon name="logout" size={LOGOUT_ICON_SIZE} />
          <LogoutLabel>Выйти</LogoutLabel>
        </LogoutButton>
      </Actions>
    </Container>
  );
}
