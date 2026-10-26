package service_test

import (
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/decision"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

func securedForm(amount int64, term int) domain.Form {
	f := baseForm(amount, term)
	f.CollateralAvailable, f.CollateralType, f.EstimatedCollateralValue = b(true), "REAL_ESTATE", rub(amount*2)
	return f
}

func (e *env) manualApp(userID, product string, f domain.Form) service.ApplicationView {
	e.t.Helper()
	a := e.client(userID)
	v := e.submit(a, e.draft(a, product, f), "k-"+product+"-"+userID)
	e.work()
	v = e.get(a, v.ID)
	if v.Status != domain.StatusManualReview {
		e.t.Fatalf("status = %s", v.Status)
	}
	return v
}

func (e *env) claim(m service.Actor, id string) service.ApplicationView {
	e.t.Helper()
	out, err := e.svc.Claim(e.ctx, m, service.ClaimInput{ID: id})
	if err != nil {
		e.t.Fatal(err)
	}
	return out.(service.ApplicationView)
}

func TestAdviceRecommendsApproveWhenPolicyPasses(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	adv := e.get(e.client(seed.UserManager1), v.ID).Internal.Advice
	if adv == nil || adv.Recommendation.Action != decision.ActionApprove || adv.Recommendation.Terms == nil {
		t.Fatalf("advice = %+v", adv)
	}
	if adv.RulesTotal == 0 || adv.PolicyVersion != seed.PolicyVersion || adv.Verdict == "" {
		t.Fatalf("advice meta = %+v", adv)
	}
	var info bool
	for _, it := range adv.Items {
		if it.Code == "ABOVE_AUTO_LIMIT" && len(it.Because) > 0 {
			info = true
		}
	}
	if !info {
		t.Fatalf("должно быть объяснение, почему заявка на ручном рассмотрении: %+v", adv.Items)
	}
}

func TestAdviceOffersCounterTermsThatPassPolicy(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserMayak, seed.ProdCreditSecured, securedForm(10_000_000, 12))
	m := e.client(seed.UserManager1)
	adv := e.get(m, v.ID).Internal.Advice
	if adv.Recommendation.Action != decision.ActionCounter || adv.Recommendation.Terms == nil {
		t.Fatalf("advice = %+v", adv)
	}
	var risk bool
	for _, it := range adv.Items {
		if it.Code == "COVERAGE_BELOW_POLICY" && len(it.Because) == 3 {
			risk = true
		}
	}
	if !risk {
		t.Fatalf("нужна цепочка «почему»: %+v", adv.Items)
	}
	t1 := adv.Recommendation.Terms
	if t1.TermMonths <= 12 && t1.Amount >= 1_000_000_00 {
		t.Fatalf("встречные условия должны отличаться от запрошенных: %+v", t1)
	}
	ann, err := money.CalcAnnuity(t1.Amount, t1.TermMonths, t1.AnnualRate)
	if err != nil {
		t.Fatal(err)
	}
	net := float64(3_000_000_00 - 2_000_000_00)
	if ratio := net / float64(200_000_00+ann.Monthly); ratio < 1.2-1e-9 {
		t.Fatalf("встречные условия не проходят политику: покрытие %.3f", ratio)
	}

	e.claim(m, v.ID)
	mv := e.get(m, v.ID)
	out, err := e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeApproved,
		ReasonCode: "COUNTER_OFFER", ClientExplanation: "Платёж по запрошенным условиям слишком высок: предлагаем другой срок",
		Amount: &t1.Amount, TermMonths: &t1.TermMonths, InternalComment: "Обеспечение проверено по документам клиента"})
	if err != nil {
		t.Fatalf("следование рекомендации не требует обоснования: %v", err)
	}
	if out.(service.ApplicationView).Decision.Override {
		t.Fatal("решение по рекомендации не считается отступлением")
	}
	cv := e.get(e.client(seed.UserMayak), v.ID)
	if cv.Decision == nil || len(cv.Decision.Differences) == 0 {
		t.Fatalf("клиент должен видеть отличия: %+v", cv.Decision)
	}
	n, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserMayak), 0, 10)
	if n.Items[0].Kind != service.NotifCounter {
		t.Fatalf("клиент должен получить уведомление о других условиях: %+v", n.Items[0])
	}
}

