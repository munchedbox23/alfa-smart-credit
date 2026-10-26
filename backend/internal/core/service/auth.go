package service

import (
	"context"
	"errors"
	"strings"
	"time"
	"unicode"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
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
	sess := domain.Session{ID: s.IDs.NewID(), UserID: u.ID, TokenHash: hash, ExpiresAt: now.Add(ttl), CreatedAt: now,
		CredentialsVersion: max(u.CredentialsVersion, 1)}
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

const (
	loginAttempts   = 30
	loginIPAttempts = 200
	loginWindow     = 15 * time.Minute
)

func (s *Service) Login(ctx context.Context, phone, password string, remember bool, consent *ConsentInput, meta ConsentMeta) (LoginResult, error) {
	p, ok := NormalizePhone(phone)
	if ip := metaOf(ctx).IP; ip != "" {
		if err := s.allow("login:ip:"+ip, loginIPAttempts, loginWindow); err != nil {
			return LoginResult{}, err
		}
	}
	if !ok || password == "" {
		return LoginResult{}, errBadCredentials
	}
	if err := s.allow("login:phone:"+p+"|"+metaOf(ctx).IP, loginAttempts, loginWindow); err != nil {
		return LoginResult{}, err
	}
	u, err := s.Store.Repos().Users.ByPhone(ctx, p)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			s.auditFailedLogin(ctx, p, "unknown_phone")
			return LoginResult{}, errBadCredentials
		}
		return LoginResult{}, err
	}
	if !u.Active() || !s.Hasher.Verify(u.PasswordHash, password) {
		reason := "wrong_password"
		if !u.Active() {
			reason = "access_revoked"
		}
		s.auditFailedLogin(ctx, p, reason)
		return LoginResult{}, errBadCredentials
	}
	if err := s.requireConsent(ctx, u, consent, meta); err != nil {
		return LoginResult{}, err
	}
	ttl := s.cfg.SessionTTL
	if remember {
		ttl = s.cfg.RememberTTL
	}
	res, err := s.newSession(ctx, u, ttl)
	if err != nil {
		return res, err
	}
	_ = s.audit(ctx, s.Store.Repos(), u.ID, auditEvent{Action: "auth.login", TargetType: "user", TargetID: u.ID})
	return res, nil
}

func (s *Service) auditFailedLogin(ctx context.Context, phone, reason string) {
	_ = s.audit(ctx, s.Store.Repos(), "", auditEvent{Action: "auth.login_failed", TargetType: "phone",
		Details: map[string]any{"phone": maskPhone(phone), "reason": reason}})
}

func (s *Service) DemoSession(ctx context.Context, profileID string) (LoginResult, error) {
	u, err := s.Store.Repos().Users.ByID(ctx, profileID)
	if err != nil || !u.Demo || !u.Active() {
		return LoginResult{}, domain.BadRequest("Неизвестный демонстрационный профиль")
	}
	res, err := s.newSession(ctx, u, s.cfg.SessionTTL)
	if err != nil {
		return res, err
	}
	_ = s.audit(ctx, s.Store.Repos(), u.ID, auditEvent{Action: "auth.demo_login", TargetType: "user", TargetID: u.ID})
	return res, nil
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
	if err != nil || !u.Active() || max(u.CredentialsVersion, 1) != max(sess.CredentialsVersion, 1) {
		return Actor{}, domain.Unauthorized()
	}
	return actorOf(u), nil
}

func ActorOf(u domain.User) Actor { return actorOf(u) }

func actorOf(u domain.User) Actor {
	return Actor{UserID: u.ID, Role: u.Role, CompanyID: u.CompanyID,
		CanPrepare: u.CanPrepare, CanSubmit: u.CanSubmit, CanAccept: u.CanAccept, CanSign: u.CanSign,
		CanDecide: u.CanDecide, CanManagePolicy: u.CanManagePolicy}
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
			switch {
			case u.CanSign:
				p.Hint = u.FullName + " · право подписи"
			case u.CanSubmit:
				p.Hint = u.FullName + " · подача заявок"
			default:
				p.Hint = u.FullName + " · подготовка заявок"
			}
		}
		if u.Role == domain.RoleManager {
			p.Hint = staffTitle(u)
		}
		out = append(out, p)
	}
	return out, nil
}

type DemoStepView struct {
	UserID      string      `json:"user_id"`
	Role        domain.Role `json:"role"`
	Name        string      `json:"name"`
	CompanyName string      `json:"company_name,omitempty"`
	Phone       string      `json:"phone"`
	Action      string      `json:"action"`
}

type DemoScenarioView struct {
	ID      string         `json:"id"`
	Title   string         `json:"title"`
	Outcome string         `json:"outcome"`
	Minutes int            `json:"minutes"`
	Steps   []DemoStepView `json:"steps"`
}

