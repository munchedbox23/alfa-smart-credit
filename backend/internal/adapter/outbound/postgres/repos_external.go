package postgres

import (
	"context"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

type externalChecks struct{ base }

func (r *externalChecks) ReplaceForSnapshot(ctx context.Context, appID, snapshotID string, cs []domain.ExternalCheck) error {
	if _, err := r.q.Exec(ctx, `DELETE FROM external_checks WHERE application_id = $1 AND snapshot_id = $2`, appID, snapshotID); err != nil {
		return mapErr(err)
	}
	for _, c := range cs {
		if _, err := r.q.Exec(ctx, `INSERT INTO external_checks (id, application_id, snapshot_id, source, status, title, summary, facts, simulated, checked_at)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, c.ID, appID, snapshotID, string(c.Source), string(c.Status), c.Title, c.Summary,
			js(c.Facts), c.Simulated, c.CheckedAt); err != nil {
			return mapErr(err)
		}
	}
	return nil
}

func (r *externalChecks) ListBySnapshot(ctx context.Context, appID, snapshotID string) ([]domain.ExternalCheck, error) {
	rows, err := r.q.Query(ctx, `SELECT id, application_id, snapshot_id, source, status, title, summary, facts, simulated, checked_at
		FROM external_checks WHERE application_id = $1 AND snapshot_id = $2 ORDER BY seq`, appID, snapshotID)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	var out []domain.ExternalCheck
	for rows.Next() {
		var c domain.ExternalCheck
		var source, status string
		var facts []byte
		if err := rows.Scan(&c.ID, &c.ApplicationID, &c.SnapshotID, &source, &status, &c.Title, &c.Summary, &facts, &c.Simulated, &c.CheckedAt); err != nil {
			return nil, err
		}
		c.Source, c.Status = domain.ExternalSource(source), domain.ExternalStatus(status)
		if err := unjs(facts, &c.Facts); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}
