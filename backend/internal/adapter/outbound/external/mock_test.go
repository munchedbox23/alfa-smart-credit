package external

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func snapshot(c domain.Company) domain.Snapshot { return domain.Snapshot{Company: c} }

func byStatus(cs []domain.ExternalCheck) map[domain.ExternalSource]domain.ExternalStatus {
	out := map[domain.ExternalSource]domain.ExternalStatus{}
	for _, c := range cs {
		out[c.Source] = c.Status
	}
	return out
}

func TestHealthyCompanyPassesAllThreeSources(t *testing.T) {
	debt := money.Kopecks(20_000_000)
	m := Mock{Clock: &system.FixedClock{T: time.Date(2026, 10, 26, 9, 0, 0, 0, time.UTC)}}
	got, err := m.Check(context.Background(), snapshot(domain.Company{INN: "7701000001", Name: "ООО «Пекарня Маяк»", LegalForm: "ООО",
		Activity: "Производство хлеба и розничная торговля", Region: "Москва", RegistrationDate: "2019-03-12", BusinessActive: true,
		Financials: domain.Financials{KnownMonthlyDebtPayment: &debt}}))
	if err != nil || len(got) != 3 {
		t.Fatalf("%v %v", got, err)
	}
	for _, c := range got {
		if c.Status != domain.ExternalOK || !c.Simulated || !strings.Contains(c.Title, "демо") || len(c.Facts) == 0 {
			t.Fatalf("check = %+v", c)
		}
	}
	reg := got[0]
	var okved, date, ogrn string
	for _, f := range reg.Facts {
		switch f.Label {
		case "Основной вид деятельности":
			okved = f.Value
		case "Дата регистрации":
			date = f.Value
		case "ОГРН (условный)":
			ogrn = f.Value
		}
	}
	if !strings.HasPrefix(okved, "10.71") || date != "12.03.2019" || len(ogrn) != 13 {
		t.Fatalf("реквизиты: %q %q %q", okved, date, ogrn)
	}
	again, _ := m.Check(context.Background(), snapshot(domain.Company{INN: "7701000001", LegalForm: "ООО"}))
	if again[0].Facts[2].Value != ogrn {
		t.Fatal("условный ОГРН должен быть детерминированным")
	}
}

func TestSourcesAgreeWithTheRulesStopFactors(t *testing.T) {
	m := Mock{Clock: &system.FixedClock{T: time.Now()}}
	inactive, _ := m.Check(context.Background(), snapshot(domain.Company{INN: "7701000002", LegalForm: "ООО", BusinessActive: false}))
	if s := byStatus(inactive); s[domain.SourceRegistry] != domain.ExternalAlert || s[domain.SourceFNS] != domain.ExternalAlert || s[domain.SourceBureau] != domain.ExternalOK {
		t.Fatalf("неактивный бизнес: %v", s)
	}
	overdue, _ := m.Check(context.Background(), snapshot(domain.Company{INN: "7701000009", LegalForm: "ИП", BusinessActive: true, CurrentOverdue: true}))
	if s := byStatus(overdue); s[domain.SourceBureau] != domain.ExternalAlert || s[domain.SourceRegistry] != domain.ExternalOK {
		t.Fatalf("просрочка: %v", s)
	}
	if !strings.Contains(overdue[0].Title, "ЕГРИП") || !strings.Contains(overdue[0].Facts[2].Label, "ОГРНИП") {
		t.Fatalf("для ИП источник называется ЕГРИП: %+v", overdue[0])
	}
}

func TestDemoCompanyWithAnOldDelayGetsAWarning(t *testing.T) {
	m := Mock{Clock: &system.FixedClock{T: time.Now()}}
	got, _ := m.Check(context.Background(), snapshot(domain.Company{INN: "7701000005", LegalForm: "ООО", BusinessActive: true}))
	if byStatus(got)[domain.SourceBureau] != domain.ExternalWarn {
		t.Fatalf("%v", byStatus(got))
	}
}
