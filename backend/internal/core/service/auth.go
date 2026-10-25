package service

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/legal"
)

type LoginResult struct {
	Token     string    `json:"token,omitempty"`
	ExpiresAt time.Time `json:"expires_at"`
	User      UserView  `json:"user"`
}

type DemoProfile struct {
	ID          string      `json:"id"`
	Role        domain.Role `json:"role"`
	Label       string      `json:"label"`
	CompanyName string      `json:"company_name,omitempty"`
	Phone       string      `json:"phone"`
	Hint        string      `json:"hint,omitempty"`
}

func NormalizePhone(in string) (string, bool) {
	var d strings.Builder
	for _, c := range in {
		if c >= '0' && c <= '9' {
			d.WriteRune(c)
		}
	}
	s := d.String()
	switch {
	case len(s) == 11 && (s[0] == '7' || s[0] == '8'):
		s = s[1:]
	case len(s) == 10:
	default:
		return "", false
	}
	return "+7" + s, true
}

func (s *Service) newSession(ctx context.Context, u domain.User, ttl time.Duration) (LoginResult, error) {
	token, hash, err := s.Tokens.New()
	if err != nil {
		return LoginResult{}, domain.Internal("не удалось создать сессию")
	}
	now := s.Clock.Now()
	sess := domain.Session{ID: s.IDs.NewID(), UserID: u.ID, TokenHash: hash, ExpiresAt: now.Add(ttl), CreatedAt: now}
	if err := s.Store.Repos().Sessions.Create(ctx, sess); err != nil {
		return LoginResult{}, err
	}
	view, err := s.userView(ctx, s.Store.Repos(), u)
	if err != nil {
		return LoginResult{}, err
	}
	return LoginResult{Token: token, ExpiresAt: sess.ExpiresAt, User: view}, nil
}

var errBadCredentials = &domain.Error{Kind: domain.KindUnauthorized, Code: "invalid_credentials", Message: "Неверный телефон или пароль"}

type ConsentInput struct {
	DocumentType    string
	DocumentVersion string
}

type ConsentMeta struct {
	IP        string
	UserAgent string
}

func (s *Service) requireConsent(ctx context.Context, u domain.User, in *ConsentInput, meta ConsentMeta) error {
	if u.Role != domain.RoleEntrepreneur {
		return nil
	}
	doc, err := legal.Privacy()
	if err != nil {
		return domain.Internal("не удалось загрузить политику обработки данных")
	}
	if in == nil || in.DocumentType != doc.Type || in.DocumentVersion != doc.Version {
		return domain.ConsentRequired()
	}
	return s.Store.Repos().Consents.Create(ctx, domain.Consent{
		ID: s.IDs.NewID(), UserID: u.ID, DocumentType: doc.Type, DocumentVersion: doc.Version,
		AcceptedAt: s.Clock.Now(), IP: meta.IP, UserAgent: meta.UserAgent,
	})
}

func (s *Service) Login(ctx context.Context, phone, password string, remember bool, consent *ConsentInput, meta ConsentMeta) (LoginResult, error) {
	p, ok := NormalizePhone(phone)
	if !ok || password == "" {
		return LoginResult{}, errBadCredentials
	}
	u, err := s.Store.Repos().Users.ByPhone(ctx, p)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			return LoginResult{}, errBadCredentials
		}
		return LoginResult{}, err
	}
	if !s.Hasher.Verify(u.PasswordHash, password) {
		return LoginResult{}, errBadCredentials
	}
	if err := s.requireConsent(ctx, u, consent, meta); err != nil {
		return LoginResult{}, err
	}
	ttl := s.cfg.SessionTTL
	if remember {
		ttl = s.cfg.RememberTTL
	}
	return s.newSession(ctx, u, ttl)
}

func (s *Service) DemoSession(ctx context.Context, profileID string) (LoginResult, error) {
	u, err := s.Store.Repos().Users.ByID(ctx, profileID)
	if err != nil || !u.Demo {
		return LoginResult{}, domain.BadRequest("Неизвестный демонстрационный профиль")
	}
	return s.newSession(ctx, u, s.cfg.SessionTTL)
}

func (s *Service) Logout(ctx context.Context, token string) error {
	if token == "" {
		return nil
	}
	return s.Store.Repos().Sessions.DeleteByTokenHash(ctx, s.Tokens.Hash(token))
}

func (s *Service) Authenticate(ctx context.Context, token string) (Actor, error) {
	if token == "" {
		return Actor{}, domain.Unauthorized()
	}
	r := s.Store.Repos()
	sess, err := r.Sessions.ByTokenHash(ctx, s.Tokens.Hash(token))
	if err != nil || !sess.ExpiresAt.After(s.Clock.Now()) {
		return Actor{}, domain.Unauthorized()
	}
	u, err := r.Users.ByID(ctx, sess.UserID)
	if err != nil {
		return Actor{}, domain.Unauthorized()
	}
	return Actor{UserID: u.ID, Role: u.Role, CompanyID: u.CompanyID, CanSign: u.CanSign}, nil
}

func (s *Service) DemoProfiles(ctx context.Context) ([]DemoProfile, error) {
	r := s.Store.Repos()
	users, err := r.Users.ListDemo(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]DemoProfile, 0, len(users))
	for _, u := range users {
		p := DemoProfile{ID: u.ID, Role: u.Role, Label: u.FullName, Phone: u.Phone}
		if u.CompanyID != "" {
			if c, err := r.Companies.ByID(ctx, u.CompanyID); err == nil {
				p.CompanyName = c.Name
				p.Label = c.Name
			}
			p.Hint = u.FullName + " · подача заявок"
			if u.CanSign {
				p.Hint = u.FullName + " · право подписи"
			}
		}
		out = append(out, p)
	}
	return out, nil
}
