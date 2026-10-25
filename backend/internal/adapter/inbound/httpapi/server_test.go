package httpapi_test

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/api"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/inbound/httpapi"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/assistant"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/memory"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/legal"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

type client struct {
	t   *testing.T
	srv *httptest.Server
	svc *service.Service
}

func newClient(t *testing.T) *client {
	t.Helper()
	st := memory.New()
	hasher := system.Bcrypt{Cost: 4}
	if err := seed.Load(context.Background(), st.Repos(), hasher); err != nil {
		t.Fatal(err)
	}
	svc := service.New(service.Deps{Store: st, Clock: system.Clock{}, IDs: system.UUID{}, Hasher: hasher, Tokens: system.Tokens{}}, service.Config{})
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	srv := httptest.NewServer(httpapi.NewRouter(httpapi.Deps{Svc: svc, Store: st, Log: log, OpenAPI: api.OpenAPI, Clock: system.Clock{}}))
	t.Cleanup(srv.Close)
	return &client{t: t, srv: srv, svc: svc}
}

func (c *client) do(method, path, token string, body any) (int, map[string]any) {
	c.t.Helper()
	resp, out := c.raw(method, path, token, body, nil)
	return resp.StatusCode, out
}

func (c *client) raw(method, path, token string, body any, headers map[string]string, cookies ...*http.Cookie) (*http.Response, map[string]any) {
	c.t.Helper()
	var rd io.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		rd = bytes.NewReader(b)
	}
	req, _ := http.NewRequest(method, c.srv.URL+"/api/v1"+path, rd)
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	for _, ck := range cookies {
		req.AddCookie(ck)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		c.t.Fatal(err)
	}
	defer resp.Body.Close()
	var out map[string]any
	_ = json.NewDecoder(resp.Body).Decode(&out)
	return resp, out
}

func (c *client) login(phone string) string {
	c.t.Helper()
	doc, err := legal.Privacy()
	if err != nil {
		c.t.Fatal(err)
	}
	resp, out := c.raw("POST", "/auth/login", "", map[string]any{"phone": phone, "password": seed.DemoPassword,
		"consent": map[string]any{"document_type": doc.Type, "document_version": doc.Version}},
		map[string]string{httpapi.AuthModeHeader: "bearer"})
	if resp.StatusCode != 200 {
		c.t.Fatalf("login %d %v", resp.StatusCode, out)
	}
	return out["token"].(string)
}

func (c *client) drain() {
	for i := 0; i < 20; i++ {
		did, err := c.svc.RunOnce(context.Background())
		if err != nil {
			c.t.Fatal(err)
		}
		if !did {
			time.Sleep(1100 * time.Millisecond)
			if did, _ = c.svc.RunOnce(context.Background()); !did {
				return
			}
		}
	}
}

func TestCatalogETag(t *testing.T) {
	c := newClient(t)
	get := func(etag string) *http.Response {
		req, _ := http.NewRequest("GET", c.srv.URL+"/api/v1/catalog", nil)
		if etag != "" {
			req.Header.Set("If-None-Match", etag)
		}
		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		resp.Body.Close()
		return resp
	}
	first := get("")
	etag := first.Header.Get("ETag")
	if first.StatusCode != 200 || etag == "" || first.Header.Get("Cache-Control") == "" {
		t.Fatalf("first: %d etag=%q cache=%q", first.StatusCode, etag, first.Header.Get("Cache-Control"))
	}
	if second := get(etag); second.StatusCode != http.StatusNotModified {
		t.Fatalf("revalidate: %d", second.StatusCode)
	}
}

func (c *client) loginCookie(phone string, remember bool, headers map[string]string) (*http.Response, *http.Cookie) {
	c.t.Helper()
	doc, err := legal.Privacy()
	if err != nil {
		c.t.Fatal(err)
	}
	resp, out := c.raw("POST", "/auth/login", "", map[string]any{"phone": phone, "password": seed.DemoPassword, "remember": remember,
		"consent": map[string]any{"document_type": doc.Type, "document_version": doc.Version}}, headers)
	if resp.StatusCode != 200 {
		c.t.Fatalf("login %d %v", resp.StatusCode, out)
	}
	if _, has := out["token"]; has {
		c.t.Fatalf("токен попал в тело ответа без X-Auth-Mode: bearer: %v", out)
	}
	for _, ck := range resp.Cookies() {
		if ck.Name == httpapi.SessionCookieName {
			return resp, ck
		}
	}
	c.t.Fatal("кука сессии не выставлена")
	return nil, nil
}

