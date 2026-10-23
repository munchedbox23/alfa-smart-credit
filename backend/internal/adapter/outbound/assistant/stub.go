package assistant

import (
	"context"
	"strings"
)

type Stub struct{}

func (Stub) Reply(_ context.Context, _ string, message string, _ string) (string, error) {
	m := strings.ToLower(message)
	switch {
	case strings.Contains(m, "услов"):
		return "Одобренные условия показаны в карточке заявки: сумма, срок и ставка. Они могут отличаться от запрошенных.", nil
	case strings.Contains(m, "сведен"), strings.Contains(m, "документ"):
		return "Нужные сведения зависят от продукта. Если менеджер что-то запросит, список полей появится прямо в карточке заявки.", nil
	}
	return "Ассистент пока работает в демонстрационном режиме. Спросите про условия заявки или какие сведения нужны.", nil
}
