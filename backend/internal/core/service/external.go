package service

import (
	"context"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

// checkExternal опрашивает внешние источники и сохраняет ответы для снимка заявки. Сбой источника не останавливает
// заявку: вместо ответа записывается «источник недоступен», а решение принимают правила и сотрудник.
func (s *Service) checkExternal(ctx context.Context, app domain.Application, snap domain.Snapshot) (int, error) {
	now := s.Clock.Now()
	checks, err := s.External.Check(ctx, snap)
	if err != nil {
		checks = []domain.ExternalCheck{{Source: domain.SourceRegistry, Title: "Внешние источники (демо)", Status: domain.ExternalUnavailable,
			Summary: "Источники не ответили, данные не подтверждены", Simulated: true, CheckedAt: now}}
	}
	for i := range checks {
		checks[i].ID, checks[i].ApplicationID, checks[i].SnapshotID = s.IDs.NewID(), app.ID, snap.ID
		if checks[i].CheckedAt.IsZero() {
			checks[i].CheckedAt = now
		}
	}

	return len(checks), s.Store.Repos().ExternalChecks.ReplaceForSnapshot(ctx, app.ID, snap.ID, checks)
}

func externalViews(in []domain.ExternalCheck) []ExternalCheckView {
	out := make([]ExternalCheckView, 0, len(in))
	for _, c := range in {
		out = append(out, ExternalCheckView{Source: c.Source, Status: c.Status, Title: c.Title, Summary: c.Summary,
			Facts: append([]domain.ExternalFact{}, c.Facts...), Simulated: c.Simulated, CheckedAt: c.CheckedAt})
	}

	return out
}
