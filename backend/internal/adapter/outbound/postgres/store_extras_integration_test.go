package postgres_test

import (
	"context"
	"encoding/json"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/postgres"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/legal"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
	"github.com/munchedbox23/alfa-smart-credit/backend/migrations"
)

func freshStore(t *testing.T) (context.Context, *pgxpool.Pool, *postgres.Store, *service.Service) {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	pool, err := postgres.Connect(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	if _, err := pool.Exec(ctx, `DROP SCHEMA public CASCADE; CREATE SCHEMA public`); err != nil {
		t.Fatal(err)
	}
	if _, err := postgres.Migrate(ctx, pool, migrations.FS); err != nil {
		t.Fatal(err)
	}
	st := postgres.New(pool)
	hasher := system.Bcrypt{Cost: 4}
	for i := 0; i < 2; i++ {
		if err := seed.Load(ctx, st.Repos(), hasher); err != nil {
			t.Fatal(err)
		}
	}
	svc := service.New(service.Deps{Store: st, Clock: system.Clock{}, IDs: system.UUID{}, Hasher: hasher, Tokens: system.Tokens{}}, service.Config{})
	return ctx, pool, st, svc
}

func actorFor(t *testing.T, ctx context.Context, st *postgres.Store, id string) service.Actor {
	t.Helper()
	u, err := st.Repos().Users.ByID(ctx, id)
	if err != nil {
		t.Fatal(err)
	}
	return service.Actor{UserID: u.ID, Role: u.Role, CompanyID: u.CompanyID, CanPrepare: u.CanPrepare, CanSubmit: u.CanSubmit,
		CanAccept: u.CanAccept, CanSign: u.CanSign, CanDecide: u.CanDecide, CanManagePolicy: u.CanManagePolicy}
}

func drain(t *testing.T, ctx context.Context, svc *service.Service) {
	t.Helper()
	for i := 0; i < 10; i++ {
		if did, err := svc.RunOnce(ctx); err != nil {
			t.Fatal(err)
		} else if !did {
			return
		}
	}
}

func TestPostgresSecurityTeamAndAudit(t *testing.T) {
	ctx, pool, st, svc := freshStore(t)

	versions, err := st.Repos().Products.Versions(ctx, seed.ProdCreditUnsecured)
	if err != nil || len(versions) != 1 {
		t.Fatalf("повторная загрузка демо-данных не должна дублировать версии: %v %v", versions, err)
	}
	pol, _ := st.Repos().Policies.List(ctx)
	if len(pol) != 1 || !pol[0].Active {
		t.Fatalf("policies = %+v", pol)
	}

	doc, _ := legal.Privacy()
	consent := &service.ConsentInput{DocumentType: doc.Type, DocumentVersion: doc.Version}
	signer := actorFor(t, ctx, st, seed.UserMayakSigner)

	inv, err := svc.Invite(ctx, signer, service.InviteInput{FullName: "Дмитрий Новиков", Phone: "+79001112233", Rights: service.Rights{CanSubmit: true}})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Invite(ctx, signer, service.InviteInput{FullName: "Дмитрий Новиков", Phone: "+79001112233", Rights: service.Rights{CanSubmit: true}}); err == nil {
		t.Fatal("второе открытое приглашение на тот же номер должно отклоняться")
	}
	res, err := svc.AcceptInvitation(ctx, service.AcceptInput{Token: inv.Token, Password: "Dmitry-2026-pass", Consent: consent}, service.ConsentMeta{})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Authenticate(ctx, res.Token); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.AcceptInvitation(ctx, service.AcceptInput{Token: inv.Token, Password: "Dmitry-2026-pass", Consent: consent}, service.ConsentMeta{}); err == nil {
		t.Fatal("повторное использование ссылки")
	}

	changed, err := svc.ChangePassword(ctx, actorFor(t, ctx, st, res.User.ID), service.PasswordInput{Current: "Dmitry-2026-pass", New: "Dmitry-2027-pass"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Authenticate(ctx, res.Token); err == nil {
		t.Fatal("после смены пароля старая сессия недействительна")
	}
	if _, err := svc.Authenticate(ctx, changed.Token); err != nil {
		t.Fatal(err)
	}

	if err := svc.RevokeEmployee(ctx, signer, res.User.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Authenticate(ctx, changed.Token); err == nil {
		t.Fatal("после отзыва доступа сессия недействительна")
	}
	if _, err := svc.Login(ctx, "+79001112233", "Dmitry-2027-pass", false, consent, service.ConsentMeta{}); err == nil {
		t.Fatal("отозванный сотрудник не входит")
	}

	items, err := svc.CompanyAudit(ctx, signer)
	if err != nil || len(items) < 4 {
		t.Fatalf("audit = %v %v", items, err)
	}
	for _, stmt := range []string{
		`UPDATE audit_log SET action = 'x'`,
		`DELETE FROM audit_log`,
		`TRUNCATE audit_log`,
	} {
		if _, err := pool.Exec(ctx, stmt); err == nil {
			t.Fatalf("журнал должен быть только для добавления: %s", stmt)
		}
	}
}

func TestPostgresLastSignerSurvivesConcurrentRevocation(t *testing.T) {
	ctx, _, st, svc := freshStore(t)
	ivan := actorFor(t, ctx, st, seed.UserMayakSigner)
	if _, err := svc.UpdateEmployeeRights(ctx, ivan, seed.UserMayak, service.Rights{CanSign: true}); err != nil {
		t.Fatal(err)
	}
	anna := actorFor(t, ctx, st, seed.UserMayak)

	var wg sync.WaitGroup
	errs := make([]error, 2)
	wg.Add(2)
	go func() { defer wg.Done(); errs[0] = svc.RevokeEmployee(ctx, ivan, seed.UserMayak) }()
	go func() { defer wg.Done(); errs[1] = svc.RevokeEmployee(ctx, anna, seed.UserMayakSigner) }()
	wg.Wait()
	ok := 0
	for _, e := range errs {
		if e == nil {
			ok++
		}
	}
	if ok != 1 {
		t.Fatalf("одновременный отзыв двух подписантов должен пройти ровно один раз, прошло %d: %v", ok, errs)
	}
	members, _ := st.Repos().Users.ListByCompany(ctx, seed.CompanyMayak)
	signers := 0
	for _, m := range members {
		if m.CanSign {
			signers++
		}
	}
	if signers != 1 {
		t.Fatalf("в компании должен остаться подписант: %d", signers)
	}
}

func TestPostgresStaffWorkspace(t *testing.T) {
	ctx, _, st, svc := freshStore(t)
	rep := actorFor(t, ctx, st, seed.UserMayak)
	amount, term, nu := money.Kopecks(120000000), 24, true
	form := domain.Form{NeedPurpose: domain.PurposeOther, NeedText: "Нестандартный проект", RequestedAmount: &amount, RequestedTermMonths: &term, NotUrgent: &nu}
	out, err := svc.CreateApplication(ctx, rep, service.CreateApplicationInput{ProductID: seed.ProdCreditUnsecured, Values: form})
	if err != nil {
		t.Fatal(err)
	}
	v := out.(service.ApplicationView)
	if _, err := svc.SubmitApplication(ctx, rep, service.SubmitInput{ID: v.ID, ExpectedVersion: v.Version}); err != nil {
		t.Fatal(err)
	}
	drain(t, ctx, svc)

	uw, admin, plain := actorFor(t, ctx, st, seed.UserManager1), actorFor(t, ctx, st, seed.UserManager3), actorFor(t, ctx, st, seed.UserManager2)
	page, err := svc.QueuePage(ctx, plain, service.QueuePageQuery{Query: "7701000001"})
	if err != nil || page.TotalElements != 1 || page.Counts[service.GroupReview] != 1 {
		t.Fatalf("page = %+v %v", page, err)
	}
	n, _ := svc.ListNotifications(ctx, uw, 0, 10)
	if n.Total != 1 || n.Items[0].Kind != service.NotifReviewQueued || n.Unread != 1 {
		t.Fatalf("notifications = %+v", n)
	}
	if err := svc.MarkAllNotificationsRead(ctx, uw); err != nil {
		t.Fatal(err)
	}
	if c, _ := svc.UnreadNotifications(ctx, uw); c != 0 {
		t.Fatalf("unread = %d", c)
	}

	if _, err := svc.PostMessage(ctx, rep, v.ID, "Есть вопрос по заявке", nil); err != nil {
		t.Fatal(err)
	}
	conv, _ := svc.Conversation(ctx, uw, v.ID)
	if len(conv.Items) != 1 || conv.Unread != 1 {
		t.Fatalf("conv = %+v", conv)
	}
	if err := svc.MarkConversationRead(ctx, uw, v.ID); err != nil {
		t.Fatal(err)
	}
	if conv, _ = svc.Conversation(ctx, uw, v.ID); conv.Unread != 0 {
		t.Fatalf("conv = %+v", conv)
	}

	view, err := svc.GetApplication(ctx, uw, v.ID)
	if err != nil || view.Internal == nil || view.Internal.Advice == nil || view.Internal.Advice.Recommendation.Action == "" {
		t.Fatalf("view = %+v %v", view.Internal, err)
	}

	created, err := svc.CreatePolicy(ctx, admin, service.PolicyInput{AutoMaxAmount: money.Kopecks(3_000_000_00), MinCoverageRatio: 1.3,
		MaxTrancheTermMonths: 6, MaxReceiptDays: 30, Note: "Ужесточаем порог по итогам квартала"})
	if err != nil {
		t.Fatal(err)
	}
	list, _ := svc.Policies(ctx, plain)
	if len(list) != 2 || list[0].Version != created.Version || !list[0].Active || list[1].Active {
		t.Fatalf("policies = %+v", list)
	}
	pv, err := svc.UpdateProduct(ctx, admin, seed.ProdCreditUnsecured, service.ProductInput{Description: "Новое описание", MinAmount: money.Kopecks(100_000_00),
		MaxAmount: money.Kopecks(30_000_000_00), AllowedTerms: []int{6, 12, 24}, AnnualRate: 19, Route: domain.RouteAutoEligible, Active: true,
		Note: "Снижение ставки по решению комитета"})
	if err != nil || pv.Version != 2 {
		t.Fatalf("pv = %+v %v", pv, err)
	}
	vs, _ := svc.ProductVersions(ctx, plain, seed.ProdCreditUnsecured)
	if len(vs) != 2 || vs[0].AnnualRate != 19 || vs[1].AnnualRate != 20 {
		t.Fatalf("versions = %+v", vs)
	}
	an, err := svc.Analytics(ctx, plain, view.CreatedAt.AddDate(0, 0, -1), view.CreatedAt.AddDate(0, 0, 1))
	if err != nil || an.ManualRouted != 1 {
		t.Fatalf("analytics = %+v %v", an, err)
	}

	// Seed повторно не откатывает версии, созданные администратором.
	if err := seed.Load(ctx, st.Repos(), system.Bcrypt{Cost: 4}); err != nil {
		t.Fatal(err)
	}
	if act, _ := st.Repos().Policies.Active(ctx); act.Version != created.Version {
		t.Fatalf("seed не должен переключать активные правила: %s", act.Version)
	}
	if p, _ := st.Repos().Products.ByID(ctx, seed.ProdCreditUnsecured); p.Version != 2 || p.AnnualRate != 19 {
		t.Fatalf("seed не должен откатывать продукт: %+v", p)
	}
}

func TestPostgresDocumentsMailAndAssistantHistory(t *testing.T) {
	ctx, _, st, svc := freshStore(t)
	rep := actorFor(t, ctx, st, seed.UserMayak)
	amount, term, nu := money.Kopecks(120000000), 24, true
	form := domain.Form{NeedPurpose: domain.PurposeOther, NeedText: "Нестандартный проект", RequestedAmount: &amount, RequestedTermMonths: &term, NotUrgent: &nu}
	out, err := svc.CreateApplication(ctx, rep, service.CreateApplicationInput{ProductID: seed.ProdCreditUnsecured, Values: form})
	if err != nil {
		t.Fatal(err)
	}
	v := out.(service.ApplicationView)

	pdf := []byte("%PDF-1.4\n\x00\x01\x02 бинарные данные \xff\xfe\n%%EOF")
	doc, err := svc.UploadDocument(ctx, rep, v.ID, "Выписка", service.Upload{FileName: "выписка.pdf", Data: pdf})
	if err != nil {
		t.Fatal(err)
	}
	got, err := svc.DocumentContent(ctx, rep, v.ID, doc.ID)
	if err != nil || string(got.Data) != string(pdf) || got.ContentType != "application/pdf" || got.UploaderName != "Анна Кузнецова" {
		t.Fatalf("bytea должен возвращаться без искажений: %v %+v", err, got)
	}
	list, err := svc.Documents(ctx, rep, v.ID)
	if err != nil || len(list) != 1 || list[0].UploadedBy != "Анна Кузнецова" {
		t.Fatalf("list = %+v %v", list, err)
	}
	if err := svc.DeleteDocument(ctx, rep, v.ID, doc.ID); err != nil {
		t.Fatal(err)
	}

	repos := st.Repos()
	now := time.Now().UTC()
	for _, id := range []string{"m1", "m2"} {
		if err := repos.Mail.Enqueue(ctx, domain.MailMessage{ID: id, UserID: seed.UserMayak, To: "anna@example.com", Subject: "s", Body: "b", NextAttemptAt: now, CreatedAt: now}); err != nil {
			t.Fatal(err)
		}
	}
	first, err := repos.Mail.Claim(ctx, now, time.Minute)
	if err != nil || first.Attempts != 1 {
		t.Fatalf("claim = %+v %v", first, err)
	}
	second, err := repos.Mail.Claim(ctx, now, time.Minute)
	if err != nil || second.ID == first.ID {
		t.Fatalf("захваченное письмо не выдаётся повторно: %+v %v", second, err)
	}
	if _, err := repos.Mail.Claim(ctx, now, time.Minute); err == nil {
		t.Fatal("очередь пуста")
	}
	if err := repos.Mail.MarkSent(ctx, first.ID, now); err != nil {
		t.Fatal(err)
	}
	if err := repos.Mail.Retry(ctx, second.ID, now.Add(time.Hour), "boom"); err != nil {
		t.Fatal(err)
	}
	if _, err := repos.Mail.Claim(ctx, now.Add(2*time.Minute), time.Minute); err == nil {
		t.Fatal("повтор ждёт назначенного времени")
	}
	if n, _ := repos.Mail.CountSince(ctx, seed.UserMayak, now.Add(-time.Minute)); n != 2 {
		t.Fatalf("count = %d", n)
	}

	for _, m := range []domain.AssistantMessage{
		{ID: "a1", UserID: seed.UserMayak, SessionID: "s1", Role: "user", Text: "Привет", CreatedAt: now},
		{ID: "a2", UserID: seed.UserMayak, SessionID: "s1", Role: "assistant", Text: "Здравствуйте", Source: "mock", Evidence: []byte(`{"versions":{"catalog":"v1"},"facts":[],"reasons":[],"actions":[]}`), CreatedAt: now.Add(time.Millisecond)},
	} {
		if err := repos.AssistantHistory.Append(ctx, m); err != nil {
			t.Fatal(err)
		}
	}
	hist, err := svc.AssistantHistory(ctx, rep)
	if err != nil || len(hist.Items) != 2 || hist.Items[0].Role != "user" || hist.SessionID != "s1" {
		t.Fatalf("history = %+v %v", hist, err)
	}
	var saved struct {
		Versions map[string]string `json:"versions"`
	}
	if hist.Items[0].Evidence != nil || json.Unmarshal(hist.Items[1].Evidence, &saved) != nil || saved.Versions["catalog"] != "v1" {
		t.Fatalf("доказательства ответа должны храниться вместе с сообщением: %q | %q", hist.Items[0].Evidence, hist.Items[1].Evidence)
	}
	if err := svc.ClearAssistantHistory(ctx, rep); err != nil {
		t.Fatal(err)
	}
	if hist, _ = svc.AssistantHistory(ctx, rep); len(hist.Items) != 0 {
		t.Fatalf("history = %+v", hist)
	}
}