func TestDecisionNeedsRightAndJustificationWhenAgainstAdvice(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	plain := e.client(seed.UserManager2)

	e.claim(plain, v.ID)
	mv := e.get(plain, v.ID)
	for _, forbidden := range []string{"approve", "reject", "counter_offer"} {
		if contains(mv.AvailableActions, forbidden) {
			t.Fatalf("менеджер без права решения не должен видеть %s: %v", forbidden, mv.AvailableActions)
		}
	}
	if !contains(mv.AvailableActions, "request_information") {
		t.Fatalf("менеджер может запрашивать сведения: %v", mv.AvailableActions)
	}
	_, err := e.svc.Decide(e.ctx, plain, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeRejected, ReasonCode: "X", ClientExplanation: "x"})
	assertCode(t, err, "forbidden")
}

func TestRejectAgainstRecommendationIsMarkedAsOverride(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	uw := e.client(seed.UserManager1)
	e.claim(uw, v.ID)
	mv := e.get(uw, v.ID)

	_, err := e.svc.Decide(e.ctx, uw, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeRejected,
		ReasonCode: "RISK", ClientExplanation: "К сожалению, мы не можем одобрить заявку", InternalComment: "коротко"})
	de := assertCode(t, err, "validation_failed")
	if de.Fields[0].Code != "justification_required" {
		t.Fatalf("fields = %+v", de.Fields)
	}
	if _, err := e.svc.Decide(e.ctx, uw, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeRejected,
		ReasonCode: "RISK", ClientExplanation: "К сожалению, мы не можем одобрить заявку",
		InternalComment: "Негативная информация по группе компаний вне данных банка"}); err != nil {
		t.Fatal(err)
	}
	d := e.decisionOf(v.ID)
	if !d.Override || d.InternalComment == "" {
		t.Fatalf("decision = %+v", d)
	}
	an, err := e.svc.Analytics(e.ctx, uw, e.clock.Now().AddDate(0, 0, -1), e.clock.Now().Add(time.Hour))
	if err != nil || an.Overrides != 1 {
		t.Fatalf("analytics = %+v %v", an, err)
	}
	if audit, err := e.svc.CompanyAudit(e.ctx, e.client(seed.UserVertikalSigner)); err != nil || len(audit) == 0 {
		t.Fatalf("решение сотрудника должно попасть в журнал: %v %v", audit, err)
	}
}

