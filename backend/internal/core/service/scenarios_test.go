package service_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/memory"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/legal"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

type env struct {
	t     *testing.T
	ctx   context.Context
	svc   *service.Service
	store *memory.Store
	clock *system.FixedClock
}

func newEnv(t *testing.T) *env { return newEnvWith(t, "RULES_ONLY", nil) }

func newEnvWith(t *testing.T, mode string, scorer port.Scorer) *env {
	t.Helper()
	st := memory.New()
	clock := &system.FixedClock{T: time.Date(2026, 10, 22, 9, 0, 0, 0, time.UTC)}
	hasher := system.Bcrypt{Cost: 4}
	if err := seed.Load(context.Background(), st.Repos(), hasher); err != nil {
		t.Fatal(err)
	}
	svc := service.New(service.Deps{Store: st, Clock: clock, IDs: system.UUID{}, Hasher: hasher, Tokens: system.Tokens{}, Scorer: scorer},
		service.Config{AssessmentMode: mode, MaxAttempts: 2})
	return &env{t: t, ctx: context.Background(), svc: svc, store: st, clock: clock}
}

func (e *env) client(userID string) service.Actor {
	u, err := e.store.Repos().Users.ByID(e.ctx, userID)
	if err != nil {
		e.t.Fatal(err)
	}
	return service.Actor{UserID: u.ID, Role: u.Role, CompanyID: u.CompanyID,
		CanPrepare: u.CanPrepare, CanSubmit: u.CanSubmit, CanAccept: u.CanAccept, CanSign: u.CanSign,
		CanDecide: u.CanDecide, CanManagePolicy: u.CanManagePolicy}
}

func (e *env) work() {
	e.t.Helper()
	for i := 0; i < 20; i++ {
		e.clock.Advance(2 * time.Second)
		did, err := e.svc.RunOnce(e.ctx)
		if err != nil {
			e.t.Fatal(err)
		}
		if !did {
			return
		}
	}
}

func rub(v int64) *money.Kopecks { k := money.Kopecks(v * 100); return &k }
func i(v int) *int               { return &v }
func b(v bool) *bool             { return &v }

func (e *env) draft(a service.Actor, product string, f domain.Form) service.ApplicationView {
	e.t.Helper()
	v, err := e.svc.CreateApplication(e.ctx, a, service.CreateApplicationInput{ProductID: product, Values: f})
	if err != nil {
		e.t.Fatalf("create: %v", err)
	}
	return v.(service.ApplicationView)
}

func (e *env) submit(a service.Actor, v service.ApplicationView, key string) service.ApplicationView {
	e.t.Helper()
	out, err := e.svc.SubmitApplication(e.ctx, a, service.SubmitInput{ID: v.ID, ExpectedVersion: v.Version, OperationKey: key})
	if err != nil {
		e.t.Fatalf("submit: %v", err)
	}
	switch x := out.(type) {
	case service.ApplicationView:
		return x
	}
	return v
}

func (e *env) get(a service.Actor, id string) service.ApplicationView {
	e.t.Helper()
	v, err := e.svc.GetApplication(e.ctx, a, id)
	if err != nil {
		e.t.Fatal(err)
	}
	return v
}

func (e *env) decisionOf(id string) domain.Decision {
	e.t.Helper()
	d, err := e.store.Repos().Decisions.ByApplication(e.ctx, id)
	if err != nil {
		e.t.Fatalf("no decision: %v", err)
	}
	return d
}

func baseForm(amount int64, term int) domain.Form {
	return domain.Form{NeedPurpose: domain.PurposeWorkingCapital, RequestedAmount: rub(amount), RequestedTermMonths: i(term), NotUrgent: b(true)}
}

func TestMayakAutoApproved(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserMayak)
	v := e.draft(a, seed.ProdCreditUnsecured, baseForm(1_200_000, 24))
	if v.Annuity == nil || v.Annuity.MonthlyPayment != 6107496 {
		t.Fatalf("annuity = %+v", v.Annuity)
	}
	v = e.submit(a, v, "k1")
	if v.Status != domain.StatusSubmitted {
		t.Fatalf("status = %s", v.Status)
	}
	e.work()
	v = e.get(a, v.ID)
	d := e.decisionOf(v.ID)
	if v.Status != domain.StatusApproved || d.Source != domain.SourceAutomatic || d.ReasonCode != "POLICY_PASSED" {
		t.Fatalf("status=%s decision=%+v", v.Status, d)
	}
	if d.ApprovedTerms == nil || *d.ApprovedTerms.MonthlyPayment != 6107496 {
		t.Fatalf("terms = %+v", d.ApprovedTerms)
	}
	if v.Disbursement == nil || v.Disbursement.Status != domain.DisbOfferPending {
		t.Fatalf("disbursement = %+v", v.Disbursement)
	}

	if v.Internal != nil || v.Decision.ReasonCode != "" {
		t.Fatal("internal data leaked to client")
	}
}

