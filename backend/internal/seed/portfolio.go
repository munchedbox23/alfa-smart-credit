package seed

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"sort"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const portfolioMarker = "seed-portfolio-v1"

type shiftClock struct{ t time.Time }

func (c *shiftClock) Now() time.Time { return c.t }

func (c *shiftClock) At(t time.Time) {
	if t.After(c.t) {
		c.t = t
	}
}

type portfolioRun struct {
	ctx    context.Context
	svc    *service.Service
	clock  *shiftClock
	actors map[string]service.Actor
	ids    map[string]string
	log    *slog.Logger
}

type portfolioStep struct {
	after time.Duration
	name  string
	do    func(r *portfolioRun, app *portfolioApp) error
}

type portfolioApp struct {
	key     string
	user    string
	product string
	form    domain.Form
	ago     time.Duration
	steps   []portfolioStep
}

func (r *portfolioRun) drain() error {
	for i := 0; i < 60; i++ {
		r.clock.At(r.clock.Now().Add(2 * time.Second))
		did, err := r.svc.RunOnce(r.ctx)
		if err != nil {
			return err
		}
		if !did {
			return nil
		}
	}

	return errors.New("очередь обработки не опустела")
}

func (r *portfolioRun) version(app *portfolioApp, user string) (service.ApplicationView, error) {
	return r.svc.GetApplication(r.ctx, r.actors[user], r.ids[app.key])
}

func claim(mgr string) portfolioStep {
	return portfolioStep{name: "claim", do: func(r *portfolioRun, app *portfolioApp) error {
		v, err := r.version(app, mgr)
		if err != nil {
			return err
		}
		_, err = r.svc.Claim(r.ctx, r.actors[mgr], service.ClaimInput{ID: v.ID, ExpectedVersion: v.Version})

		return err
	}}
}

func ask(mgr string, fields []string, reason, message string) portfolioStep {
	return portfolioStep{name: "ask", do: func(r *portfolioRun, app *portfolioApp) error {
		v, err := r.version(app, mgr)
		if err != nil {
			return err
		}
		_, err = r.svc.RequestInformation(r.ctx, r.actors[mgr], service.RequestInfoInput{ID: v.ID, ExpectedVersion: v.Version,
			Fields: fields, ReasonCode: reason, Message: message})

		return err
	}}
}

func answer(values domain.Form) portfolioStep {
	return portfolioStep{name: "answer", do: func(r *portfolioRun, app *portfolioApp) error {
		v, err := r.version(app, app.user)
		if err != nil {
			return err
		}
		if v.InfoRequest == nil {
			return errors.New("нет открытого запроса сведений")
		}
		_, err = r.svc.RespondToInformationRequest(r.ctx, r.actors[app.user], service.RespondInput{ID: v.ID, ExpectedVersion: v.Version,
			RequestID: v.InfoRequest.ID, Values: values})

		return err
	}}
}

func decide(mgr string, outcome domain.DecisionOutcome, reason, text, comment string, amount int64, term int) portfolioStep {
	return portfolioStep{name: "decide", do: func(r *portfolioRun, app *portfolioApp) error {
		v, err := r.version(app, mgr)
		if err != nil {
			return err
		}
		in := service.DecideInput{ID: v.ID, ExpectedVersion: v.Version, Outcome: outcome, ReasonCode: reason,
			ClientExplanation: text, InternalComment: comment}
		if outcome == domain.OutcomeApproved {
			a, t := money.Kopecks(0), term
			if amount > 0 {
				a = rub(amount)
			} else if app.form.RequestedAmount != nil {
				a = *app.form.RequestedAmount
			}
			if t == 0 && app.form.RequestedTermMonths != nil {
				t = *app.form.RequestedTermMonths
			}
			in.Amount, in.TermMonths = &a, &t
		}
		_, err = r.svc.Decide(r.ctx, r.actors[mgr], in)

		return err
	}}
}

func accept() portfolioStep {
	return portfolioStep{name: "accept", do: func(r *portfolioRun, app *portfolioApp) error {
		_, err := r.svc.AcceptOffer(r.ctx, r.actors[app.user], service.OfferActionInput{ID: r.ids[app.key]})

		return err
	}}
}

func sign() portfolioStep {
	return portfolioStep{name: "sign", do: func(r *portfolioRun, app *portfolioApp) error {
		_, err := r.svc.SignContract(r.ctx, r.actors[app.user], service.OfferActionInput{ID: r.ids[app.key]})

		return err
	}}
}

func say(user, text string) portfolioStep {
	return portfolioStep{name: "say", do: func(r *portfolioRun, app *portfolioApp) error {
		_, err := r.svc.PostMessage(r.ctx, r.actors[user], r.ids[app.key], text, nil)

		return err
	}}
}

