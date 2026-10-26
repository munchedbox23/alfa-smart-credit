package httpapi_test

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"regexp"
	"sort"
	"strings"
	"testing"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

var roleTitles = []string{"Без входа", "Подписант", "Сотрудник без подписи", "Чужая компания", "Менеджер", "Андеррайтер", "Риск-администратор"}

var rolePhones = []string{"", "+79990000006", "+79990000008", "+79990000007", "+79990000102", "+79990000101", "+79990000103"}

type matrixOp struct {
	method, path string
	body         any
	want         string
	file         bool
}

func (o matrixOp) key() string { return o.method + " " + o.path }

var matrix = []matrixOp{
	{"GET", "/me", nil, "401 ok ok ok ok ok ok", false},
	{"GET", "/offers", nil, "401 ok ok ok ok ok ok", false},
	{"GET", "/applications", nil, "401 ok ok ok 403 403 403", false},
	{"POST", "/applications", map[string]any{"product_id": "credit_unsecured"}, "401 ok ok ok 403 403 403", false},
	{"GET", "/applications/{app}", nil, "401 ok ok 404 ok ok ok", false},
	{"PATCH", "/applications/{draft}", map[string]any{"expected_version": 1, "values": map[string]any{}}, "401 ok ok 404 403 403 403", false},
	{"POST", "/applications/{draft}/submit", map[string]any{"expected_version": 1}, "401 ok 403 404 403 403 403", false},
	{"GET", "/applications/{app}/events", nil, "401 ok ok 404 ok ok ok", false},
	{"POST", "/applications/{app}/information-responses", map[string]any{"expected_version": 1, "values": map[string]any{}}, "401 ok 403 404 403 403 403", false},
	{"POST", "/applications/{app}/offer/accept", nil, "401 ok 403 404 403 403 403", false},
	{"POST", "/applications/{app}/offer/sign", nil, "401 ok 403 404 403 403 403", false},
	{"POST", "/applications/{app}/offer/handoff", nil, "401 ok ok 404 403 403 403", false},
	{"GET", "/applications/{app}/messages", nil, "401 ok ok 404 ok ok ok", false},
	{"POST", "/applications/{app}/messages", map[string]any{"text": "Здравствуйте"}, "401 ok ok 404 ok ok ok", false},
	{"POST", "/applications/{app}/messages/read", nil, "401 ok ok 404 ok ok ok", false},
	{"GET", "/applications/{app}/files", nil, "401 409 409 404 409 409 409", false},
	{"GET", "/applications/{app}/files/terms", nil, "401 409 409 404 409 409 409", false},
	{"GET", "/applications/{app}/documents", nil, "401 ok ok 404 ok ok ok", false},
	{"POST", "/applications/{app}/documents", nil, "401 ok ok 404 403 403 403", true},
	{"GET", "/applications/{app}/documents/{doc}/content", nil, "401 ok ok 404 ok ok ok", false},
	{"DELETE", "/applications/{app}/documents/{doc}", nil, "401 204 403 404 403 403 403", false},
	{"POST", "/assistant/messages", map[string]any{"message": "Привет"}, "401 ok ok ok 403 403 403", false},
	{"GET", "/assistant/history", nil, "401 ok ok ok 403 403 403", false},
	{"DELETE", "/assistant/history", nil, "401 204 204 204 403 403 403", false},

	{"POST", "/auth/password", map[string]any{"current_password": "x", "new_password": "y"}, "401 ok ok ok ok ok ok", false},
	{"POST", "/auth/logout-all", nil, "401 204 204 204 204 204 204", false},

	{"GET", "/company/team", nil, "401 ok ok ok 403 403 403", false},
	{"POST", "/company/invitations", map[string]any{"full_name": "Новый Сотрудник", "phone": "+79001230000", "permissions": map[string]any{"can_prepare": true}}, "401 201 403 201 403 403 403", false},
	{"POST", "/company/invitations/{inv}/resend", nil, "401 ok 403 404 403 403 403", false},
	{"DELETE", "/company/invitations/{inv}", nil, "401 204 403 404 403 403 403", false},
	{"PATCH", "/company/employees/{emp}", map[string]any{"permissions": map[string]any{"can_prepare": true}}, "401 ok 403 404 403 403 403", false},
	{"DELETE", "/company/employees/{emp}/access", nil, "401 204 403 404 403 403 403", false},
	{"GET", "/company/audit", nil, "401 ok 403 ok 403 403 403", false},

	{"GET", "/notifications", nil, "401 ok ok ok ok ok ok", false},
	{"GET", "/notifications/unread-count", nil, "401 ok ok ok ok ok ok", false},
	{"POST", "/notifications/read-all", nil, "401 204 204 204 204 204 204", false},
	{"GET", "/notifications/settings", nil, "401 ok ok ok ok ok ok", false},
	{"PUT", "/notifications/settings", map[string]any{"important_only": true}, "401 ok ok ok ok ok ok", false},
	{"POST", "/notifications/{notification}/read", nil, "401 404 404 404 404 404 404", false},

	{"GET", "/manager/applications", nil, "401 403 403 403 ok ok ok", false},
	{"GET", "/manager/applications/page", nil, "401 403 403 403 ok ok ok", false},
	{"GET", "/manager/metrics", nil, "401 403 403 403 ok ok ok", false},
	{"GET", "/manager/analytics", nil, "401 403 403 403 ok ok ok", false},
	{"POST", "/manager/applications/{app}/claim", nil, "401 403 403 403 ok ok ok", false},
	{"POST", "/manager/applications/{app}/information-requests", map[string]any{"expected_version": 1}, "401 403 403 403 ok ok ok", false},
	{"POST", "/manager/applications/{app}/decision", map[string]any{"expected_version": 1, "outcome": "REJECTED"}, "401 403 403 403 403 ok 403", false},
	{"POST", "/manager/applications/{app}/retry", nil, "401 403 403 403 ok ok ok", false},
	{"GET", "/manager/policies", nil, "401 403 403 403 ok ok ok", false},
	{"POST", "/manager/policies", map[string]any{"note": "x"}, "401 403 403 403 403 403 ok", false},
	{"GET", "/manager/products", nil, "401 403 403 403 ok ok ok", false},
	{"GET", "/manager/products/credit_unsecured/versions", nil, "401 403 403 403 ok ok ok", false},
	{"PUT", "/manager/products/credit_unsecured", map[string]any{"note": "x"}, "401 403 403 403 403 403 ok", false},
}

