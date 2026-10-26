import { useState } from "react";

import { APPLICATION_PURPOSE_LABELS, type IApplicationForm } from "@entities/credit-application";
import { type ICreditProduct, calculateCredit, getProductTitle } from "@entities/credit-product";
import type { ISessionUser } from "@entities/session";
import {
  formatDayMonth,
  formatLongDate,
  formatMoney,
  formatMonths,
  formatRubles,
} from "@shared/lib";
import { ActionButton, CheckField, PageHeading, Stepper } from "@shared/ui";

import { STEPPER_LABELS, WIZARD_COPY } from "../constants";
import {
  ActionSlot,
  Actions,
  Alert,
  Aside,
  CardTitle,
  Columns,
  Footnote,
  Main,
  NextCard,
  NextList,
  Page,
  ReviewCard,
  Summary,
  SummaryLabel,
  SummaryRow,
  SummaryValue,
} from "./styles";

interface IProps {
  user: ISessionUser;
  product: ICreditProduct;
  form: IApplicationForm;
  failure?: string;
  isSubmitting: boolean;
  canSubmit: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

const EDIT_WIDTH = 272;
const SUBMIT_WIDTH = 284;

function describeRequest(form: IApplicationForm) {
  const parts = [
    form.requestedAmount === undefined ? undefined : formatRubles(form.requestedAmount),
    form.requestedTermMonths === undefined ? undefined : formatMonths(form.requestedTermMonths),
    form.notUrgent || !form.fundsNeededBy
      ? undefined
      : `нужно ${formatDayMonth(form.fundsNeededBy)}`,
  ];

  return parts.filter(Boolean).join(" · ");
}

export function ReviewStep(props: IProps) {
  const { user, product, form, failure, isSubmitting, canSubmit, onBack, onSubmit } = props;
  const [confirmed, setConfirmed] = useState(false);
  const { review } = WIZARD_COPY;
  const period = user.company?.financials?.period;
  const need = form.needText ?? (form.needPurpose && APPLICATION_PURPOSE_LABELS[form.needPurpose]);
  const payment =
    product.hasAnnuity && form.requestedAmount && form.requestedTermMonths
      ? calculateCredit(form.requestedAmount, form.requestedTermMonths, product.rate).payment
      : undefined;

  const rows: { label: string; value: string }[] = [
    { label: review.rows.company, value: `${user.companyName} · ${review.fromProfile}` },
    {
      label: review.rows.representative,
      value: `${user.fullName} · ${canSubmit ? review.rightConfirmed : review.rightMissing}`,
    },
    { label: review.rows.product, value: getProductTitle(product, "form") },
    ...(need ? [{ label: review.rows.need, value: need }] : []),
    { label: review.rows.request, value: describeRequest(form) },
    ...(form.collateralAvailable && form.collateralType
      ? [
          {
            label: review.rows.collateral,
            value: `${form.collateralType}${form.estimatedCollateralValue ? ` · заявлено ${formatRubles(form.estimatedCollateralValue)}` : ""}`,
          },
        ]
      : []),
    ...(form.trancheTermMonths
      ? [{ label: review.rows.tranche, value: formatMonths(form.trancheTermMonths) }]
      : []),
    ...(form.expectedReceiptAmount && form.expectedReceiptDate
      ? [
          {
            label: review.rows.receipt,
            value: `${formatRubles(form.expectedReceiptAmount)} · ${formatLongDate(form.expectedReceiptDate)}`,
          },
        ]
      : []),
    ...(period
      ? [{ label: review.rows.finance, value: `${review.financeConfirmed} ${period}` }]
      : []),
  ];

  return (
    <Page>
      <PageHeading eyebrow={review.eyebrow} title={review.title} description={review.description} />
      <Stepper steps={STEPPER_LABELS} current={2} label="Шаги заявки" />
      <Columns>
        <Main>
          <ReviewCard>
            <Summary>
              {rows.map(({ label, value }) => (
                <SummaryRow key={label}>
                  <SummaryLabel>{label}</SummaryLabel>
                  <SummaryValue>{value}</SummaryValue>
                </SummaryRow>
              ))}
            </Summary>
            <CheckField
              label={review.confirm}
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            {failure && <Alert role="alert">{failure}</Alert>}
          </ReviewCard>
          <Actions>
            <ActionSlot $width={EDIT_WIDTH}>
              <ActionButton variant="secondary" block onClick={onBack}>
                {review.edit}
              </ActionButton>
            </ActionSlot>
            <ActionSlot $width={SUBMIT_WIDTH}>
              <ActionButton
                block
                disabled={canSubmit && !confirmed}
                loading={isSubmitting}
                onClick={onSubmit}
              >
                {canSubmit ? review.submit : review.saveForSubmitter}
              </ActionButton>
            </ActionSlot>
          </Actions>
          {!canSubmit && <Footnote>{review.noSubmitRight}</Footnote>}
          {payment !== undefined && (
            <Footnote>
              {review.paymentNote} {formatMoney(payment)}/мес. {review.paymentDisclaimer}
            </Footnote>
          )}
        </Main>
        <Aside>
          <NextCard>
            <CardTitle as="h2">{review.nextTitle}</CardTitle>
            <NextList>
              {review.nextSteps.map((step, index) => (
                <li key={step}>
                  {index + 1}. {step}
                </li>
              ))}
            </NextList>
            <Footnote>{review.notApproval}</Footnote>
          </NextCard>
        </Aside>
      </Columns>
    </Page>
  );
}
