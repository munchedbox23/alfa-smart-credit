package postgres

import (
	"context"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

type documents struct{ base }

const documentCols = `d.id, d.application_id, COALESCE(d.message_id, ''), d.uploaded_by, COALESCE(u.full_name, ''), d.uploader_side,
	d.title, d.file_name, d.content_type, d.size_bytes, d.sha256, d.created_at`

func scanDocument(row interface{ Scan(...any) error }, withData bool) (domain.Document, error) {
	var d domain.Document
	var side string
	dest := []any{&d.ID, &d.ApplicationID, &d.MessageID, &d.UploadedBy, &d.UploaderName, &side, &d.Title, &d.FileName, &d.ContentType, &d.Size, &d.SHA256, &d.CreatedAt}
	if withData {
		dest = append(dest, &d.Data)
	}
	err := row.Scan(dest...)
	d.Side = domain.MessageAuthor(side)
	return d, mapErr(err)
}

func (r *documents) Create(ctx context.Context, d domain.Document) error {
	_, err := r.q.Exec(ctx, `INSERT INTO application_documents (id, application_id, message_id, uploaded_by, uploader_side, title, file_name,
		content_type, size_bytes, sha256, data, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
		d.ID, d.ApplicationID, nz(d.MessageID), d.UploadedBy, string(d.Side), d.Title, d.FileName, d.ContentType, d.Size, d.SHA256, d.Data, d.CreatedAt)
	return mapErr(err)
}

func (r *documents) ByID(ctx context.Context, id string) (domain.Document, error) {
	return scanDocument(r.q.QueryRow(ctx, `SELECT `+documentCols+`, d.data FROM application_documents d
		LEFT JOIN users u ON u.id = d.uploaded_by WHERE d.id = $1`, id), true)
}

func (r *documents) ListByApplication(ctx context.Context, appID string) ([]domain.Document, error) {
	rows, err := r.q.Query(ctx, `SELECT `+documentCols+` FROM application_documents d
		LEFT JOIN users u ON u.id = d.uploaded_by WHERE d.application_id = $1 ORDER BY d.created_at, d.id`, appID)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	out := []domain.Document{}
	for rows.Next() {
		d, err := scanDocument(rows, false)
		if err != nil {
			return nil, err
		}
		out = append(out, d)
	}
	return out, rows.Err()
}

func (r *documents) Delete(ctx context.Context, id string) error {
	tag, err := r.q.Exec(ctx, `DELETE FROM application_documents WHERE id = $1`, id)
	if err != nil {
		return mapErr(err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrNotFound
	}
	return nil
}