var streamOps = map[string]string{
	"GET /events/stream": "401",
}

var publicOps = map[string]string{
	"GET /healthz":                   "200",
	"GET /openapi.yaml":              "200",
	"GET /demo-profiles":             "200",
	"GET /demo-scenarios":            "200",
	"GET /catalog":                   "200",
	"GET /documents/privacy":         "200",
	"POST /auth/login":               "401",
	"POST /auth/logout":              "204",
	"POST /demo-sessions":            "400",
	"POST /auth/invitations/inspect": "410",
	"POST /auth/invitations/accept":  "422",
}

type world struct {
	c                                 *client
	app, draft, inv, emp, notice, doc string
	tokens                            []string
}

func newWorld(t *testing.T) *world {
	t.Helper()
	c := newClient(t)
	w := &world{c: c, tokens: make([]string, len(rolePhones)), emp: seed.UserMayakAccountant, notice: "00000000-0000-4000-8000-000000000999"}
	for i, phone := range rolePhones {
		if phone != "" {
			w.tokens[i] = c.login(phone)
		}
	}
	ctx := context.Background()
	signer, err := c.svc.Authenticate(ctx, w.tokens[1])
	if err != nil {
		t.Fatal(err)
	}
	amount, term, urgent := rubKop(2_000_000), 24, true
	form := domain.Form{NeedPurpose: domain.PurposeOther, NeedText: "Проект вне стандартных категорий", RequestedAmount: &amount, RequestedTermMonths: &term, NotUrgent: &urgent}
	created, err := c.svc.CreateApplication(ctx, signer, service.CreateApplicationInput{ProductID: seed.ProdCreditUnsecured, Values: form})
	if err != nil {
		t.Fatal(err)
	}
	app := created.(service.ApplicationView)
	if _, err := c.svc.SubmitApplication(ctx, signer, service.SubmitInput{ID: app.ID, ExpectedVersion: app.Version}); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 20; i++ {
		if did, err := c.svc.RunOnce(ctx); err != nil {
			t.Fatal(err)
		} else if !did {
			break
		}
	}
	w.app = app.ID
	other, err := c.svc.CreateApplication(ctx, signer, service.CreateApplicationInput{ProductID: seed.ProdCreditUnsecured, Values: form})
	if err != nil {
		t.Fatal(err)
	}
	w.draft = other.(service.ApplicationView).ID
	pdf, err := c.svc.UploadDocument(ctx, signer, app.ID, "Выписка", service.Upload{FileName: "выписка.pdf", Data: []byte("%PDF-1.4\n%%EOF")})
	if err != nil {
		t.Fatal(err)
	}
	w.doc = pdf.ID
	inv, err := c.svc.Invite(ctx, signer, service.InviteInput{FullName: "Приглашённый Сотрудник", Phone: "+79009998877", Rights: service.Rights{CanPrepare: true}})
	if err != nil {
		t.Fatal(err)
	}
	w.inv = inv.Invitation.ID
	return w
}

func (w *world) path(p string) string {
	return strings.NewReplacer("{app}", w.app, "{draft}", w.draft, "{inv}", w.inv, "{emp}", w.emp, "{notification}", w.notice, "{doc}", w.doc).Replace(p)
}

func satisfied(want string, status int) bool {
	if want == "ok" {
		return status < 500 && status != 401 && status != 403 && status != 404
	}
	return fmt.Sprint(status) == want
}