func TestSessionCookieAttributes(t *testing.T) {
	c := newClient(t)

	_, session := c.loginCookie("+79990000001", false, nil)
	if !session.HttpOnly || session.SameSite != http.SameSiteLaxMode || session.Path != "/" || session.Secure {
		t.Fatalf("кука = %+v", session)
	}
	if session.MaxAge != 0 || !session.Expires.IsZero() {
		t.Fatalf("без «Запомнить меня» кука должна быть сессионной: %+v", session)
	}

	_, remembered := c.loginCookie("+79990000001", true, map[string]string{"X-Forwarded-Proto": "https"})
	if remembered.MaxAge < 29*24*3600 || !remembered.Secure {
		t.Fatalf("долгая кука за HTTPS = %+v", remembered)
	}
}

func TestCookieAuthAndCSRF(t *testing.T) {
	c := newClient(t)
	_, session := c.loginCookie("+79990000001", false, nil)
	host := strings.TrimPrefix(c.srv.URL, "http://")

	if resp, out := c.raw("GET", "/me", "", nil, nil, session); resp.StatusCode != 200 || out["role"] != "ENTREPRENEUR" {
		t.Fatalf("GET /me по куке: %d %v", resp.StatusCode, out)
	}
	body := map[string]any{"product_id": "credit_unsecured"}
	for name, headers := range map[string]map[string]string{
		"без Origin":    nil,
		"чужой Origin":  {"Origin": "https://evil.example"},
		"чужой Referer": {"Referer": "https://evil.example/page"},
	} {
		if resp, out := c.raw("POST", "/applications", "", body, headers, session); resp.StatusCode != 403 || out["code"] != "csrf_rejected" {
			t.Errorf("%s: %d %v", name, resp.StatusCode, out)
		}
	}
	if resp, out := c.raw("POST", "/applications", "", body, map[string]string{"Origin": "http://" + host}, session); resp.StatusCode == 403 {
		t.Errorf("свой Origin отклонён: %v", out)
	}
	tok := c.login("+79990000001")
	if resp, out := c.raw("POST", "/applications", tok, body, nil); resp.StatusCode == 403 {
		t.Errorf("Bearer отклонён: %v", out)
	}
}

func TestLogoutClearsCookieAndRevokesSession(t *testing.T) {
	c := newClient(t)
	_, session := c.loginCookie("+79990000001", false, nil)
	host := strings.TrimPrefix(c.srv.URL, "http://")

	resp, _ := c.raw("POST", "/auth/logout", "", nil, map[string]string{"Origin": "http://" + host}, session)
	if resp.StatusCode != 204 {
		t.Fatalf("logout = %d", resp.StatusCode)
	}
	var cleared *http.Cookie
	for _, ck := range resp.Cookies() {
		if ck.Name == httpapi.SessionCookieName {
			cleared = ck
		}
	}
	if cleared == nil || cleared.MaxAge >= 0 || cleared.Value != "" {
		t.Fatalf("кука не очищена: %+v", cleared)
	}
	if resp, _ := c.raw("GET", "/me", "", nil, nil, session); resp.StatusCode != 401 {
		t.Fatalf("старый токен работает после выхода: %d", resp.StatusCode)
	}
}

func TestPrivacyDocument(t *testing.T) {
	c := newClient(t)
	code, out := c.do("GET", "/documents/privacy", "", nil)
	if code != 200 || out["type"] != "privacy" || out["version"] == "" || len(out["sections"].([]any)) == 0 {
		t.Fatalf("privacy %d %v", code, out)
	}
}

