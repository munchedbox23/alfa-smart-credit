import { Button } from "@alfalab/core-components-button";

import { formatEffectiveDate, usePrivacyDocument } from "@entities/legal-document";
import { BUTTON_SIZE } from "@shared/constants";
import { PageLoader } from "@shared/ui";

import {
  Article,
  List,
  ListItem,
  Notice,
  Page,
  Paragraph,
  Revision,
  Section,
  SectionTitle,
  Title,
} from "./styles";

export function PrivacyPage() {
  const { data: document, isPending, isError, refetch } = usePrivacyDocument();

  if (isPending) {
    return <PageLoader label="Загружаем документ…" />;
  }

  if (isError) {
    return (
      <Page>
        <Article>
          <Title>Не удалось загрузить документ</Title>
          <Revision>Проверьте соединение и попробуйте ещё раз</Revision>
          <Button view="secondary" size={BUTTON_SIZE.medium} onClick={() => void refetch()}>
            Повторить
          </Button>
        </Article>
      </Page>
    );
  }

  return (
    <Page>
      <Article>
        <Title>{document.title}</Title>
        <Revision>
          Редакция {document.version} от {formatEffectiveDate(document.effectiveFrom)}
        </Revision>
        {document.notice && <Notice>{document.notice}</Notice>}
        {document.sections.map((section) => (
          <Section key={section.title}>
            <SectionTitle>{section.title}</SectionTitle>
            {section.blocks.map((block) =>
              block.type === "paragraph" ? (
                <Paragraph key={block.text}>{block.text}</Paragraph>
              ) : (
                <List key={block.items.join()}>
                  {block.items.map((item) => (
                    <ListItem key={item}>{item}</ListItem>
                  ))}
                </List>
              ),
            )}
          </Section>
        ))}
      </Article>
    </Page>
  );
}