func TestQueuePageGroupsCountsSearchAndPaging(t *testing.T) {
	e := newEnv(t)
	e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	e.manualApp(seed.UserMayak, seed.ProdCreditSecured, securedForm(10_000_000, 12))
	auto := e.client(seed.UserMayak)
	e.submit(auto, e.draft(auto, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "auto")
	e.work()

	m := e.client(seed.UserManager2)
	page, err := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{})
	if err != nil || page.TotalElements != 2 || page.Counts[service.GroupReview] != 2 || page.Counts[service.GroupClient] != 1 || page.Counts[service.GroupDone] != 0 {
		t.Fatalf("page = %+v %v", page, err)
	}
	if page.Items[0].CompanyName == "" || page.Items[0].CompanyINN == "" || page.Items[0].Group != service.GroupReview {
		t.Fatalf("row = %+v", page.Items[0])
	}
	if page.Items[0].Number > page.Items[1].Number {
		t.Fatal("по умолчанию сверху те, что ждут дольше всех")
	}

	byINN, _ := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{Query: "7701000004"})
	if byINN.TotalElements != 1 || byINN.Items[0].CompanyName != "ООО «Вертикаль»" || byINN.Counts[service.GroupClient] != 0 {
		t.Fatalf("поиск по ИНН и счётчики: %+v", byINN)
	}
	byName, _ := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{Query: "пекарня", Group: service.GroupClient})
	if byName.TotalElements != 1 {
		t.Fatalf("поиск по названию: %+v", byName)
	}
	byNumber, _ := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{Query: itoaNum(page.Items[1].Number)})
	if byNumber.TotalElements != 1 || byNumber.Items[0].ID != page.Items[1].ID {
		t.Fatalf("поиск по номеру: %+v", byNumber)
	}

	paged, _ := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{Size: 20, Page: 9})
	if paged.Page != 0 || len(paged.Items) != 2 {
		t.Fatalf("слишком далёкая страница должна вернуть последнюю: %+v", paged)
	}
	desc, _ := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{Sort: "number_desc"})
	if desc.Items[0].Number < desc.Items[1].Number {
		t.Fatal("сортировка number_desc")
	}

	e.claim(m, page.Items[0].ID)
	mine, _ := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{Assignee: "mine"})
	if mine.TotalElements != 1 || !mine.Items[0].Mine || mine.Mine != 1 {
		t.Fatalf("мои заявки: %+v", mine)
	}

	for _, bad := range []service.QueuePageQuery{{Group: "x"}, {Sort: "x"}, {Size: 7}, {Page: -1}} {
		if _, err := e.svc.QueuePage(e.ctx, m, bad); err == nil {
			t.Fatalf("запрос %+v должен отклоняться", bad)
		}
	}
	if _, err := e.svc.QueuePage(e.ctx, e.client(seed.UserMayak), service.QueuePageQuery{}); err == nil {
		t.Fatal("клиент не видит очередь банка")
	}

	e.clock.Advance(9 * time.Hour)
	late, _ := e.svc.QueuePage(e.ctx, m, service.QueuePageQuery{})
	if !late.Items[0].SLABreached || late.ReviewOverdue != 2 {
		t.Fatalf("SLA 8 часов: %+v", late)
	}
}

func itoaNum(n int64) string {
	return money.Kopecks(n * 100).String()[:len(money.Kopecks(n*100).String())-3]
}

func TestConversationBetweenClientAndBank(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	client, accountant, other := e.client(seed.UserVertikal), e.client(seed.UserVertikalSigner), e.client(seed.UserMayak)
	manager := e.client(seed.UserManager1)
	e.claim(manager, v.ID)

	if _, err := e.svc.Conversation(e.ctx, other, v.ID); err == nil || !isNotFound(err) {
		t.Fatalf("чужая компания не видит переписку: %v", err)
	}
	if _, err := e.svc.PostMessage(e.ctx, client, v.ID, "   ", nil); err == nil {
		t.Fatal("пустое сообщение недопустимо")
	}
	e.clock.Advance(time.Minute)
	if _, err := e.svc.PostMessage(e.ctx, client, v.ID, "Добрый день! Когда будет решение?", nil); err != nil {
		t.Fatal(err)
	}
	view := e.get(manager, v.ID)
	if view.Internal.UnreadChat != 1 {
		t.Fatalf("у менеджера должно быть 1 непрочитанное: %d", view.Internal.UnreadChat)
	}
	q, _ := e.svc.QueuePage(e.ctx, manager, service.QueuePageQuery{})
	if q.Items[0].UnreadChat != 1 {
		t.Fatalf("в очереди должен быть счётчик: %+v", q.Items[0])
	}
	notes, _ := e.svc.ListNotifications(e.ctx, manager, 0, 10)
	if notes.Items[0].Kind != service.NotifClientMessage || notes.Items[0].Link != "/bank/applications/"+v.ID {
		t.Fatalf("уведомление менеджеру: %+v", notes.Items[0])
	}
	other2, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserManager2), 0, 10)
	for _, n := range other2.Items {
		if n.Kind == service.NotifClientMessage {
			t.Fatal("сообщение уходит назначенному менеджеру, а не всем")
		}
	}

	conv, _ := e.svc.Conversation(e.ctx, manager, v.ID)
	if len(conv.Items) != 1 || conv.Items[0].Mine || conv.Items[0].Side != domain.AuthorClient || conv.Unread != 1 || !conv.CanWrite {
		t.Fatalf("conv = %+v", conv)
	}
	if err := e.svc.MarkConversationRead(e.ctx, manager, v.ID); err != nil {
		t.Fatal(err)
	}
	if after, _ := e.svc.Conversation(e.ctx, manager, v.ID); after.Unread != 0 {
		t.Fatalf("после прочтения непрочитанных нет: %+v", after)
	}

	e.clock.Advance(time.Minute)
	if _, err := e.svc.PostMessage(e.ctx, manager, v.ID, "Решение будет сегодня", nil); err != nil {
		t.Fatal(err)
	}
	for member, want := range map[string]int{client.UserID: 1, accountant.UserID: 2} {
		list, _ := e.svc.ListApplications(e.ctx, service.Actor{UserID: member, Role: client.Role, CompanyID: client.CompanyID})
		if list[0].UnreadChat != want {
			t.Fatalf("непрочитанных у %s: %d, ожидалось %d", member, list[0].UnreadChat, want)
		}
	}
	cn, _ := e.svc.ListNotifications(e.ctx, client, 0, 10)
	if cn.Items[0].Kind != service.NotifBankMessage || !cn.Items[0].Important {
		t.Fatalf("клиент должен получить уведомление: %+v", cn.Items[0])
	}
}