func TestPublicEndpoints(t *testing.T) {
	c := newClient(t)
	code, out := c.do("GET", "/healthz", "", nil)
	if code != 200 || out["status"] != "ok" {
		t.Fatalf("healthz %d %v", code, out)
	}
	code, out = c.do("GET", "/catalog", "", nil)
	if code != 200 || len(out["items"].([]any)) != 7 {
		t.Fatalf("catalog %d %v", code, out)
	}
	code, out = c.do("GET", "/demo-profiles", "", nil)
	if code != 200 || len(out["items"].([]any)) != 9 {
		t.Fatalf("profiles %d %v", code, out)
	}
	resp, err := http.Get(c.srv.URL + "/api/v1/openapi.yaml")
	if err != nil || resp.StatusCode != 200 {
		t.Fatal("openapi not served")
	}
	resp.Body.Close()
}

func TestErrorFormat(t *testing.T) {
	c := newClient(t)
	for _, tc := range []struct {
		method, path string
		body         any
		status       int
		code         string
	}{
		{"GET", "/me", nil, 401, "unauthorized"},
		{"GET", "/nope", nil, 404, "not_found"},
		{"POST", "/auth/login", map[string]any{"phone": "+79990000001", "password": "bad"}, 401, "invalid_credentials"},
		{"POST", "/auth/login", map[string]any{"unknown": 1}, 400, "bad_request"},
		{"POST", "/auth/login", map[string]any{"phone": "+79990000001", "password": seed.DemoPassword}, 422, "consent_required"},
	} {
		code, out := c.do(tc.method, tc.path, "", tc.body)
		if code != tc.status || out["code"] != tc.code {
			t.Errorf("%s %s: %d %v", tc.method, tc.path, code, out)
		}
		for _, k := range []string{"code", "message", "field_errors", "request_id", "retryable"} {
			if _, ok := out[k]; !ok {
				t.Errorf("%s %s: missing %q", tc.method, tc.path, k)
			}
		}
	}
}

func TestClientJourneyOverHTTP(t *testing.T) {
	c := newClient(t)
	tok := c.login("+79990000001")
	if code, out := c.do("GET", "/me", tok, nil); code != 200 || out["role"] != "ENTREPRENEUR" {
		t.Fatalf("me %d %v", code, out)
	}
	code, out := c.do("GET", "/offers", tok, nil)
	if code != 200 || out["items"].([]any)[0].(map[string]any)["personal_limit"] != "500000000" {
		t.Fatalf("offers %d %v", code, out)
	}
	code, app := c.do("POST", "/applications", tok, map[string]any{"product_id": "credit_unsecured",
		"values": map[string]any{"need_purpose": "WORKING_CAPITAL", "requested_amount": "120000000", "requested_term_months": 24, "not_urgent": true}})
	if code != 201 {
		t.Fatalf("create %d %v", code, app)
	}
	id := app["id"].(string)
	if app["annuity"].(map[string]any)["monthly_payment"] != "6107496" {
		t.Fatalf("annuity = %v", app["annuity"])
	}

	code, out = c.do("PATCH", "/applications/"+id, tok, map[string]any{"expected_version": 1, "values": map[string]any{"requested_amount": 1200000}})
	if code != 400 {
		t.Fatalf("number money: %d %v", code, out)
	}

	code, out = c.do("POST", "/applications/"+id+"/submit", tok, map[string]any{"expected_version": 99})
	if code != 409 || out["code"] != "version_conflict" {
		t.Fatalf("stale: %d %v", code, out)
	}
	code, app = c.do("POST", "/applications/"+id+"/submit", tok, map[string]any{"expected_version": 1, "operation_key": "op-1"})
	if code != 202 || app["status"] != "SUBMITTED" {
		t.Fatalf("submit %d %v", code, app)
	}

	if code, again := c.do("POST", "/applications/"+id+"/submit", tok, map[string]any{"expected_version": 1, "operation_key": "op-1"}); code != 202 || again["status"] != "SUBMITTED" {
		t.Fatalf("replay %d %v", code, again)
	}
	c.drain()
	code, app = c.do("GET", "/applications/"+id, tok, nil)
	if code != 200 || app["status"] != "APPROVED" || app["internal"] != nil {
		t.Fatalf("after processing %d %v", code, app["status"])
	}
	code, out = c.do("GET", "/applications", tok, nil)
	items := out["items"].([]any)
	if code != 200 || len(items) != 1 || items[0].(map[string]any)["primary_action"] != "view_terms" {
		t.Fatalf("list %d %v", code, out)
	}
	if code, out = c.do("GET", "/applications/"+id+"/events", tok, nil); code != 200 || len(out["items"].([]any)) < 3 {
		t.Fatalf("events %d %v", code, out)
	}

	if code, out = c.do("GET", "/manager/applications", tok, nil); code != 403 {
		t.Fatalf("manager queue for client: %d %v", code, out)
	}

	mt := c.login("+79990000101")
	if code, out = c.do("GET", "/manager/metrics", mt, nil); code != 200 || out["automatic_decision_share"].(float64) != 100 {
		t.Fatalf("metrics %d %v", code, out)
	}

	if code, _ = c.do("GET", "/applications/"+id, c.login("+79990000002"), nil); code != 404 {
		t.Fatalf("foreign access: %d", code)
	}

	if code, out = c.do("POST", "/applications/"+id+"/offer/accept", tok, nil); code != 403 {
		t.Fatalf("representative must not accept: %d %v", code, out)
	}
	if code, out = c.do("POST", "/applications/"+id+"/offer/handoff", tok, nil); code != 200 {
		t.Fatalf("handoff %d %v", code, out)
	}
	if h := out["disbursement"].(map[string]any)["hand_off"].(map[string]any); h["signer"].(map[string]any)["full_name"] != "Иван Петров" {
		t.Fatalf("hand_off %v", h)
	}
	signer := c.login("+79990000006")
	if code, out = c.do("POST", "/applications/"+id+"/offer/sign", signer, nil); code != 202 {
		t.Fatalf("sign %d %v", code, out)
	}
	c.drain()
	if _, app = c.do("GET", "/applications/"+id, tok, nil); app["disbursement"].(map[string]any)["status"] != "DISBURSED" {
		t.Fatalf("disbursement %v", app["disbursement"])
	}
}

