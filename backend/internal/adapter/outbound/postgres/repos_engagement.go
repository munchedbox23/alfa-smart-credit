package postgres

import (
	"context"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

type notifications struct{ base }

const notificationCols = `id, user_id, kind, title, body, link, COALESCE(application_id, ''), important, read_at, created_at`

func scanNotification(row interface{ Scan(...any) error }) (domain.Notification, error) {
	var n domain.Notification
	err := row.Scan(&n.ID, &n.UserID, &n.Kind, &n.Title, &n.Body, &n.Link, &n.ApplicationID, &n.Important, &n.ReadAt, &n.CreatedAt)
	return n, mapErr(err)
}

func (r *notifications) Create(ctx context.Context, n domain.Notification) error {
	_, err := r.q.Exec(ctx, `INSERT INTO notifications (id, user_id, kind, title, body, link, application_id, important, read_at, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
		n.ID, n.UserID, n.Kind, n.Title, n.Body, n.Link, nz(n.ApplicationID), n.Important, n.ReadAt, n.CreatedAt)
	return mapErr(err)
}

func (r *notifications) Page(ctx context.Context, userID string, importantOnly bool, offset, limit int) ([]domain.Notification, int, error) {
	var total int
	if err := r.q.QueryRow(ctx, `SELECT count(*) FROM notifications WHERE user_id = $1 AND (NOT $2 OR important)`, userID, importantOnly).Scan(&total); err != nil {
		return nil, 0, mapErr(err)
	}
	rows, err := r.q.Query(ctx, `SELECT `+notificationCols+` FROM notifications WHERE user_id = $1 AND (NOT $2 OR important)
		ORDER BY created_at DESC, id LIMIT $3 OFFSET $4`, userID, importantOnly, limit, offset)
	if err != nil {
		return nil, 0, mapErr(err)
	}
	defer rows.Close()
	out := []domain.Notification{}
	for rows.Next() {
		n, err := scanNotification(rows)
		if err != nil {
			return nil, 0, err
		}
		out = append(out, n)
	}
	return out, total, rows.Err()
}

func (r *notifications) Unread(ctx context.Context, userID string, importantOnly bool) (int, error) {
	var n int
	err := r.q.QueryRow(ctx, `SELECT count(*) FROM notifications WHERE user_id = $1 AND read_at IS NULL AND (NOT $2 OR important)`,
		userID, importantOnly).Scan(&n)
	return n, mapErr(err)
}

func (r *notifications) MarkRead(ctx context.Context, userID, id string, at time.Time) error {
	tag, err := r.q.Exec(ctx, `UPDATE notifications SET read_at = COALESCE(read_at, $3) WHERE id = $1 AND user_id = $2`, id, userID, at)
	if err != nil {
		return mapErr(err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func (r *notifications) MarkAllRead(ctx context.Context, userID string, at time.Time) error {
	_, err := r.q.Exec(ctx, `UPDATE notifications SET read_at = $2 WHERE user_id = $1 AND read_at IS NULL`, userID, at)
	return mapErr(err)
}

func (r *notifications) Settings(ctx context.Context, userID string) (domain.NotificationSettings, error) {
	s := domain.NotificationSettings{UserID: userID}
	err := r.q.QueryRow(ctx, `SELECT important_only, email_enabled FROM notification_settings WHERE user_id = $1`, userID).Scan(&s.ImportantOnly, &s.EmailEnabled)
	if mapErr(err) == domain.ErrNotFound {
		return s, nil
	}
	return s, mapErr(err)
}

func (r *notifications) PutSettings(ctx context.Context, s domain.NotificationSettings) error {
	_, err := r.q.Exec(ctx, `INSERT INTO notification_settings (user_id, important_only, email_enabled) VALUES ($1, $2, $3)
		ON CONFLICT (user_id) DO UPDATE SET important_only = EXCLUDED.important_only, email_enabled = EXCLUDED.email_enabled`,
		s.UserID, s.ImportantOnly, s.EmailEnabled)
	return mapErr(err)
}

type messages struct{ base }

func (r *messages) Create(ctx context.Context, m domain.Message) error {
	_, err := r.q.Exec(ctx, `INSERT INTO application_messages (id, application_id, author_id, author_name, author_side, body, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7)`, m.ID, m.ApplicationID, m.AuthorID, m.AuthorName, string(m.AuthorSide), m.Text, m.CreatedAt)
	return mapErr(err)
}

func (r *messages) ListByApplication(ctx context.Context, appID string) ([]domain.Message, error) {
	rows, err := r.q.Query(ctx, `SELECT id, application_id, author_id, author_name, author_side, body, created_at
		FROM application_messages WHERE application_id = $1 ORDER BY created_at, id`, appID)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	out := []domain.Message{}
	for rows.Next() {
		var m domain.Message
		var side string
		if err := rows.Scan(&m.ID, &m.ApplicationID, &m.AuthorID, &m.AuthorName, &side, &m.Text, &m.CreatedAt); err != nil {
			return nil, err
		}
		m.AuthorSide = domain.MessageAuthor(side)
		out = append(out, m)
	}
	return out, rows.Err()
}

func (r *messages) MarkRead(ctx context.Context, appID, userID string, at time.Time) error {
	_, err := r.q.Exec(ctx, `INSERT INTO message_reads (application_id, user_id, read_at) VALUES ($1,$2,$3)
		ON CONFLICT (application_id, user_id) DO UPDATE SET read_at = GREATEST(message_reads.read_at, EXCLUDED.read_at)`, appID, userID, at)
	return mapErr(err)
}

func (r *messages) Unread(ctx context.Context, appID, userID string) (int, error) {
	var n int
	err := r.q.QueryRow(ctx, `SELECT count(*) FROM application_messages m
		WHERE m.application_id = $1 AND m.author_id <> $2
		AND m.created_at > COALESCE((SELECT read_at FROM message_reads WHERE application_id = $1 AND user_id = $2), 'epoch'::timestamptz)`,
		appID, userID).Scan(&n)
	return n, mapErr(err)
}

type invitations struct{ base }

const invitationCols = `id, company_id, invited_by, full_name, position, phone, can_prepare, can_submit, can_accept, can_sign,
	token_hash, expires_at, accepted_at, cancelled_at, created_at`

func scanInvitation(row interface{ Scan(...any) error }) (domain.Invitation, error) {
	var i domain.Invitation
	err := row.Scan(&i.ID, &i.CompanyID, &i.InvitedBy, &i.FullName, &i.Position, &i.Phone, &i.CanPrepare, &i.CanSubmit, &i.CanAccept,
		&i.CanSign, &i.TokenHash, &i.ExpiresAt, &i.AcceptedAt, &i.CancelledAt, &i.CreatedAt)
	return i, mapErr(err)
}

func (r *invitations) Create(ctx context.Context, i domain.Invitation) error {
	_, err := r.q.Exec(ctx, `INSERT INTO company_invitations (`+invitationCols+`) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
		i.ID, i.CompanyID, i.InvitedBy, i.FullName, i.Position, i.Phone, i.CanPrepare, i.CanSubmit, i.CanAccept, i.CanSign,
		i.TokenHash, i.ExpiresAt, i.AcceptedAt, i.CancelledAt, i.CreatedAt)
	return mapErr(err)
}

func (r *invitations) ByID(ctx context.Context, id string) (domain.Invitation, error) {
	return scanInvitation(r.q.QueryRow(ctx, `SELECT `+invitationCols+` FROM company_invitations WHERE id = $1`, id))
}

func (r *invitations) ByTokenHash(ctx context.Context, hash string) (domain.Invitation, error) {
	return scanInvitation(r.q.QueryRow(ctx, `SELECT `+invitationCols+` FROM company_invitations WHERE token_hash = $1`, hash))
}

func (r *invitations) ListByCompany(ctx context.Context, companyID string) ([]domain.Invitation, error) {
	rows, err := r.q.Query(ctx, `SELECT `+invitationCols+` FROM company_invitations WHERE company_id = $1 ORDER BY created_at DESC, id`, companyID)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	var out []domain.Invitation
	for rows.Next() {
		i, err := scanInvitation(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, i)
	}
	return out, rows.Err()
}

func (r *invitations) Update(ctx context.Context, i domain.Invitation) error {
	tag, err := r.q.Exec(ctx, `UPDATE company_invitations SET full_name = $2, position = $3, can_prepare = $4, can_submit = $5,
		can_accept = $6, can_sign = $7, token_hash = $8, expires_at = $9, accepted_at = $10, cancelled_at = $11 WHERE id = $1`,
		i.ID, i.FullName, i.Position, i.CanPrepare, i.CanSubmit, i.CanAccept, i.CanSign, i.TokenHash, i.ExpiresAt, i.AcceptedAt, i.CancelledAt)
	if err != nil {
		return mapErr(err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrNotFound
	}
	return nil
}

type audit struct{ base }

func (r *audit) Append(ctx context.Context, e domain.AuditEntry) error {
	_, err := r.q.Exec(ctx, `INSERT INTO audit_log (at, actor_id, actor_name, actor_role, company_id, action, target_type, target_id, details, request_id, ip)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
		e.At, e.ActorID, e.ActorName, e.ActorRole, e.CompanyID, e.Action, e.TargetType, e.TargetID, js(orEmptyAny(e.Details)), e.RequestID, e.IP)
	return mapErr(err)
}

func (r *audit) ListByCompany(ctx context.Context, companyID string, limit int) ([]domain.AuditEntry, error) {
	rows, err := r.q.Query(ctx, `SELECT id, at, actor_id, actor_name, actor_role, company_id, action, target_type, target_id, details, request_id, ip
		FROM audit_log WHERE company_id = $1 ORDER BY id DESC LIMIT $2`, companyID, limit)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	out := []domain.AuditEntry{}
	for rows.Next() {
		var e domain.AuditEntry
		var details []byte
		if err := rows.Scan(&e.ID, &e.At, &e.ActorID, &e.ActorName, &e.ActorRole, &e.CompanyID, &e.Action, &e.TargetType, &e.TargetID, &details, &e.RequestID, &e.IP); err != nil {
			return nil, err
		}
		if err := unjs(details, &e.Details); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}
