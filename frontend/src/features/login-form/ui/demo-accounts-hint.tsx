import { DEMO_PASSWORD, type IDemoProfile, useDemoProfiles } from "@entities/demo-profile";
import type { UserRole } from "@shared/types";
import { InfoPopover } from "@shared/ui";

import { DemoItem, DemoItemHint, DemoList, DemoListItem, DemoNote, DemoTitle } from "./styles";

interface IProps {
  role: UserRole;
  onPick: (profile: Pick<IDemoProfile, "phone">) => void;
}

export function DemoAccountsHint(props: IProps) {
  const { role, onPick } = props;
  const { data: profiles = [], isPending, isError } = useDemoProfiles();
  const roleProfiles = profiles.filter((profile) => profile.role === role);

  return (
    <InfoPopover label="Тестовые учётные записи" align="end">
      <DemoTitle>Тестовые учётные записи</DemoTitle>
      <DemoNote>Нажмите на запись, чтобы подставить логин и пароль.</DemoNote>
      {isPending && <DemoNote>Загружаем список…</DemoNote>}
      {isError && <DemoNote>Не удалось загрузить список. Пароль демо: {DEMO_PASSWORD}</DemoNote>}
      <DemoList>
        {roleProfiles.map((profile) => (
          <DemoListItem key={profile.id}>
            <DemoItem type="button" onClick={() => onPick(profile)}>
              {profile.label}
              <DemoItemHint>
                {[profile.hint, profile.phone].filter(Boolean).join(" · ")}
              </DemoItemHint>
            </DemoItem>
          </DemoListItem>
        ))}
      </DemoList>
      <DemoNote>Пароль для всех: {DEMO_PASSWORD}</DemoNote>
    </InfoPopover>
  );
}
