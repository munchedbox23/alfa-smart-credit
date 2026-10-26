#!/usr/bin/env node
// Сквозная проверка шести демо-сценариев через публичный API.
// BASE_URL по умолчанию http://localhost:8081; нужен Node 20+ и запущенный стек с SEED_DEMO=true.
// Флаг --fault добавляет сценарий 7: останавливает и снова запускает сервис ml командой `docker compose` (переменная COMPOSE).

import { execSync } from "node:child_process";

import { login, sleep } from "./lib/api.mjs";

const PHONES = {
  mayakDirector: "+79990000006",
  mayakDeputy: "+79990000001",
  mayakAccountant: "+79990000008",
  vektor: "+79990000002",
  anna: "+79990000003",
  vertikalFinance: "+79990000004",
  vertikalDirector: "+79990000007",
  sezon: "+79990000005",
  manager: "+79990000101",
};

let failed = 0;
function check(name, condition, details = "") {
  console.log(`${condition ? "  ✓" : "  ✗"} ${name}${condition ? "" : ` — ${details}`}`);
  if (!condition) failed += 1;
}

const ok = (r) => r.status >= 200 && r.status < 300;
const kop = (rub) => String(rub * 100);
const form = (amount, term, extra = {}) => ({
  need_purpose: "WORKING_CAPITAL",
  requested_amount: kop(amount),
  requested_term_months: term,
  not_urgent: true,
  ...extra,
});

async function waitStatus(user, id, wanted, timeoutMs = 20000) {
  const until = Date.now() + timeoutMs;
  let app;
  while (Date.now() < until) {
    app = (await user.call(`/applications/${id}`)).body;
    if (wanted.includes(app.status)) return app;
    await sleep(400);
  }
  return app;
}

async function waitDisbursed(user, id) {
  const until = Date.now() + 20000;
  let app;
  while (Date.now() < until) {
    app = (await user.call(`/applications/${id}`)).body;
    if (app.disbursement?.status === "DISBURSED") return app;
    await sleep(400);
  }
  return app;
}

async function create(user, product, values) {
  const r = await user.call("/applications", "POST", { product_id: product, values });
  if (!ok(r)) throw new Error(`создание заявки: HTTP ${r.status} ${JSON.stringify(r.body)}`);
  return r.body;
}

async function submit(user, app) {
  return user.call(`/applications/${app.id}/submit`, "POST", { expected_version: app.application_version });
}

async function signAndDisburse(user, id, expectPayout = true) {
  let app = (await user.call(`/applications/${id}`)).body;
  const accept = await user.call(`/applications/${id}/offer/accept`, "POST", {});
  check("подписант принимает условия", ok(accept), JSON.stringify(accept.body));
  const sign = await user.call(`/applications/${id}/offer/sign`, "POST", {});
  check("подписант подписывает договор", ok(sign), JSON.stringify(sign.body));
  if (expectPayout) {
    app = await waitDisbursed(user, id);
    check("выдача смоделирована", app.disbursement?.status === "DISBURSED", app.disbursement?.status);
  }
  return app;
}

async function staffDecide(manager, id, payload) {
  await manager.call(`/manager/applications/${id}/claim`, "POST", {});
  const app = (await manager.call(`/applications/${id}`)).body;
  return manager.call(`/manager/applications/${id}/decision`, "POST", { expected_version: app.application_version, ...payload });
}

