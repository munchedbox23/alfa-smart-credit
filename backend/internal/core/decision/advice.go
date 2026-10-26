package decision

import (
	"fmt"
	"math"
	"slices"
	"strings"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type AdviceKind string

const (
	AdviceStop   AdviceKind = "STOP"
	AdviceRisk   AdviceKind = "RISK"
	AdviceCheck  AdviceKind = "CHECK"
	AdviceAsk    AdviceKind = "ASK"
	AdviceOption AdviceKind = "OPTION"
	AdviceInfo   AdviceKind = "INFO"
)

type Action string

const (
	ActionApprove     Action = "APPROVE"
	ActionCounter     Action = "COUNTER_OFFER"
	ActionReject      Action = "REJECT"
	ActionRequestInfo Action = "REQUEST_INFO"
)

type AdviceItem struct {
	Code    string                `json:"code"`
	Kind    AdviceKind            `json:"kind"`
	Title   string                `json:"title"`
	Text    string                `json:"text"`
	Because []string              `json:"because"`
	Fields  []string              `json:"fields,omitempty"`
	Terms   *domain.ApprovedTerms `json:"terms,omitempty"`
}

type Recommendation struct {
	Action Action                `json:"action"`
	Terms  *domain.ApprovedTerms `json:"terms,omitempty"`
	Fields []string              `json:"fields,omitempty"`
	Notes  []string              `json:"notes"`
}

type Advice struct {
	Engine         string         `json:"engine"`
	PolicyVersion  string         `json:"policy_version"`
	RulesFired     int            `json:"rules_fired"`
	RulesTotal     int            `json:"rules_total"`
	Verdict        string         `json:"verdict"`
	Items          []AdviceItem   `json:"items"`
	Recommendation Recommendation `json:"recommendation"`
}

type Discrepancy struct {
	Field             string   `json:"field"`
	Label             string   `json:"label"`
	Declared          string   `json:"declared"`
	Bank              string   `json:"bank"`
	DifferencePercent *float64 `json:"difference_percent,omitempty"`
}

type AdviceInput struct {
	Snapshot      domain.Snapshot
	Policy        domain.Policy
	Checks        []domain.Check
	Assessment    *domain.Assessment
	External      []domain.ExternalCheck
	PersonalLimit money.Kopecks
	OpenRequest   bool
}

const (
	mlLowScore        = 0.5
	mlHighScore       = 0.7
	adviceEngine      = "Правила кредитной политики"
	rulesTotal        = 14
	discrepancyLimit  = 25.0
	thinMarginFactor  = 1.15
	counterAmountStep = money.Kopecks(1_000_000)
)

var fieldTitles = map[string]string{
	"confirmed_monthly_receipts":    "подтверждённые поступления за месяц",
	"monthly_operating_expenses":    "ежемесячные операционные расходы",
	"known_monthly_debt_payment":    "ежемесячные платежи по кредитам",
	"other_banks_monthly_inflow":    "поступления в других банках",
	"cash_sales_monthly":            "продажи наличными",
	"other_lenders_monthly_payment": "платежи другим кредиторам",
	"collateral_available":          "наличие залога",
	"collateral_type":               "тип залога",
	"estimated_collateral_value":    "оценочная стоимость залога",
}

func fieldTitlesOf(codes []string) []string {
	out := make([]string, 0, len(codes))
	for _, c := range codes {
		out = append(out, FieldTitle(c))
	}
	return out
}

func FieldTitle(code string) string {
	if t, ok := fieldTitles[code]; ok {
		return t
	}
	return code
}

func Rub(k money.Kopecks) string {
	v := int64(math.Round(float64(k) / 100))
	neg := v < 0
	if neg {
		v = -v
	}
	s := fmt.Sprintf("%d", v)
	var b strings.Builder
	for i, c := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			b.WriteString(" ")
		}
		b.WriteRune(c)
	}
	out := b.String() + " ₽"
	if neg {
		out = "−" + out
	}
	return out
}

func pctDiff(declared, bank money.Kopecks) (float64, bool) {
	if bank <= 0 {
		return 0, false
	}
	return math.Abs(float64(declared-bank)) / float64(bank) * 100, true
}