func TestAssistantStub(t *testing.T) {
	c := newClient(t)
	c.svc.Assistant = assistant.Stub{}
	tok := c.login("+79990000001")
	code, out := c.do("POST", "/assistant/messages", tok, map[string]any{"message": "Объясни условия"})
	if code != http.StatusOK || out["source"] != "demo_stub" || out["fallback"] != true {
		t.Fatalf("assistant %d %v", code, out)
	}
}

func TestAssistantProxyKeepsAuthenticatedIdentityAndSession(t *testing.T) {
	c := newClient(t)
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var in map[string]string
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			t.Error(err)
		}
		if in["user_id"] != seed.UserMayak || in["session_id"] != "dialog-1" || in["message"] != "Вопрос" {
			t.Errorf("assistant input = %v", in)
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"reply":"Уточните сумму","session_id":"dialog-1","source":"mock"}`))
	}))
	defer upstream.Close()
	adapter, err := assistant.NewHTTP(upstream.URL, time.Second)
	if err != nil {
		t.Fatal(err)
	}
	c.svc.Assistant = adapter
	tok := c.login("+79990000001")
	code, out := c.do("POST", "/assistant/messages", tok, map[string]any{"message": "Вопрос", "session_id": "dialog-1"})
	if code != http.StatusOK || out["reply"] != "Уточните сумму" || out["source"] != "mock" || out["session_id"] != "dialog-1" || out["fallback"] != false {
		t.Fatalf("assistant response = %d %v", code, out)
	}
}

func TestAssistantRejectsManagerRole(t *testing.T) {
	c := newClient(t)
	c.svc.Assistant = assistant.Stub{}
	tok := c.login("+79990000101")
	code, _ := c.do("POST", "/assistant/messages", tok, map[string]any{"message": "Вопрос"})
	if code != http.StatusForbidden {
		t.Fatalf("manager assistant = %d, want 403", code)
	}
}
