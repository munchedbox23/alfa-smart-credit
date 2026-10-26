package service

import (
	"fmt"
	"strings"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/decision"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

const assistantMessageLimit = 2000

var statusTitles = map[domain.Status]string{
	domain.StatusDraft: "черновик", domain.StatusSubmitted: "отправлена", domain.StatusAutoReview: "автоматическая проверка",
	domain.StatusManualReview: "рассматривает специалист", domain.StatusWaitingForClient: "банк ждёт ответа клиента",
	domain.StatusApproved: "одобрена", domain.StatusRejected: "отклонена",
}

// assistantContext описывает заявку проверенными данными системы, а не словами клиента.
func assistantContext(v ApplicationView) string {
	parts := []string{fmt.Sprintf("Заявка №%d, продукт «%s», статус: %s.", v.Number, v.Product.Name, statusTitles[v.Status])}
	if v.Form.RequestedAmount != nil && v.Form.RequestedTermMonths != nil {
		parts = append(parts, fmt.Sprintf("Запрошено %s на %d мес.", decision.Rub(*v.Form.RequestedAmount), *v.Form.RequestedTermMonths))
	}
	if t := offerTerms(v); t != nil {
		line := fmt.Sprintf("Предложение банка: %s на %d мес., ставка %v%% годовых", decision.Rub(t.Amount), t.TermMonths, t.AnnualRate)
		if t.MonthlyPayment != nil {
			line += ", платёж " + decision.Rub(*t.MonthlyPayment) + " в месяц"
		}
		parts = append(parts, line+".")
	}
	if v.Decision != nil && strings.TrimSpace(v.Decision.ClientExplanation) != "" {
		parts = append(parts, "Пояснение банка: "+strings.TrimSpace(v.Decision.ClientExplanation))
	}

	return strings.Join(parts, " ")
}

func offerTerms(v ApplicationView) *domain.ApprovedTerms {
	if v.Disbursement != nil {
		return &v.Disbursement.Terms
	}
	if v.Decision != nil {
		return v.Decision.ApprovedTerms
	}

	return nil
}

// withContext добавляет описание заявки перед вопросом клиента, не выходя за предел длины сообщения ассистента.
func withContext(appContext, message string) string {
	if appContext == "" {
		return message
	}
	const glue = "\nВопрос клиента: "
	room := assistantMessageLimit - len([]rune(message)) - len([]rune(glue)) - len([]rune("Контекст заявки (данные банка): "))
	if room < 40 {
		return message
	}
	if r := []rune(appContext); len(r) > room {
		appContext = string(r[:room])
	}

	return "Контекст заявки (данные банка): " + appContext + glue + message
}