func Discrepancies(snap domain.Snapshot) []Discrepancy {
	f, base := snap.Form, snap.Company.Financials
	type pair struct {
		field, label string
		declared     *money.Kopecks
		bank         *money.Kopecks
	}
	out := []Discrepancy{}
	for _, p := range []pair{
		{"confirmed_monthly_receipts", "Поступления в месяц", f.ConfirmedMonthlyReceipts, base.ConfirmedMonthlyReceipts},
		{"monthly_operating_expenses", "Операционные расходы в месяц", f.MonthlyOperatingExpenses, base.MonthlyOperatingExpenses},
		{"known_monthly_debt_payment", "Платежи по кредитам в месяц", f.KnownMonthlyDebtPayment, base.KnownMonthlyDebtPayment},
	} {
		if p.declared == nil || p.bank == nil || *p.declared == *p.bank {
			continue
		}
		d := Discrepancy{Field: p.field, Label: p.label, Declared: Rub(*p.declared), Bank: Rub(*p.bank)}
		if pct, ok := pctDiff(*p.declared, *p.bank); ok {
			pct = math.Round(pct*10) / 10
			d.DifferencePercent = &pct
		}
		out = append(out, d)
	}
	return out
}

func requestedTerms(f domain.Form) (money.Kopecks, int) {
	var amount money.Kopecks
	var term int
	if f.RequestedAmount != nil {
		amount = *f.RequestedAmount
	}
	if f.RequestedTermMonths != nil {
		term = *f.RequestedTermMonths
	}
	return amount, term
}

func coverage(fin domain.Financials, payment money.Kopecks) (float64, bool) {
	if fin.ConfirmedMonthlyReceipts == nil || fin.MonthlyOperatingExpenses == nil || fin.KnownMonthlyDebtPayment == nil {
		return 0, false
	}
	den := float64(*fin.KnownMonthlyDebtPayment + payment)
	if den <= 0 {
		return 0, false
	}
	return float64(*fin.ConfirmedMonthlyReceipts-*fin.MonthlyOperatingExpenses) / den, true
}

func terms(p domain.Product, amount money.Kopecks, term int) *domain.ApprovedTerms {
	t := &domain.ApprovedTerms{Amount: amount, TermMonths: term, AnnualRate: p.AnnualRate}
	if p.HasAnnuity() {
		if ann, err := money.CalcAnnuity(amount, term, p.AnnualRate); err == nil {
			t.MonthlyPayment = &ann.Monthly
		}
	}
	return t
}

func passes(in AdviceInput, p domain.Product, amount money.Kopecks, term int) bool {
	ann, err := money.CalcAnnuity(amount, term, p.AnnualRate)
	if err != nil {
		return false
	}
	ratio, ok := coverage(in.Snapshot.Financials, ann.Monthly)
	return ok && ratio >= in.Policy.MinCoverageRatio-coverageEpsilon
}

func maxAmount(in AdviceInput, p domain.Product, requested money.Kopecks, term int) (money.Kopecks, bool) {
	fin := in.Snapshot.Financials
	if fin.ConfirmedMonthlyReceipts == nil || fin.MonthlyOperatingExpenses == nil || fin.KnownMonthlyDebtPayment == nil || in.Policy.MinCoverageRatio <= 0 {
		return 0, false
	}
	net := float64(*fin.ConfirmedMonthlyReceipts - *fin.MonthlyOperatingExpenses)
	room := net/in.Policy.MinCoverageRatio - float64(*fin.KnownMonthlyDebtPayment)
	if room <= 0 {
		return 0, false
	}
	r := p.AnnualRate / 1200
	var amount float64
	if r == 0 {
		amount = room * float64(term)
	} else {
		amount = room * (1 - math.Pow(1+r, -float64(term))) / r
	}
	limit := requested
	if in.PersonalLimit > 0 && in.PersonalLimit < limit {
		limit = in.PersonalLimit
	}
	if p.MaxAmount < limit {
		limit = p.MaxAmount
	}
	a := money.Kopecks(math.Floor(amount/float64(counterAmountStep))) * counterAmountStep
	if a > limit {
		a = limit
	}
	for a >= p.MinAmount && !passes(in, p, a, term) {
		a -= counterAmountStep
	}
	if a < p.MinAmount {
		return 0, false
	}
	return a, true
}