func TestChatIsClosedForRejectedAndDraft(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserMayak)
	draft := e.draft(a, seed.ProdCreditUnsecured, baseForm(1_200_000, 24))
	conv, _ := e.svc.Conversation(e.ctx, a, draft.ID)
	if conv.CanWrite || conv.Reason == "" {
		t.Fatalf("в черновике переписки нет: %+v", conv)
	}
	if _, err := e.svc.PostMessage(e.ctx, a, draft.ID, "hello", nil); err == nil {
		t.Fatal("в черновик писать нельзя")
	}
}

func TestNotificationsReachTheRightPeople(t *testing.T) {
	e := newEnv(t)
	rep, signer, accountant := e.client(seed.UserMayak), e.client(seed.UserMayakSigner), e.client(seed.UserMayakAccountant)
	v := e.submit(rep, e.draft(rep, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	for _, who := range []service.Actor{rep, signer, accountant} {
		page, err := e.svc.ListNotifications(e.ctx, who, 0, 10)
		if err != nil || page.Total != 1 || page.Unread != 1 || page.Items[0].Kind != service.NotifApproved || page.Items[0].Link != "/cabinet/applications/"+v.ID {
			t.Fatalf("notifications = %+v %v", page, err)
		}
	}
	if page, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserVertikal), 0, 10); page.Total != 0 {
		t.Fatal("чужая компания не получает уведомлений")
	}
	if page, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserManager1), 0, 10); page.Total != 0 {
		t.Fatal("автоматическое одобрение не тревожит сотрудников банка")
	}

	if _, err := e.svc.HandOffOffer(e.ctx, rep, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	sp, _ := e.svc.ListNotifications(e.ctx, signer, 0, 10)
	if sp.Items[0].Kind != service.NotifSignatureHandoff || sp.Unread != 2 {
		t.Fatalf("подписант должен получить передачу: %+v", sp)
	}
	if err := e.svc.MarkNotificationRead(e.ctx, signer, sp.Items[0].ID); err != nil {
		t.Fatal(err)
	}
	if err := e.svc.MarkNotificationRead(e.ctx, accountant, sp.Items[0].ID); err == nil {
		t.Fatal("чужое уведомление отметить нельзя")
	}
	if n, _ := e.svc.UnreadNotifications(e.ctx, signer); n != 1 {
		t.Fatalf("unread = %d", n)
	}
	if err := e.svc.MarkAllNotificationsRead(e.ctx, signer); err != nil {
		t.Fatal(err)
	}
	if n, _ := e.svc.UnreadNotifications(e.ctx, signer); n != 0 {
		t.Fatalf("unread = %d", n)
	}

	if _, err := e.svc.AcceptOffer(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.SignContract(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	e.work()
	rp, _ := e.svc.ListNotifications(e.ctx, rep, 0, 10)
	if rp.Items[0].Kind != service.NotifDisbursed || rp.Items[1].Kind != service.NotifSigned {
		t.Fatalf("клиент должен получить подписание и выдачу: %+v", rp.Items)
	}
}

func TestStaffNotifiedAboutQueueAndAnswers(t *testing.T) {
	e := newEnv(t)
	other := baseForm(2_000_000, 24)
	other.NeedPurpose, other.NeedText = domain.PurposeOther, "Проект вне стандартных категорий"
	v := e.manualApp(seed.UserMayak, seed.ProdCreditUnsecured, other)
	for _, id := range []string{seed.UserManager1, seed.UserManager2, seed.UserManager3} {
		p, _ := e.svc.ListNotifications(e.ctx, e.client(id), 0, 10)
		if p.Total != 1 || p.Items[0].Kind != service.NotifReviewQueued {
			t.Fatalf("%s: %+v", id, p)
		}
	}
	m := e.client(seed.UserManager1)
	e.claim(m, v.ID)
	mv := e.get(m, v.ID)
	if _, err := e.svc.RequestInformation(e.ctx, m, service.RequestInfoInput{ID: v.ID, ExpectedVersion: mv.Version, Fields: []string{"known_monthly_debt_payment"},
		ReasonCode: "NEED_DEBT", Message: "Подтвердите платежи по кредитам"}); err != nil {
		t.Fatal(err)
	}
	cp, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserMayakSigner), 0, 10)
	if cp.Items[0].Kind != service.NotifInfoRequested || cp.Items[0].Body != "Подтвердите платежи по кредитам" {
		t.Fatalf("клиент должен получить запрос: %+v", cp.Items[0])
	}
	cv := e.get(e.client(seed.UserMayak), v.ID)
	if _, err := e.svc.RespondToInformationRequest(e.ctx, e.client(seed.UserMayak), service.RespondInput{ID: v.ID, ExpectedVersion: cv.Version,
		RequestID: cv.InfoRequest.ID, Values: domain.Form{KnownMonthlyDebtPayment: rub(150_000)}}); err != nil {
		t.Fatal(err)
	}
	mp, _ := e.svc.ListNotifications(e.ctx, m, 0, 10)
	if mp.Items[0].Kind != service.NotifClientAnswered {
		t.Fatalf("менеджер должен узнать об ответе: %+v", mp.Items[0])
	}
	op, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserManager2), 0, 10)
	for _, n := range op.Items {
		if n.Kind == service.NotifClientAnswered {
			t.Fatal("ответ уходит назначенному менеджеру")
		}
	}
}