func TestVektorAutoRejectedInactive(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserVektor)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(600_000, 12)), "k")
	e.work()
	v = e.get(a, v.ID)
	d := e.decisionOf(v.ID)
	if v.Status != domain.StatusRejected || d.ReasonCode != "BUSINESS_INACTIVE" || d.Source != domain.SourceAutomatic {
		t.Fatalf("status=%s decision=%+v", v.Status, d)
	}
}

func TestSezonRejectedCashFlow(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserSezon)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(3_000_000, 24)), "k")
	e.work()
	v = e.get(a, v.ID)
	if v.Status != domain.StatusRejected || e.decisionOf(v.ID).ReasonCode != "INSUFFICIENT_CASH_FLOW" {
		t.Fatalf("status=%s", v.Status)
	}
}

func TestVertikalGoesToManager(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserVertikal)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(10_000_000, 36)), "k")
	e.work()
	v = e.get(a, v.ID)
	if v.Status != domain.StatusManualReview {
		t.Fatalf("status = %s", v.Status)
	}
	m := e.client(seed.UserManager1)
	mv := e.get(m, v.ID)
	if !mv.Internal.ManualRouteLocked || mv.Internal.ManualRouteReason != "AMOUNT_ABOVE_AUTO_LIMIT" {
		t.Fatalf("internal = %+v", mv.Internal)
	}
	if len(mv.Internal.Assessments) != 1 || mv.Internal.Assessments[0].Mode != "RULES_ONLY" || mv.Internal.Assessments[0].Score != nil {
		t.Fatalf("assessments = %+v", mv.Internal.Assessments)
	}

	_, err := e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeApproved,
		ReasonCode: "OK", ClientExplanation: "ok", Amount: rub(10_000_000), TermMonths: i(36)})
	assertCode(t, err, "not_assigned")

	if _, err := e.svc.Claim(e.ctx, m, service.ClaimInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	_, err = e.svc.Claim(e.ctx, e.client(seed.UserManager2), service.ClaimInput{ID: v.ID})
	assertCode(t, err, "already_claimed")
	mv = e.get(m, v.ID)
	_, err = e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeApproved,
		ReasonCode: "MANAGER_APPROVED", ClientExplanation: "Одобрено", Amount: rub(8_000_000), TermMonths: i(36)})
	assertCode(t, err, "validation_failed")
	out, err := e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, OperationKey: "d1", Outcome: domain.OutcomeApproved,
		ReasonCode: "MANAGER_APPROVED", ClientExplanation: "Одобрено", InternalComment: "Снижаем сумму: решение кредитного комитета",
		Amount: rub(8_000_000), TermMonths: i(36)})
	if err != nil {
		t.Fatal(err)
	}
	fin := out.(service.ApplicationView)
	d := e.decisionOf(v.ID)
	if fin.Status != domain.StatusApproved || d.Source != domain.SourceManager || d.DecidedBy != seed.UserManager1 {
		t.Fatalf("final = %s %+v", fin.Status, d)
	}

	cv := e.get(a, v.ID)
	if len(cv.Decision.Differences) != 1 || cv.Decision.Differences[0] != "amount" {
		t.Fatalf("differences = %v", cv.Decision.Differences)
	}

	_, err = e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: fin.Version, Outcome: domain.OutcomeRejected, ReasonCode: "X", ClientExplanation: "x"})
	assertCode(t, err, "already_decided")
}