func at(after time.Duration, s portfolioStep) portfolioStep {
	s.after = after

	return s
}

func plain(purpose string, amount int64, term int) domain.Form {
	return domain.Form{NeedPurpose: purpose, RequestedAmount: ptr(rub(amount)), RequestedTermMonths: ptr(term), NotUrgent: ptr(true)}
}

func described(text string, amount int64, term int) domain.Form {
	f := plain(domain.PurposeOther, amount, term)
	f.NeedText = text

	return f
}

func pledged(f domain.Form, kind string, value int64) domain.Form {
	f.CollateralAvailable, f.CollateralType, f.EstimatedCollateralValue = ptr(true), kind, ptr(rub(value))

	return f
}

func tranche(f domain.Form, months int) domain.Form {
	f.TrancheTermMonths = ptr(months)

	return f
}

func receipt(f domain.Form, amount int64, date time.Time) domain.Form {
	f.ExpectedReceiptAmount, f.ExpectedReceiptDate = ptr(rub(amount)), date.Format("2006-01-02")

	return f
}

const (
	h = time.Hour
	d = 24 * time.Hour
	m = time.Minute
)

func portfolio(now time.Time) []portfolioApp {
	fresh := func(ago time.Duration, days int) time.Time { return now.Add(-ago).AddDate(0, 0, days) }
	thanks := "Заявка рассмотрена специалистом банка и одобрена."

	return []portfolioApp{
		{key: "meridian-line", user: UserMeridian, product: ProdCreditUnsecured, form: plain(domain.PurposeEquipment, 3_000_000, 24), ago: 14 * d,
			steps: []portfolioStep{at(2*h, accept()), at(3*h, sign())}},
		{key: "zerno-credit", user: UserZerno, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 1_200_000, 12), ago: 13 * d,
			steps: []portfolioStep{at(1*h, accept()), at(2*h, sign())}},
		{key: "pharm-secured", user: UserPharm, product: ProdCreditSecured, form: pledged(plain(domain.PurposeWorkingCapital, 12_000_000, 36), "REAL_ESTATE", 24_000_000), ago: 12 * d,
			steps: []portfolioStep{
				at(1*h, claim(UserManager1)),
				at(2*h, ask(UserManager1, []string{"other_lenders_monthly_payment"}, "NEED_FINANCIALS", "Подтвердите платежи по обязательствам в других банках.")),
				at(1*d, answer(domain.Form{OtherLendersMonthlyPayment: ptr(rub(0))})),
				at(1*d+2*h, decide(UserManager1, domain.OutcomeApproved, "MANAGER_APPROVED", thanks, "Платёж укладывается в поток, залог достаточный.", 0, 0)),
				at(2*d, accept()), at(2*d+1*h, sign()),
			}},
		{key: "stroy-line", user: UserStroy, product: ProdLineRevUnsec, form: tranche(described("Закупка материалов по контракту на строительство", 5_000_000, 24), 6), ago: 11 * d,
			steps: []portfolioStep{
				at(3*h, claim(UserManager1)),
				at(1*d, decide(UserManager1, domain.OutcomeApproved, "COUNTER_LIMIT", "Лимит ограничен по текущим оборотам: предлагаем 4 000 000 ₽ на 24 месяца.", "Сумма снижена до комфортного платежа.", 4_000_000, 24)),
				at(2*d, accept()), at(2*d+2*h, sign()),
			}},
		{key: "kozlov-credit", user: UserKozlov, product: ProdCreditUnsecured, form: plain(domain.PurposeEquipment, 800_000, 12), ago: 10 * d,
			steps: []portfolioStep{at(5*h, accept())}},
		{key: "ladoga-reject", user: UserLadoga, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 2_000_000, 12), ago: 10*d - 2*h},
		{key: "vetrov-reject", user: UserVetrov, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 700_000, 12), ago: 9 * d},
		{key: "techno-credit", user: UserTechno, product: ProdCreditUnsecured, form: plain(domain.PurposeEquipment, 2_500_000, 24), ago: 9*d - 4*h,
			steps: []portfolioStep{at(1*h, accept()), at(2*h, sign())}},
		{key: "agro-secured", user: UserAgro, product: ProdCreditSecured, form: pledged(plain(domain.PurposeWorkingCapital, 18_000_000, 60), "REAL_ESTATE", 30_000_000), ago: 8 * d,
			steps: []portfolioStep{
				at(2*h, claim(UserManager1)),
				at(1*d, decide(UserManager1, domain.OutcomeApproved, "COUNTER_COVERAGE", "Платёж по запрошенным условиям выше свободного денежного потока. Предлагаем 10 000 000 ₽ на 60 месяцев.", "Сумма снижена под покрытие платежа.", 10_000_000, 60)),
			}},
		{key: "logistik-line", user: UserLogistik, product: ProdLineRevSecured, form: tranche(pledged(plain(domain.PurposeWorkingCapital, 8_000_000, 24), "EQUIPMENT", 14_000_000), 6), ago: 7 * d,
			steps: []portfolioStep{
				at(4*h, claim(UserManager1)),
				at(1*d, decide(UserManager1, domain.OutcomeApproved, "MANAGER_APPROVED", thanks, "Залог оценён, обороты стабильны.", 0, 0)),
			}},
		{key: "etalon-credit", user: UserEtalon, product: ProdCreditUnsecured, form: plain(domain.PurposeEquipment, 1_500_000, 12), ago: 7*d - 3*h,
			steps: []portfolioStep{at(2*h, accept()), at(3*h, sign())}},
		{key: "petrova-credit", user: UserPetrova, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 400_000, 12), ago: 6 * d},
		{key: "meridian-overdraft", user: UserMeridian, product: ProdOverdraft, form: receipt(plain(domain.PurposeCashGap, 1_200_000, 12), 2_000_000, fresh(6*d, 14)), ago: 6*d - 2*h,
			steps: []portfolioStep{
				at(2*h, claim(UserManager1)),
				at(1*d, decide(UserManager1, domain.OutcomeApproved, "MANAGER_APPROVED", thanks, "Поступление подтверждено договором.", 0, 0)),
				at(2*d, accept()), at(2*d+1*h, sign()),
			}},
		{key: "zerno-card", user: UserZerno, product: ProdCard, form: plain(domain.PurposeWorkingCapital, 300_000, 12), ago: 5 * d,
			steps: []portfolioStep{
				at(3*h, claim(UserManager1)),
				at(4*h, ask(UserManager1, []string{"known_monthly_debt_payment"}, "NEED_FINANCIALS", "Уточните ежемесячные платежи по действующим кредитам.")),
			}},
		{key: "stroy-secured", user: UserStroy, product: ProdCreditSecured, form: pledged(plain(domain.PurposeWorkingCapital, 15_000_000, 60), "REAL_ESTATE", 28_000_000), ago: 5*d - 6*h},
		{key: "kozlov-line", user: UserKozlov, product: ProdLineRevUnsec, form: tranche(described("Закупка запчастей на сезон", 2_000_000, 12), 4), ago: 4 * d,
			steps: []portfolioStep{at(5*h, claim(UserManager2))}},
		{key: "techno-overdraft", user: UserTechno, product: ProdOverdraft, form: receipt(plain(domain.PurposeCashGap, 2_000_000, 12), 3_500_000, fresh(4*d, 12)), ago: 4*d - 3*h,
			steps: []portfolioStep{
				at(2*h, claim(UserManager3)),
				at(3*h, ask(UserManager3, []string{"expected_receipt_amount"}, "NEED_CLARIFICATION", "Подтвердите сумму ожидаемого поступления по договору.")),
			}},
		{key: "pharm-credit", user: UserPharm, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 4_500_000, 36), ago: 3 * d,
			steps: []portfolioStep{at(6*h, accept())}},
		{key: "petrova-big", user: UserPetrova, product: ProdCreditUnsecured, form: described("Открытие второй мастерской", 3_000_000, 24), ago: 3*d - 2*h,
			steps: []portfolioStep{
				at(1*h, claim(UserManager1)),
				at(5*h, decide(UserManager1, domain.OutcomeRejected, "INSUFFICIENT_CASH_FLOW", "Текущего свободного денежного потока недостаточно для платежа по заявке. Если сведения о расходах или обязательствах изменились, обновите их и подайте заявку снова.", "Запрошенная сумма втрое выше месячных поступлений.", 0, 0)),
			}},
		{key: "agro-credit", user: UserAgro, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 4_000_000, 24), ago: 2 * d},
		{key: "meridian-big", user: UserMeridian, product: ProdCreditUnsecured, form: described("Покупка линии для лакирования мебели", 5_000_000, 36), ago: 2*d - 5*h},
		{key: "logistik-credit", user: UserLogistik, product: ProdCreditUnsecured, form: plain(domain.PurposeEquipment, 3_500_000, 24), ago: 30 * h},
		{key: "etalon-line", user: UserEtalon, product: ProdLineRevUnsec, form: tranche(described("Закупка расходных материалов для клиники", 6_000_000, 24), 6), ago: 20 * h,
			steps: []portfolioStep{
				at(2*h, claim(UserManager1)),
				at(3*h, say(UserEtalon, "Подскажите, когда ждать решение по заявке?")),
				at(4*h, say(UserManager1, "Заявка в работе, сегодня вернёмся с ответом.")),
			}},
		{key: "zerno-big", user: UserZerno, product: ProdCreditUnsecured, form: described("Покупка кофейного оборудования и ремонт помещения", 4_800_000, 36), ago: 12 * h},
		{key: "kozlov-credit-2", user: UserKozlov, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 2_200_000, 24), ago: 9 * h},
		{key: "techno-secured", user: UserTechno, product: ProdCreditSecured, form: pledged(plain(domain.PurposeEquipment, 9_000_000, 36), "EQUIPMENT", 12_000_000), ago: 6 * h},
		{key: "vetrov-reject-2", user: UserVetrov, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 500_000, 12), ago: 5 * h},
		{key: "pharm-line", user: UserPharm, product: ProdLineRevSecured, form: tranche(pledged(plain(domain.PurposeWorkingCapital, 20_000_000, 36), "REAL_ESTATE", 40_000_000), 6), ago: 3 * h},
		{key: "stroy-credit", user: UserStroy, product: ProdCreditUnsecured, form: plain(domain.PurposeWorkingCapital, 3_000_000, 12), ago: 90 * m},
		{key: "agro-overdraft", user: UserAgro, product: ProdOverdraft, form: receipt(plain(domain.PurposeCashGap, 1_500_000, 12), 2_500_000, fresh(40*m, 10)), ago: 40 * m},
	}
}

