import type { ReactNode } from "react";

import { formatCompactMoney, formatMoney } from "@shared/lib";

import { COMPANY_COPY, DEFAULT_FINANCIAL_SOURCE, FINANCIAL_SOURCE_LABELS } from "../constants";
import type { ICompanyFinancials } from "../model/types";
import { FinanceBox, FinanceLines, FinanceTitle, Line, Strong } from "./styles";

interface IProps {
  financials: ICompanyFinancials;
  changeAction?: ReactNode;
}

function money(value?: number) {
  return value === undefined ? COMPANY_COPY.finance.noData : formatCompactMoney(value, 1);
}

export function FinancialPicture(props: IProps) {
  const { financials, changeAction } = props;
  const { finance } = COMPANY_COPY;
  const source = FINANCIAL_SOURCE_LABELS[financials.source] ?? DEFAULT_FINANCIAL_SOURCE;

  return (
    <FinanceBox>
      <FinanceTitle>{finance.title}</FinanceTitle>
      <FinanceLines>
        <Line>
          {finance.receipts}:{" "}
          {financials.confirmedMonthlyReceipts === undefined
            ? finance.noData
            : `${formatMoney(financials.confirmedMonthlyReceipts, 0)}/мес.`}
        </Line>
        <Line>
          {finance.source}: {source} · {financials.period}
        </Line>
      </FinanceLines>
      <Strong>{finance.notRevenue}</Strong>
      <FinanceLines>
        <Line>{finance.confirmed}</Line>
        <Line>
          поступления {money(financials.confirmedMonthlyReceipts)} · расходы{" "}
          {money(financials.monthlyOperatingExpenses)} · платежи{" "}
          {money(financials.knownMonthlyDebtPayment)}.
        </Line>
      </FinanceLines>
      {changeAction}
    </FinanceBox>
  );
}