func TestAnnaInformationRequestFlow(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserAnna)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(2_000_000, 24)), "k")
	e.work()
	v = e.get(a, v.ID)
	m := e.client(seed.UserManager1)
	mv := e.get(m, v.ID)
	if v.Status != domain.StatusManualReview || mv.Internal.ManualRouteReason != "MISSING_FINANCIAL_DATA" {
		t.Fatalf("status=%s reason=%s", v.Status, mv.Internal.ManualRouteReason)
	}
	if len(mv.Internal.ApprovalBlockers) == 0 {
		t.Fatal("approval must be blocked: required financial check is UNKNOWN")
	}
	if _, err := e.svc.Claim(e.ctx, m, service.ClaimInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	mv = e.get(m, v.ID)

	_, err := e.svc.RequestInformation(e.ctx, m, service.RequestInfoInput{ID: v.ID, ExpectedVersion: mv.Version,
		Fields: []string{"requested_amount"}, ReasonCode: "X", Message: "x"})
	assertCode(t, err, "validation_failed")
	r, err := e.svc.RequestInformation(e.ctx, m, service.RequestInfoInput{ID: v.ID, ExpectedVersion: mv.Version, OperationKey: "ri1",
		Fields: []string{"monthly_operating_expenses"}, ReasonCode: "MISSING_FINANCIAL_DATA", Message: "Укажите расходы"})
	if err != nil {
		t.Fatal(err)
	}
	mv = r.(service.ApplicationView)
	if mv.Status != domain.StatusWaitingForClient || mv.InfoRequest == nil {
		t.Fatalf("after request: %s", mv.Status)
	}

	_, err = e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeRejected, ReasonCode: "X", ClientExplanation: "x"})
	assertCode(t, err, "invalid_status")

	cv := e.get(a, v.ID)
	if len(cv.AvailableActions) != 1 || cv.AvailableActions[0] != "respond" || cv.InfoRequest.ReasonCode != "" {
		t.Fatalf("client view = %+v", cv.AvailableActions)
	}

	_, err = e.svc.RespondToInformationRequest(e.ctx, a, service.RespondInput{ID: v.ID, ExpectedVersion: cv.Version,
		Values: domain.Form{AssetCost: rub(1)}})
	assertCode(t, err, "validation_failed")

	_, err = e.svc.RespondToInformationRequest(e.ctx, a, service.RespondInput{ID: v.ID, ExpectedVersion: cv.Version - 1,
		Values: domain.Form{MonthlyOperatingExpenses: rub(1_400_000)}})
	assertCode(t, err, "version_conflict")

	in := service.RespondInput{ID: v.ID, ExpectedVersion: cv.Version, OperationKey: "resp1", Values: domain.Form{MonthlyOperatingExpenses: rub(1_400_000)}}
	if _, err = e.svc.RespondToInformationRequest(e.ctx, a, in); err != nil {
		t.Fatal(err)
	}

	if _, err = e.svc.RespondToInformationRequest(e.ctx, a, in); err != nil {
		t.Fatalf("replay: %v", err)
	}

	in2 := in
	in2.Values = domain.Form{MonthlyOperatingExpenses: rub(1)}
	_, err = e.svc.RespondToInformationRequest(e.ctx, a, in2)
	assertCode(t, err, "operation_key_reused")

	mv = e.get(m, v.ID)
	if mv.Status != domain.StatusManualReview || mv.Version != cv.Version+1 {
		t.Fatalf("status=%s version=%d", mv.Status, mv.Version)
	}
	if !contains(mv.Internal.ApprovalBlockers, "ANALYSIS_IN_PROGRESS") && !contains(mv.Internal.ApprovalBlockers, "ANALYSIS_NOT_READY") {
		t.Fatalf("blockers = %v", mv.Internal.ApprovalBlockers)
	}
	e.work()
	mv = e.get(m, v.ID)
	if len(mv.Internal.ApprovalBlockers) != 0 || !mv.Internal.ManualRouteLocked || mv.Status != domain.StatusManualReview {
		t.Fatalf("after refresh: blockers=%v locked=%v status=%s", mv.Internal.ApprovalBlockers, mv.Internal.ManualRouteLocked, mv.Status)
	}
	if mv.Internal.Coverage == nil || mv.Internal.Coverage.Ratio < 1.2 {
		t.Fatalf("coverage = %+v", mv.Internal.Coverage)
	}

	if len(mv.Internal.Stages) < 6 {
		t.Fatalf("stages = %d", len(mv.Internal.Stages))
	}
	out, err := e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeApproved,
		ReasonCode: "MANAGER_APPROVED", ClientExplanation: "Одобрено", Amount: rub(2_000_000), TermMonths: i(24)})
	if err != nil {
		t.Fatal(err)
	}
	fin := out.(service.ApplicationView)
	if fin.Status != domain.StatusApproved || e.decisionOf(v.ID).Source != domain.SourceManager {
		t.Fatalf("final = %s", fin.Status)
	}
	if p := *e.decisionOf(v.ID).ApprovedTerms.MonthlyPayment; p != 10179161 {
		t.Fatalf("payment = %d", p)
	}
}

