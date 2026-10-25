package assistant

import (
	"context"
	"strings"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type Stub struct{}

func (Stub) Reply(_ context.Context, _ string, message string, _ string) (port.AssistantReply, error) {
	m := strings.ToLower(message)
	reply := "Ассистент пока работает в демонстрационном режиме. Спросите про условия заявки или какие сведения нужны."
	switch {
	case strings.Contains(m, "услов"):
		reply = "Одобренные условия показаны в карточке заявки: сумма, срок и ставка. Они могут отличаться от запрошенных."
	case strings.Contains(m, "сведен"), strings.Contains(m, "документ"):
		reply = "Нужные сведения зависят от продукта. Если менеджер что-то запросит, список полей появится прямо в карточке заявки."
	}
	return port.AssistantReply{Reply: reply, Source: "demo_stub", Fallback: true}, nil
}
