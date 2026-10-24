import { useId } from "react";

import { Button } from "@alfalab/core-components-button";
import { Typography } from "@alfalab/core-components-typography";

import { Actions, Card, Illustration, Surface, TextContent } from "./styles";

interface IProps {
  onRetry: () => void;
  onGoHome: () => void;
  retryLabel?: string;
  fullPage?: boolean;
}

export function ErrorFallback(props: IProps) {
  const { onRetry, onGoHome, retryLabel = "Попробовать снова", fullPage = false } = props;
  const titleId = useId();

  return (
    <Surface as={fullPage ? "main" : "section"} $fullPage={fullPage}>
      <Card role="alert" aria-labelledby={titleId}>
        <Illustration viewBox="0 0 240 160" aria-hidden="true" focusable="false">
          <ellipse cx="120" cy="140" rx="82" ry="10" fill="currentColor" opacity="0.06" />
          <rect
            x="38"
            y="30"
            width="146"
            height="106"
            rx="22"
            fill="currentColor"
            opacity="0.08"
            transform="rotate(-9 111 83)"
          />
          <rect
            x="56"
            y="18"
            width="128"
            height="120"
            rx="22"
            fill="var(--color-light-base-bg-primary)"
            stroke="currentColor"
            strokeOpacity="0.12"
          />
          <path
            d="M79 47h44M79 65h70M79 83h52"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="170" cy="110" r="34" fill="var(--color-light-accent-primary)" />
          <path
            d="M170 92v19"
            stroke="var(--color-static-text-primary-light)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="170" cy="122" r="3" fill="var(--color-static-text-primary-light)" />
        </Illustration>
        <TextContent>
          <Typography.Title id={titleId} tag="h1" view="medium" font="system">
            Не получилось открыть страницу
          </Typography.Title>
          <Typography.Text tag="p" view="primary-medium" color="secondary">
            Попробуйте ещё раз. Если ошибка повторится, вернитесь на главную.
          </Typography.Text>
        </TextContent>
        <Actions>
          <Button view="accent" size={48} onClick={onRetry}>
            {retryLabel}
          </Button>
          <Button view="secondary" size={48} onClick={onGoHome}>
            На главную
          </Button>
        </Actions>
      </Card>
    </Surface>
  );
}
