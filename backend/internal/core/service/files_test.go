package service_test

import (
	"bytes"
	"strings"
	"testing"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

func kinds(files []service.FileView) map[string]service.FileView {
	out := map[string]service.FileView{}
	for _, f := range files {
		out[f.Kind] = f
	}
	return out
}

func TestGeneratedDocumentsFollowTheDealStages(t *testing.T) {
	e := newEnv(t)
	rep, signer, outsider := e.client(seed.UserMayak), e.client(seed.UserMayakSigner), e.client(seed.UserVertikal)

	draft := e.draft(rep, seed.ProdCreditUnsecured, baseForm(1_200_000, 24))
	if _, err := e.svc.Files(e.ctx, rep, draft.ID); err == nil {
		t.Fatal("до одобрения документов нет")
	} else {
		assertCode(t, err, "no_offer")
	}
	v := e.submit(rep, draft, "k")
	e.work()

	files, err := e.svc.Files(e.ctx, rep, v.ID)
	if err != nil {
		t.Fatal(err)
	}
	byKind := kinds(files)
	if !byKind["terms"].Available || byKind["contract"].Available || byKind["contract"].Reason == "" || !byKind["schedule"].Available {
		t.Fatalf("до принятия условий: %+v", files)
	}
	terms, err := e.svc.RenderFile(e.ctx, rep, v.ID, "terms")
	if err != nil || !bytes.HasPrefix(terms.Data, []byte("%PDF-")) || !terms.Inline || !strings.Contains(terms.Name, "№1042") {
		t.Fatalf("terms = %v %v", terms.Name, err)
	}
	if _, err := e.svc.RenderFile(e.ctx, rep, v.ID, "contract"); err == nil {
		t.Fatal("договор появляется после принятия условий")
	} else {
		assertCode(t, err, "contract_not_ready")
	}
	if _, err := e.svc.RenderFile(e.ctx, outsider, v.ID, "terms"); err == nil || !isNotFound(err) {
		t.Fatalf("чужая компания не получает документы: %v", err)
	}
	if _, err := e.svc.RenderFile(e.ctx, rep, v.ID, "unknown"); err == nil || !isNotFound(err) {
		t.Fatalf("неизвестный вид: %v", err)
	}

	if _, err := e.svc.AcceptOffer(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.RenderFile(e.ctx, rep, v.ID, "contract"); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.SignContract(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	e.work()

	sched, err := e.svc.RenderFile(e.ctx, e.client(seed.UserManager1), v.ID, "schedule")
	if err != nil || !bytes.HasPrefix(sched.Data, []byte("%PDF-")) {
		t.Fatalf("сотрудник банка видит график: %v", err)
	}
	csv, err := e.svc.RenderFile(e.ctx, rep, v.ID, "schedule-csv")
	if err != nil || csv.Inline || !strings.HasPrefix(string(csv.Data), "\xef\xbb\xbfНомер;Дата;") || !strings.Contains(csv.ContentType, "text/csv") {
		t.Fatalf("csv = %+v %v", csv.ContentType, err)
	}
	if lines := strings.Count(string(csv.Data), "\r\n"); lines != 26 {
		t.Fatalf("строк в графике: %d", lines)
	}
}

func TestNoScheduleForLimitProducts(t *testing.T) {
	e := newEnv(t)
	f := baseForm(600_000, 12)
	f.ExpectedReceiptAmount, f.ExpectedReceiptDate = rub(1_000_000), "2026-11-05"
	v := e.manualApp(seed.UserMayak, seed.ProdOverdraft, f)
	m := e.client(seed.UserManager1)
	e.claim(m, v.ID)
	mv := e.get(m, v.ID)
	if _, err := e.svc.Decide(e.ctx, m, service.DecideInput{ID: v.ID, ExpectedVersion: mv.Version, Outcome: domain.OutcomeApproved,
		ReasonCode: "MANAGER_APPROVED", ClientExplanation: "Одобрено", InternalComment: "Одобряем по просьбе клиента", Amount: rub(600_000), TermMonths: i(12)}); err != nil {
		t.Fatal(err)
	}
	rep := e.client(seed.UserMayak)
	byKind := kinds(func() []service.FileView { f, _ := e.svc.Files(e.ctx, rep, v.ID); return f }())
	if byKind["schedule"].Available || byKind["schedule-csv"].Available || byKind["schedule"].Reason == "" || !byKind["terms"].Available {
		t.Fatalf("files = %+v", byKind)
	}
	if _, err := e.svc.RenderFile(e.ctx, rep, v.ID, "schedule"); err == nil {
		t.Fatal("для лимита график не формируется")
	} else {
		assertCode(t, err, "no_schedule")
	}
	if _, err := e.svc.RenderFile(e.ctx, rep, v.ID, "terms"); err != nil {
		t.Fatal(err)
	}
}

func TestSignedDealShowsNextPaymentAndFirstScheduleRows(t *testing.T) {
	e := newEnv(t)
	rep, signer := e.client(seed.UserMayak), e.client(seed.UserMayakSigner)
	v := e.submit(rep, e.draft(rep, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	if got := e.get(rep, v.ID); got.Disbursement == nil || got.Disbursement.Schedule != nil {
		t.Fatalf("до подписи графика в карточке нет: %+v", got.Disbursement)
	}
	if _, err := e.svc.AcceptOffer(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.SignContract(e.ctx, signer, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	sc := e.get(rep, v.ID).Disbursement.Schedule
	if sc == nil || len(sc.Rows) != 3 || sc.Months != 24 {
		t.Fatalf("schedule = %+v", sc)
	}
	if sc.Rows[0].Payment != sc.MonthlyPayment || sc.NextPaymentDate != sc.Rows[0].Date || sc.Overpayment <= 0 {
		t.Fatalf("первый платёж не совпадает с аннуитетом: %+v", sc)
	}
	if sc.Rows[0].Principal+sc.Rows[0].Interest != sc.Rows[0].Payment || sc.Rows[0].Balance >= 1_200_000_00 {
		t.Fatalf("строка графика не сходится: %+v", sc.Rows[0])
	}
}
