import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";
import { Link } from "react-router-dom";

import { NotFoundIllustration } from "@shared/assets";

import { Actions, Content, ErrorCode, IllustrationFrame, Page, TextContent } from "./styles";

interface IProps {
  homePath: string;
}

const NOT_FOUND_CONFIG = {
  TITLE: "Ошибка 404",
  TEXT: "Страница не найдена",
  DESCRIPTION: `Возможно, в ссылке опечатка или страница переехала. Вернитесь на главную - там всё на
            месте`,
  BTN_TEXT: "На главную",
};

export function NotFoundPage(props: IProps) {
  const { homePath } = props;
  return (
    <Page>
      <Content>
        <ErrorCode>
          <Typography.Text view="primary-small" weight="medium">
            {NOT_FOUND_CONFIG.TITLE}
          </Typography.Text>
        </ErrorCode>
        <TextContent>
          <Typography.Title tag="h1" view="large" font="system">
            {NOT_FOUND_CONFIG.TEXT}
          </Typography.Title>
          <Typography.Text tag="p" view="primary-large" color="secondary">
            {NOT_FOUND_CONFIG.DESCRIPTION}
          </Typography.Text>
        </TextContent>
        <Actions>
          <Button Component={Link} href={homePath} view="accent" size={56}>
            {NOT_FOUND_CONFIG.BTN_TEXT}
          </Button>
        </Actions>
      </Content>
      <IllustrationFrame>
        <NotFoundIllustration />
      </IllustrationFrame>
    </Page>
  );
}
