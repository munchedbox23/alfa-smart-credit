package seed_test

import (
	"context"
	"io"
	"log/slog"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/external"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/memory"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

func TestPortfolioFillsTheQueueWithRealisticApplications(t *testing.T) {
	ctx := context.Background()
	st := memory.New()
	hasher := system.Bcrypt{Cost: 4}
	if err := seed.Load(ctx, st.Repos(), hasher); err != nil {
		t.Fatal(err)
	}
	deps := service.Deps{Store: st, Clock: system.Clock{}, IDs: system.UUID{}, Hasher: hasher, Tokens: system.Tokens{},
		External: external.Mock{Clock: system.Clock{}}}
	cfg := service.Config{AssessmentMode: "RULES_ONLY", MaxAttempts: 2}
	now := time.Now()
	failed, err := seed.Portfolio(ctx, deps, cfg, now, slog.New(slog.NewTextHandler(os.Stderr, nil)))
	if err != nil || failed != 0 {
		t.Fatalf("failed steps = %d, err = %v", failed, err)
	}
	if again, err := seed.Portfolio(ctx, deps, cfg, now, slog.New(slog.NewTextHandler(io.Discard, nil))); err != nil || again != 0 {
		t.Fatalf("повторный запуск должен быть пустым: %d %v", again, err)
	}

	svc := service.New(deps, cfg)
	manager := service.ActorOf(mustUser(t, st, seed.UserManager1))
	page, err := svc.QueuePage(ctx, manager, service.QueuePageQuery{Group: service.GroupReview, Size: 100})
	if err != nil {
		t.Fatal(err)
	}
	if page.TotalElements < 6 || page.ReviewOverdue < 1 {
		t.Fatalf("в рассмотрении мало заявок: %d, просрочено %d", page.TotalElements, page.ReviewOverdue)
	}
	statuses := map[domain.Status]int{}
	companies := map[string]bool{}
	for _, group := range []string{service.GroupReview, service.GroupClient, service.GroupSystem, service.GroupDone} {
		p, err := svc.QueuePage(ctx, manager, service.QueuePageQuery{Group: group, Size: 100})
		if err != nil {
			t.Fatal(err)
		}
		for _, row := range p.Items {
			statuses[row.Status]++
			companies[row.CompanyName] = true
			if strings.Contains(strings.ToLower(row.CompanyName+row.ManualRouteReason), "демо") || strings.Contains(strings.ToLower(row.CompanyName), "demo") {
				t.Fatalf("в названиях не должно быть пометок демо: %q", row.CompanyName)
			}
		}
	}
	t.Logf("статусы: %v, компаний: %d", statuses, len(companies))
	for _, want := range []domain.Status{domain.StatusManualReview, domain.StatusWaitingForClient, domain.StatusApproved, domain.StatusRejected} {
		if statuses[want] == 0 {
			t.Fatalf("нет заявок в статусе %s: %v", want, statuses)
		}
	}
	if len(companies) < 10 {
		t.Fatalf("заявки только у %d компаний", len(companies))
	}
	unread, _ := svc.UnreadNotifications(ctx, manager)
	if unread != 0 {
		t.Fatalf("после наполнения непрочитанных уведомлений быть не должно: %d", unread)
	}
}

func mustUser(t *testing.T, st port.Store, id string) domain.User {
	t.Helper()
	u, err := st.Repos().Users.ByID(context.Background(), id)
	if err != nil {
		t.Fatal(err)
	}

	return u
}
