import type { IStaffCase } from "@entities/staff-application";
import { formatRubles } from "@shared/lib";
import { WorkCard, WorkHeading, WorkTag } from "@shared/ui";

import { calcPayment, coverageRatio } from "../lib";
import {
  Bar,
  BarLabel,
  BarRow,
  BarTrack,
  Bars,
  Gauge,
  GaugeFill,
  GaugeMark,
  GaugeText,
  GaugeTrack,
  Legend,
  Muted,
  Notice,
  RowText,
  RowTitle,
} from "./styles";

interface IProps {
  item: IStaffCase;
}

const METRICS = [
  { key: "receipts", formKey: "confirmed_monthly_receipts", title: "Поступления в месяц" },
  { key: "expenses", formKey: "monthly_operating_expenses", title: "Операционные расходы" },
  { key: "debt", formKey: "known_monthly_debt_payment", title: "Платежи по кредитам" },
] as const;

function clientValue(item: IStaffCase, formKey: string) {
  const raw = item.form[formKey];

  return raw === undefined ? undefined : Number(raw) / 100;
}

export function DataPanel(props: IProps) {
  const { item } = props;
  const { bankFinancials: bank } = item;
  const rows = METRICS.map(({ key, formKey, title }) => ({
    title,
    bank: bank[key],
    client: clientValue(item, formKey),
  }));
  const max = Math.max(1, ...rows.flatMap((row) => [row.bank ?? 0, row.client ?? 0]));
  const amount = Number(item.form.requested_amount ?? 0) / 100;
  const term = Number(item.form.requested_term_months ?? 0);
  const rate = item.decision?.terms?.annualRate ?? item.advice?.terms?.annualRate ?? 0;
  const payment = rate > 0 ? calcPayment(amount, term, rate) : 0;
  const effective = {
    ...bank,
    receipts: clientValue(item, "confirmed_monthly_receipts") ?? bank.receipts,
    expenses: clientValue(item, "monthly_operating_expenses") ?? bank.expenses,
    debt: clientValue(item, "known_monthly_debt_payment") ?? bank.debt,
  };
  const ratio =
    item.coverage?.ratio ?? (payment > 0 ? coverageRatio(effective, payment) : undefined);
  const threshold = item.coverage?.threshold;
  const free =
    effective.receipts !== undefined && effective.expenses !== undefined
      ? effective.receipts - effective.expenses
      : undefined;

  return (
    <WorkCard>
      <WorkHeading title="Данные банка и слова клиента" note={`Период: ${bank.period}`} />
      <Bars>
        {rows.map((row) => (
          <BarRow key={row.title}>
            <BarLabel>
              <strong>{row.title}</strong>
              <span>
                {row.bank === undefined ? "банк: нет данных" : `банк ${formatRubles(row.bank)}`}
                {row.client !== undefined ? ` · клиент ${formatRubles(row.client)}` : ""}
              </span>
            </BarLabel>
            <BarTrack>
              {row.bank !== undefined && <Bar $tone="bank" $ratio={row.bank / max} />}
              {row.client !== undefined && <Bar $tone="client" $ratio={row.client / max} />}
            </BarTrack>
          </BarRow>
        ))}
        <Legend>
          <span style={{ "--swatch": "var(--bank-violet)" } as React.CSSProperties}>
            данные банка
          </span>
          <span style={{ "--swatch": "#e0a21a" } as React.CSSProperties}>со слов клиента</span>
        </Legend>
      </Bars>
      {item.discrepancies.map((d) => (
        <Notice key={d.field} $tone="amber">
          <RowText>
            <RowTitle>{d.label}: расхождение</RowTitle>
            <Muted>
              Клиент указал {d.declared}, банк — {d.bank}
              {d.differencePercent !== undefined ? ` (${d.differencePercent}%)` : ""}.
            </Muted>
          </RowText>
        </Notice>
      ))}
      {ratio !== undefined && threshold !== undefined && (
        <Gauge>
          <GaugeText>
            <strong>Покрытие платежа</strong>
            <WorkTag $tone={ratio >= threshold ? "green" : "red"} $dot>
              {ratio.toFixed(2)} при пороге {threshold.toFixed(2)}
            </WorkTag>
          </GaugeText>
          <GaugeTrack
            role="img"
            aria-label={`Покрытие ${ratio.toFixed(2)}, порог ${threshold.toFixed(2)}`}
            $split={threshold / Math.max(threshold * 2, ratio * 1.1)}
          >
            <GaugeFill
              $ratio={ratio / Math.max(threshold * 2, ratio * 1.1)}
              $ok={ratio >= threshold}
            />
            <GaugeMark $at={threshold / Math.max(threshold * 2, ratio * 1.1)} />
          </GaugeTrack>
          <GaugeText>
            <span>Свободный поток: {free === undefined ? "—" : formatRubles(free)}</span>
            <span>Нагрузка: {formatRubles(Math.round((effective.debt ?? 0) + payment))}</span>
          </GaugeText>
        </Gauge>
      )}
    </WorkCard>
  );
}