func Portfolio(ctx context.Context, deps service.Deps, cfg service.Config, now time.Time, log *slog.Logger) (int, error) {
	repos := deps.Store.Repos()
	if _, err := repos.Operations.Get(ctx, UserManager1, portfolioMarker); err == nil {
		return 0, nil
	} else if !errors.Is(err, domain.ErrNotFound) {
		return 0, err
	}

	clock := &shiftClock{t: now.Add(-15 * d)}
	deps.Clock, deps.Limiter, deps.Bus, deps.Mailer = clock, nil, nil, nil
	cfg.MailEnabled = false
	run := &portfolioRun{ctx: ctx, svc: service.New(deps, cfg), clock: clock, actors: map[string]service.Actor{}, ids: map[string]string{}, log: log}

	apps := portfolio(now)
	userIDs := []string{UserManager1, UserManager2, UserManager3}
	for _, a := range apps {
		userIDs = append(userIDs, a.user)
	}
	for _, id := range userIDs {
		u, err := repos.Users.ByID(ctx, id)
		if err != nil {
			return 0, fmt.Errorf("пользователь %s: %w", id, err)
		}
		run.actors[id] = service.ActorOf(u)
	}

	type event struct {
		at   time.Time
		app  *portfolioApp
		step portfolioStep
	}
	var events []event
	for i := range apps {
		app := &apps[i]
		submitAt := now.Add(-app.ago)
		events = append(events, event{at: submitAt, app: app, step: portfolioStep{name: "submit", do: submit}})
		for _, s := range app.steps {
			events = append(events, event{at: submitAt.Add(s.after), app: app, step: s})
		}
	}
	sort.SliceStable(events, func(i, j int) bool { return events[i].at.Before(events[j].at) })

	failed := 0
	for _, e := range events {
		if e.at.After(now) {
			continue
		}
		clock.At(e.at)
		if err := e.step.do(run, e.app); err != nil {
			failed++
			log.Warn("seed portfolio: шаг не выполнен", "app", e.app.key, "step", e.step.name, "err", err)
		}
		if err := run.drain(); err != nil {
			return failed, err
		}
	}

	for _, id := range userIDs {
		if err := repos.Notifications.MarkAllRead(ctx, id, now); err != nil {
			return failed, err
		}
	}
	if err := repos.Operations.Save(ctx, domain.OperationRecord{ActorID: UserManager1, Key: portfolioMarker, Scope: "seed",
		RequestHash: portfolioMarker, ResponseBody: []byte(`{}`), CreatedAt: now}); err != nil {
		return failed, err
	}
	log.Info("seed portfolio: заявки заведены", "applications", len(apps), "failed_steps", failed)

	return failed, nil
}

func submit(r *portfolioRun, app *portfolioApp) error {
	actor := r.actors[app.user]
	created, err := r.svc.CreateApplication(r.ctx, actor, service.CreateApplicationInput{ProductID: app.product, Values: app.form})
	if err != nil {
		return fmt.Errorf("создание: %w", err)
	}
	view := created.(service.ApplicationView)
	r.ids[app.key] = view.ID
	r.clock.At(r.clock.Now().Add(3 * time.Minute))
	_, err = r.svc.SubmitApplication(r.ctx, actor, service.SubmitInput{ID: view.ID, ExpectedVersion: view.Version})

	return err
}
