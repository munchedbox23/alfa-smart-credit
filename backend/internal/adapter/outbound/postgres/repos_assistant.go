package postgres

import (
	"context"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

type assistantHistory struct{ base }

func (r *assistantHistory) Append(ctx context.Context, m domain.AssistantMessage) error {
	_, err := r.q.Exec(ctx, `INSERT INTO assistant_messages (id, user_id, session_id, role, body, source, fallback, evidence, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, m.ID, m.UserID, m.SessionID, m.Role, m.Text, m.Source, m.Fallback, nullJSON(m.Evidence), m.CreatedAt)
	return mapErr(err)
}

func (r *assistantHistory) List(ctx context.Context, userID string, limit int) ([]domain.AssistantMessage, error) {
	rows, err := r.q.Query(ctx, `SELECT id, user_id, session_id, role, body, source, fallback, evidence, created_at FROM (
			SELECT * FROM assistant_messages WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2
		) recent ORDER BY created_at, id`, userID, limit)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	out := []domain.AssistantMessage{}
	for rows.Next() {
		var m domain.AssistantMessage
		if err := rows.Scan(&m.ID, &m.UserID, &m.SessionID, &m.Role, &m.Text, &m.Source, &m.Fallback, &m.Evidence, &m.CreatedAt); err != nil {
			return nil, err
		}
		if string(m.Evidence) == "null" {
			m.Evidence = nil
		}
		out = append(out, m)
	}
	return out, rows.Err()
}

func (r *assistantHistory) Clear(ctx context.Context, userID string) error {
	_, err := r.q.Exec(ctx, `DELETE FROM assistant_messages WHERE user_id = $1`, userID)
	return mapErr(err)
}

func nullJSON(b []byte) any {
	if len(b) == 0 {
		return nil
	}

	return b
}
