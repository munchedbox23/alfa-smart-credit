package service

import (
	"strings"
	"testing"
)

func TestWithContextKeepsQuestionAndFitsLimit(t *testing.T) {
	question := "Что значит этот платёж?"
	got := withContext("Заявка №1080, продукт «Кредитная линия».", question)
	if !strings.Contains(got, "Заявка №1080") || !strings.HasSuffix(got, question) {
		t.Fatalf("нужны контекст и исходный вопрос: %q", got)
	}

	long := strings.Repeat("я", 5000)
	got = withContext(long, question)
	if n := len([]rune(got)); n > assistantMessageLimit {
		t.Fatalf("сообщение длиннее предела: %d", n)
	}
	if !strings.HasSuffix(got, question) {
		t.Fatal("вопрос клиента должен остаться целым")
	}
}

func TestWithContextSkipsWhenNoRoom(t *testing.T) {
	question := strings.Repeat("в", assistantMessageLimit-10)
	if got := withContext("Заявка №1.", question); got != question {
		t.Fatal("при нехватке места вопрос уходит без контекста")
	}
	if got := withContext("", "вопрос"); got != "вопрос" {
		t.Fatal("без заявки сообщение не меняется")
	}
}