func TestNotificationSettingsFilterUnimportant(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserMayak)
	signer := e.client(seed.UserMayakSigner)
	if _, err := e.svc.UpdateEmployeeRights(e.ctx, signer, seed.UserMayak, service.Rights{CanPrepare: true, CanSubmit: true, CanAccept: true}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.Invite(e.ctx, signer, service.InviteInput{FullName: "Тест Тестов", Phone: "+79006667788", Rights: service.Rights{CanPrepare: true}}); err != nil {
		t.Fatal(err)
	}
	all, _ := e.svc.ListNotifications(e.ctx, a, 0, 10)
	if all.Total != 1 {
		t.Fatalf("all = %+v", all)
	}
	if _, err := e.svc.UpdateNotificationSettings(e.ctx, a, service.NotificationSettingsView{ImportantOnly: true}); err != nil {
		t.Fatal(err)
	}
	filtered, _ := e.svc.ListNotifications(e.ctx, a, 0, 10)
	if filtered.Total != 0 || filtered.Unread != 0 {
		t.Fatalf("важные уведомления: %+v", filtered)
	}
	s, _ := e.svc.NotificationSettings(e.ctx, a)
	if !s.ImportantOnly {
		t.Fatal("настройка должна сохраняться")
	}
	if _, err := e.svc.ListNotifications(e.ctx, a, -1, 10); err == nil {
		t.Fatal("отрицательная страница")
	}
}

