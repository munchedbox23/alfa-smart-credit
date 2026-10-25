import type { ICreditApplication } from "@entities/credit-application";
import { calculateCredit } from "@entities/credit-product";
import { formatMoney, formatMonths, formatRubles } from "@shared/lib";

import { COMPARISON_COPY } from "../constants";
import { ComparisonBox, ComparisonTitle, Table, TableRow } from "./styles";

interface IProps {
  application: ICreditApplication;
}

export function TermsComparison(props: IProps) {
  const { application } = props;
  const offer = application.disbursement?.terms ?? application.decision?.approvedTerms;
  const { form } = application;

  if (!offer) {
    return null;
  }

  const requestedPayment =
    offer.monthlyPayment !== undefined && form.requestedAmount && form.requestedTermMonths
      ? calculateCredit(form.requestedAmount, form.requestedTermMonths, offer.annualRate).payment
      : undefined;

  const rows = [
    {
      label: COMPARISON_COPY.amount,
      requested: form.requestedAmount === undefined ? "—" : formatRubles(form.requestedAmount),
      offered: formatRubles(offer.amount),
      differs: form.requestedAmount !== offer.amount,
    },
    {
      label: COMPARISON_COPY.term,
      requested:
        form.requestedTermMonths === undefined ? "—" : formatMonths(form.requestedTermMonths),
      offered: formatMonths(offer.termMonths),
      differs: form.requestedTermMonths !== offer.termMonths,
    },
    {
      label: COMPARISON_COPY.rate,
      requested: `${COMPARISON_COPY.preliminary} ${offer.annualRate}%`,
      offered: `${offer.annualRate}% годовых`,
      differs: false,
    },
    ...(offer.monthlyPayment === undefined
      ? []
      : [
          {
            label: COMPARISON_COPY.payment,
            requested: requestedPayment === undefined ? "—" : formatMoney(requestedPayment),
            offered: formatMoney(offer.monthlyPayment),
            differs: false,
          },
        ]),
  ];

  return (
    <ComparisonBox>
      <ComparisonTitle>{application.product.name}</ComparisonTitle>
      <Table role="table" aria-label={COMPARISON_COPY.caption}>
        <TableRow $head role="row">
          <span />
          <span role="columnheader">{COMPARISON_COPY.requested}</span>
          <span role="columnheader">{COMPARISON_COPY.offered}</span>
        </TableRow>
        {rows.map((row) => (
          <TableRow key={row.label} $highlight={row.differs} role="row">
            <span role="rowheader">{row.label}</span>
            <span role="cell">{row.requested}</span>
            <span role="cell">{row.offered}</span>
          </TableRow>
        ))}
      </Table>
    </ComparisonBox>
  );
}