func TestSimulatedDisbursement(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserMayak)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	signer := e.client(seed.UserMayakSigner)
	if _, err := e.svc.SignContract(e.ctx, a, service.OfferActionInput{ID: v.ID}); err == nil {
		t.Fatal("a representative without the signing right must not sign")
	}
	if _, err := e.svc.SignContract(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	if got := e.get(a, v.ID).Disbursement.Status; got != domain.DisbSigned {
		t.Fatalf("before worker: %s", got)
	}
	if _, err := e.svc.SignContract(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err == nil {
		t.Fatal("repeated signing must be rejected")
	}
	e.work()
	cv := e.get(a, v.ID)
	if cv.Disbursement.Status != domain.DisbDisbursed || cv.Steps[3].State != "done" {
		t.Fatalf("disbursement = %+v steps=%+v", cv.Disbursement, cv.Steps)
	}
}

func TestSubmitIdempotentAndValidation(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserMayak)

	v := e.draft(a, seed.ProdCreditUnsecured, domain.Form{RequestedAmount: rub(1_200_000)})
	_, err := e.svc.SubmitApplication(e.ctx, a, service.SubmitInput{ID: v.ID, ExpectedVersion: v.Version})
	de := assertCode(t, err, "validation_failed")
	fields := map[string]bool{}
	for _, f := range de.Fields {
		fields[f.Field] = true
	}
	if !fields["need_purpose"] || !fields["requested_term_months"] || !fields["funds_needed_by"] {
		t.Fatalf("fields = %v", fields)
	}
	if got := e.get(a, v.ID); got.Form.RequestedAmount == nil || got.Status != domain.StatusDraft {
		t.Fatal("draft must keep input")
	}

	_, err = e.svc.PatchApplication(e.ctx, a, service.PatchApplicationInput{ID: v.ID, ExpectedVersion: v.Version,
		Values: domain.Form{NeedPurpose: "WORKING_CAPITAL", RequestedTermMonths: i(7), NotUrgent: b(true)}})
	if err != nil {
		t.Fatal(err)
	}
	v = e.get(a, v.ID)
	_, err = e.svc.SubmitApplication(e.ctx, a, service.SubmitInput{ID: v.ID, ExpectedVersion: v.Version})
	de = assertCode(t, err, "validation_failed")
	if len(de.Fields) != 1 || de.Fields[0].Code != "term_not_allowed" {
		t.Fatalf("fields = %+v", de.Fields)
	}
	v2, _ := e.svc.PatchApplication(e.ctx, a, service.PatchApplicationInput{ID: v.ID, ExpectedVersion: v.Version,
		Values: domain.Form{RequestedAmount: rub(9_000_000), RequestedTermMonths: i(24)}})
	_, err = e.svc.SubmitApplication(e.ctx, a, service.SubmitInput{ID: v.ID, ExpectedVersion: v2.(service.ApplicationView).Version})
	de = assertCode(t, err, "validation_failed")
	if de.Fields[0].Code != "above_max" {
		t.Fatalf("fields = %+v", de.Fields)
	}

	v3, _ := e.svc.PatchApplication(e.ctx, a, service.PatchApplicationInput{ID: v.ID, ExpectedVersion: v2.(service.ApplicationView).Version,
		Values: domain.Form{RequestedAmount: rub(1_200_000)}})
	cur := v3.(service.ApplicationView)
	in := service.SubmitInput{ID: v.ID, ExpectedVersion: cur.Version, OperationKey: "once"}
	if _, err := e.svc.SubmitApplication(e.ctx, a, in); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.SubmitApplication(e.ctx, a, in); err != nil {
		t.Fatalf("replay: %v", err)
	}
	jobs, _ := e.store.Repos().Jobs.ListByApplication(e.ctx, v.ID)
	if len(jobs) != 1 {
		t.Fatalf("jobs = %d", len(jobs))
	}

	_, err = e.svc.PatchApplication(e.ctx, a, service.PatchApplicationInput{ID: v.ID, ExpectedVersion: cur.Version + 1, Values: domain.Form{NeedPurpose: "OTHER"}})
	assertCode(t, err, "not_a_draft")
}

func TestAccessControl(t *testing.T) {
	e := newEnv(t)
	mayak, vektor := e.client(seed.UserMayak), e.client(seed.UserVektor)
	v := e.draft(mayak, seed.ProdCreditUnsecured, baseForm(1_200_000, 24))
	if _, err := e.svc.GetApplication(e.ctx, vektor, v.ID); !errors.Is(err, domain.ErrNotFound) {
		t.Fatalf("foreign application must be hidden, got %v", err)
	}
	m := e.client(seed.UserManager1)
	if _, err := e.svc.GetApplication(e.ctx, m, v.ID); !errors.Is(err, domain.ErrNotFound) {
		t.Fatal("manager must not see drafts")
	}
	if _, err := e.svc.Queue(e.ctx, mayak, service.QueueQuery{}); err == nil {
		t.Fatal("client must not see the queue")
	}
	if _, err := e.svc.CreateApplication(e.ctx, m, service.CreateApplicationInput{ProductID: seed.ProdCard}); err == nil {
		t.Fatal("manager must not create applications")
	}
}

