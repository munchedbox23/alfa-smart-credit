package assistant

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestHTTPReplyForwardsIdentityAndSession(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost || r.URL.Path != "/chat" {
			t.Errorf("request = %s %s", r.Method, r.URL.Path)
		}
		var in map[string]string
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			t.Fatal(err)
		}
		if in["user_id"] != "demo-user" || in["message"] != "Какой кредит?" || in["session_id"] != "session-1" {
			t.Errorf("payload = %v", in)
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"reply":"Предварительный вариант","session_id":"session-1","source":"mock"}`))
	}))
	defer upstream.Close()
	client, err := NewHTTP(upstream.URL, time.Second)
	if err != nil {
		t.Fatal(err)
	}
	result, err := client.Reply(context.Background(), "demo-user", "Какой кредит?", "session-1")
	if err != nil || result.Reply != "Предварительный вариант" || result.SessionID != "session-1" || result.Source != "mock" || result.Fallback {
		t.Fatalf("reply = %+v, %v", result, err)
	}
}

func TestHTTPReplyFallsBackWithoutTrustingBadUpstream(t *testing.T) {
	for _, tc := range []struct {
		name   string
		status int
		body   string
	}{
		{"unavailable", http.StatusServiceUnavailable, `{"detail":"model down"}`},
		{"untrusted source", http.StatusOK, `{"reply":"Кредит одобрен","session_id":"s","source":"live"}`},
		{"empty session", http.StatusOK, `{"reply":"Ок","source":"mock"}`},
	} {
		t.Run(tc.name, func(t *testing.T) {
			upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.WriteHeader(tc.status)
				_, _ = w.Write([]byte(tc.body))
			}))
			defer upstream.Close()
			client, err := NewHTTP(upstream.URL, time.Second)
			if err != nil {
				t.Fatal(err)
			}
			result, err := client.Reply(context.Background(), "demo-user", "Вопрос", "")
			if err != nil || !result.Fallback || result.Source != "fallback" || result.SessionID != "" || result.Reply != unavailableReply {
				t.Fatalf("fallback = %+v, %v", result, err)
			}
		})
	}
}

func TestHTTPReplyTimeout(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		time.Sleep(100 * time.Millisecond)
		_, _ = w.Write([]byte(`{"reply":"late","session_id":"s","source":"mock"}`))
	}))
	defer upstream.Close()
	client, err := NewHTTP(upstream.URL, 20*time.Millisecond)
	if err != nil {
		t.Fatal(err)
	}
	result, err := client.Reply(context.Background(), "demo-user", "Вопрос", "")
	if err != nil || !result.Fallback || result.Source != "fallback" {
		t.Fatalf("timeout = %+v, %v", result, err)
	}
}

func TestHTTPReplyKeepsOnlyKnownEvidence(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"reply":"Есть вариант","session_id":"s","source":"mock","evidence":{
			"versions":{"catalog":"demo-1"},
			"facts":[
				{"id":"fin.receipts","label":"Поступления","value":"3 000 000 ₽","provenance":"bank_data","source":"BANK_ACCOUNTS_SYNTHETIC"},
				{"id":"x","label":"Выдумка","value":"1","provenance":"model_guess"},
				{"id":"","label":"Без id","value":"1","provenance":"bank_data"}
			],
			"reasons":[{"code":"DEMO_OFFERS_FOUND","label":"Найдены","provenance":"bank_rules"},{"code":"X","label":"Y","provenance":"nobody"}],
			"actions":[
				{"code":"prepare_application","label":"Подготовить","product_id":"credit_unsecured","amount":"1200000.00","term_months":24},
				{"code":"approve_credit","label":"Одобрить","product_id":"credit_unsecured","amount":"1200000.00","term_months":24},
				{"code":"prepare_application","label":"Минус","product_id":"credit_unsecured","amount":"-5","term_months":24}
			]}}`))
	}))
	defer upstream.Close()
	client, err := NewHTTP(upstream.URL, time.Second)
	if err != nil {
		t.Fatal(err)
	}
	result, err := client.Reply(context.Background(), "demo-user", "Вопрос", "")
	if err != nil || result.Evidence == nil || result.Fallback {
		t.Fatalf("reply = %+v, %v", result, err)
	}
	e := result.Evidence
	if len(e.Facts) != 1 || e.Facts[0].ID != "fin.receipts" || len(e.Reasons) != 1 || e.Versions["catalog"] != "demo-1" {
		t.Fatalf("evidence = %+v", e)
	}
	if len(e.Actions) != 1 || e.Actions[0].Amount != 120000000 || e.Actions[0].TermMonths != 24 {
		t.Fatalf("actions = %+v", e.Actions)
	}
}

func TestHTTPReplyWithoutEvidenceStaysValid(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte(`{"reply":"Привет","session_id":"s","source":"mock"}`))
	}))
	defer upstream.Close()
	client, _ := NewHTTP(upstream.URL, time.Second)
	result, err := client.Reply(context.Background(), "demo-user", "Привет", "")
	if err != nil || result.Fallback || result.Evidence != nil {
		t.Fatalf("reply = %+v, %v", result, err)
	}
}
