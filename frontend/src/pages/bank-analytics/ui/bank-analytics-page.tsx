import { useState } from "react";

import { useAnalytics } from "@entities/staff-application";
import { formatCompactMoney, formatDuration, formatRubles } from "@shared/lib";
import { PageLoader, WorkButton, WorkCard, WorkEmpty, WorkHeading, WorkPill } from "@shared/ui";

import { OUTCOME_TITLES, PERIODS, STATUS_TITLES } from "../constants";
import {
  BarHead,
  BarItem,
  BarList,
  Fill,
  Grid,
  Head,
  HeadText,
  Kpi,
  KpiLabel,
  KpiNote,
  KpiValue,
  Kpis,
  Lead,
  Muted,
  Page,
  Pair,
  Pairs,
  Periods,
  Stack,
  Title,
  Track,
} from "./styles";

function share(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}

export function BankAnalyticsPage() {
  const [days, setDays] = useState<number>(PERIODS[1]);
  const query = useAnalytics(days);
  const data = query.data;

  const header = (
    <Head>
      <HeadText>
        <Title>Аналитика</Title>
        <Lead>
          Считается по журналу заявок: сколько дошло до каждого этапа и сколько времени заняло.
        </Lead>
      </HeadText>
      <Periods role="group" aria-label="Период">
        {PERIODS.map((period) => (
          <WorkPill
            key={period}
            type="button"
            $active={days === period}
            aria-pressed={days === period}
            onClick={() => setDays(period)}
          >
            {period} дней
          </WorkPill>
        ))}
      </Periods>
    </Head>
  );

  if (query.isPending) {
    return (
      <Page>
        {header}
        <PageLoader label="Считаем показатели…" />
      </Page>
    );
  }

  if (!data) {
    return (
      <Page>
        {header}
        <WorkEmpty
          title="Не удалось загрузить аналитику"
          action={
            <WorkButton $kind="ghost" onClick={() => void query.refetch()}>
              Повторить
            </WorkButton>
          }
        />
      </Page>
    );
  }

  const submitted = data.funnel[0]?.applications ?? 0;
  const disbursed = data.funnel.at(-1)?.applications ?? 0;
  const automatic = data.automatic.reduce((sum, item) => sum + item.decisions, 0);
  const manual = data.manual.reduce((sum, item) => sum + item.decisions, 0);
  const longest = Math.max(1, ...data.stageTimes.map((item) => item.median));
  const statuses = Object.entries(data.currentStatuses).sort((a, b) => b[1] - a[1]);
  const totalStatuses = statuses.reduce((sum, [, count]) => sum + count, 0);

  return (
    <Page>
      {header}
      {submitted === 0 ? (
        <WorkCard>
          <WorkEmpty
            title="За период заявок не было"
            text="Выберите период побольше или дождитесь новых заявок."
          />
        </WorkCard>
      ) : (
        <>
          <Kpis>
            <Kpi $tone="violet">
              <KpiLabel>Подано заявок</KpiLabel>
              <KpiValue>{submitted}</KpiValue>
              <KpiNote>за {days} дней</KpiNote>
            </Kpi>
            <Kpi $tone="green">
              <KpiLabel>Выдано (демо)</KpiLabel>
              <KpiValue>
                {data.disbursedAmount > 0 ? formatCompactMoney(data.disbursedAmount, 1) : "0 ₽"}
              </KpiValue>
              <KpiNote>{disbursed} кредитов</KpiNote>
            </Kpi>
            <Kpi $tone="blue">
              <KpiLabel>Решено автоматически</KpiLabel>
              <KpiValue>{share(automatic, automatic + manual)}</KpiValue>
              <KpiNote>
                {automatic} из {automatic + manual} решений
              </KpiNote>
            </Kpi>
            <Kpi $tone={data.overrides > 0 ? "amber" : "violet"}>
              <KpiLabel>Решения вопреки рекомендации</KpiLabel>
              <KpiValue>{data.overrides}</KpiValue>
              <KpiNote>из {manual} решений специалистов</KpiNote>
            </Kpi>
          </Kpis>
          <Grid>
            <Stack>
              <WorkCard>
                <WorkHeading title="Воронка" note="Сколько заявок дошло до каждого этапа" />
                <BarList aria-label="Воронка заявок">
                  {data.funnel.map((step) => (
                    <BarItem key={step.code}>
                      <BarHead>
                        {step.title}
                        <strong>
                          {step.applications} <span>· {share(step.applications, submitted)}</span>
                        </strong>
                      </BarHead>
                      <Track>
                        <Fill $ratio={submitted > 0 ? step.applications / submitted : 0} />
                      </Track>
                    </BarItem>
                  ))}
                </BarList>
              </WorkCard>
              <WorkCard>
                <WorkHeading
                  title="Время на этапах"
                  note="Медиана: половина заявок проходит этап быстрее"
                />
                {data.stageTimes.length === 0 ? (
                  <Muted>Пока нет завершённых этапов.</Muted>
                ) : (
                  <BarList aria-label="Время на этапах">
                    {data.stageTimes.map((stage) => (
                      <BarItem key={stage.status}>
                        <BarHead>
                          {stage.title}
                          <strong>
                            {formatDuration(stage.median)}{" "}
                            <span>
                              · среднее {formatDuration(stage.average)}, переходов{" "}
                              {stage.transitions}
                            </span>
                          </strong>
                        </BarHead>
                        <Track>
                          <Fill
                            $ratio={stage.median / longest}
                            $tone="linear-gradient(90deg, #6aa7f5, #2459b8)"
                          />
                        </Track>
                      </BarItem>
                    ))}
                  </BarList>
                )}
              </WorkCard>
            </Stack>
            <Stack>
              <WorkCard>
                <WorkHeading title="Решения" />
                <Pairs>
                  <Pair>
                    <dt>Передано специалистам</dt>
                    <dd>{data.manualRouted}</dd>
                  </Pair>
                  {data.automatic.map((item) => (
                    <Pair key={`a-${item.outcome}`}>
                      <dt>Автоматически: {OUTCOME_TITLES[item.outcome] ?? item.outcome}</dt>
                      <dd>{item.decisions}</dd>
                    </Pair>
                  ))}
                  {data.manual.map((item) => (
                    <Pair key={`m-${item.outcome}`}>
                      <dt>Специалистом: {OUTCOME_TITLES[item.outcome] ?? item.outcome}</dt>
                      <dd>{item.decisions}</dd>
                    </Pair>
                  ))}
                  <Pair>
                    <dt>Просрочено по сроку рассмотрения</dt>
                    <dd>{data.reviewOverdue}</dd>
                  </Pair>
                </Pairs>
              </WorkCard>
              <WorkCard>
                <WorkHeading title="Заявки по статусам сейчас" note={`${totalStatuses} всего`} />
                <BarList>
                  {statuses.map(([status, count]) => (
                    <BarItem key={status}>
                      <BarHead>
                        {STATUS_TITLES[status] ?? status}
                        <strong>{count}</strong>
                      </BarHead>
                      <Track>
                        <Fill
                          $ratio={totalStatuses > 0 ? count / totalStatuses : 0}
                          $tone="linear-gradient(90deg, #b9a7f3, #6a4fd6)"
                        />
                      </Track>
                    </BarItem>
                  ))}
                </BarList>
                <Muted>
                  Суммы выдачи: {formatRubles(data.disbursedAmount)} · данные синтетические.
                </Muted>
              </WorkCard>
            </Stack>
          </Grid>
        </>
      )}
    </Page>
  );
}