func TestMetricsAndEmpty(t *testing.T) {
	e := newEnv(t)
	m := e.client(seed.UserManager1)
	from, to := e.clock.T.Add(-time.Hour), e.clock.T.Add(48*time.Hour)
	empty, err := e.svc.Metrics(e.ctx, m, from, to)
	if err != nil || empty.AutomaticDecisionShare != nil || empty.DecisionTime.AverageSeconds != nil {
		t.Fatalf("empty metrics = %+v %v", empty, err)
	}
	a := e.client(seed.UserMayak)
	e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	b2 := e.client(seed.UserVektor)
	e.submit(b2, e.draft(b2, seed.ProdCreditUnsecured, baseForm(600_000, 12)), "k")
	c := e.client(seed.UserVertikal)
	e.submit(c, e.draft(c, seed.ProdCreditUnsecured, baseForm(10_000_000, 36)), "k")
	e.draft(e.client(seed.UserSezon), seed.ProdCreditUnsecured, baseForm(1_000_000, 12))
	e.work()
	got, err := e.svc.Metrics(e.ctx, m, from, to)
	if err != nil {
		t.Fatal(err)
	}
	if got.SubmittedCount != 3 || got.CompletedCount != 2 || got.AutomaticCompleted != 2 || got.AutomaticDecisionShare == nil || *got.AutomaticDecisionShare != 100 {
		t.Fatalf("metrics = %+v", got)
	}
}

func TestStaleJobRecoveryAndObsoleteResult(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserMayak)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")

	job, err := e.store.Repos().Jobs.Claim(e.ctx, "dead-worker", e.clock.Now())
	if err != nil {
		t.Fatal(err)
	}
	if did, _ := e.svc.RunOnce(e.ctx); did {
		t.Fatal("nothing else must be ready while the job is locked")
	}
	e.clock.Advance(10 * time.Minute)
	n, err := e.svc.Recover(e.ctx)
	if err != nil || n != 1 {
		t.Fatalf("recover = %d %v", n, err)
	}
	e.work()
	if e.get(a, v.ID).Status != domain.StatusApproved {
		t.Fatalf("not processed after recovery (job %d)", job.ID)
	}
	if got, _ := e.store.Repos().Jobs.ListByApplication(e.ctx, v.ID); len(got) != 1 {
		t.Fatalf("jobs = %d", len(got))
	}
}

func TestNormalizePhone(t *testing.T) {
	for in, want := range map[string]string{"8 (999) 000-00-01": "+79990000001", "+7 999 000 00 01": "+79990000001", "9990000001": "+79990000001"} {
		if got, ok := service.NormalizePhone(in); !ok || got != want {
			t.Errorf("%q -> %q %v", in, got, ok)
		}
	}
	if _, ok := service.NormalizePhone("123"); ok {
		t.Error("short phone accepted")
	}
}

func privacyConsent(t *testing.T) *service.ConsentInput {
	t.Helper()
	doc, err := legal.Privacy()
	if err != nil {
		t.Fatal(err)
	}
	return &service.ConsentInput{DocumentType: doc.Type, DocumentVersion: doc.Version}
}

func TestLoginRequiresConsentFromClients(t *testing.T) {
	e := newEnv(t)
	meta := service.ConsentMeta{IP: "203.0.113.7", UserAgent: "test-agent"}

	cases := map[string]*service.ConsentInput{
		"нет согласия":    nil,
		"старая версия":   {DocumentType: legal.TypePrivacy, DocumentVersion: "0.1"},
		"другой документ": {DocumentType: "terms", DocumentVersion: "1.0"},
	}
	for name, in := range cases {
		_, err := e.svc.Login(e.ctx, "+79990000001", seed.DemoPassword, false, in, meta)
		if de, ok := domain.AsError(err); !ok || de.Code != "consent_required" || de.Kind != domain.KindValidation {
			t.Errorf("%s: err = %v", name, err)
		}
	}
	// неверный пароль важнее согласия: проверяем реквизиты до всего остального
	if _, err := e.svc.Login(e.ctx, "+79990000001", "wrong", false, nil, meta); err == nil || err.Error() == "" {
		t.Fatal("wrong password accepted")
	} else if de, _ := domain.AsError(err); de.Code != "invalid_credentials" {
		t.Fatalf("code = %s", de.Code)
	}
	if list, _ := e.store.Repos().Consents.ListByUser(e.ctx, seed.UserMayak); len(list) != 0 {
		t.Fatalf("согласие записано без подтверждения: %+v", list)
	}

	res, err := e.svc.Login(e.ctx, "+79990000001", seed.DemoPassword, false, privacyConsent(t), meta)
	if err != nil {
		t.Fatal(err)
	}
	list, _ := e.store.Repos().Consents.ListByUser(e.ctx, res.User.ID)
	doc, _ := legal.Privacy()
	if len(list) != 1 || list[0].DocumentVersion != doc.Version || list[0].IP != meta.IP || list[0].UserAgent != meta.UserAgent {
		t.Fatalf("журнал согласий = %+v", list)
	}
	if !list[0].AcceptedAt.Equal(e.clock.T) {
		t.Fatalf("время согласия = %v", list[0].AcceptedAt)
	}
}

