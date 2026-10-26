package seed

import (
	"context"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

const (
	UserZerno    = "00000000-0000-4000-8000-000000000401"
	UserStroy    = "00000000-0000-4000-8000-000000000402"
	UserKozlov   = "00000000-0000-4000-8000-000000000403"
	UserTechno   = "00000000-0000-4000-8000-000000000404"
	UserAgro     = "00000000-0000-4000-8000-000000000405"
	UserLogistik = "00000000-0000-4000-8000-000000000406"
	UserPetrova  = "00000000-0000-4000-8000-000000000407"
	UserMeridian = "00000000-0000-4000-8000-000000000408"
	UserPharm    = "00000000-0000-4000-8000-000000000409"
	UserLadoga   = "00000000-0000-4000-8000-000000000410"
	UserVetrov   = "00000000-0000-4000-8000-000000000411"
	UserEtalon   = "00000000-0000-4000-8000-000000000412"
)

type portfolioCompany struct {
	id, userID, phone, director, position string
	company                               domain.Company
	limits                                map[string]int64
	extra                                 []member
}

func portfolioCompanies() []portfolioCompany {
	co := func(inn, name, form, activity, region, since string, active, overdue bool, receipts, expenses, debt int64) domain.Company {
		return domain.Company{INN: inn, Name: name, LegalForm: form, Activity: activity, Region: region, RegistrationDate: since,
			BusinessActive: active, CurrentOverdue: overdue,
			Financials: fin(ptr(rub(receipts)), ptr(rub(expenses)), ptr(rub(debt)))}
	}
	typical := map[string]int64{ProdCreditUnsecured: 5_000_000, ProdCreditSecured: 20_000_000, ProdLineRevUnsec: 6_000_000,
		ProdLineRevSecured: 20_000_000, ProdOverdraft: 2_500_000, ProdCard: 800_000}
	small := map[string]int64{ProdCreditUnsecured: 3_000_000, ProdCreditSecured: 8_000_000, ProdLineRevUnsec: 2_500_000,
		ProdOverdraft: 1_500_000, ProdCard: 500_000}

	return []portfolioCompany{
		{id: "00000000-0000-4000-8000-000000000301", userID: UserZerno, phone: "+79990001001", director: "Алина Воронцова", position: "Генеральный директор",
			company: co("7801234501", "ООО «Кофейня Зерно»", "ООО", "Услуги общественного питания", "Санкт-Петербург", "2020-04-15", true, false, 2_600_000, 1_900_000, 150_000),
			limits:  typical},
		{id: "00000000-0000-4000-8000-000000000302", userID: UserStroy, phone: "+79990001002", director: "Сергей Мартынов", position: "Директор",
			company: co("5404123402", "ООО «СтройМастер»", "ООО", "Строительство жилых и нежилых зданий", "Новосибирск", "2015-06-10", true, false, 7_500_000, 5_400_000, 600_000),
			limits:  map[string]int64{ProdCreditUnsecured: 5_000_000, ProdCreditSecured: 30_000_000, ProdLineRevUnsec: 8_000_000, ProdLineRevSecured: 25_000_000, ProdOverdraft: 3_000_000},
			extra:   []member{{"00000000-0000-4000-8000-000000000451", "+79990001051", "Юлия Крылова", "Главный бухгалтер", preparer}}},
		{id: "00000000-0000-4000-8000-000000000303", userID: UserKozlov, phone: "+79990001003", director: "Дмитрий Козлов", position: "Индивидуальный предприниматель",
			company: co("230912345603", "ИП Козлов Дмитрий Алексеевич", "ИП", "Техническое обслуживание и ремонт автомобилей", "Краснодар", "2019-02-18", true, false, 1_900_000, 1_300_000, 90_000),
			limits:  small},
		{id: "00000000-0000-4000-8000-000000000304", userID: UserTechno, phone: "+79990001004", director: "Павел Лебедев", position: "Генеральный директор",
			company: co("7704123404", "ООО «ТехноСервис Плюс»", "ООО", "Разработка программного обеспечения", "Москва", "2017-09-05", true, false, 4_200_000, 3_100_000, 250_000),
			limits:  typical,
			extra:   []member{{"00000000-0000-4000-8000-000000000452", "+79990001052", "Ирина Соколова", "Финансовый директор", representative}}},
		{id: "00000000-0000-4000-8000-000000000305", userID: UserAgro, phone: "+79990001005", director: "Николай Беляев", position: "Директор",
			company: co("6164123405", "ООО «АгроЛидер»", "ООО", "Сельскохозяйственное производство", "Ростов-на-Дону", "2012-03-22", true, false, 6_000_000, 4_800_000, 700_000),
			limits:  map[string]int64{ProdCreditUnsecured: 5_000_000, ProdCreditSecured: 25_000_000, ProdLineRevUnsec: 5_000_000, ProdOverdraft: 2_000_000}},
		{id: "00000000-0000-4000-8000-000000000306", userID: UserLogistik, phone: "+79990001006", director: "Андрей Морозов", position: "Генеральный директор",
			company: co("2312123406", "ООО «Логистик-Юг»", "ООО", "Грузовые перевозки", "Краснодар", "2018-11-01", true, false, 3_800_000, 2_900_000, 380_000),
			limits:  typical},
		{id: "00000000-0000-4000-8000-000000000307", userID: UserPetrova, phone: "+79990001007", director: "Наталья Петрова", position: "Индивидуальный предприниматель",
			company: co("165012345607", "ИП Петрова Наталья Сергеевна", "ИП", "Пошив и ремонт одежды", "Казань", "2022-01-24", true, false, 1_200_000, 800_000, 0),
			limits:  small},
		{id: "00000000-0000-4000-8000-000000000308", userID: UserMeridian, phone: "+79990001008", director: "Виктор Широков", position: "Директор",
			company: co("6670123408", "ООО «Меридиан»", "ООО", "Производство мебели", "Екатеринбург", "2016-05-30", true, false, 5_100_000, 3_700_000, 420_000),
			limits:  typical},
		{id: "00000000-0000-4000-8000-000000000309", userID: UserPharm, phone: "+79990001009", director: "Оксана Гусева", position: "Генеральный директор",
			company: co("6315123409", "ООО «ФармЛайн»", "ООО", "Розничная торговля лекарственными средствами", "Самара", "2014-08-12", true, false, 9_000_000, 7_300_000, 900_000),
			limits:  map[string]int64{ProdCreditUnsecured: 5_000_000, ProdCreditSecured: 30_000_000, ProdLineRevUnsec: 8_000_000, ProdLineRevSecured: 25_000_000, ProdOverdraft: 3_000_000},
			extra:   []member{{"00000000-0000-4000-8000-000000000453", "+79990001053", "Татьяна Ермакова", "Главный бухгалтер", preparer}}},
		{id: "00000000-0000-4000-8000-000000000310", userID: UserLadoga, phone: "+79990001010", director: "Максим Орлов", position: "Директор",
			company: co("7842123410", "ООО «Торговый дом Ладога»", "ООО", "Оптовая торговля продуктами питания", "Санкт-Петербург", "2013-12-03", true, true, 3_000_000, 2_000_000, 200_000),
			limits:  typical},
		{id: "00000000-0000-4000-8000-000000000311", userID: UserVetrov, phone: "+79990001011", director: "Геннадий Ветров", position: "Директор",
			company: co("2901123411", "ООО «Северный ветер»", "ООО", "Рыболовство и переработка рыбы", "Архангельск", "2011-04-19", false, false, 1_100_000, 900_000, 0),
			limits:  small},
		{id: "00000000-0000-4000-8000-000000000312", userID: UserEtalon, phone: "+79990001012", director: "Елена Тихонова", position: "Главный врач",
			company: co("5902123412", "ООО «Эталон-Мед»", "ООО", "Медицинские услуги", "Пермь", "2019-10-07", true, false, 3_400_000, 2_400_000, 200_000),
			limits:  typical},
	}
}

func loadPortfolioCompanies(ctx context.Context, r port.Repos, hash string) error {
	for _, c := range portfolioCompanies() {
		c.company.ID = c.id
		if err := r.Companies.Upsert(ctx, c.company); err != nil {
			return err
		}
		members := append([]member{{c.userID, c.phone, c.director, c.position, fullAccess}}, c.extra...)
		for _, m := range members {
			if err := r.Users.Upsert(ctx, domain.User{ID: m.id, Phone: m.phone, PasswordHash: hash, Role: domain.RoleEntrepreneur,
				FullName: m.fullName, Position: m.position, CompanyID: c.id,
				CanPrepare: m.grants.prepare, CanSubmit: m.grants.submit, CanAccept: m.grants.accept, CanSign: m.grants.sign}); err != nil {
				return err
			}
		}
		for pid, lim := range c.limits {
			if err := r.Offers.Upsert(ctx, domain.Offer{CompanyID: c.id, ProductID: pid, PersonalLimit: rub(lim),
				Note: "Предварительный лимит по данным банка"}); err != nil {
				return err
			}
		}
	}

	return nil
}
