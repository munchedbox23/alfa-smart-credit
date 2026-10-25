import { UiIcon } from "@shared/assets";
import { Container } from "@shared/styles";

import { SecurityNote, SecurityText, SecurityTitle } from "./styles";

export function StaffSecurityNote() {
  return (
    <SecurityNote>
      <UiIcon name="shield" size={32} />
      <Container>
        <SecurityTitle>Защищённый вход</SecurityTitle>
        <SecurityText>Доступ определяется вашей корпоративной ролью</SecurityText>
      </Container>
    </SecurityNote>
  );
}