func TestRememberMeExtendsSession(t *testing.T) {
	e := newEnv(t)
	meta := service.ConsentMeta{}
	short, err := e.svc.Login(e.ctx, "+79990000001", seed.DemoPassword, false, privacyConsent(t), meta)
	if err != nil {
		t.Fatal(err)
	}
	long, err := e.svc.Login(e.ctx, "+79990000001", seed.DemoPassword, true, privacyConsent(t), meta)
	if err != nil {
		t.Fatal(err)
	}
	if got := short.ExpiresAt.Sub(e.clock.T); got != 12*time.Hour {
		t.Errorf("обычная сессия = %v", got)
	}
	if got := long.ExpiresAt.Sub(e.clock.T); got != 30*24*time.Hour {
		t.Errorf("сессия «запомнить меня» = %v", got)
	}
}

func TestLogoutRevokesSession(t *testing.T) {
	e := newEnv(t)
	res, err := e.svc.Login(e.ctx, "+79990000001", seed.DemoPassword, false, privacyConsent(t), service.ConsentMeta{})
	if err != nil {
		t.Fatal(err)
	}
	if err := e.svc.Logout(e.ctx, res.Token); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.Authenticate(e.ctx, res.Token); err == nil {
		t.Fatal("токен работает после выхода")
	}
	if err := e.svc.Logout(e.ctx, res.Token); err != nil {
		t.Fatalf("повторный выход должен быть безопасным: %v", err)
	}
}

func TestLoginDoesNotRequireConsentFromManagers(t *testing.T) {
	e := newEnv(t)
	res, err := e.svc.Login(e.ctx, "+79990000101", seed.DemoPassword, false, nil, service.ConsentMeta{})
	if err != nil {
		t.Fatal(err)
	}
	if list, _ := e.store.Repos().Consents.ListByUser(e.ctx, res.User.ID); len(list) != 0 {
		t.Fatalf("у сотрудника согласие не должно записываться: %+v", list)
	}
}

func TestLoginAndDemoSession(t *testing.T) {
	e := newEnv(t)
	res, err := e.svc.Login(e.ctx, "8 999 000-00-01", seed.DemoPassword, false, privacyConsent(t), service.ConsentMeta{})
	if err != nil || res.User.Company == nil || res.User.Company.Name != "ООО «Пекарня Маяк»" {
		t.Fatalf("login = %+v %v", res, err)
	}
	act, err := e.svc.Authenticate(e.ctx, res.Token)
	if err != nil || act.Role != domain.RoleEntrepreneur {
		t.Fatalf("auth = %+v %v", act, err)
	}
	if _, err := e.svc.Login(e.ctx, "+79990000001", "wrong", false, nil, service.ConsentMeta{}); err == nil {
		t.Fatal("wrong password accepted")
	}
	if _, err := e.svc.Authenticate(e.ctx, "garbage"); err == nil {
		t.Fatal("garbage token accepted")
	}
	if _, err := e.svc.DemoSession(e.ctx, seed.UserManager1); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.DemoSession(e.ctx, "unknown"); err == nil {
		t.Fatal("unknown profile accepted")
	}
	profiles, _ := e.svc.DemoProfiles(e.ctx)
	if len(profiles) != 11 {
		t.Fatalf("profiles = %d", len(profiles))
	}
}

func TestOffersPersonalLimits(t *testing.T) {
	e := newEnv(t)
	offers, err := e.svc.Offers(e.ctx, e.client(seed.UserMayak))
	if err != nil || len(offers) != 7 {
		t.Fatalf("offers = %d %v", len(offers), err)
	}
	if offers[0].PersonalLimit == nil || *offers[0].PersonalLimit != 500000000 || offers[0].TermLabel != "Срок кредита" {
		t.Fatalf("offer = %+v", offers[0])
	}
	if offers[2].AmountLabel != "Желаемый лимит" || offers[2].HasAnnuity {
		t.Fatalf("line offer = %+v", offers[2])
	}
}

