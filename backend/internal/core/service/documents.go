package service

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"image"
	_ "image/jpeg" // регистрирует декодер для проверки размеров
	_ "image/png"  // регистрирует декодер для проверки размеров
	"path"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

const (
	MaxDocumentBytes   = 5 << 20
	maxDossierDocs     = 10
	maxMessageFiles    = 3
	maxApplicationFile = 40
	maxImagePixels     = 40_000_000
	maxFileNameRunes   = 120
	maxTitleRunes      = 80
)

type Upload struct {
	FileName string
	Data     []byte
}

type DocumentView struct {
	ID          string               `json:"id"`
	Title       string               `json:"title"`
	FileName    string               `json:"file_name"`
	ContentType string               `json:"content_type"`
	Size        int                  `json:"size_bytes"`
	UploadedBy  string               `json:"uploaded_by"`
	Side        domain.MessageAuthor `json:"side"`
	Mine        bool                 `json:"mine"`
	CreatedAt   time.Time            `json:"created_at"`
}

var activePDFMarkers = [][]byte{[]byte("/JavaScript"), []byte("/JS"), []byte("/Launch"), []byte("/EmbeddedFile"), []byte("/OpenAction")}

func fileProblem(code, msg string) *domain.Error {
	return domain.Validation(domain.FieldError{Field: "file", Code: code, Message: msg})
}

// inspectFile определяет тип по содержимому, а не по расширению или заголовку клиента.
func inspectFile(data []byte) (string, *domain.Error) {
	switch {
	case len(data) == 0:
		return "", fileProblem("empty", "Файл пустой")
	case len(data) > MaxDocumentBytes:
		return "", fileProblem("too_large", "Файл больше 5 МБ")
	case bytes.HasPrefix(data, []byte("%PDF-")):
		for _, marker := range activePDFMarkers {
			if bytes.Contains(data, marker) {
				return "", fileProblem("active_content", "PDF с исполняемым содержимым не принимается. Сохраните документ как обычный PDF")
			}
		}
		return "application/pdf", nil
	case bytes.HasPrefix(data, []byte("\x89PNG\r\n\x1a\n")), bytes.HasPrefix(data, []byte{0xFF, 0xD8, 0xFF}):
		cfg, format, err := image.DecodeConfig(bytes.NewReader(data))
		if err != nil {
			return "", fileProblem("broken", "Не удалось прочитать изображение")
		}
		if cfg.Width*cfg.Height > maxImagePixels {
			return "", fileProblem("too_large", "Изображение слишком большое")
		}
		if format == "png" {
			return "image/png", nil
		}
		return "image/jpeg", nil
	}

	return "", fileProblem("unsupported", "Допустимы PDF, PNG и JPEG")
}

func cleanFileName(name string) string {
	name = path.Base(strings.ReplaceAll(strings.TrimSpace(name), "\\", "/"))
	var b strings.Builder
	for _, r := range name {
		if unicode.IsControl(r) || strings.ContainsRune(`"<>:|?*`, r) {
			continue
		}
		b.WriteRune(r)
	}
	out := strings.Trim(b.String(), " .")
	if out == "" || out == "/" {
		return "документ"
	}
	if runes := []rune(out); len(runes) > maxFileNameRunes {
		out = string(runes[len(runes)-maxFileNameRunes:])
	}

	return out
}

func (s *Service) newDocument(a Actor, u domain.User, app domain.Application, messageID, title string, up Upload) (domain.Document, error) {
	contentType, perr := inspectFile(up.Data)
	if perr != nil {
		return domain.Document{}, perr
	}
	sum := sha256.Sum256(up.Data)
	side := domain.AuthorClient
	if a.isManager() {
		side = domain.AuthorStaff
	}
	name := cleanFileName(up.FileName)
	if strings.TrimSpace(title) == "" {
		title = name
	}

	return domain.Document{ID: s.IDs.NewID(), ApplicationID: app.ID, MessageID: messageID, UploadedBy: u.ID, UploaderName: u.FullName, Side: side,
		Title: title, FileName: name, ContentType: contentType, Size: len(up.Data), SHA256: hex.EncodeToString(sum[:]),
		Data: up.Data, CreatedAt: s.Clock.Now()}, nil
}

func (s *Service) documentView(d domain.Document, viewer string) DocumentView {
	return DocumentView{ID: d.ID, Title: d.Title, FileName: d.FileName, ContentType: d.ContentType, Size: d.Size, UploadedBy: d.UploaderName,
		Side: d.Side, Mine: d.UploadedBy == viewer, CreatedAt: d.CreatedAt}
}

func (s *Service) fillNames(ctx context.Context, r port.Repos, docs []domain.Document) {
	names := map[string]string{}
	for i := range docs {
		if docs[i].UploaderName != "" {
			continue
		}
		name, ok := names[docs[i].UploadedBy]
		if !ok {
			if u, err := r.Users.ByID(ctx, docs[i].UploadedBy); err == nil {
				name = u.FullName
			}
			names[docs[i].UploadedBy] = name
		}
		docs[i].UploaderName = name
	}
}