func (s *Service) ListDemoScenarios(ctx context.Context) ([]DemoScenarioView, error) {
	r := s.Store.Repos()
	out := make([]DemoScenarioView, 0, len(s.DemoScenarios))
	for _, sc := range s.DemoScenarios {
		view := DemoScenarioView{ID: sc.ID, Title: sc.Title, Outcome: sc.Outcome, Minutes: sc.Minutes, Steps: []DemoStepView{}}
		complete := true
		for _, st := range sc.Steps {
			if st.UserID == "" {
				view.Steps = append(view.Steps, DemoStepView{Name: "Подготовка", Action: st.Action})

				continue
			}
			u, err := r.Users.ByID(ctx, st.UserID)
			if err != nil || !u.Demo || !u.Active() {
				complete = false
				break
			}
			step := DemoStepView{UserID: u.ID, Role: u.Role, Name: u.FullName, Phone: u.Phone, Action: st.Action}
			if u.CompanyID != "" {
				if c, err := r.Companies.ByID(ctx, u.CompanyID); err == nil {
					step.CompanyName = c.Name
				}
			}
			view.Steps = append(view.Steps, step)
		}
		if complete {
			out = append(out, view)
		}
	}
	return out, nil
}

func staffTitle(u domain.User) string {
	switch {
	case u.CanManagePolicy:
		return u.FullName + " · правила и продукты"
	case u.CanDecide:
		return u.FullName + " · решения по заявкам"
	}
	return u.FullName + " · рассмотрение и переписка"
}

type PasswordInput struct {
	Current string
	New     string
}

func validatePassword(pw string, phone string) *domain.Error {
	field := func(msg string) *domain.Error {
		return domain.Validation(domain.FieldError{Field: "new_password", Code: "weak", Message: msg})
	}
	runes := []rune(pw)
	switch {
	case len(runes) < 8:
		return field("Пароль должен быть не короче 8 символов")
	case len([]byte(pw)) > 72:
		return field("Пароль слишком длинный")
	}
	var letter, digit bool
	for _, c := range runes {
		switch {
		case c >= '0' && c <= '9':
			digit = true
		case unicode.IsLetter(c):
			letter = true
		}
	}
	if !letter || !digit {
		return field("Добавьте в пароль буквы и цифры")
	}
	if digits := strings.TrimPrefix(phone, "+7"); strings.Contains(pw, digits) {
		return field("Пароль не должен содержать номер телефона")
	}
	return nil
}

func (s *Service) ChangePassword(ctx context.Context, a Actor, in PasswordInput) (LoginResult, error) {
	if err := s.allow("password:"+a.UserID, 5, 15*time.Minute); err != nil {
		return LoginResult{}, err
	}
	var res LoginResult
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		u, err := r.Users.ByID(ctx, a.UserID)
		if err != nil {
			return domain.Unauthorized()
		}
		if !s.Hasher.Verify(u.PasswordHash, in.Current) {
			return domain.Validation(domain.FieldError{Field: "current_password", Code: "invalid", Message: "Текущий пароль указан неверно"})
		}
		if in.Current == in.New {
			return domain.Validation(domain.FieldError{Field: "new_password", Code: "same", Message: "Новый пароль совпадает с текущим"})
		}
		if verr := validatePassword(in.New, u.Phone); verr != nil {
			return verr
		}
		hash, err := s.Hasher.Hash(in.New)
		if err != nil {
			return domain.Internal("не удалось сохранить пароль")
		}
		u.PasswordHash, u.CredentialsVersion = hash, max(u.CredentialsVersion, 1)+1
		if err := r.Users.Upsert(ctx, u); err != nil {
			return err
		}
		if err := r.Sessions.DeleteByUser(ctx, u.ID); err != nil {
			return err
		}
		if err := s.audit(ctx, r, u.ID, auditEvent{Action: "auth.password_changed", TargetType: "user", TargetID: u.ID}); err != nil {
			return err
		}
		res, err = s.issueSession(ctx, r, u, s.cfg.SessionTTL)
		return err
	})
	return res, err
}

func (s *Service) LogoutAll(ctx context.Context, a Actor) error {
	return s.Store.Tx(ctx, func(r port.Repos) error {
		u, err := r.Users.ByID(ctx, a.UserID)
		if err != nil {
			return domain.Unauthorized()
		}
		u.CredentialsVersion = max(u.CredentialsVersion, 1) + 1
		if err := r.Users.Upsert(ctx, u); err != nil {
			return err
		}
		if err := r.Sessions.DeleteByUser(ctx, u.ID); err != nil {
			return err
		}
		return s.audit(ctx, r, u.ID, auditEvent{Action: "auth.logout_all", TargetType: "user", TargetID: u.ID})
	})
}

func (s *Service) issueSession(ctx context.Context, r port.Repos, u domain.User, ttl time.Duration) (LoginResult, error) {
	token, hash, err := s.Tokens.New()
	if err != nil {
		return LoginResult{}, domain.Internal("не удалось создать сессию")
	}
	now := s.Clock.Now()
	sess := domain.Session{ID: s.IDs.NewID(), UserID: u.ID, TokenHash: hash, ExpiresAt: now.Add(ttl), CreatedAt: now,
		CredentialsVersion: max(u.CredentialsVersion, 1)}
	if err := r.Sessions.Create(ctx, sess); err != nil {
		return LoginResult{}, err
	}
	view, err := s.userView(ctx, r, u)
	if err != nil {
		return LoginResult{}, err
	}
	return LoginResult{Token: token, ExpiresAt: sess.ExpiresAt, User: view}, nil
}
