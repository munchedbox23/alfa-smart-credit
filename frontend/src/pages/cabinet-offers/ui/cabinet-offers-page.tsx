import type { CSSProperties } from "react";

import { usePersonalOffers } from "@entities/credit-product";
import { useSession } from "@entities/session";
import { LANDING_SECTION_IDS } from "@shared/constants";
import { formatCompactMoney } from "@shared/lib";
import { CABINET_PATHS } from "@shared/routes";
import { ActionButton, ActionLink, AssistantBand, PageHeading, PageLoader } from "@shared/ui";

import { FALLBACK_LIMIT, OFFERS_COPY } from "../constants";
import { OfferCard } from "./offer-card";
import { Cards, ContextCard, ContextText, ContextTitle, Footer, Footnote, Page } from "./styles";

const MONTHS_IN_HALF_YEAR = 6;

function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function CabinetOffersPage() {
  const { user } = useSession();
  const offers = usePersonalOffers();

  if (offers.isPending) {
    return <PageLoader label="Подбираем варианты…" />;
  }

  if (offers.isError) {
    return (
      <Page>
        <ContextText>{OFFERS_COPY.error}</ContextText>
        <div>
          <ActionButton variant="secondary" onClick={() => void offers.refetch()}>
            {OFFERS_COPY.retry}
          </ActionButton>
        </div>
      </Page>
    );
  }

  const { products, task, recommendations, source } = offers.data;
  const financials = user?.company?.financials;
  const cards =
    recommendations.length > 0
      ? recommendations.map((recommendation) => ({
          product: recommendation.product,
          badge: recommendation.badge,
          reason: recommendation.reason,
          amount: recommendation.amount,
          termMonths: recommendation.termMonths,
          approvalProbability: recommendation.approvalProbability,
          eligible: recommendation.eligible,
        }))
      : products
          .filter((product) => product.personalLimit !== undefined)
          .slice(0, FALLBACK_LIMIT)
          .map((product) => ({
            product,
            badge: OFFERS_COPY.fallbackBadge,
            reason: product.description,
            amount: Math.min(product.personalLimit ?? product.maxAmount, product.maxAmount),
            termMonths: product.terms[0],
          }));

  return (
    <Page>
      <PageHeading
        eyebrow={OFFERS_COPY.eyebrow}
        title={`Варианты для ${user?.companyName ?? "вашей компании"}`}
        description={OFFERS_COPY.description}
      />
      {task && financials && (
        <ContextCard>
          <ContextTitle>Задача: {lowerFirst(task.title)}</ContextTitle>
          <ContextText>
            {[
              financials.confirmedMonthlyReceipts !== undefined &&
                `Поступления ${formatCompactMoney(financials.confirmedMonthlyReceipts, 1)}/мес.`,
              financials.monthlyOperatingExpenses !== undefined &&
                `расходы ${formatCompactMoney(financials.monthlyOperatingExpenses, 1)}/мес.`,
              `подтверждённые сведения за ${MONTHS_IN_HALF_YEAR} месяцев`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </ContextText>
        </ContextCard>
      )}
      <Cards style={{ "--offer-columns": Math.min(cards.length, 3) } as CSSProperties}>
        {cards.map((card) => (
          <OfferCard key={card.product.id} {...card} />
        ))}
      </Cards>
      <AssistantBand
        compact
        title={OFFERS_COPY.assistantTitle}
        description={OFFERS_COPY.assistantDescription}
        action={
          <ActionLink to={`${CABINET_PATHS.assistant}?ask=why`} block>
            {OFFERS_COPY.assistantAction}
          </ActionLink>
        }
      />
      <Footer>
        <Footnote>
          {OFFERS_COPY.footnote}
          {source === "ml" && ` ${OFFERS_COPY.mlFootnote}`}
        </Footnote>
        <div>
          <ActionLink variant="link" to="/" state={{ sectionId: LANDING_SECTION_IDS.products }}>
            {OFFERS_COPY.catalog}
          </ActionLink>
        </div>
      </Footer>
    </Page>
  );
}
