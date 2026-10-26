package service

import (
	"context"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type RequestMeta struct {
	IP        string
	UserAgent string
	RequestID string
}

type metaKey struct{}

func WithMeta(ctx context.Context, m RequestMeta) context.Context {
	return context.WithValue(ctx, metaKey{}, m)
}

func metaOf(ctx context.Context) RequestMeta {
	m, _ := ctx.Value(metaKey{}).(RequestMeta)
	return m
}

type auditEvent struct {
	Action     string
	TargetType string
	TargetID   string
	CompanyID  string
	Details    map[string]any
}

func (s *Service) audit(ctx context.Context, r port.Repos, actorID string, ev auditEvent) error {
	m := metaOf(ctx)
	entry := domain.AuditEntry{At: s.Clock.Now(), ActorID: actorID, Action: ev.Action, TargetType: ev.TargetType, TargetID: ev.TargetID,
		CompanyID: ev.CompanyID, Details: ev.Details, RequestID: m.RequestID, IP: m.IP}
	if actorID != "" {
		if u, err := r.Users.ByID(ctx, actorID); err == nil {
			entry.ActorName, entry.ActorRole = u.FullName, string(u.Role)
			if entry.CompanyID == "" {
				entry.CompanyID = u.CompanyID
			}
		}
	}
	return r.Audit.Append(ctx, entry)
}

func (s *Service) allow(key string, limit int, window time.Duration) error {
	if s.Limiter == nil {
		return nil
	}
	if ok, after := s.Limiter.Allow(key, limit, window); !ok {
		return domain.TooManyRequests(after)
	}
	return nil
}

func maskPhone(p string) string {
	if len(p) < 6 {
		return "***"
	}
	return p[:3] + strings.Repeat("*", len(p)-5) + p[len(p)-2:]
}