func dossierOpen(status domain.Status) bool {
	return status == domain.StatusDraft || status == domain.StatusWaitingForClient || status == domain.StatusManualReview
}

func (s *Service) Documents(ctx context.Context, a Actor, appID string) ([]DocumentView, error) {
	r := s.Store.Repos()
	app, err := s.loadApp(ctx, r, a, appID)
	if err != nil {
		return nil, err
	}
	docs, err := r.Documents.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, err
	}
	s.fillNames(ctx, r, docs)
	out := []DocumentView{}
	for _, d := range docs {
		if d.MessageID == "" {
			out = append(out, s.documentView(d, a.UserID))
		}
	}

	return out, nil
}

func (s *Service) UploadDocument(ctx context.Context, a Actor, appID, title string, up Upload) (DocumentView, error) {
	if !a.isClient() || !a.CanPrepare {
		return DocumentView{}, domain.Forbidden()
	}
	title = strings.TrimSpace(title)
	if utf8.RuneCountInString(title) > maxTitleRunes {
		return DocumentView{}, domain.Validation(domain.FieldError{Field: "title", Code: "too_long", Message: "Название не длиннее 80 символов"})
	}
	if err := s.allow("upload:"+a.UserID, 20, time.Minute); err != nil {
		return DocumentView{}, err
	}
	var out DocumentView
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		app, err := s.loadApp(ctx, r, a, appID)
		if err != nil {
			return err
		}
		if !dossierOpen(app.Status) {
			return domain.Conflict("documents_closed", "Документы к этой заявке сейчас не принимаются")
		}
		existing, err := r.Documents.ListByApplication(ctx, app.ID)
		if err != nil {
			return err
		}
		count := 0
		for _, d := range existing {
			if d.MessageID == "" {
				count++
			}
		}
		if count >= maxDossierDocs {
			return domain.Conflict("too_many_documents", "К заявке можно приложить не больше 10 документов")
		}
		u, err := r.Users.ByID(ctx, a.UserID)
		if err != nil {
			return domain.Unauthorized()
		}
		doc, err := s.newDocument(a, u, app, "", title, up)
		if err != nil {
			return err
		}
		if err := r.Documents.Create(ctx, doc); err != nil {
			return err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "DOCUMENT_UPLOADED", AppVersion: app.Version, ActorType: "ENTREPRENEUR",
			ActorID: a.UserID, Message: "Клиент приложил документ: " + doc.Title}); err != nil {
			return err
		}
		if err := s.audit(ctx, r, a.UserID, auditEvent{Action: "document.uploaded", TargetType: "application", TargetID: app.ID,
			Details: map[string]any{"title": doc.Title, "size": doc.Size, "type": doc.ContentType}}); err != nil {
			return err
		}
		if app.Status != domain.StatusDraft {
			if err := s.notifyStaff(ctx, r, app.AssignedManagerID, u.ID, notice{Kind: NotifDocument, Title: "Клиент приложил документ",
				Body: appRef(app, s.companyName(ctx, r, app.CompanyID)) + ": " + shorten(doc.Title, 80), Link: staffLink(app.ID), AppID: app.ID}); err != nil {
				return err
			}
		}
		out = s.documentView(doc, a.UserID)

		return nil
	})

	return out, err
}

// DocumentContent возвращает файл вместе с проверкой доступа к заявке.
func (s *Service) DocumentContent(ctx context.Context, a Actor, appID, docID string) (domain.Document, error) {
	r := s.Store.Repos()
	app, err := s.loadApp(ctx, r, a, appID)
	if err != nil {
		return domain.Document{}, err
	}
	doc, err := r.Documents.ByID(ctx, docID)
	if err != nil || doc.ApplicationID != app.ID {
		return domain.Document{}, domain.ErrNotFound
	}

	return doc, nil
}

func (s *Service) DeleteDocument(ctx context.Context, a Actor, appID, docID string) error {
	if !a.isClient() {
		return domain.Forbidden()
	}
	return s.Store.Tx(ctx, func(r port.Repos) error {
		app, err := s.loadApp(ctx, r, a, appID)
		if err != nil {
			return err
		}
		doc, err := r.Documents.ByID(ctx, docID)
		if err != nil || doc.ApplicationID != app.ID {
			return domain.ErrNotFound
		}
		if doc.UploadedBy != a.UserID || doc.MessageID != "" {
			return domain.Forbidden()
		}
		if !dossierOpen(app.Status) {
			return domain.Conflict("documents_closed", "Документы к этой заявке сейчас нельзя менять")
		}
		if err := r.Documents.Delete(ctx, doc.ID); err != nil {
			return err
		}

		return s.audit(ctx, r, a.UserID, auditEvent{Action: "document.deleted", TargetType: "application", TargetID: app.ID,
			Details: map[string]any{"title": doc.Title}})
	})
}
