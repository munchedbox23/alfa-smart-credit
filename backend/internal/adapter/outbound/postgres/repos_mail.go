package postgres

import (
	"context"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

type mail struct{ base }

func (r *mail) Enqueue(ctx context.Context, m domain.MailMessage) error {
	_, err := r.q.Exec(ctx, `INSERT INTO mail_outbox (id, user_id, to_email, subject, body, notification_id, next_attempt_at, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`, m.ID, m.UserID, m.To, m.Subject, m.Body, nz(m.NotificationID), m.NextAttemptAt, m.CreatedAt)
	return mapErr(err)
}

// Claim забирает одно письмо с арендой: другой процесс не отправит его, пока аренда не истекла.
func (r *mail) Claim(ctx context.Context, now time.Time, lease time.Duration) (domain.MailMessage, error) {
	var m domain.MailMessage
	err := r.q.QueryRow(ctx, `UPDATE mail_outbox SET attempts = attempts + 1, next_attempt_at = $2
		WHERE id = (SELECT id FROM mail_outbox WHERE sent_at IS NULL AND failed_at IS NULL AND next_attempt_at <= $1
			ORDER BY next_attempt_at, id FOR UPDATE SKIP LOCKED LIMIT 1)
		RETURNING id, user_id, to_email, subject, body, COALESCE(notification_id, ''), attempts, next_attempt_at, created_at`,
		now, now.Add(lease)).Scan(&m.ID, &m.UserID, &m.To, &m.Subject, &m.Body, &m.NotificationID, &m.Attempts, &m.NextAttemptAt, &m.CreatedAt)
	return m, mapErr(err)
}

func (r *mail) MarkSent(ctx context.Context, id string, at time.Time) error {
	_, err := r.q.Exec(ctx, `UPDATE mail_outbox SET sent_at = $2, last_error = '' WHERE id = $1`, id, at)
	return mapErr(err)
}

func (r *mail) Retry(ctx context.Context, id string, at time.Time, cause string) error {
	_, err := r.q.Exec(ctx, `UPDATE mail_outbox SET next_attempt_at = $2, last_error = $3 WHERE id = $1`, id, at, cause)
	return mapErr(err)
}

func (r *mail) MarkFailed(ctx context.Context, id string, at time.Time, cause string) error {
	_, err := r.q.Exec(ctx, `UPDATE mail_outbox SET failed_at = $2, last_error = $3 WHERE id = $1`, id, at, cause)
	return mapErr(err)
}

func (r *mail) CountSince(ctx context.Context, userID string, since time.Time) (int, error) {
	var n int
	err := r.q.QueryRow(ctx, `SELECT count(*) FROM mail_outbox WHERE user_id = $1 AND created_at >= $2`, userID, since).Scan(&n)
	return n, mapErr(err)
}
