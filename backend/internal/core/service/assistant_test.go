package service_test

import (
	"context"
	"encoding/json"
	"testing"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

type fakeAssistant struct{ session string }

func (f fakeAssistant) Reply(_ context.Context, _ string, message string, _ string) (port.AssistantReply, error) {
	return port.AssistantReply{Reply: "Ответ на: " + message, SessionID: f.session, Source: "mock"}, nil
}

func TestAssistantHistoryIsPersistedPerUser(t *testing.T) {
	e := newEnv(t)
	e.svc.Assistant = fakeAssistant{session: "dialog-1"}
	anna, ivan := e.client(seed.UserMayak), e.client(seed.UserMayakSigner)

	if _, err := e.svc.AssistantReply(e.ctx, anna, "  Какой кредит выбрать?  ", "", ""); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.AssistantReply(e.ctx, anna, "А на какой срок?", "", "dialog-1"); err != nil {
		t.Fatal(err)
	}
	h, err := e.svc.AssistantHistory(e.ctx, anna)
	if err != nil || len(h.Items) != 4 || h.SessionID != "dialog-1" {
		t.Fatalf("history = %+v %v", h, err)
	}
	if h.Items[0].Role != "user" || h.Items[0].Text != "Какой кредит выбрать?" || h.Items[1].Role != "assistant" || h.Items[3].Text != "Ответ на: А на какой срок?" {
		t.Fatalf("порядок и текст: %+v", h.Items)
	}
	if other, _ := e.svc.AssistantHistory(e.ctx, ivan); len(other.Items) != 0 {
		t.Fatalf("история другого пользователя не должна быть видна: %+v", other)
	}
	if _, err := e.svc.AssistantHistory(e.ctx, e.client(seed.UserManager1)); err == nil {
		t.Fatal("у сотрудника банка нет истории ассистента")
	}
	if err := e.svc.ClearAssistantHistory(e.ctx, anna); err != nil {
		t.Fatal(err)
	}
	if h, _ = e.svc.AssistantHistory(e.ctx, anna); len(h.Items) != 0 || h.SessionID != "" {
		t.Fatalf("после очистки пусто: %+v", h)
	}
}

func TestAssistantFailureIsNotStored(t *testing.T) {
	e := newEnv(t)
	if _, err := e.svc.AssistantReply(e.ctx, e.client(seed.UserMayak), "   ", "", ""); err == nil {
		t.Fatal("пустое сообщение недопустимо")
	}
	if h, _ := e.svc.AssistantHistory(e.ctx, e.client(seed.UserMayak)); len(h.Items) != 0 {
		t.Fatalf("history = %+v", h)
	}
}

type evidentAssistant struct{ evidence *port.AssistantEvidence }

func (f evidentAssistant) Reply(_ context.Context, _ string, _ string, _ string) (port.AssistantReply, error) {
	return port.AssistantReply{Reply: "Есть вариант", SessionID: "d", Source: "mock", Evidence: f.evidence}, nil
}

func TestAssistantActionsAreCheckedAgainstTheCatalogAndKeptInHistory(t *testing.T) {
	e := newEnv(t)
	anna := e.client(seed.UserMayak)
	act := func(product string, amount int64, term int) port.EvidenceAction {
		return port.EvidenceAction{Code: port.ActionPrepareApplication, Label: "чужой текст", ProductID: product, Amount: *rub(amount), TermMonths: term}
	}
	e.svc.Assistant = evidentAssistant{evidence: &port.AssistantEvidence{
		Versions: map[string]string{"catalog": "v1"},
		Facts:    []port.EvidenceFact{{ID: "fin.receipts", Label: "Поступления", Value: "3 000 000 ₽", Provenance: port.ProvenanceBankData}},
		Actions: []port.EvidenceAction{
			act(seed.ProdCreditUnsecured, 1_200_000, 24),
			act(seed.ProdCreditUnsecured, 9_000_000, 24),
			act(seed.ProdCreditUnsecured, 1_200_000, 7),
			act("unknown_product", 1_200_000, 24),
		},
	}}
	reply, err := e.svc.AssistantReply(e.ctx, anna, "Что выбрать?", "", "")
	if err != nil {
		t.Fatal(err)
	}
	if got := reply.Evidence.Actions; len(got) != 1 || got[0].ProductID != seed.ProdCreditUnsecured || got[0].Label != "Подготовить заявку: Бизнес-кредит без залога" {
		t.Fatalf("допустимо только действие по каталогу: %+v", got)
	}
	h, _ := e.svc.AssistantHistory(e.ctx, anna)
	last := h.Items[len(h.Items)-1]
	var saved port.AssistantEvidence
	if err := json.Unmarshal(last.Evidence, &saved); err != nil || len(saved.Facts) != 1 || len(saved.Actions) != 1 || saved.Versions["catalog"] != "v1" {
		t.Fatalf("доказательства должны сохраняться вместе с ответом: %s %v", last.Evidence, err)
	}
	if h.Items[0].Evidence != nil {
		t.Fatalf("у сообщения клиента доказательств нет: %s", h.Items[0].Evidence)
	}
}
