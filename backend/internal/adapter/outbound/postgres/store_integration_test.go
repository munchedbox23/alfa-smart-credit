package postgres_test

import (
	"context"
	"os"
	"testing"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/external"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/postgres"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
	"github.com/munchedbox23/alfa-smart-credit/backend/migrations"
)

func TestPostgresFlow(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	pool, err := postgres.Connect(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	if _, err := pool.Exec(ctx, `DROP SCHEMA public CASCADE; CREATE SCHEMA public`); err != nil {
		t.Fatal(err)
	}
	if _, err := postgres.Migrate(ctx, pool, migrations.FS); err != nil {
		t.Fatal(err)
	}
	if again, err := postgres.Migrate(ctx, pool, migrations.FS); err != nil || len(again) != 0 {
		t.Fatalf("second migrate: %v %v", again, err)
	}
	st := postgres.New(pool)
	hasher := system.Bcrypt{Cost: 4}
	for i := 0; i < 2; i++ {
		if err := seed.Load(ctx, st.Repos(), hasher); err != nil {
			t.Fatal(err)
		}
	}
	svc := service.New(service.Deps{Store: st, Clock: system.Clock{}, IDs: system.UUID{}, Hasher: hasher, Tokens: system.Tokens{},
		External: external.Mock{Clock: system.Clock{}}}, service.Config{})

	a := service.Actor{UserID: seed.UserMayak, Role: domain.RoleEntrepreneur, CompanyID: seed.CompanyMayak, CanPrepare: true, CanSubmit: true}
	amount, term, nu := money.Kopecks(120000000), 24, true
	out, err := svc.CreateApplication(ctx, a, service.CreateApplicationInput{ProductID: seed.ProdCreditUnsecured,
		Values: domain.Form{NeedPurpose: domain.PurposeWorkingCapital, RequestedAmount: &amount, RequestedTermMonths: &term, NotUrgent: &nu}})
	if err != nil {
		t.Fatal(err)
	}
	v := out.(service.ApplicationView)
	if v.Number < 1042 {
		t.Fatalf("number = %d", v.Number)
	}
	in := service.SubmitInput{ID: v.ID, ExpectedVersion: v.Version, OperationKey: "pg-1"}
	if _, err := svc.SubmitApplication(ctx, a, in); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.SubmitApplication(ctx, a, in); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 5; i++ {
		if did, err := svc.RunOnce(ctx); err != nil {
			t.Fatal(err)
		} else if !did {
			break
		}
	}
	got, err := svc.GetApplication(ctx, a, v.ID)
	if err != nil || got.Status != domain.StatusApproved {
		t.Fatalf("status = %s err=%v", got.Status, err)
	}
	app, err := st.Repos().Applications.ByID(ctx, v.ID)
	if err != nil {
		t.Fatal(err)
	}
	checks, err := st.Repos().ExternalChecks.ListBySnapshot(ctx, v.ID, app.SnapshotID)
	if err != nil || len(checks) != 3 || checks[0].Source != domain.SourceRegistry || len(checks[0].Facts) == 0 || !checks[2].Simulated {
		t.Fatalf("внешние проверки должны сохраняться в порядке источников: %+v %v", checks, err)
	}
	if _, err := st.Repos().Applications.Update(ctx, domain.Application{ID: v.ID}, 999); err == nil {
		t.Fatal("stale update must conflict")
	}
}
