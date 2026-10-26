package service

import (
	"context"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

const maxMessageRunes = 2000

type MessageView struct {
	ID          string               `json:"id"`
	Author      string               `json:"author"`
	Side        domain.MessageAuthor `json:"side"`
	Mine        bool                 `json:"mine"`
	Text        string               `json:"text"`
	CreatedAt   time.Time            `json:"created_at"`
	Attachments []DocumentView       `json:"attachments"`
}

type ConversationView struct {
	Items    []MessageView `json:"items"`
	Unread   int           `json:"unread"`
	CanWrite bool          `json:"can_write"`
	Reason   string        `json:"read_only_reason,omitempty"`
}

func (s *Service) chatState(ctx context.Context, appStatus domain.Status, appID string) (bool, string) {
	switch appStatus {
	case domain.StatusDraft:
		return false, "Переписка откроется после отправки заявки"
	case domain.StatusRejected:
		return false, "Заявка закрыта: переписка доступна только для чтения"
	}
	if appStatus == domain.StatusApproved {
		if d, err := s.Store.Repos().Disbursements.Get(ctx, appID); err == nil && d.Status == domain.DisbDisbursed {
			return false, "Кредит выдан: переписка доступна только для чтения"
		}
	}
	return true, ""
}

func (s *Service) Conversation(ctx context.Context, a Actor, appID string) (ConversationView, error) {
	r := s.Store.Repos()
	app, err := s.loadApp(ctx, r, a, appID)
	if err != nil {
		return ConversationView{}, err
	}
	msgs, err := r.Messages.ListByApplication(ctx, app.ID)
	if err != nil {
		return ConversationView{}, err
	}
	unread, err := r.Messages.Unread(ctx, app.ID, a.UserID)
	if err != nil {
		return ConversationView{}, err
	}
	docs, err := r.Documents.ListByApplication(ctx, app.ID)
	if err != nil {
		return ConversationView{}, err
	}
	s.fillNames(ctx, r, docs)
	attached := map[string][]DocumentView{}
	for _, d := range docs {
		if d.MessageID != "" {
			attached[d.MessageID] = append(attached[d.MessageID], s.documentView(d, a.UserID))
		}
	}
	out := ConversationView{Items: make([]MessageView, 0, len(msgs)), Unread: unread}
	for _, m := range msgs {
		files := attached[m.ID]
		if files == nil {
			files = []DocumentView{}
		}
		out.Items = append(out.Items, MessageView{ID: m.ID, Author: m.AuthorName, Side: m.AuthorSide, Mine: m.AuthorID == a.UserID,
			Text: m.Text, CreatedAt: m.CreatedAt, Attachments: files})
	}
	out.CanWrite, out.Reason = s.chatState(ctx, app.Status, app.ID)
	return out, nil
}

func (s *Service) PostMessage(ctx context.Context, a Actor, appID, text string, uploads []Upload) (MessageView, error) {
	text = strings.TrimSpace(text)
	if utf8.RuneCountInString(text) > maxMessageRunes || text == "" && len(uploads) == 0 {
		return MessageView{}, domain.Validation(domain.FieldError{Field: "text", Code: "invalid", Message: "Сообщение: от 1 до 2000 символов или файл"})
	}
	if len(uploads) > maxMessageFiles {
		return MessageView{}, domain.Validation(domain.FieldError{Field: "file", Code: "too_many", Message: "К сообщению можно приложить не больше трёх файлов"})
	}
	if err := s.allow("chat:"+a.UserID, 20, time.Minute); err != nil {
		return MessageView{}, err
	}
	var out MessageView
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		app, err := s.loadApp(ctx, r, a, appID)
		if err != nil {
			return err
		}
		if ok, reason := s.chatState(ctx, app.Status, app.ID); !ok {
			return domain.Conflict("chat_closed", reason)
		}
		u, err := r.Users.ByID(ctx, a.UserID)
		if err != nil {
			return domain.Unauthorized()
		}
		side := domain.AuthorClient
		if a.isManager() {
			side = domain.AuthorStaff
		}
		now := s.Clock.Now()
		m := domain.Message{ID: s.IDs.NewID(), ApplicationID: app.ID, AuthorID: u.ID, AuthorName: u.FullName, AuthorSide: side, Text: text, CreatedAt: now}
		if err := r.Messages.Create(ctx, m); err != nil {
			return err
		}
		var files []DocumentView
		if len(uploads) > 0 {
			existing, err := r.Documents.ListByApplication(ctx, app.ID)
			if err != nil {
				return err
			}
			if len(existing)+len(uploads) > maxApplicationFile {
				return domain.Conflict("too_many_documents", "К заявке приложено слишком много файлов")
			}
			for _, up := range uploads {
				doc, err := s.newDocument(a, u, app, m.ID, "", up)
				if err != nil {
					return err
				}
				if err := r.Documents.Create(ctx, doc); err != nil {
					return err
				}
				files = append(files, s.documentView(doc, u.ID))
			}
		}
		if err := r.Messages.MarkRead(ctx, app.ID, u.ID, now); err != nil {
			return err
		}
		if side == domain.AuthorStaff {
			err = s.notifyCompany(ctx, r, app.CompanyID, u.ID, notice{Kind: NotifBankMessage, Title: "Сообщение от банка",
				Body: appRef(app, "") + ": " + messagePreview(text, len(uploads)), Link: clientLink(app.ID), Important: true, AppID: app.ID}, nil)
		} else {
			err = s.notifyStaff(ctx, r, app.AssignedManagerID, u.ID, notice{Kind: NotifClientMessage, Title: "Сообщение клиента",
				Body: appRef(app, s.companyName(ctx, r, app.CompanyID)) + ": " + messagePreview(text, len(uploads)), Link: staffLink(app.ID), Important: true, AppID: app.ID})
		}
		if err != nil {
			return err
		}
		s.signalApplication(ctx, r, app.ID)
		if files == nil {
			files = []DocumentView{}
		}
		out = MessageView{ID: m.ID, Author: m.AuthorName, Side: side, Mine: true, Text: text, CreatedAt: now, Attachments: files}
		return nil
	})
	return out, err
}

func (s *Service) MarkConversationRead(ctx context.Context, a Actor, appID string) error {
	r := s.Store.Repos()
	app, err := s.loadApp(ctx, r, a, appID)
	if err != nil {
		return err
	}
	return r.Messages.MarkRead(ctx, app.ID, a.UserID, s.Clock.Now())
}

func messagePreview(text string, files int) string {
	switch {
	case text == "":
		return "файлов: " + itoa(int64(files))
	case files > 0:
		return shorten(text, 100) + " · файлов: " + itoa(int64(files))
	}

	return shorten(text, 120)
}