const scenarios = [
  ["1. Быстрое одобрение: директор «Пекарни Маяк»", async () => {
    const u = await login(PHONES.mayakDirector);
    const app = await create(u, "credit_unsecured", form(1_200_000, 24));
    await submit(u, app);
    const done = await waitStatus(u, app.id, ["APPROVED", "REJECTED", "MANUAL_REVIEW"]);
    check("заявка одобрена автоматически", done.status === "APPROVED", done.status);
    await signAndDisburse(u, app.id);
  }],

  ["2. Другие условия: «Сезон» просит больше, чем выдерживает поток", async () => {
    const u = await login(PHONES.sezon);
    const m = await login(PHONES.manager);
    const app = await create(u, "credit_unsecured", form(3_000_000, 24, { need_purpose: "OTHER", need_text: "Крупная сезонная закупка товара" }));
    await submit(u, app);
    const review = await waitStatus(u, app.id, ["MANUAL_REVIEW", "APPROVED", "REJECTED"]);
    check("заявка ушла менеджеру", review.status === "MANUAL_REVIEW", review.status);
    const staff = (await m.call(`/applications/${app.id}`)).body;
    check("правила советуют другие условия", staff.internal?.advice?.recommendation?.action === "COUNTER_OFFER", staff.internal?.advice?.recommendation?.action);
    const terms = staff.internal?.advice?.recommendation?.terms;
    const r = await staffDecide(m, app.id, {
      outcome: "APPROVED",
      reason_code: "COUNTER_COVERAGE",
      client_explanation: "Платёж по запрошенным условиям выше свободного денежного потока. Мы подобрали условия с комфортным платежом.",
      internal_comment: "",
      approved_terms: terms ? { amount: String(terms.amount), term_months: terms.term_months } : undefined,
    });
    check("менеджер предлагает другие условия", ok(r), JSON.stringify(r.body).slice(0, 200));
    const after = (await u.call(`/applications/${app.id}`)).body;
    check("клиент видит, что условия изменены", after.status === "APPROVED" && Boolean(after.decision?.approved_terms), after.status);
    await signAndDisburse(u, app.id);
  }],

  ["3. Запрос сведений: у ИП Анны нет данных о расходах", async () => {
    const u = await login(PHONES.anna);
    const m = await login(PHONES.manager);
    const app = await create(u, "credit_unsecured", form(2_000_000, 24, { need_purpose: "EQUIPMENT" }));
    await submit(u, app);
    const review = await waitStatus(u, app.id, ["MANUAL_REVIEW", "APPROVED", "REJECTED"]);
    check("заявка ушла менеджеру из-за неполных данных", review.status === "MANUAL_REVIEW", review.status);
    await m.call(`/manager/applications/${app.id}/claim`, "POST", {});
    const staff = (await m.call(`/applications/${app.id}`)).body;
    const r = await m.call(`/manager/applications/${app.id}/information-requests`, "POST", {
      expected_version: staff.application_version,
      requested_fields: ["monthly_operating_expenses"],
      reason_code: "NEED_EXPENSES",
      message: "Подтвердите ежемесячные операционные расходы",
    });
    check("менеджер запрашивает сведения", ok(r), JSON.stringify(r.body).slice(0, 200));
    const waiting = await waitStatus(u, app.id, ["WAITING_FOR_CLIENT"]);
    check("клиент видит задачу «Нужно от вас»", waiting.status === "WAITING_FOR_CLIENT", waiting.status);
    const open = waiting.information_request ?? waiting.open_information_request;
    const answer = await u.call(`/applications/${app.id}/information-responses`, "POST", {
      expected_version: waiting.application_version,
      request_id: open?.id,
      values: { monthly_operating_expenses: kop(1_400_000) },
    });
    check("клиент отвечает на запрос", ok(answer), JSON.stringify(answer.body).slice(0, 200));
    const back = await waitStatus(u, app.id, ["MANUAL_REVIEW", "APPROVED"]);
    check("заявка вернулась в работу банка", ["MANUAL_REVIEW", "APPROVED"].includes(back.status), back.status);
  }],

  ["4. Права: бухгалтер готовит, заместитель подаёт, директор подписывает", async () => {
    const accountant = await login(PHONES.mayakAccountant);
    const deputy = await login(PHONES.mayakDeputy);
    const director = await login(PHONES.mayakDirector);
    const app = await create(accountant, "credit_unsecured", form(900_000, 12));
    const denied = await submit(accountant, app);
    check("бухгалтеру нельзя подать заявку", denied.status === 403, String(denied.status));
    const sent = await submit(deputy, app);
    check("заместитель подаёт заявку", ok(sent), String(sent.status));
    const done = await waitStatus(deputy, app.id, ["APPROVED", "MANUAL_REVIEW", "REJECTED"]);
    check("заявка одобрена автоматически", done.status === "APPROVED", done.status);
    const accept = await deputy.call(`/applications/${app.id}/offer/accept`, "POST", {});
    check("заместителю нельзя принять условия", accept.status === 403, String(accept.status));
    const handoff = await deputy.call(`/applications/${app.id}/offer/handoff`, "POST", {});
    check("заместитель передаёт заявку подписанту", ok(handoff), JSON.stringify(handoff.body).slice(0, 200));
    await signAndDisburse(director, app.id);
  }],

  ["5. Ручное решение: крупная заявка «Вертикали»", async () => {
    const finance = await login(PHONES.vertikalFinance);
    const director = await login(PHONES.vertikalDirector);
    const m = await login(PHONES.manager);
    const app = await create(finance, "line_revolving_secured", {
      need_purpose: "OTHER",
      need_text: "Поэтапное финансирование строительного проекта",
      requested_amount: kop(10_000_000),
      requested_term_months: 24,
      tranche_term_months: 6,
      collateral_available: true,
      collateral_type: "REAL_ESTATE",
      estimated_collateral_value: kop(25_000_000),
      not_urgent: true,
    });
    await submit(finance, app);
    const review = await waitStatus(finance, app.id, ["MANUAL_REVIEW", "APPROVED", "REJECTED"]);
    check("заявка ушла менеджеру", review.status === "MANUAL_REVIEW", review.status);
    const staff = (await m.call(`/applications/${app.id}`)).body;
    check("у менеджера есть рекомендация и причины", Boolean(staff.internal?.advice?.verdict) && staff.internal.advice.items.length > 0);
    const terms = staff.internal?.advice?.recommendation?.terms;
    const r = await staffDecide(m, app.id, {
      outcome: "APPROVED",
      reason_code: "MANUAL_APPROVED",
      client_explanation: "Заявка рассмотрена специалистом банка и одобрена на запрошенных условиях.",
      internal_comment: "",
      approved_terms: terms ? { amount: String(terms.amount), term_months: terms.term_months } : undefined,
    });
    check("менеджер одобряет заявку", ok(r), JSON.stringify(r.body).slice(0, 200));
    await signAndDisburse(director, app.id);
  }],

  ["6. Отказ: бизнес «Вектора» не ведёт деятельность", async () => {
    const u = await login(PHONES.vektor);
    const app = await create(u, "credit_unsecured", form(600_000, 12));
    await submit(u, app);
    const done = await waitStatus(u, app.id, ["REJECTED", "APPROVED", "MANUAL_REVIEW"]);
    check("заявка отклонена автоматически", done.status === "REJECTED", done.status);
    check("клиенту объяснили причину", Boolean(done.decision?.client_explanation), JSON.stringify(done.decision ?? {}).slice(0, 160));
  }],
];

