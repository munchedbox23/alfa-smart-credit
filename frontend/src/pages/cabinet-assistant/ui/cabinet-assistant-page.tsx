import { useSearchParams } from "react-router-dom";

import { usePersonalOffers } from "@entities/credit-product";
import { useSession } from "@entities/session";
import { AssistantChat, AssistantDisclaimer } from "@features/business-assistant";
import { formatCompactMoney, formatMonths } from "@shared/lib";
import { PageHeading, PageLoader } from "@shared/ui";

import { ASSISTANT_PAGE_COPY } from "../constants";
import {
  Basis,
  BasisNote,
  BasisTitle,
  Columns,
  Fact,
  FactLabel,
  FactValue,
  Facts,
  Page,
} from "./styles";

const ASK_QUERY = "ask";
const APPLICATION_QUERY = "application";

export function CabinetAssistantPage() {
  const { user } = useSession();
  const [searchParams] = useSearchParams();
  const offers = usePersonalOffers();
  const applicationId = searchParams.get(APPLICATION_QUERY) ?? undefined;

  if (offers.isPending) {
    return <PageLoader label="Готовим ассистента…" />;
  }

  const { labels } = ASSISTANT_PAGE_COPY;
  const financials = user?.company?.financials;
  const recommendation = offers.data?.recommendations[0];
  const task = offers.data?.task;
  const perMonth = (value?: number) =>
    value === undefined
      ? undefined
      : `${formatCompactMoney(value, 1)} ${ASSISTANT_PAGE_COPY.perMonth}`;

  const facts: { label: string; value?: string }[] = [
    { label: labels.task, value: task?.shortTitle ?? ASSISTANT_PAGE_COPY.noTask },
    ...(recommendation
      ? [
          {
            label: labels.request,
            value: `${formatCompactMoney(recommendation.amount, 1)} · ${formatMonths(recommendation.termMonths)}`,
          },
        ]
      : []),
    { label: labels.receipts, value: perMonth(financials?.confirmedMonthlyReceipts) },
    { label: labels.expenses, value: perMonth(financials?.monthlyOperatingExpenses) },
    { label: labels.debt, value: perMonth(financials?.knownMonthlyDebtPayment) },
  ].filter((fact) => fact.value !== undefined);

  return (
    <Page>
      <PageHeading
        eyebrow={ASSISTANT_PAGE_COPY.eyebrow}
        title={ASSISTANT_PAGE_COPY.title}
        description={`${user?.companyName} · сведения и выбранные параметры доступны в контексте диалога.`}
      />
      <Columns>
        <Basis>
          <BasisTitle>{ASSISTANT_PAGE_COPY.basisTitle}</BasisTitle>
          <Facts>
            {facts.map(({ label, value }) => (
              <Fact key={label}>
                <FactLabel>{label}</FactLabel>
                <FactValue>{value}</FactValue>
              </Fact>
            ))}
          </Facts>
          {financials && (
            <BasisNote>
              {ASSISTANT_PAGE_COPY.confirmed} {financials.period}.
            </BasisNote>
          )}
        </Basis>
        <AssistantChat
          applicationId={applicationId}
          recommendation={applicationId ? undefined : recommendation}
          taskTitle={task?.title}
          hasConfirmedReceipts={financials?.confirmedMonthlyReceipts !== undefined}
          initialAsk={searchParams.get(ASK_QUERY) ?? undefined}
        />
      </Columns>
      <AssistantDisclaimer />
    </Page>
  );
}
