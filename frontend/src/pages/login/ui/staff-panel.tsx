import { Container } from "@shared/styles";

import { SAMPLE_QUEUE } from "../model/constants";
import {
  Eyebrow,
  Panel,
  PanelText,
  PanelTitle,
  Queue,
  QueueAvatar,
  QueueBody,
  QueueCompany,
  QueueCount,
  QueueDetails,
  QueueHeader,
  QueueItem,
  QueueStatus,
  QueueTitle,
} from "./styles";

export function StaffPanel() {
  return (
    <Panel $view="staff">
      <Eyebrow>Рабочее место кредитного менеджера</Eyebrow>
      <Container>
        <PanelTitle>
          Заявки бизнеса
          <br />в едином потоке
        </PanelTitle>
        <PanelText>
          Проверки, документы и история решений <br />
          собраны в одной карточке заявки
        </PanelText>
      </Container>
      <Queue aria-hidden="true">
        <QueueHeader>
          <QueueTitle>На рассмотрении</QueueTitle>
          <QueueCount>12 заявок</QueueCount>
        </QueueHeader>
        {SAMPLE_QUEUE.map((item) => (
          <QueueItem key={item.company}>
            <QueueAvatar $tone={item.tone}>{item.initial}</QueueAvatar>
            <QueueBody>
              <QueueCompany>{item.company}</QueueCompany>
              <QueueDetails>{item.details}</QueueDetails>
            </QueueBody>
            <QueueStatus>{item.status}</QueueStatus>
          </QueueItem>
        ))}
      </Queue>
    </Panel>
  );
}