func TestAccessMatrix(t *testing.T) {
	for _, op := range matrix {
		cells := strings.Fields(op.want)
		if len(cells) != len(roleTitles) {
			t.Fatalf("%s: в строке должно быть %d ожиданий", op.key(), len(roleTitles))
		}
		for role, want := range cells {
			w := newWorld(t)
			headers := map[string]string{}
			var resp *http.Response
			var out any
			if op.file {
				r, raw := w.c.multipart(op.method, w.path(op.path), w.tokens[role], map[string]string{"title": "Выписка"}, "file", "выписка.pdf", []byte("%PDF-1.4\n%%EOF"))
				resp, out = r, string(raw)
			} else {
				r, m := w.c.raw(op.method, w.path(op.path), w.tokens[role], op.body, headers)
				resp, out = r, m
			}
			if !satisfied(want, resp.StatusCode) {
				t.Errorf("%s как «%s»: ожидалось %s, получено %d %v", op.key(), roleTitles[role], want, resp.StatusCode, out)
			}
		}
	}
}

func TestPublicEndpointsNeedNoSession(t *testing.T) {
	c := newClient(t)
	bodies := map[string]any{
		"POST /auth/login":               map[string]any{"phone": "+79990000001", "password": "wrong"},
		"POST /demo-sessions":            map[string]any{"profile_id": "unknown"},
		"POST /auth/invitations/inspect": map[string]any{"token": "missing"},
		"POST /auth/invitations/accept":  map[string]any{"token": "missing", "password": "Strong-pass-2026"},
	}
	for key, want := range publicOps {
		method, path, _ := strings.Cut(key, " ")
		resp, out := c.raw(method, path, "", bodies[key], nil)
		if !satisfied(want, resp.StatusCode) {
			t.Errorf("%s: ожидалось %s, получено %d %v", key, want, resp.StatusCode, out)
		}
	}
}

var routePattern = regexp.MustCompile(`mux\.HandleFunc\("([A-Z]+) "\+p\+"([^"]+)"`)

func TestAccessMatrixCoversEveryRoute(t *testing.T) {
	src, err := os.ReadFile("server.go")
	if err != nil {
		t.Fatal(err)
	}
	covered := map[string]bool{}
	for _, op := range matrix {
		covered[normalize(op.key())] = true
	}
	for key := range publicOps {
		covered[normalize(key)] = true
	}
	for key := range streamOps {
		covered[normalize(key)] = true
	}
	for _, m := range routePattern.FindAllStringSubmatch(string(src), -1) {
		key := normalize(m[1] + " " + m[2])
		if !covered[key] {
			t.Errorf("маршрут %s %s не описан в матрице доступа", m[1], m[2])
		}
	}
}

var placeholder = regexp.MustCompile(`\{[A-Za-z]+\}`)

func normalize(key string) string {
	key = placeholder.ReplaceAllString(key, "{}")
	key = strings.ReplaceAll(key, "/files/terms", "/files/{}")
	for _, product := range []string{"credit_unsecured"} {
		key = strings.ReplaceAll(key, product, "{}")
	}
	return key
}

func TestWriteAccessMatrixDoc(t *testing.T) {
	target := os.Getenv("UPDATE_ACCESS_MATRIX")
	if target == "" {
		t.Skip("UPDATE_ACCESS_MATRIX не задан")
	}
	var b strings.Builder
	b.WriteString("# Матрица доступа\n\nФайл создаётся тестом `TestWriteAccessMatrixDoc` из той же таблицы, которую проверяет `TestAccessMatrix`.\n")
	b.WriteString("Ожидания заданы независимо от текущих ответов сервера и сверяются с реальными HTTP-вызовами.\n\n")
	b.WriteString("- `ok` — запрос допущен к выполнению: проверки доступа пройдены, дальше возможен любой ответ бизнес-логики (200, 201, 409, 422…).\n")
	b.WriteString("- `401` — нет входа, `403` — недостаточно прав, `404` — объект чужой компании или не существует, `204` — успешный ответ без тела.\n")
	b.WriteString("- Роли: подписант и сотрудник без подписи — одна компания, «Чужая компания» — подписант другой компании; менеджер, андеррайтер и риск-администратор — сотрудники банка с разными флагами прав.\n\n")
	b.WriteString("| Операция | " + strings.Join(roleTitles, " | ") + " |\n|---|" + strings.Repeat("---|", len(roleTitles)) + "\n")
	for _, op := range matrix {
		b.WriteString("| `" + op.method + " " + op.path + "` | " + strings.Join(strings.Fields(op.want), " | ") + " |\n")
	}
	b.WriteString("\n## Поток событий\n\n`GET /events/stream` — server-sent events: без входа ответ 401; вошедший пользователь получает события только своей компании (клиент) или всех заявок (сотрудник банка) и собственные уведомления. Не более пяти потоков на пользователя, шестой получает 429.\n")
	b.WriteString("\n## Публичные маршруты\n\nДоступны без входа; в таблице — ответ на заведомо неверный запрос.\n\n| Операция | Ответ |\n|---|---|\n")
	keys := make([]string, 0, len(publicOps))
	for k := range publicOps {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		b.WriteString("| `" + k + "` | " + publicOps[k] + " |\n")
	}
	if err := os.WriteFile(target, []byte(b.String()), 0o644); err != nil {
		t.Fatal(err)
	}
}

func rubKop(rub int64) money.Kopecks { return money.Kopecks(rub * 100) }
