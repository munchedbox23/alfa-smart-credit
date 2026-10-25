package service

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type Config struct {
	AssessmentMode string
	MaxAttempts    int
	SessionTTL     time.Duration
	RememberTTL    time.Duration
	StaleJobAfter  time.Duration
	WorkerID       string

	FeatureSchemaVersion string
}

func (c Config) withDefaults() Config {
	if c.AssessmentMode == "" {
		c.AssessmentMode = "RULES_ONLY"
	}
	if c.MaxAttempts < 1 {
		c.MaxAttempts = 2
	}
	if c.RememberTTL <= 0 {
		c.RememberTTL = 30 * 24 * time.Hour
	}
	if c.SessionTTL <= 0 {
		c.SessionTTL = 12 * time.Hour
	}
	if c.StaleJobAfter <= 0 {
		c.StaleJobAfter = 2 * time.Minute
	}
	if c.WorkerID == "" {
		c.WorkerID = "worker-1"
	}
	if c.FeatureSchemaVersion == "" {
		c.FeatureSchemaVersion = "v1"
	}
	return c
}

type Deps struct {
	Store     port.Store
	Clock     port.Clock
	IDs       port.IDGenerator
	Hasher    port.PasswordHasher
	Tokens    port.TokenIssuer
	Scorer    port.Scorer
	Assistant port.Assistant

	// Recommender необязателен: без него витрина собирается по правилам из задачи компании.
	Recommender port.Recommender
}

type Service struct {
	Deps
	cfg Config
}

func New(d Deps, cfg Config) *Service { return &Service{Deps: d, cfg: cfg.withDefaults()} }

type Actor struct {
	UserID    string
	Role      domain.Role
	CompanyID string
	CanSign   bool
}

func (a Actor) isClient() bool  { return a.Role == domain.RoleEntrepreneur }
func (a Actor) isManager() bool { return a.Role == domain.RoleManager }

func (s *Service) run(ctx context.Context, actor Actor, key, scope string, req any,
	fn func(r port.Repos) (any, error)) (any, error) {
	var out any
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		hash := ""
		if key != "" {
			b, _ := json.Marshal(req)
			sum := sha256.Sum256(b)
			hash = hex.EncodeToString(sum[:])
			rec, err := r.Operations.Get(ctx, actor.UserID, key)
			switch {
			case err == nil:
				if rec.Scope != scope || rec.RequestHash != hash {
					return domain.Conflict("operation_key_reused", "Ключ операции уже использован с другим содержимым")
				}
				out = json.RawMessage(rec.ResponseBody)
				return nil
			case !errors.Is(err, domain.ErrNotFound):
				return err
			}
		}
		v, err := fn(r)
		if err != nil {
			return err
		}
		out = v
		if key != "" {
			body, err := json.Marshal(v)
			if err != nil {
				return err
			}
			return r.Operations.Save(ctx, domain.OperationRecord{
				ActorID: actor.UserID, Key: key, Scope: scope, RequestHash: hash,
				ResponseBody: body, CreatedAt: s.Clock.Now(),
			})
		}
		return nil
	})
	return out, err
}

func (s *Service) addEvent(ctx context.Context, r port.Repos, e domain.Event) error {
	e.CreatedAt = s.Clock.Now()
	return r.Events.Append(ctx, e)
}

func actorType(a Actor) string {
	if a.isManager() {
		return "MANAGER"
	}
	return "ENTREPRENEUR"
}