func TestOfferHandOffToSigner(t *testing.T) {
	e := newEnv(t)
	rep, signer := e.client(seed.UserMayak), e.client(seed.UserMayakSigner)
	v := e.submit(rep, e.draft(rep, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()

	cv := e.get(rep, v.ID)
	if !contains(cv.AvailableActions, "hand_off") || contains(cv.AvailableActions, "sign") {
		t.Fatalf("representative actions = %v", cv.AvailableActions)
	}
	if _, err := e.svc.HandOffOffer(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err == nil {
		t.Fatal("signer must not hand the offer off")
	}
	if _, err := e.svc.HandOffOffer(e.ctx, rep, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	cv = e.get(rep, v.ID)
	h := cv.Disbursement.HandOff
	if h == nil || h.Signer.ID != seed.UserMayakSigner || h.By.ID != seed.UserMayak || contains(cv.AvailableActions, "hand_off") {
		t.Fatalf("hand off = %+v actions=%v", h, cv.AvailableActions)
	}
	if _, err := e.svc.HandOffOffer(e.ctx, rep, service.OfferActionInput{ID: v.ID}); err == nil {
		t.Fatal("second hand off must be rejected")
	}

	list, err := e.svc.ListApplications(e.ctx, signer)
	if err != nil || len(list) != 1 || list[0].ID != v.ID {
		t.Fatalf("signer must see the company applications: %+v %v", list, err)
	}
	if got := e.get(signer, v.ID).AvailableActions; !contains(got, "sign") {
		t.Fatalf("signer actions = %v", got)
	}
}

func TestAccountantPreparesButCannotSubmitOrAccept(t *testing.T) {
	e := newEnv(t)
	accountant, rep, signer := e.client(seed.UserMayakAccountant), e.client(seed.UserMayak), e.client(seed.UserMayakSigner)

	draft := e.draft(accountant, seed.ProdCreditUnsecured, baseForm(1_200_000, 24))
	if !contains(draft.AvailableActions, "edit") || contains(draft.AvailableActions, "submit") {
		t.Fatalf("accountant actions = %v", draft.AvailableActions)
	}
	if _, err := e.svc.SubmitApplication(e.ctx, accountant, service.SubmitInput{ID: draft.ID, ExpectedVersion: draft.Version}); err == nil {
		t.Fatal("accountant must not submit")
	}

	if got := e.get(rep, draft.ID).AvailableActions; !contains(got, "submit") {
		t.Fatalf("representative actions = %v", got)
	}
	v := e.submit(rep, draft, "k")
	e.work()
	if got := e.get(accountant, v.ID).AvailableActions; contains(got, "accept_offer") || contains(got, "sign") {
		t.Fatalf("accountant must not accept or sign: %v", got)
	}
	if _, err := e.svc.AcceptOffer(e.ctx, rep, service.OfferActionInput{ID: v.ID}); err == nil {
		t.Fatal("representative must not accept")
	}
	if _, err := e.svc.SignContract(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
}

func TestPersonalOffersRecommendations(t *testing.T) {
	e := newEnv(t)
	view, err := e.svc.PersonalOffers(e.ctx, e.client(seed.UserMayak))
	if err != nil || view.Task == nil || view.Task.ShortTitle != "Запас для новой точки" {
		t.Fatalf("task = %+v %v", view.Task, err)
	}
	if len(view.Recommendations) != 3 || view.Recommendations[0].ProductID != seed.ProdCreditUnsecured || view.Recommendations[0].Rank != 1 {
		t.Fatalf("recommendations = %+v", view.Recommendations)
	}
	if got := view.Recommendations[0].SuggestedAmount; got != 120_000_000 {
		t.Fatalf("suggested amount = %d", got)
	}

	vertikal, err := e.svc.PersonalOffers(e.ctx, e.client(seed.UserVertikal))
	if err != nil || len(vertikal.Recommendations) != 2 || vertikal.Recommendations[0].ProductID != seed.ProdLineRevSecured {
		t.Fatalf("vertikal recommendations = %+v %v", vertikal.Recommendations, err)
	}
}

func assertCode(t *testing.T, err error, code string) *domain.Error {
	t.Helper()
	de, ok := domain.AsError(err)
	if !ok || de.Code != code {
		t.Fatalf("want error %q, got %v", code, err)
	}
	return de
}

func contains(list []string, s string) bool {
	for _, v := range list {
		if v == s {
			return true
		}
	}
	return false
}

type fakeRecommender struct {
	resp port.RecommendResponse
	err  error
	got  port.RecommendRequest
}

func (f *fakeRecommender) Recommend(_ context.Context, req port.RecommendRequest) (port.RecommendResponse, error) {
	f.got = req
	return f.resp, f.err
}

func (e *env) withRecommender(r port.Recommender) *service.Service {
	return service.New(service.Deps{Store: e.store, Clock: e.clock, IDs: system.UUID{}, Hasher: system.Bcrypt{Cost: 4},
		Tokens: system.Tokens{}, Recommender: r}, service.Config{AssessmentMode: "RULES_ONLY", MaxAttempts: 2})
}

func TestPersonalOffersFromML(t *testing.T) {
	e := newEnv(t)
	fake := &fakeRecommender{resp: port.RecommendResponse{ModelID: "showcase-ranker-demo", ApprovalThreshold: 0.5,
		Items: []port.RecommendedItem{
			{ProductID: seed.ProdOverdraft, Rank: 1, ApprovalProbability: 0.91, Eligible: true, Badge: "Под задачу", Reason: "ok",
				SuggestedAmount: 60_000_000, SuggestedTermMonths: 12},
			{ProductID: seed.ProdCreditUnsecured, Rank: 2, ApprovalProbability: 0.97, Eligible: true, Badge: "Высокая вероятность",
				Reason: "ok", SuggestedAmount: 900_000_000, SuggestedTermMonths: 24}, // выше личного лимита 5 млн
			{ProductID: seed.ProdCreditUnsecured, Rank: 3, ApprovalProbability: 0.5, Eligible: true, SuggestedAmount: 100_000_000,
				SuggestedTermMonths: 7}, // срок не из списка продукта
			{ProductID: seed.ProdLineRevSecured, Rank: 4, ApprovalProbability: 0.3, Eligible: false, SuggestedAmount: 100_000_000,
				SuggestedTermMonths: 12}, // у Маяка нет лимита по этому продукту
		}}}
	svc := e.withRecommender(fake)
	view, err := svc.PersonalOffers(e.ctx, e.client(seed.UserMayak))
	if err != nil {
		t.Fatal(err)
	}
	if view.Source != service.RecommendationSourceML || view.ModelID != "showcase-ranker-demo" || view.ApprovalThreshold == nil {
		t.Fatalf("source = %+v", view)
	}
	if fake.got.CompanyID != seed.CompanyMayak || fake.got.Purpose != domain.PurposeWorkingCapital || len(fake.got.Candidates) != 5 {
		t.Fatalf("request = %+v", fake.got)
	}
	if fake.got.Amount == nil || *fake.got.Amount != 120_000_000 || fake.got.TermMonths == nil || *fake.got.TermMonths != 24 {
		t.Fatalf("need = %v %v", fake.got.Amount, fake.got.TermMonths)
	}
	if len(view.Recommendations) != 2 {
		t.Fatalf("recommendations = %+v", view.Recommendations)
	}
	first, second := view.Recommendations[0], view.Recommendations[1]
	if first.ProductID != seed.ProdOverdraft || first.Rank != 1 || first.ApprovalProbability == nil || *first.ApprovalProbability != 0.91 || first.Eligible == nil || !*first.Eligible {
		t.Fatalf("first = %+v", first)
	}
	if second.ProductID != seed.ProdCreditUnsecured || second.Rank != 2 || second.SuggestedAmount != 500_000_000 {
		t.Fatalf("second should be capped by personal limit: %+v", second)
	}
}

func TestPersonalOffersFallsBackWhenMLFails(t *testing.T) {
	e := newEnv(t)
	svc := e.withRecommender(&fakeRecommender{err: errors.New("ML недоступен")})
	view, err := svc.PersonalOffers(e.ctx, e.client(seed.UserMayak))
	if err != nil {
		t.Fatal(err)
	}
	if view.Source != service.RecommendationSourceRules || len(view.Recommendations) != 3 || view.Recommendations[0].ApprovalProbability != nil {
		t.Fatalf("fallback view = %+v", view)
	}
	empty := e.withRecommender(&fakeRecommender{resp: port.RecommendResponse{ModelID: "m"}})
	view, err = empty.PersonalOffers(e.ctx, e.client(seed.UserMayak))
	if err != nil || view.Source != service.RecommendationSourceRules || len(view.Recommendations) != 3 {
		t.Fatalf("empty ML answer should fall back: %+v %v", view, err)
	}
}

func TestDemoScenariosReferToExistingDemoUsers(t *testing.T) {
	e := newEnv(t)
	all := seed.DemoScenarios()
	e.svc.DemoScenarios = all
	got, err := e.svc.ListDemoScenarios(e.ctx)
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != len(all) || len(all) < 7 {
		t.Fatalf("сценариев %d из %d: часть ссылается на несуществующего пользователя", len(got), len(all))
	}
	for _, sc := range got {
		if sc.Minutes <= 0 || sc.Outcome == "" || len(sc.Steps) == 0 {
			t.Fatalf("неполный сценарий: %+v", sc)
		}
		for _, st := range sc.Steps {
			if st.Name == "" || st.Action == "" || (st.UserID != "" && st.Phone == "") {
				t.Fatalf("неполный шаг в %s: %+v", sc.ID, st)
			}
		}
	}
}
