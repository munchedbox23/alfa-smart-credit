package service_test

import (
	"context"
	"errors"
	"strings"
	"testing"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/external"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

type stubScorer struct {
	score *float64
	rec   string
}

func (s stubScorer) Assess(_ context.Context, in port.ScoreRequest) (port.ScoreResponse, error) {
	return port.ScoreResponse{AnalysisRunID: in.AnalysisRunID, ApplicationID: in.ApplicationID, ApplicationVer: in.ApplicationVersion,
		InputSnapshotID: in.InputSnapshotID, ModelID: "approval-logreg-demo", ModelVersion: "test", AssessmentType: "APPROVAL_PROBABILITY",
		Score: s.score, ScoreMeaning: "Вероятность одобрения", Findings: []string{"Покрытие платежа: 3.83"}, Recommendation: s.rec,
		Limitations: []string{"Демонстрационная модель"}}, nil
}

func score(v float64) *float64 { return &v }

func TestLowModelScoreDisagreesWithRulesAndShowsInQueue(t *testing.T) {
	e := newEnvWith(t, "MODEL", stubScorer{score: score(0.31), rec: "LIKELY_DECLINE"})
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	m := e.client(seed.UserManager1)
	adv := e.get(m, v.ID).Internal.Advice
	var found bool
	for _, it := range adv.Items {
		if it.Code == "ML_DIVERGES_FROM_RULES" {
			found = it.Kind == "RISK" && len(it.Because) > 0
		}
	}
	if !found {
		t.Fatalf("нет предупреждения о расхождении модели и правил: %+v", adv.Items)
	}
	page, err := e.svc.QueuePage(e.ctx, m, serviceQuery())
	if err != nil {
		t.Fatal(err)
	}
	for _, row := range page.Items {
		if row.ID == v.ID {
			if row.MLScore == nil || *row.MLScore != 0.31 || row.MLRecommendation != "LIKELY_DECLINE" {
				t.Fatalf("row = %+v", row)
			}
			return
		}
	}
	t.Fatal("заявки нет в очереди")
}

func TestModelWithoutScoreIsExplainedNotShownAsZero(t *testing.T) {
	e := newEnvWith(t, "MODEL", stubScorer{rec: "NEEDS_DATA"})
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	m := e.client(seed.UserManager1)
	iv := e.get(m, v.ID).Internal
	last := iv.Assessments[len(iv.Assessments)-1]
	if last.Score != nil || last.Recommendation != "NEEDS_DATA" {
		t.Fatalf("assessment = %+v", last)
	}
	for _, it := range iv.Advice.Items {
		if it.Code == "ML_DIVERGES_FROM_RULES" {
			t.Fatalf("без оценки расхождения быть не может: %+v", it)
		}
	}
	page, _ := e.svc.QueuePage(e.ctx, m, serviceQuery())
	for _, row := range page.Items {
		if row.ID == v.ID && row.MLScore != nil {
			t.Fatalf("row = %+v", row)
		}
	}
}

func serviceQuery() service.QueuePageQuery {
	return service.QueuePageQuery{Group: service.GroupReview, Size: 50}
}

func TestExternalSourcesAreStoredPerSnapshotAndShownToStaff(t *testing.T) {
	e := newEnv(t)
	e.svc.External = external.Mock{Clock: e.clock}
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	iv := e.get(e.client(seed.UserManager1), v.ID).Internal
	if len(iv.ExternalChecks) != 3 {
		t.Fatalf("external = %+v", iv.ExternalChecks)
	}
	titles := map[domain.ExternalSource]string{}
	for _, c := range iv.ExternalChecks {
		titles[c.Source] = c.Title
		if !c.Simulated || len(c.Facts) == 0 || c.Status != domain.ExternalOK {
			t.Fatalf("check = %+v", c)
		}
	}
	if titles[domain.SourceRegistry] != "ЕГРЮЛ (демо)" || titles[domain.SourceBureau] != "БКИ (демо)" {
		t.Fatalf("titles = %v", titles)
	}
	var stage string
	for _, st := range iv.Stages {
		if st.Stage == domain.StagePreparation {
			stage = st.Summary
		}
	}
	if !strings.Contains(stage, "опрошено внешних источников (демо): 3") {
		t.Fatalf("этап подготовки должен упоминать источники: %q", stage)
	}
	if client := e.get(e.client(seed.UserVertikal), v.ID); client.Internal != nil {
		t.Fatal("клиент не видит внутренний блок")
	}
}

type brokenSources struct{}

func (brokenSources) Check(context.Context, domain.Snapshot) ([]domain.ExternalCheck, error) {
	return nil, errors.New("источник недоступен")
}

func TestUnavailableExternalSourceDoesNotStopTheApplication(t *testing.T) {
	e := newEnv(t)
	e.svc.External = brokenSources{}
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	iv := e.get(e.client(seed.UserManager1), v.ID).Internal
	if len(iv.ExternalChecks) != 1 || iv.ExternalChecks[0].Status != domain.ExternalUnavailable {
		t.Fatalf("external = %+v", iv.ExternalChecks)
	}
	if iv.Advice == nil || iv.Advice.Recommendation.Action != "APPROVE" {
		t.Fatalf("решение не зависит от недоступного источника: %+v", iv.Advice)
	}
}

func TestStopFactorReasonsQuoteTheExternalSource(t *testing.T) {
	e := newEnv(t)
	e.svc.External = external.Mock{Clock: e.clock}
	a := e.client(seed.UserVektor)
	v := e.submit(a, e.draft(a, seed.ProdCreditUnsecured, baseForm(600_000, 12)), "k")
	e.work()
	iv := e.get(e.client(seed.UserManager1), v.ID).Internal
	var found bool
	for _, it := range iv.Advice.Items {
		if it.Code == "BUSINESS_INACTIVE" {
			for _, b := range it.Because {
				found = found || strings.Contains(b, "ЕГРЮЛ (демо)")
			}
		}
	}
	if !found {
		t.Fatalf("причина отказа должна ссылаться на ЕГРЮЛ: %+v", iv.Advice.Items)
	}
}
