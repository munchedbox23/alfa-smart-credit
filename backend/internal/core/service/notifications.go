package service

import (
	"context"
	"fmt"
	"net/mail"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

const (
	NotifInfoRequested    = "INFO_REQUESTED"
	NotifApproved         = "DECISION_APPROVED"
	NotifCounter          = "DECISION_COUNTER"
	NotifRejected         = "DECISION_REJECTED"
	NotifSignatureHandoff = "SIGNATURE_HANDOFF"
	NotifOfferAccepted    = "OFFER_ACCEPTED"
	NotifSigned           = "CONTRACT_SIGNED"
	NotifDisbursed        = "DISBURSED"
	NotifBankMessage      = "BANK_MESSAGE"
	NotifRightsChanged    = "RIGHTS_CHANGED"
	NotifInviteAccepted   = "INVITATION_ACCEPTED"
	NotifReviewQueued     = "REVIEW_QUEUED"
	NotifClientAnswered   = "CLIENT_ANSWERED"
	NotifClientMessage    = "CLIENT_MESSAGE"
	NotifTechFailure      = "TECHNICAL_FAILURE"
	NotifDocument         = "DOCUMENT_UPLOADED"
)

type notice struct {
	Kind      string
	Title     string
	Body      string
	Link      string
	Important bool
	AppID     string
}

func clientLink(appID string) string {
	if appID == "" {
		return "/cabinet"
	}
	return "/cabinet/applications/" + appID
}

func staffLink(appID string) string { return "/bank/applications/" + appID }

func appRef(app domain.Application, company string) string {
	if company == "" {
		return fmt.Sprintf("№%d", app.Number)
	}
	return fmt.Sprintf("№%d · %s", app.Number, company)
}

func (s *Service) deliver(ctx context.Context, r port.Repos, recipients []domain.User, n notice, except string) error {
	now := s.Clock.Now()
	seen := map[string]bool{except: true}
	var notified []string
	for _, u := range recipients {
		if seen[u.ID] || !u.Active() {
			continue
		}
		seen[u.ID] = true
		id := s.IDs.NewID()
		if err := r.Notifications.Create(ctx, domain.Notification{
			ID: id, UserID: u.ID, Kind: n.Kind, Title: n.Title, Body: n.Body, Link: n.Link,
			ApplicationID: n.AppID, Important: n.Important, CreatedAt: now,
		}); err != nil {
			return err
		}
		notified = append(notified, u.ID)
		if n.Important {
			if err := s.enqueueMail(ctx, r, u, n, id); err != nil {
				return err
			}
		}
	}
	s.signalUsers(r, notified, n.AppID)
	return nil
}

func (s *Service) notifyCompany(ctx context.Context, r port.Repos, companyID, except string, n notice, only func(domain.User) bool) error {
	members, err := r.Users.ListByCompany(ctx, companyID)
	if err != nil {
		return err
	}
	if only != nil {
		filtered := members[:0:0]
		for _, u := range members {
			if only(u) {
				filtered = append(filtered, u)
			}
		}
		members = filtered
	}
	return s.deliver(ctx, r, members, n, except)
}

func (s *Service) notifyStaff(ctx context.Context, r port.Repos, preferred, except string, n notice) error {
	staff, err := r.Users.ListStaff(ctx)
	if err != nil {
		return err
	}
	if preferred != "" {
		for _, u := range staff {
			if u.ID == preferred {
				return s.deliver(ctx, r, []domain.User{u}, n, except)
			}
		}
	}
	return s.deliver(ctx, r, staff, n, except)
}

func (s *Service) companyName(ctx context.Context, r port.Repos, companyID string) string {
	if c, err := r.Companies.ByID(ctx, companyID); err == nil {
		return c.Name
	}
	return ""
}

func shorten(text string, n int) string {
	text = strings.TrimSpace(text)
	runes := []rune(text)
	if len(runes) <= n {
		return text
	}
	return strings.TrimSpace(string(runes[:n])) + "…"
}

type NotificationView struct {
	ID            string    `json:"id"`
	Kind          string    `json:"kind"`
	Title         string    `json:"title"`
	Body          string    `json:"body"`
	Link          string    `json:"link,omitempty"`
	ApplicationID string    `json:"application_id,omitempty"`
	Important     bool      `json:"important"`
	Read          bool      `json:"read"`
	CreatedAt     time.Time `json:"created_at"`
}

type NotificationPage struct {
	Items  []NotificationView `json:"items"`
	Total  int                `json:"total"`
	Unread int                `json:"unread"`
	Page   int                `json:"page"`
	Size   int                `json:"size"`
}

type NotificationSettingsView struct {
	ImportantOnly  bool   `json:"important_only"`
	EmailEnabled   bool   `json:"email_enabled"`
	Email          string `json:"email"`
	EmailAvailable bool   `json:"email_available"`
}

func (s *Service) ListNotifications(ctx context.Context, a Actor, page, size int) (NotificationPage, error) {
	if size < 1 || size > 50 {
		size = 10
	}
	if page < 0 {
		return NotificationPage{}, domain.BadRequest("page: неотрицательное целое")
	}
	r := s.Store.Repos()
	settings, err := r.Notifications.Settings(ctx, a.UserID)
	if err != nil {
		return NotificationPage{}, err
	}
	items, total, err := r.Notifications.Page(ctx, a.UserID, settings.ImportantOnly, page*size, size)
	if err != nil {
		return NotificationPage{}, err
	}
	unread, err := r.Notifications.Unread(ctx, a.UserID, settings.ImportantOnly)
	if err != nil {
		return NotificationPage{}, err
	}
	out := NotificationPage{Items: make([]NotificationView, 0, len(items)), Total: total, Unread: unread, Page: page, Size: size}
	for _, n := range items {
		out.Items = append(out.Items, NotificationView{ID: n.ID, Kind: n.Kind, Title: n.Title, Body: n.Body, Link: n.Link,
			ApplicationID: n.ApplicationID, Important: n.Important, Read: n.ReadAt != nil, CreatedAt: n.CreatedAt})
	}
	return out, nil
}

func (s *Service) UnreadNotifications(ctx context.Context, a Actor) (int, error) {
	r := s.Store.Repos()
	settings, err := r.Notifications.Settings(ctx, a.UserID)
	if err != nil {
		return 0, err
	}
	return r.Notifications.Unread(ctx, a.UserID, settings.ImportantOnly)
}

func (s *Service) MarkNotificationRead(ctx context.Context, a Actor, id string) error {
	return s.Store.Repos().Notifications.MarkRead(ctx, a.UserID, id, s.Clock.Now())
}

func (s *Service) MarkAllNotificationsRead(ctx context.Context, a Actor) error {
	return s.Store.Repos().Notifications.MarkAllRead(ctx, a.UserID, s.Clock.Now())
}

func (s *Service) NotificationSettings(ctx context.Context, a Actor) (NotificationSettingsView, error) {
	r := s.Store.Repos()
	st, err := r.Notifications.Settings(ctx, a.UserID)
	if err != nil {
		return NotificationSettingsView{}, err
	}
	u, err := r.Users.ByID(ctx, a.UserID)
	if err != nil {
		return NotificationSettingsView{}, domain.Unauthorized()
	}

	return NotificationSettingsView{ImportantOnly: st.ImportantOnly, EmailEnabled: st.EmailEnabled && u.Email != "", Email: u.Email, EmailAvailable: s.cfg.MailEnabled}, nil
}

func (s *Service) UpdateNotificationSettings(ctx context.Context, a Actor, in NotificationSettingsView) (NotificationSettingsView, error) {
	email := strings.TrimSpace(in.Email)
	if email != "" {
		parsed, err := mail.ParseAddress(email)
		if err != nil || parsed.Address != email || len(email) > 120 || !strings.Contains(email[strings.LastIndex(email, "@")+1:], ".") {
			return NotificationSettingsView{}, domain.Validation(domain.FieldError{Field: "email", Code: "invalid", Message: "Укажите адрес почты в формате name@example.com"})
		}
	}
	if in.EmailEnabled && email == "" {
		return NotificationSettingsView{}, domain.Validation(domain.FieldError{Field: "email", Code: "required", Message: "Чтобы получать письма, укажите адрес почты"})
	}
	if in.EmailEnabled && !s.cfg.MailEnabled {
		return NotificationSettingsView{}, domain.Conflict("mail_disabled", "Отправка почты на этом стенде не настроена")
	}
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		u, err := r.Users.ByID(ctx, a.UserID)
		if err != nil {
			return domain.Unauthorized()
		}
		if u.Email != email {
			u.Email = email
			if err := r.Users.Upsert(ctx, u); err != nil {
				return err
			}
			if err := s.audit(ctx, r, a.UserID, auditEvent{Action: "profile.email_changed", TargetType: "user", TargetID: u.ID}); err != nil {
				return err
			}
		}

		return r.Notifications.PutSettings(ctx, domain.NotificationSettings{UserID: a.UserID, ImportantOnly: in.ImportantOnly, EmailEnabled: in.EmailEnabled})
	})
	if err != nil {
		return NotificationSettingsView{}, err
	}

	return s.NotificationSettings(ctx, a)
}