func Advise(in AdviceInput) Advice {
	snap, p, pol := in.Snapshot, in.Snapshot.Product, in.Policy
	f := snap.Form
	amount, term := requestedTerms(f)
	adv := Advice{Engine: adviceEngine, PolicyVersion: pol.Version, RulesTotal: rulesTotal, Items: []AdviceItem{}}
	rec := Recommendation{Notes: []string{}}

	fired := map[string]bool{}
	add := func(rule string, it AdviceItem) {
		fired[rule] = true
		if it.Because == nil {
			it.Because = []string{}
		}
		adv.Items = append(adv.Items, it)
	}
	check := func(code string) (domain.Check, bool) {
		for _, c := range in.Checks {
			if c.SnapshotID == snap.ID && c.Code == code {
				return c, true
			}
		}
		return domain.Check{}, false
	}

	var stops []string
	if c, ok := check(CheckBusinessActive); ok && c.Result == domain.CheckFail {
		stops = append(stops, "бизнес не ведёт деятельность")
		add("business_active", AdviceItem{Code: "BUSINESS_INACTIVE", Kind: AdviceStop, Title: "Бизнес не ведёт деятельность",
			Text: "По данным банка компания не действует, поэтому одобрить заявку нельзя.",
			Because: externalBecause(in.External, []string{"Проверка «бизнес действующий» не пройдена", "Политика " + pol.Version + " не допускает кредитование недействующего бизнеса"},
				domain.SourceRegistry, domain.SourceFNS)})
	}
	if c, ok := check(CheckNoOverdue); ok && c.Result == domain.CheckFail {
		stops = append(stops, "есть текущая просрочка")
		add("overdue", AdviceItem{Code: "CURRENT_OVERDUE", Kind: AdviceStop, Title: "Есть текущая просрочка",
			Text: "По данным банка у компании есть непогашенная просрочка.",
			Because: externalBecause(in.External, []string{"Проверка «нет текущей просрочки» не пройдена", "Политика " + pol.Version + " не допускает новый кредит при просрочке"},
				domain.SourceBureau)})
	}

	var askFields []string
	if c, ok := check(CheckFinancialData); ok && c.Result != domain.CheckPass {
		if snap.Financials.ConfirmedMonthlyReceipts == nil {
			askFields = append(askFields, "confirmed_monthly_receipts")
		}
		if snap.Financials.MonthlyOperatingExpenses == nil {
			askFields = append(askFields, "monthly_operating_expenses")
		}
		if snap.Financials.KnownMonthlyDebtPayment == nil {
			askFields = append(askFields, "known_monthly_debt_payment")
		}
		titles := make([]string, 0, len(askFields))
		for _, k := range askFields {
			titles = append(titles, FieldTitle(k))
		}
		text := "Для расчёта покрытия не хватает сведений по всему бизнесу."
		because := []string{"Проверка полноты финансовых сведений не пройдена"}
		if len(titles) > 0 {
			because = append(because, "Не заполнено: "+strings.Join(titles, ", "))
		} else {
			because = append(because, "Сведения получены не по всему бизнесу: покрытие счетов неполное")
		}
		add("financial_data", AdviceItem{Code: "FINANCIAL_DATA_MISSING", Kind: AdviceAsk, Title: "Запросите финансовые сведения",
			Text: text, Because: because, Fields: askFields})
	}

	if p.Secured {
		if c, ok := check(CheckCollateral); ok && c.Result == domain.CheckUnknown {
			fields := []string{"collateral_available", "collateral_type", "estimated_collateral_value"}
			askFields = append(askFields, fields...)
			add("collateral", AdviceItem{Code: "COLLATERAL_MISSING", Kind: AdviceAsk, Title: "Запросите сведения о залоге",
				Text:    "Для продукта с залогом клиент не описал обеспечение.",
				Because: []string{"Продукт «" + p.Name + "» требует залога", "В заявке нет типа и оценочной стоимости залога"}, Fields: fields})
		} else if ok {
			add("collateral", AdviceItem{Code: "COLLATERAL_DECLARED", Kind: AdviceCheck, Title: "Залог заявлен клиентом",
				Text:    "Оценки банка нет: стоимость залога указал сам клиент.",
				Because: []string{"Тип залога: " + orDash(f.CollateralType), "Оценочная стоимость со слов клиента: " + rubPtr(f.EstimatedCollateralValue)}})
		}
	}

	var ratio *float64
	if p.HasAnnuity() && amount > 0 && term > 0 {
		if ann, err := money.CalcAnnuity(amount, term, p.AnnualRate); err == nil {
			if r, ok := coverage(snap.Financials, ann.Monthly); ok {
				ratio = &r
			}
		}
	}
	coverageFailed := false
	if ratio != nil {
		net := *snap.Financials.ConfirmedMonthlyReceipts - *snap.Financials.MonthlyOperatingExpenses
		ann, _ := money.CalcAnnuity(amount, term, p.AnnualRate)
		base := []string{
			"Свободный денежный поток: " + Rub(net) + " в месяц (поступления минус расходы)",
			"Нагрузка: платёж по заявке " + Rub(ann.Monthly) + " плюс действующие платежи " + Rub(*snap.Financials.KnownMonthlyDebtPayment),
			fmt.Sprintf("Покрытие %.2f при пороге %.2f по политике %s", *ratio, pol.MinCoverageRatio, pol.Version),
		}
		switch {
		case *ratio < pol.MinCoverageRatio-coverageEpsilon:
			coverageFailed = true
			add("coverage", AdviceItem{Code: "COVERAGE_BELOW_POLICY", Kind: AdviceRisk, Title: "Платёж превышает возможности бизнеса",
				Text: fmt.Sprintf("Покрытие %.2f ниже порога %.2f.", *ratio, pol.MinCoverageRatio), Because: base})
		case *ratio < pol.MinCoverageRatio*thinMarginFactor:
			add("coverage_margin", AdviceItem{Code: "COVERAGE_THIN_MARGIN", Kind: AdviceCheck, Title: "Запас по покрытию небольшой",
				Text: fmt.Sprintf("Покрытие %.2f проходит порог %.2f с небольшим запасом.", *ratio, pol.MinCoverageRatio), Because: base})
		}
	}

	overLimit := in.PersonalLimit > 0 && amount > in.PersonalLimit
	if overLimit {
		add("limit", AdviceItem{Code: "ABOVE_PERSONAL_LIMIT", Kind: AdviceRisk, Title: "Сумма выше персонального лимита",
			Text:    "Запрошено " + Rub(amount) + ", лимит клиента по продукту " + Rub(in.PersonalLimit) + ".",
			Because: []string{"Персональный лимит назначен банком по данным о компании", "Одобрить сумму выше лимита нельзя"}})
	}

	var options []AdviceItem
	if (coverageFailed || overLimit) && !hasStop(stops) && len(askFields) == 0 && p.HasAnnuity() && term > 0 {
		for _, t := range p.AllowedTerms {
			if t <= term {
				continue
			}
			cand := amount
			if in.PersonalLimit > 0 && cand > in.PersonalLimit {
				cand = in.PersonalLimit
			}
			if passes(in, p, cand, t) {
				ct := terms(p, cand, t)
				options = append(options, AdviceItem{Code: "OPTION_LONGER_TERM", Kind: AdviceOption, Title: fmt.Sprintf("Тот же объём на %d мес.", t),
					Text: fmt.Sprintf("%s на %d мес. укладываются в политику.", Rub(cand), t), Terms: ct,
					Because: []string{"Срок " + fmt.Sprint(t) + " мес. допустим для продукта", "При таком сроке платёж ниже и покрытие не меньше порога"}})
				break
			}
		}
		if a, ok := maxAmount(in, p, amount, term); ok && a < amount {
			options = append(options, AdviceItem{Code: "OPTION_LOWER_AMOUNT", Kind: AdviceOption, Title: "Меньшая сумма на запрошенный срок",
				Text: fmt.Sprintf("%s на %d мес. укладываются в политику.", Rub(a), term), Terms: terms(p, a, term),
				Because: []string{"Максимальный платёж по покрытию " + fmt.Sprintf("%.2f", pol.MinCoverageRatio), "Сумма округлена вниз до " + Rub(counterAmountStep)}})
		}
		for _, o := range options {
			add(strings.ToLower(o.Code), o)
		}
	}

	if p.IsStandardCredit() && amount > pol.AutoMaxAmount {
		add("auto_limit", AdviceItem{Code: "ABOVE_AUTO_LIMIT", Kind: AdviceInfo, Title: "Сумма выше порога автоматического решения",
			Text:    "Заявка на ручном рассмотрении: сумма больше " + Rub(pol.AutoMaxAmount) + ".",
			Because: []string{"Порог автоматического решения задан политикой " + pol.Version}})
	}
	if p.Route != domain.RouteAutoEligible || !p.IsStandardCredit() {
		add("product_route", AdviceItem{Code: "PRODUCT_NEEDS_MANAGER", Kind: AdviceInfo, Title: "Продукт рассматривается специалистом",
			Text:    "«" + p.Name + "» не проходит автоматическое решение.",
			Because: []string{"Для этого продукта в каталоге задан ручной маршрут"}})
	}
	if p.IsStandardCredit() && f.NeedPurpose == domain.PurposeOther {
		add("purpose", AdviceItem{Code: "NONSTANDARD_PURPOSE", Kind: AdviceCheck, Title: "Нестандартная цель",
			Text:    "Клиент выбрал «Другое»: уточните, на что пойдут деньги.",
			Because: []string{"Цель: " + orDash(f.NeedText)}})
	}

	for _, d := range Discrepancies(snap) {
		if d.DifferencePercent != nil && *d.DifferencePercent >= discrepancyLimit {
			add("discrepancy_"+d.Field, AdviceItem{Code: "DECLARED_DIFFERS", Kind: AdviceCheck, Title: "Данные клиента расходятся с банком: " + strings.ToLower(d.Label),
				Text:    fmt.Sprintf("Клиент указал %s, по данным банка — %s.", d.Declared, d.Bank),
				Because: []string{fmt.Sprintf("Расхождение %.0f%% при допустимых %.0f%%", *d.DifferencePercent, discrepancyLimit), "Для расчёта использованы сведения клиента"}})
		}
	}

	if p.Family == domain.FamilyOverdraft && f.ExpectedReceiptAmount != nil && amount > *f.ExpectedReceiptAmount {
		add("overdraft_receipt", AdviceItem{Code: "RECEIPT_BELOW_LIMIT", Kind: AdviceCheck, Title: "Ожидаемое поступление меньше лимита",
			Text:    "Клиент ждёт " + Rub(*f.ExpectedReceiptAmount) + ", а просит лимит " + Rub(amount) + ".",
			Because: []string{"Овердрафт закрывает кассовый разрыв до поступления", "Сумма поступления ниже запрошенного лимита"}})
	}
	if p.Family == domain.FamilyCreditLine && f.TrancheTermMonths != nil && *f.TrancheTermMonths > pol.MaxTrancheTermMonths {
		add("tranche", AdviceItem{Code: "TRANCHE_TERM_ABOVE_POLICY", Kind: AdviceRisk, Title: "Срок транша выше допустимого",
			Text:    fmt.Sprintf("Запрошено %d мес., политика допускает %d.", *f.TrancheTermMonths, pol.MaxTrancheTermMonths),
			Because: []string{"Предел задан политикой " + pol.Version}})
	}

	var mlScore *float64
	if a := in.Assessment; a != nil && a.Outcome == "OK" {
		mlScore = a.Score
		kind, title, text := AdviceInfo, "Оценка модели получена", "Модель "+a.ModelID+" "+a.ModelVersion+" вернула оценку."
		switch {
		case a.Score == nil:
			title, text = "Модель не смогла оценить заявку", "Для оценки не хватает сведений: "+strings.Join(fieldTitlesOf(a.MissingFields), ", ")+"."
		case *a.Score < mlLowScore:
			kind, title, text = AdviceRisk, "Модель видит повышенный риск", fmt.Sprintf("Вероятность одобрения по модели — %d%%.", int(math.Round(*a.Score*100)))
		default:
			text = fmt.Sprintf("Вероятность одобрения по модели — %d%%.", int(math.Round(*a.Score*100)))
		}
		because := append([]string{}, a.Findings...)
		if a.ScoreMeaning != "" {
			because = append(because, "Смысл оценки: "+a.ScoreMeaning)
		}
		add("ml", AdviceItem{Code: "ML_ASSESSMENT", Kind: kind, Title: title, Text: text, Because: because})
	}

	if in.OpenRequest {
		add("open_request", AdviceItem{Code: "WAITING_FOR_CLIENT", Kind: AdviceInfo, Title: "Ожидается ответ клиента",
			Text: "Пока запрос сведений открыт, решение недоступно.", Because: []string{"Клиент получил запрос и должен заполнить поля"}})
	}

	switch {
	case hasStop(stops):
		rec.Action = ActionReject
		rec.Notes = append(rec.Notes, "Есть стоп-фактор: "+strings.Join(stops, "; ")+".")
		adv.Verdict = "Рекомендуем отказать: " + strings.Join(stops, "; ") + "."
	case len(askFields) > 0:
		rec.Action, rec.Fields = ActionRequestInfo, dedupe(askFields)
		rec.Notes = append(rec.Notes, "Для решения не хватает сведений.")
		adv.Verdict = "Рекомендуем запросить сведения у клиента."
	case (coverageFailed || overLimit) && len(options) > 0:
		rec.Action, rec.Terms = ActionCounter, options[0].Terms
		rec.Notes = append(rec.Notes, "Запрошенные условия не проходят политику, но есть допустимые.")
		adv.Verdict = "Рекомендуем предложить другие условия: " + options[0].Text
	case coverageFailed || overLimit:
		rec.Action = ActionReject
		rec.Notes = append(rec.Notes, "Допустимых встречных условий нет.")
		adv.Verdict = "Рекомендуем отказать: допустимых условий не нашлось."
	default:
		rec.Action = ActionApprove
		if amount > 0 && term > 0 {
			rec.Terms = terms(p, amount, term)
		}
		rec.Notes = append(rec.Notes, "Обязательные проверки не выявили причин для отказа.")
		adv.Verdict = "Рекомендуем одобрить на запрошенных условиях."
	}
	if mlScore != nil && !hasStop(stops) {
		switch {
		case rec.Action == ActionApprove && *mlScore < mlLowScore:
			add("ml_diverges", AdviceItem{Code: "ML_DIVERGES_FROM_RULES", Kind: AdviceRisk, Title: "Модель и правила расходятся",
				Text:    fmt.Sprintf("Правила допускают одобрение, а модель даёт %d%%.", int(math.Round(*mlScore*100))),
				Because: []string{"Обязательные проверки политики пройдены", "Вероятность одобрения по модели ниже " + fmt.Sprintf("%d%%", int(mlLowScore*100)), "Решение остаётся за сотрудником: оценка модели лишь подсказка"}})
			rec.Notes = append(rec.Notes, "Модель оценивает заявку ниже порога: перед одобрением перепроверьте данные.")
		case rec.Action == ActionReject && *mlScore >= mlHighScore:
			add("ml_diverges", AdviceItem{Code: "ML_DIVERGES_FROM_RULES", Kind: AdviceInfo, Title: "Модель и правила расходятся",
				Text:    fmt.Sprintf("Правила не допускают заявку, а модель даёт %d%%.", int(math.Round(*mlScore*100))),
				Because: []string{"Запрошенные условия не проходят политику", "Модель не знает порогов политики и смотрит на общий профиль"}})
		}
	}
	adv.Recommendation = rec
	adv.RulesFired = len(fired)
	return adv
}

// externalBecause добавляет к причине подтверждения из внешних источников, если они что-то нашли.
func externalBecause(checks []domain.ExternalCheck, because []string, sources ...domain.ExternalSource) []string {
	for _, c := range checks {
		if c.Status == domain.ExternalOK || c.Status == domain.ExternalUnavailable || !slices.Contains(sources, c.Source) {
			continue
		}
		because = append(because, c.Title+": "+c.Summary)
	}

	return because
}

func hasStop(stops []string) bool { return len(stops) > 0 }

func orDash(s string) string {
	if strings.TrimSpace(s) == "" {
		return "не указан"
	}
	return s
}

func rubPtr(k *money.Kopecks) string {
	if k == nil {
		return "не указана"
	}
	return Rub(*k)
}

func dedupe(in []string) []string {
	seen := map[string]bool{}
	out := make([]string, 0, len(in))
	for _, v := range in {
		if !seen[v] {
			seen[v] = true
			out = append(out, v)
		}
	}
	return out
}
