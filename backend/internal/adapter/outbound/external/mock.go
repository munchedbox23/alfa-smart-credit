package external

import (
	"context"
	"fmt"
	"hash/fnv"
	"strings"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type Mock struct{ Clock port.Clock }

var okvedByKeyword = []struct{ keyword, code, title string }{
	{"хлеб", "10.71", "Производство хлебобулочных изделий"},
	{"общественного питания", "56.10", "Деятельность ресторанов и услуги по доставке продуктов питания"},
	{"оптовая", "46.90", "Торговля оптовая неспециализированная"},
	{"строительство", "41.20", "Строительство жилых и нежилых зданий"},
	{"сезонная", "47.99", "Торговля розничная прочая вне магазинов"},
	{"автомобилей", "45.20", "Техническое обслуживание и ремонт автотранспортных средств"},
	{"программного", "62.01", "Разработка компьютерного программного обеспечения"},
	{"сельскохозяйственное", "01.11", "Выращивание зерновых и зернобобовых культур"},
	{"грузовые", "49.41", "Перевозка грузов специализированными автотранспортными средствами"},
	{"пошив", "14.13", "Производство верхней одежды"},
	{"мебели", "31.09", "Производство прочей мебели"},
	{"лекарственными", "47.73", "Торговля розничная лекарственными средствами в аптеках"},
	{"продуктами", "46.39", "Торговля оптовая пищевыми продуктами"},
	{"рыб", "03.11", "Рыболовство морское"},
	{"медицинские", "86.21", "Общая врачебная практика"},
}

var bureauNotes = map[string]struct {
	status  domain.ExternalStatus
	summary string
	fact    domain.ExternalFact
}{
	"7701000005": {domain.ExternalWarn, "Одна просрочка до 15 дней 9 месяцев назад, сейчас обязательства исполняются",
		domain.ExternalFact{Label: "Просрочки за 24 месяца", Value: "1, до 15 дней"}},
}

func registryNumber(inn string, length int, prefix byte) string {
	h := fnv.New64a()
	_, _ = h.Write([]byte(inn))
	digits := fmt.Sprintf("%020d", h.Sum64()%1_000_000_000_000_000_0)

	return string(prefix) + digits[len(digits)-(length-1):]
}

func ddmmyyyy(iso string) string {
	if len(iso) != len("2006-01-02") {
		return iso
	}

	return iso[8:10] + "." + iso[5:7] + "." + iso[:4]
}

func (m Mock) Check(_ context.Context, snap domain.Snapshot) ([]domain.ExternalCheck, error) {
	c, now := snap.Company, m.Clock.Now()
	isIE := strings.EqualFold(strings.TrimSpace(c.LegalForm), "ИП")
	registry := "ЕГРЮЛ"
	idTitle, idLength := "ОГРН", 13
	if isIE {
		registry, idTitle, idLength = "ЕГРИП", "ОГРНИП", 15
	}
	okved := "Сведения не найдены"
	for _, k := range okvedByKeyword {
		if strings.Contains(strings.ToLower(c.Activity), k.keyword) {
			okved = k.code + " " + k.title

			break
		}
	}

	reg := domain.ExternalCheck{Source: domain.SourceRegistry, Title: registry + " (демо)", Simulated: true, CheckedAt: now,
		Status: domain.ExternalOK, Summary: "Компания действует, сведения о регистрации найдены",
		Facts: []domain.ExternalFact{
			{Label: "Наименование", Value: c.Name},
			{Label: "ИНН", Value: c.INN},
			{Label: idTitle + " (условный)", Value: registryNumber(c.INN, idLength, '1')},
			{Label: "Дата регистрации", Value: ddmmyyyy(c.RegistrationDate)},
			{Label: "Основной вид деятельности", Value: okved},
			{Label: "Регион", Value: c.Region},
		}}
	fns := domain.ExternalCheck{Source: domain.SourceFNS, Title: "ФНС «Прозрачный бизнес» (демо)", Simulated: true, CheckedAt: now,
		Status: domain.ExternalOK, Summary: "Признаков риска в открытых сведениях не найдено",
		Facts: []domain.ExternalFact{
			{Label: "Недостоверность сведений об адресе", Value: "нет"},
			{Label: "Задолженность по налогам", Value: "нет"},
			{Label: "Приостановление операций по счетам", Value: "нет"},
		}}
	if !c.BusinessActive {
		reg.Status, reg.Summary = domain.ExternalAlert, "Деятельность не ведётся"
		reg.Facts = append(reg.Facts, domain.ExternalFact{Label: "Статус", Value: "не ведёт деятельность"})
		fns.Status, fns.Summary = domain.ExternalAlert, "Нет движения по счетам и налоговой отчётности"
		fns.Facts = append(fns.Facts, domain.ExternalFact{Label: "Налоговая отчётность", Value: "не сдавалась последние 12 месяцев"})
	}

	bki := domain.ExternalCheck{Source: domain.SourceBureau, Title: "БКИ (демо)", Simulated: true, CheckedAt: now,
		Status: domain.ExternalOK, Summary: "Кредитная история положительная",
		Facts: []domain.ExternalFact{{Label: "Просрочки за 24 месяца", Value: "нет"}}}
	if debt := c.Financials.KnownMonthlyDebtPayment; debt != nil && *debt > 0 {
		bki.Facts = append(bki.Facts, domain.ExternalFact{Label: "Платежи по действующим обязательствам в месяц", Value: money.Kopecks(*debt).Rubles0()})
	}
	if note, ok := bureauNotes[c.INN]; ok {
		bki.Status, bki.Summary, bki.Facts[0] = note.status, note.summary, note.fact
	}
	if c.CurrentOverdue {
		bki.Status, bki.Summary = domain.ExternalAlert, "Есть непогашенная просрочка"
		bki.Facts[0] = domain.ExternalFact{Label: "Текущая просрочка", Value: "есть"}
	}

	return []domain.ExternalCheck{reg, fns, bki}, nil
}
