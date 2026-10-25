import { useState } from "react";

import type { ICreditApplication } from "@entities/credit-application";
import { formatMoney, formatMonths, formatRubles } from "@shared/lib";
import { ActionButton, CheckField } from "@shared/ui";

import { OFFER_COPY } from "../constants";
import { useSignOffer } from "../model";
import { OfferDocuments } from "./offer-documents";
import {
  Alert,
  Confirmations,
  Differs,
  Headline,
  Paragraphs,
  Payment,
  SideBox,
  SideTitle,
  SignAction,
  SigningBox,
} from "./styles";

interface IProps {
  application: ICreditApplication;
  companyName?: string;
}

export function SigningPanel(props: IProps) {
  const { application, companyName } = props;
  const { signing } = OFFER_COPY;
  const [reviewed, setReviewed] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const mutation = useSignOffer(application);
  const terms = application.disbursement?.terms;
  const requested = application.form;

  if (!terms) {
    return null;
  }

  const differs =
    requested.requestedAmount !== undefined &&
    (requested.requestedAmount !== terms.amount ||
      requested.requestedTermMonths !== terms.termMonths);

  return (
    <SigningBox>
      <Headline>
        {formatRubles(terms.amount)} · {formatMonths(terms.termMonths)} · {terms.annualRate}%
        годовых
      </Headline>
      <Payment>
        {terms.monthlyPayment
          ? `${signing.paymentPrefix} ${formatMoney(terms.monthlyPayment)} ${signing.perMonth}`
          : signing.limitNote}
      </Payment>
      {differs && requested.requestedAmount !== undefined && (
        <Differs>
          {signing.differsPrefix} вы просили {formatRubles(requested.requestedAmount)}
          {requested.requestedTermMonths ? ` · ${formatMonths(requested.requestedTermMonths)}` : ""}
          .
        </Differs>
      )}
      <OfferDocuments application={application} companyName={companyName} />
      <Confirmations>
        <CheckField
          label={signing.termsReviewed}
          checked={reviewed}
          onChange={(event) => setReviewed(event.target.checked)}
        />
        <CheckField
          label={signing.actionConfirmed}
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
      </Confirmations>
      {mutation.isError && <Alert role="alert">{signing.failure}</Alert>}
      <SignAction>
        <ActionButton
          block
          disabled={!reviewed || !confirmed}
          loading={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {signing.submit}
        </ActionButton>
      </SignAction>
    </SigningBox>
  );
}

export function SigningAside() {
  const { side } = OFFER_COPY.signing;

  return (
    <SideBox>
      <SideTitle>{side.title}</SideTitle>
      <Paragraphs>
        {side.lines.map((lines) => (
          <p key={lines[0]}>
            {lines.map((line, index) => (
              <span key={line}>
                {index > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
        ))}
      </Paragraphs>
    </SideBox>
  );
}