func TestPolicyAndProductVersions(t *testing.T) {
	e := newEnv(t)
	admin, uw := e.client(seed.UserManager3), e.client(seed.UserManager1)

	in := service.PolicyInput{AutoMaxAmount: money.Kopecks(3_000_000_00), MinCoverageRatio: 1.35, MaxTrancheTermMonths: 6, MaxReceiptDays: 30,
		Note: "Ужесточаем порог после пересмотра рисков"}
	if _, err := e.svc.CreatePolicy(e.ctx, uw, in); err == nil {
		t.Fatal("андеррайтер не меняет правила")
	}
	bad := in
	bad.MinCoverageRatio, bad.Note = 0.5, "коротко"
	_, err := e.svc.CreatePolicy(e.ctx, admin, bad)
	if de := assertCode(t, err, "validation_failed"); len(de.Fields) != 2 {
		t.Fatalf("fields = %+v", de.Fields)
	}
	created, err := e.svc.CreatePolicy(e.ctx, admin, in)
	if err != nil || !created.Active || created.CreatedBy != "Роман Рисков" {
		t.Fatalf("created = %+v %v", created, err)
	}
	list, _ := e.svc.Policies(e.ctx, uw)
	if len(list) != 2 || !list[0].Active || list[1].Active || list[1].Version != seed.PolicyVersion {
		t.Fatalf("versions = %+v", list)
	}

	a := e.client(seed.UserMayak)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	if d := e.decisionOf(v.ID); d.PolicyVersion != created.Version {
		t.Fatalf("заявка получает активную версию правил: %s", d.PolicyVersion)
	}

	pin := service.ProductInput{Description: "На оборудование и закупки", MinAmount: money.Kopecks(100_000_00), MaxAmount: money.Kopecks(25_000_000_00),
		AllowedTerms: []int{24, 12, 6, 12, 36}, AnnualRate: 19.5, Route: domain.RouteAutoEligible, Active: true, Note: "Снижаем ставку по решению комитета"}
	if _, err := e.svc.UpdateProduct(e.ctx, uw, seed.ProdCreditUnsecured, pin); err == nil {
		t.Fatal("андеррайтер не меняет продукты")
	}
	ver, err := e.svc.UpdateProduct(e.ctx, admin, seed.ProdCreditUnsecured, pin)
	if err != nil || ver.Version != 2 || ver.AnnualRate != 19.5 || len(ver.AllowedTerms) != 4 || ver.AllowedTerms[0] != 6 {
		t.Fatalf("version = %+v %v", ver, err)
	}
	versions, _ := e.svc.ProductVersions(e.ctx, uw, seed.ProdCreditUnsecured)
	if len(versions) != 2 || versions[0].Version != 2 || versions[1].Version != 1 || versions[1].AnnualRate != 20 {
		t.Fatalf("versions = %+v", versions)
	}
	if applied := e.get(a, v.ID); applied.Decision == nil {
		t.Fatal("заявка уже решена")
	}
	if snap := e.decisionOf(v.ID); snap.ProductVersion != 1 {
		t.Fatalf("поданная заявка сохраняет свою версию продукта: %d", snap.ProductVersion)
	}
	bp := pin
	bp.MaxAmount, bp.Note = pin.MinAmount-1, ""
	_, err = e.svc.UpdateProduct(e.ctx, admin, seed.ProdCreditUnsecured, bp)
	assertCode(t, err, "validation_failed")
	prods, _ := e.svc.StaffProducts(e.ctx, uw)
	if len(prods) != 7 || prods[0].VersionCount != 2 || prods[0].Current.Version != 2 {
		t.Fatalf("products = %+v", prods)
	}
}