const faultScenario = ["7. Сбой оценки: сервис ML остановлен, затем восстановлен", async () => {
  const compose = process.env.COMPOSE ?? "docker compose";
  const u = await login(PHONES.mayakDirector);
  const m = await login(PHONES.manager);
  execSync(`${compose} stop ml`, { stdio: "ignore" });
  try {
    const app = await create(u, "credit_unsecured", form(1_000_000, 12));
    await submit(u, app);
    const stuck = await waitStatus(u, app.id, ["MANUAL_REVIEW", "APPROVED", "REJECTED"]);
    check("заявка не одобрена и не отклонена автоматически", stuck.status === "MANUAL_REVIEW", stuck.status);
    check("клиенту показана техническая ошибка этапа, а не отказ", stuck.processing?.status === "FAILED", JSON.stringify(stuck.processing));
    const staff = (await m.call(`/applications/${app.id}`)).body;
    check("менеджеру доступен повтор этапа", staff.available_actions?.includes("retry"), JSON.stringify(staff.available_actions));
    execSync(`${compose} start ml`, { stdio: "ignore" });
    let recovered = stuck;
    for (let attempt = 0; attempt < 8 && recovered.processing?.status !== "SUCCEEDED"; attempt += 1) {
      await sleep(5000);
      await m.call(`/manager/applications/${app.id}/retry`, "POST", {});
      await sleep(3000);
      recovered = (await u.call(`/applications/${app.id}`)).body;
    }
    check("после восстановления ML этап повторён успешно", recovered.processing?.status === "SUCCEEDED", JSON.stringify(recovered.processing));
    const done = (await m.call(`/applications/${app.id}`)).body;
    check("у заявки появилась оценка модели", done.internal?.assessments?.some((a) => a.outcome === "OK"), "нет успешной оценки");
  } finally {
    execSync(`${compose} start ml`, { stdio: "ignore" });
  }
}];

const args = process.argv.slice(2);
const withFault = args.includes("--fault");
const only = args.find((arg) => !arg.startsWith("--"));
if (withFault) scenarios.push(faultScenario);
for (const [title, run] of scenarios) {
  if (only && !title.startsWith(`${only}.`)) continue;
  console.log(`\n${title}`);
  try {
    await run();
  } catch (error) {
    failed += 1;
    console.log(`  ✗ сценарий прерван — ${error.message}`);
  }
}
console.log(failed === 0 ? "\nВсе проверки пройдены" : `\nОшибок: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
