import { useState } from "react";

import type { ICreditApplication } from "@entities/credit-application";
import { formatMoney, formatMonths, formatRubles } from "@shared/lib";
import { Dialog } from "@shared/ui";

import { OFFER_COPY } from "../constants";
import { buildSchedule } from "../lib";
import {
  DocRow,
  DocView,
  DocumentButton,
  DocumentList,
  Prototype,
  Schedule,
  ScheduleScroll,
} from "./styles";

type DocumentKind = "contract" | "schedule" | "terms";

interface IProps {
  application: ICreditApplication;
  companyName?: string;
}

const KINDS: readonly DocumentKind[] = ["contract", "schedule", "terms"];

export function OfferDocuments(props: IProps) {
  const { application, companyName } = props;
  const [opened, setOpened] = useState<DocumentKind>();
  const { documents } = OFFER_COPY;
  const terms = application.disbursement?.terms;

  if (!terms) {
    return null;
  }

  const rows = terms.monthlyPayment
    ? buildSchedule(terms.amount, terms.termMonths, terms.annualRate)
    : [];
  const requested = application.form;
  const facts: [string, string][] = [
    ["Заёмщик", companyName ?? "—"],
    ["Продукт", application.product.name],
    [application.amountLabel, formatRubles(terms.amount)],
    [application.termLabel, formatMonths(terms.termMonths)],
    ["Ставка", `${terms.annualRate}% годовых`],
    ...(terms.monthlyPayment
      ? ([["Платёж в месяц", formatMoney(terms.monthlyPayment)]] as [string, string][])
      : []),
  ];

  return (
    <>
      <DocumentList>
        {KINDS.map((kind) => (
          <li key={kind}>
            <DocumentButton type="button" onClick={() => setOpened(kind)}>
              {documents[kind]} · {documents.view}
            </DocumentButton>
          </li>
        ))}
      </DocumentList>
      <Dialog
        open={opened !== undefined}
        title={opened ? documents[opened] : ""}
        onClose={() => setOpened(undefined)}
      >
        {opened === "schedule" ? (
          rows.length > 0 ? (
            <ScheduleScroll>
              <Schedule>
                <thead>
                  <tr>
                    <th>Месяц</th>
                    <th>Платёж</th>
                    <th>Основной долг</th>
                    <th>Проценты</th>
                    <th>Остаток</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.month}>
                      <td>{row.month}</td>
                      <td>{formatMoney(row.payment)}</td>
                      <td>{formatMoney(row.principal)}</td>
                      <td>{formatMoney(row.interest)}</td>
                      <td>{formatMoney(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </Schedule>
            </ScheduleScroll>
          ) : (
            <DocView>{documents.noSchedule}</DocView>
          )
        ) : (
          <DocView>
            {facts.map(([label, value]) => (
              <DocRow key={label}>
                <span>{label}</span>
                <span>{value}</span>
              </DocRow>
            ))}
            {opened === "terms" && requested.requestedAmount !== undefined && (
              <DocRow>
                <span>Вы запрашивали</span>
                <span>
                  {formatRubles(requested.requestedAmount)}
                  {requested.requestedTermMonths
                    ? ` · ${formatMonths(requested.requestedTermMonths)}`
                    : ""}
                </span>
              </DocRow>
            )}
          </DocView>
        )}
        <Prototype>{documents.prototype}</Prototype>
      </Dialog>
    </>
  );
}
