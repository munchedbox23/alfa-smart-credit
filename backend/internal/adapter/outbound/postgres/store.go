package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type dbtx interface {
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

type Store struct{ pool *pgxpool.Pool }

func New(pool *pgxpool.Pool) *Store { return &Store{pool: pool} }

func Connect(ctx context.Context, url string) (*pgxpool.Pool, error) {
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		return nil, fmt.Errorf("db connect: %w", err)
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("db ping: %w", err)
	}
	return pool, nil
}

func (s *Store) Ping(ctx context.Context) error { return s.pool.Ping(ctx) }
func (s *Store) Repos() port.Repos              { return build(s.pool, nil) }

func (s *Store) Tx(ctx context.Context, fn func(port.Repos) error) error {
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(context.WithoutCancel(ctx)) }()
	var hooks []func()
	if err := fn(build(tx, &hooks)); err != nil {
		return err
	}
	if err := tx.Commit(ctx); err != nil {
		return err
	}
	for _, hook := range hooks {
		hook()
	}
	return nil
}

func build(q dbtx, hooks *[]func()) port.Repos {
	b := base{q}
	return port.Repos{
		Users: &users{b}, Sessions: &sessions{b}, Consents: &consents{b}, Companies: &companies{b}, Products: &products{b},
		Offers: &offers{b}, Policies: &policies{b}, Applications: &applications{b}, Snapshots: &snapshots{b},
		StageRuns: &stageRuns{b}, Checks: &checks{b}, ExternalChecks: &externalChecks{b}, Assessments: &assessments{b}, InfoRequests: &infoRequests{b},
		Decisions: &decisions{b}, Events: &events{b}, Jobs: &jobs{b}, Disbursements: &disbursements{b},
		Operations: &operations{b}, Notifications: &notifications{b}, Messages: &messages{b},
		Invitations: &invitations{b}, Audit: &audit{b}, AssistantHistory: &assistantHistory{b}, Documents: &documents{b}, Mail: &mail{b},
		OnCommit: func(f func()) {
			if hooks == nil {
				f()
				return
			}
			*hooks = append(*hooks, f)
		},
	}
}

type base struct{ q dbtx }

func js(v any) []byte {
	b, err := json.Marshal(v)
	if err != nil {
		panic(fmt.Sprintf("postgres: marshal: %v", err))
	}
	return b
}

func unjs(b []byte, dst any) error {
	if len(b) == 0 {
		return nil
	}
	return json.Unmarshal(b, dst)
}

func nz(s string) any {
	if s == "" {
		return nil
	}
	return s
}

func mapErr(err error) error {
	if err == nil {
		return nil
	}
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.ErrNotFound
	}
	var pe *pgconn.PgError
	if errors.As(err, &pe) && pe.Code == "23505" {
		switch pe.ConstraintName {
		case "information_requests_one_open_idx":
			return domain.Conflict("open_request_exists", "По заявке уже есть открытый запрос сведений")
		case "decisions_application_id_key":
			return domain.ErrAlreadyExists
		}
		return domain.ErrAlreadyExists
	}
	return err
}

func ints(in []int32) []int {
	out := make([]int, len(in))
	for i, v := range in {
		out[i] = int(v)
	}
	return out
}

func int32s(in []int) []int32 {
	out := make([]int32, len(in))
	for i, v := range in {
		out[i] = int32(v)
	}
	return out
}

func strs(in []string) []string {
	if in == nil {
		return []string{}
	}
	return in
}
