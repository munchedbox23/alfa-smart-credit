package seed

import "github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"

func DemoScenarios() []domain.DemoScenario {
	return []domain.DemoScenario{
		{ID: "quick-approval", Title: "Быстрое одобрение", Minutes: 2,
			Outcome: "Автоодобрение за секунды, затем подпись и выдача.",
			Steps: []domain.DemoStep{
				{UserID: UserMayakSigner, Action: "Кредит без залога, 1 200 000 ₽ на 24 мес., цель «Оборотный капитал»."},
				{UserID: UserMayakSigner, Action: "Примите условия и подпишите договор."},
			}},
		{ID: "counter-offer", Title: "Другие условия", Minutes: 4,
			Outcome: "Банк предлагает другие условия, клиент видит, что изменилось.",
			Steps: []domain.DemoStep{
				{UserID: UserSezon, Action: "Кредит без залога, 3 000 000 ₽ на 24 мес., цель «Другое» с пояснением."},
				{UserID: UserManager1, Action: "Возьмите заявку в работу и предложите условия из рекомендации."},
				{UserID: UserSezon, Action: "Сравните условия, примите и подпишите."},
			}},
		{ID: "information-request", Title: "Запрос сведений", Minutes: 4,
			Outcome: "Банк запрашивает расходы, клиент отвечает на задачу.",
			Steps: []domain.DemoStep{
				{UserID: UserAnna, Action: "Кредит без залога, 2 000 000 ₽ на 24 мес., цель «Оборудование»."},
				{UserID: UserManager1, Action: "Возьмите заявку в работу и запросите расходы."},
				{UserID: UserAnna, Action: "Откройте «Нужно от вас» и ответьте."},
			}},
		{ID: "roles", Title: "Права сотрудников", Minutes: 3,
			Outcome: "Бухгалтер готовит, заместитель подаёт, директор подписывает.",
			Steps: []domain.DemoStep{
				{UserID: UserMayakAccountant, Action: "Подготовьте заявку на 900 000 ₽: подать её нельзя."},
				{UserID: UserMayak, Action: "Подайте заявку и передайте подписанту."},
				{UserID: UserMayakSigner, Action: "Примите условия и подпишите."},
			}},
		{ID: "manual-review", Title: "Ручное решение", Minutes: 4,
			Outcome: "Крупная заявка с залогом: рекомендация системы и решение специалиста.",
			Steps: []domain.DemoStep{
				{UserID: UserVertikal, Action: "Кредитная линия с залогом, 10 000 000 ₽ на 24 мес., залог 25 000 000 ₽."},
				{UserID: UserManager1, Action: "Изучите рекомендацию и одобрите."},
				{UserID: UserVertikalSigner, Action: "Примите условия и подпишите."},
			}},
		{ID: "ml-outage", Title: "Сбой оценки", Minutes: 4,
			Outcome: "Клиент видит техническую ошибку, а не отказ; менеджер повторяет этап.",
			Steps: []domain.DemoStep{
				{Action: "В терминале: docker compose stop ml"},
				{UserID: UserMayakSigner, Action: "Отправьте заявку на 1 000 000 ₽ на 12 мес."},
				{UserID: UserManager1, Action: "Запустите ml (docker compose start ml), через 15 с нажмите «Повторить этап»."},
			}},
		{ID: "rejection", Title: "Отказ с объяснением", Minutes: 1,
			Outcome: "Бизнес не ведёт деятельность: автоотказ с понятной причиной.",
			Steps: []domain.DemoStep{
				{UserID: UserVektor, Action: "Любая заявка, например 600 000 ₽ на 12 мес."},
			}},
	}
}
