package seed

import (
	"context"
	"errors"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const DemoPassword = "demo1234"

const (
	PolicyVersion = "demo-2026-10-21"

	UserMayak    = "00000000-0000-4000-8000-000000000101"
	UserVektor   = "00000000-0000-4000-8000-000000000102"
	UserAnna     = "00000000-0000-4000-8000-000000000103"
	UserVertikal = "00000000-0000-4000-8000-000000000104"
	UserSezon    = "00000000-0000-4000-8000-000000000105"

	UserMayakSigner     = "00000000-0000-4000-8000-000000000106"
	UserVertikalSigner  = "00000000-0000-4000-8000-000000000107"
	UserMayakAccountant = "00000000-0000-4000-8000-000000000108"
	UserManager1        = "00000000-0000-4000-8000-000000000201"
	UserManager2        = "00000000-0000-4000-8000-000000000202"
	UserManager3        = "00000000-0000-4000-8000-000000000203"

	CompanyMayak    = "00000000-0000-4000-8000-000000000001"
	CompanyVektor   = "00000000-0000-4000-8000-000000000002"
	CompanyAnna     = "00000000-0000-4000-8000-000000000003"
	CompanyVertikal = "00000000-0000-4000-8000-000000000004"
	CompanySezon    = "00000000-0000-4000-8000-000000000005"

	ProdCreditUnsecured = "credit_unsecured"
	ProdCreditSecured   = "credit_secured"
	ProdLineRevUnsec    = "line_revolving_unsecured"
	ProdLineRevSecured  = "line_revolving_secured"
	ProdLineNonRevSec   = "line_nonrevolving_secured"
	ProdOverdraft       = "overdraft"
	ProdCard            = "business_card"
)

func rub(v int64) money.Kopecks { return money.Kopecks(v * 100) }
func ptr[T any](v T) *T         { return &v }

func Policy() domain.Policy {
	return domain.Policy{Version: PolicyVersion, AutoMaxAmount: rub(5_000_000), MinCoverageRatio: 1.2,
		MaxTrancheTermMonths: 6, MaxReceiptDays: 30, Active: true}
}

var collateral = []string{"collateral_available", "collateral_type", "estimated_collateral_value"}

func Products() []domain.Product {
	return []domain.Product{
		{ID: ProdCreditUnsecured, Family: domain.FamilyCredit, Name: "Бизнес-кредит без залога",
			Description: "На оборудование, закупки и развитие дела.", MinAmount: rub(100_000), MaxAmount: rub(30_000_000),
			AllowedTerms: []int{6, 12, 24, 36, 60}, AnnualRate: 20, Route: domain.RouteAutoEligible, Version: 1, Active: true, SortOrder: 1},
		{ID: ProdCreditSecured, Family: domain.FamilyCredit, Name: "Бизнес-кредит с залогом", Secured: true,
			Description: "Для крупных планов с обеспечением.", MinAmount: rub(500_000), MaxAmount: rub(60_000_000),
			AllowedTerms: []int{12, 24, 36, 60, 120}, AnnualRate: 18, Route: domain.RouteManagerOnly, ExtraFields: collateral, Version: 1, Active: true, SortOrder: 2},
		{ID: ProdLineRevUnsec, Family: domain.FamilyCreditLine, Name: "Возобновляемая кредитная линия без залога", Revolving: ptr(true),
			Description: "Лимит, который восстанавливается после погашения.", MinAmount: rub(300_000), MaxAmount: rub(30_000_000),
			AllowedTerms: []int{12, 24}, AnnualRate: 24, Route: domain.RouteManagerOnly, ExtraFields: []string{"tranche_term_months"}, Version: 1, Active: true, SortOrder: 3},
		{ID: ProdLineRevSecured, Family: domain.FamilyCreditLine, Name: "Возобновляемая кредитная линия с залогом", Secured: true, Revolving: ptr(true),
			Description: "Возобновляемый лимит под обеспечение.", MinAmount: rub(500_000), MaxAmount: rub(60_000_000),
			AllowedTerms: []int{12, 24, 36}, AnnualRate: 22, Route: domain.RouteManagerOnly, ExtraFields: append(append([]string{}, collateral...), "tranche_term_months"), Version: 1, Active: true, SortOrder: 4},
		{ID: ProdLineNonRevSec, Family: domain.FamilyCreditLine, Name: "Невозобновляемая кредитная линия с залогом", Secured: true, Revolving: ptr(false),
			Description: "Лимит выбирается траншами без восстановления.", MinAmount: rub(500_000), MaxAmount: rub(60_000_000),
			AllowedTerms: []int{12, 24, 36}, AnnualRate: 22, Route: domain.RouteManagerOnly, ExtraFields: append(append([]string{}, collateral...), "tranche_term_months"), Version: 1, Active: true, SortOrder: 5},
		{ID: ProdOverdraft, Family: domain.FamilyOverdraft, Name: "Овердрафт",
			Description: "Закрывает кассовые разрывы на расчётном счёте.", MinAmount: rub(100_000), MaxAmount: rub(3_000_000),
			AllowedTerms: []int{12}, AnnualRate: 24, Route: domain.RouteManagerOnly, ExtraFields: []string{"expected_receipt_amount", "expected_receipt_date"}, Version: 1, Active: true, SortOrder: 6},
		{ID: ProdCard, Family: domain.FamilyBusinessCard, Name: "Бизнес-кредитная карта",
			Description: "Лимит на повседневные расходы бизнеса.", MinAmount: rub(50_000), MaxAmount: rub(1_000_000),
			AllowedTerms: []int{12}, AnnualRate: 24, Route: domain.RouteManagerOnly, Version: 1, Active: true, SortOrder: 7},
	}
}

func fin(receipts, expenses, debt *money.Kopecks) domain.Financials {
	return domain.Financials{ConfirmedMonthlyReceipts: receipts, MonthlyOperatingExpenses: expenses, KnownMonthlyDebtPayment: debt,
		Period: "апрель–сентябрь 2026", Source: "BANK_ACCOUNTS_SYNTHETIC", Coverage: "ALL_BUSINESS", Currency: "RUB"}
}

type grants struct{ prepare, submit, accept, sign bool }

var (
	fullAccess     = grants{prepare: true, submit: true, accept: true, sign: true}
	representative = grants{prepare: true, submit: true}
	preparer       = grants{prepare: true}
)

type member struct {
	id, phone, fullName, position string
	grants                        grants
}

type scenario struct {
	companyID string
	members   []member
	company   domain.Company
	limits    map[string]int64
}

func scenarios() []scenario {
	return []scenario{
		{CompanyMayak,
			[]member{
				{UserMayak, "+79990000001", "Анна Кузнецова", "Заместитель руководителя", representative},
				{UserMayakSigner, "+79990000006", "Иван Петров", "Руководитель", fullAccess},
				{UserMayakAccountant, "+79990000008", "Елена Бухгалтерова", "Главный бухгалтер", preparer},
			},
			domain.Company{INN: "7701000001", Name: "ООО «Пекарня Маяк»", LegalForm: "ООО", Activity: "Производство хлеба и розничная торговля", Region: "Москва", RegistrationDate: "2019-03-12", BusinessActive: true,
				Financials: fin(ptr(rub(3_000_000)), ptr(rub(2_000_000)), ptr(rub(200_000))),
				Task: domain.FinancingTask{
					Purpose: domain.PurposeWorkingCapital,
					Title:   "Оборотный запас для новой точки", ShortTitle: "Запас для новой точки",
					Summary: "Сравнили разовую закупку, кассовый разрыв и повторяющиеся закупки.",
					Recommendations: []domain.Recommendation{
						{ProductID: ProdCreditUnsecured, Badge: "Под задачу", Purpose: "Для разовой закупки", Hint: "Для разовой закупки",
							Reason: "Разовая закупка для новой точки. Регулярные поступления бизнеса.", Amount: rub(1_200_000), TermMonths: 24},
						{ProductID: ProdOverdraft, Badge: "При кассовом разрыве", Hint: "Если расходы раньше поступлений",
							Reason: "Если деньги нужны до ожидаемого поступления.", Amount: rub(600_000), TermMonths: 12},
						{ProductID: ProdLineRevUnsec, Badge: "Для повторных закупок", Hint: "Если закупки повторяются",
							Reason: "Если понадобится несколько выборок в течение договора.", Amount: rub(1_500_000), TermMonths: 24},
					}}},
			map[string]int64{ProdCreditUnsecured: 5_000_000, ProdCreditSecured: 10_000_000, ProdLineRevUnsec: 3_000_000, ProdOverdraft: 1_000_000, ProdCard: 500_000}},
		{CompanyVektor,
			[]member{{UserVektor, "+79990000002", "Виктор Векторов", "Директор", fullAccess}},
			domain.Company{INN: "7701000002", Name: "ООО «Вектор»", LegalForm: "ООО", Activity: "Оптовая торговля", Region: "Санкт-Петербург", RegistrationDate: "2016-09-01", BusinessActive: false,
				Financials: fin(ptr(rub(1_800_000)), ptr(rub(1_200_000)), ptr(rub(100_000))),
				Task: domain.FinancingTask{
					Purpose: domain.PurposeWorkingCapital,
					Title:   "Пополнение оборотных средств", ShortTitle: "Оборотные средства",
					Summary: "Сравнили кредит на оборотные средства и овердрафт.",
					Recommendations: []domain.Recommendation{
						{ProductID: ProdCreditUnsecured, Badge: "Под задачу", Purpose: "Для разовой закупки", Hint: "Для разовой закупки",
							Reason: "Разовое пополнение оборотных средств.", Amount: rub(600_000), TermMonths: 12},
						{ProductID: ProdOverdraft, Badge: "При кассовом разрыве", Hint: "Если расходы раньше поступлений",
							Reason: "Если деньги нужны до ожидаемого поступления.", Amount: rub(500_000), TermMonths: 12},
					}}},
			map[string]int64{ProdCreditUnsecured: 2_000_000, ProdOverdraft: 500_000}},
		{CompanyAnna,
			[]member{{UserAnna, "+79990000003", "Анна Смирнова", "Индивидуальный предприниматель", fullAccess}},
			domain.Company{INN: "770100000003", Name: "ИП Анна Смирнова", LegalForm: "ИП", Activity: "Услуги общественного питания", Region: "Казань", RegistrationDate: "2021-05-20", BusinessActive: true,
				Financials: fin(ptr(rub(2_300_000)), nil, ptr(rub(100_000))),
				Task: domain.FinancingTask{
					Purpose: domain.PurposeEquipment,
					Title:   "Расширение зала", ShortTitle: "Расширение зала",
					Summary: "Сравнили кредит на расширение и бизнес-карту для текущих расходов.",
					Recommendations: []domain.Recommendation{
						{ProductID: ProdCreditUnsecured, Badge: "Под задачу", Purpose: "Для разовой закупки", Hint: "Для разовой закупки",
							Reason: "Разовые вложения в расширение зала.", Amount: rub(2_000_000), TermMonths: 24},
						{ProductID: ProdCard, Badge: "Для текущих расходов", Hint: "Для текущих расходов",
							Reason: "Если нужен лимит на регулярные закупки.", Amount: rub(300_000), TermMonths: 12},
					}}},
			map[string]int64{ProdCreditUnsecured: 3_000_000, ProdCard: 300_000}},
		{CompanyVertikal,
			[]member{
				{UserVertikal, "+79990000004", "Мария Орлова", "Финансовый менеджер", representative},
				{UserVertikalSigner, "+79990000007", "Павел Громов", "Генеральный директор", fullAccess},
			},
			domain.Company{INN: "7701000004", Name: "ООО «Вертикаль»", LegalForm: "ООО", Activity: "Строительство", Region: "Екатеринбург", RegistrationDate: "2014-11-03", BusinessActive: true,
				Financials: fin(ptr(rub(5_000_000)), ptr(rub(3_400_000)), ptr(rub(300_000))),
				Task: domain.FinancingTask{
					Purpose: domain.PurposeOther,
					Title:   "Финансирование проекта частями", ShortTitle: "Проект частями",
					Summary: "Сравнили поэтапное финансирование с получением всей суммы сразу.",
					Recommendations: []domain.Recommendation{
						{ProductID: ProdLineRevSecured, Badge: "Под задачу", Hint: "Для поэтапного финансирования",
							Reason: "Для поэтапного финансирования и повторных выборок.", Amount: rub(10_000_000), TermMonths: 36},
						{ProductID: ProdCreditSecured, Badge: "Альтернатива", Hint: "Если вся сумма нужна сразу",
							Reason: "Если вся сумма нужна сразу. Потребуется оценка обеспечения.", Amount: rub(10_000_000), TermMonths: 36},
					}}},
			map[string]int64{ProdCreditUnsecured: 12_000_000, ProdCreditSecured: 30_000_000, ProdLineRevSecured: 20_000_000}},
		{CompanySezon,
			[]member{{UserSezon, "+79990000005", "Сергей Сезонов", "Директор", fullAccess}},
			domain.Company{INN: "7701000005", Name: "ООО «Сезон»", LegalForm: "ООО", Activity: "Сезонная торговля", Region: "Сочи", RegistrationDate: "2018-02-14", BusinessActive: true,
				Financials: fin(ptr(rub(1_100_000)), ptr(rub(1_000_000)), ptr(rub(0))),
				Task: domain.FinancingTask{
					Purpose: domain.PurposeSeasonal,
					Title:   "Сезонная закупка товара", ShortTitle: "Сезонная закупка",
					Summary: "Сравнили кредит на закупку перед сезоном с другими вариантами.",
					Recommendations: []domain.Recommendation{
						{ProductID: ProdCreditUnsecured, Badge: "Под задачу", Purpose: "Для разовой закупки", Hint: "Для разовой закупки",
							Reason: "Разовая закупка перед сезоном.", Amount: rub(3_000_000), TermMonths: 24},
					}}},
			map[string]int64{ProdCreditUnsecured: 3_000_000}},
	}
}

func Load(ctx context.Context, r port.Repos, hasher port.PasswordHasher) error {
	if _, err := r.Policies.Active(ctx); errors.Is(err, domain.ErrNotFound) {
		if err := r.Policies.Upsert(ctx, Policy()); err != nil {
			return err
		}
	} else if err != nil {
		return err
	}
	for _, p := range Products() {
		if _, err := r.Products.ByID(ctx, p.ID); err == nil {
			continue
		} else if !errors.Is(err, domain.ErrNotFound) {
			return err
		}
		if err := r.Products.Upsert(ctx, p); err != nil {
			return err
		}
		if err := r.Products.AppendVersion(ctx, domain.ProductVersion{Product: p, Note: "Исходная версия каталога"}); err != nil {
			return err
		}
	}
	hash, err := hasher.Hash(DemoPassword)
	if err != nil {
		return err
	}
	for _, s := range scenarios() {
		s.company.ID = s.companyID
		if err := r.Companies.Upsert(ctx, s.company); err != nil {
			return err
		}
		for _, m := range s.members {
			if err := r.Users.Upsert(ctx, domain.User{ID: m.id, Phone: m.phone, PasswordHash: hash, Role: domain.RoleEntrepreneur,
				FullName: m.fullName, Position: m.position, CompanyID: s.companyID,
				CanPrepare: m.grants.prepare, CanSubmit: m.grants.submit, CanAccept: m.grants.accept, CanSign: m.grants.sign, Demo: true}); err != nil {
				return err
			}
		}
		for pid, lim := range s.limits {
			if err := r.Offers.Upsert(ctx, domain.Offer{CompanyID: s.companyID, ProductID: pid, PersonalLimit: rub(lim),
				Note: "Предварительный лимит по данным банка (демо)"}); err != nil {
				return err
			}
		}
	}
	if err := loadPortfolioCompanies(ctx, r, hash); err != nil {
		return err
	}
	for _, m := range []struct {
		id, phone, name, position string
		decide, policy            bool
	}{
		{UserManager1, "+79990000101", "Ирина Менеджерова", "Андеррайтер", true, false},
		{UserManager2, "+79990000102", "Олег Консультантов", "Кредитный менеджер", false, false},
		{UserManager3, "+79990000103", "Роман Рисков", "Риск-администратор", false, true},
	} {
		if err := r.Users.Upsert(ctx, domain.User{ID: m.id, Phone: m.phone, PasswordHash: hash, Role: domain.RoleManager,
			FullName: m.name, Position: m.position, CanDecide: m.decide, CanManagePolicy: m.policy, Demo: true}); err != nil {
			return err
		}
	}
	return nil
}
