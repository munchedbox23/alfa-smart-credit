import { type FormEvent, useEffect, useRef, useState } from "react";

import { type IRecommendation, getProductTitle } from "@entities/credit-product";
import { UiIcon } from "@shared/assets";
import { formatCompactMoney } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, AssistantMark } from "@shared/ui";

import { ASSISTANT_COPY, type AssistantAsk, KNOWN_ASKS, QUICK_QUESTIONS } from "../constants";
import { explainRecommendation, plainText } from "../lib";
import { useAssistantChat } from "../model";
import { EvidenceBlock } from "./evidence-block";
import {
  Actions,
  AssistantBubble,
  Chat,
  ClearButton,
  Column,
  Composer,
  ComposerInput,
  Head,
  HeadTitle,
  Headline,
  Note,
  QuickChip,
  QuickRow,
  Reasons,
  ReasonsTitle,
  SendButton,
  Thread,
  Typing,
  UserBubble,
} from "./styles";

const MARK_SIZE = 36;
const SEND_ICON_SIZE = 22;

interface IProps {
  recommendation?: IRecommendation;
  taskTitle?: string;
  hasConfirmedReceipts: boolean;
  initialAsk?: string;
  applicationId?: string;
}

function isKnownAsk(value?: string): value is AssistantAsk {
  return KNOWN_ASKS.includes(value as AssistantAsk);
}

export function AssistantChat(props: IProps) {
  const { recommendation, taskTitle, hasConfirmedReceipts, initialAsk, applicationId } = props;
  const chat = useAssistantChat(applicationId);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const handledAsk = useRef<string | undefined>(undefined);

  const productTitle = recommendation ? getProductTitle(recommendation.product, "form") : "";
  const answer = recommendation
    ? explainRecommendation(recommendation, { hasConfirmedReceipts }, productTitle)
    : undefined;
  const question =
    recommendation && taskTitle
      ? `Нужно ${formatCompactMoney(recommendation.amount, 1)} на ${taskTitle.toLowerCase()}. Какой вариант выбрать?`
      : undefined;

  useEffect(() => {
    if (handledAsk.current === initialAsk || !isKnownAsk(initialAsk)) {
      return;
    }
    handledAsk.current = initialAsk;

    if (initialAsk === "why" && answer) {
      chat.addExchange(ASSISTANT_COPY.asks.why, [answer.headline, ...answer.reasons].join(" "));
    } else {
      chat.ask(ASSISTANT_COPY.asks[initialAsk]);
    }
  }, [answer, chat, initialAsk]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [chat.messages.length]);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (chat.ask(draft)) {
      setDraft("");
    }
  };

  return (
    <Column>
      <Chat>
        <Head>
          <AssistantMark size={MARK_SIZE} />
          <HeadTitle>{ASSISTANT_COPY.title}</HeadTitle>
          {chat.hasHistory && (
            <ClearButton type="button" disabled={chat.isClearing} onClick={chat.clearHistory}>
              {ASSISTANT_COPY.clearHistory}
            </ClearButton>
          )}
        </Head>
        <Thread aria-live="polite">
          {question && answer && recommendation ? (
            <>
              <UserBubble>{question}</UserBubble>
              <AssistantBubble>
                <Headline>{answer.headline}</Headline>
                <ReasonsTitle>{ASSISTANT_COPY.whyTitle}</ReasonsTitle>
                <Reasons>
                  {answer.reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </Reasons>
                <p>{ASSISTANT_COPY.notApproval}</p>
              </AssistantBubble>
              <Actions>
                <ActionLink variant="link" to={CABINET_PATHS.offers}>
                  {ASSISTANT_COPY.compare}
                </ActionLink>
                <ActionLink
                  to={CABINET_PATHS.newApplication({
                    productId: recommendation.product.id,
                    amount: recommendation.amount,
                    term: recommendation.termMonths,
                  })}
                  block
                >
                  {ASSISTANT_COPY.draftPrefix} {formatCompactMoney(recommendation.amount, 1)}
                </ActionLink>
                <Note>{ASSISTANT_COPY.draftNote}</Note>
              </Actions>
            </>
          ) : (
            <AssistantBubble>{ASSISTANT_COPY.greeting}</AssistantBubble>
          )}
          {chat.messages.map((item) =>
            item.author === "user" ? (
              <UserBubble key={item.id}>{item.text}</UserBubble>
            ) : (
              <AssistantBubble key={item.id}>
                <p>{plainText(item.text)}</p>
                {item.evidence && <EvidenceBlock evidence={item.evidence} />}
                {item.source && item.source !== "mock" && (
                  <Note>
                    {item.source === "demo_stub"
                      ? ASSISTANT_COPY.stubSource
                      : ASSISTANT_COPY.fallbackSource}
                  </Note>
                )}
              </AssistantBubble>
            ),
          )}
          {chat.isSending && <Typing>{ASSISTANT_COPY.thinking}</Typing>}
          <div ref={endRef} />
        </Thread>
      </Chat>
      <QuickRow aria-label="Частые вопросы">
        {QUICK_QUESTIONS.map((item) => (
          <QuickChip
            key={item.question}
            type="button"
            onClick={() => chat.addExchange(item.question, item.answer)}
          >
            {item.question}
          </QuickChip>
        ))}
      </QuickRow>
      <Composer onSubmit={submit}>
        <ComposerInput
          value={draft}
          placeholder={ASSISTANT_COPY.placeholder}
          aria-label={ASSISTANT_COPY.placeholder}
          onChange={(event) => setDraft(event.target.value)}
        />
        <SendButton
          type="submit"
          aria-label={ASSISTANT_COPY.send}
          disabled={!draft.trim() || chat.isSending}
        >
          <UiIcon name="send" size={SEND_ICON_SIZE} />
        </SendButton>
      </Composer>
    </Column>
  );
}

export function AssistantDisclaimer() {
  return <Note>{ASSISTANT_COPY.disclaimer}</Note>;
}