func TestAnalyticsFunnel(t *testing.T) {
	e := newEnv(t)
	rep, signer := e.client(seed.UserMayak), e.client(seed.UserMayakSigner)
	v := e.submit(rep, e.draft(rep, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	if _, err := e.svc.AcceptOffer(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.SignContract(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	e.work()
	e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))

	an, err := e.svc.Analytics(e.ctx, e.client(seed.UserManager2), e.clock.Now().AddDate(0, 0, -1), e.clock.Now().Add(time.Hour))
	if err != nil {
		t.Fatal(err)
	}
	counts := map[string]int{}
	for _, s := range an.Funnel {
		counts[s.Code] = s.Applications
	}
	if counts["submitted"] != 2 || counts["decided"] != 1 || counts["approved"] != 1 || counts["accepted"] != 1 || counts["signed"] != 1 || counts["disbursed"] != 1 {
		t.Fatalf("funnel = %v", counts)
	}
	if an.DisbursedAmount != money.Kopecks(1_200_000_00) || an.ManualRouted != 1 || an.CurrentStatuses["MANUAL_REVIEW"] != 1 {
		t.Fatalf("analytics = %+v", an)
	}
	if len(an.StageTimes) == 0 || len(an.Automatic) != 1 {
		t.Fatalf("stages/automatic = %+v", an)
	}
	if _, err := e.svc.Analytics(e.ctx, rep, e.clock.Now().AddDate(0, 0, -1), e.clock.Now()); err == nil {
		t.Fatal("клиенту аналитика недоступна")
	}
}

func TestCounterOfferMayChangeTheProduct(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserMayak, seed.ProdCreditSecured, securedForm(10_000_000, 12))
	m := e.client(seed.UserManager1)
	e.claim(m, v.ID)
	mv := e.get(m, v.ID)

	alts := mv.Internal.Alternatives
	var ids []string
	for _, a := range alts {
		ids = append(ids, a.ID)
	}
	if !contains(ids, seed.ProdCreditUnsecured) || contains(ids, seed.ProdOverdraft) || contains(ids, seed.ProdCreditSecured) {
		t.Fatalf("альтернативы того же семейства с персональным предложением: %v", ids)
	}

	decide := func(product string, amount int64, term int) error {
		_, err := e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeApproved,
			ReasonCode: "COUNTER_OTHER", ClientExplanation: "Предлагаем продукт без залога", InternalComment: "Клиент не хочет оформлять залог",
			Amount: rub(amount), TermMonths: i(term), ProductID: product})
		return err
	}
	if err := decide("unknown", 4_000_000, 24); err == nil {
		t.Fatal("неизвестный продукт недопустим")
	}
	if err := decide(seed.ProdOverdraft, 500_000, 12); err == nil {
		t.Fatal("другое семейство продуктов недопустимо")
	}
	if err := decide(seed.ProdCreditUnsecured, 6_000_000, 24); err == nil {
		t.Fatal("сумма выше персонального лимита нового продукта")
	}
	if err := decide(seed.ProdCreditUnsecured, 4_000_000, 120); err == nil {
		t.Fatal("срок недоступен для нового продукта")
	}
	if err := decide(seed.ProdCreditUnsecured, 4_000_000, 24); err != nil {
		t.Fatal(err)
	}
	cv := e.get(e.client(seed.UserMayak), v.ID)
	terms := cv.Decision.ApprovedTerms
	if terms == nil || terms.ProductID != seed.ProdCreditUnsecured || terms.ProductName == "" || terms.AnnualRate != 20 || terms.MonthlyPayment == nil {
		t.Fatalf("terms = %+v", terms)
	}
	if !contains(cv.Decision.Differences, "product") || !contains(cv.Decision.Differences, "amount") {
		t.Fatalf("differences = %v", cv.Decision.Differences)
	}
	if n, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserMayak), 0, 10); n.Items[0].Kind != service.NotifCounter {
		t.Fatalf("клиент должен получить уведомление о других условиях: %+v", n.Items[0])
	}
}
