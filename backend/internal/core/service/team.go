package service

import (
	"context"
	"errors"
	"sort"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/legal"
)

const (
	invitationTTL       = 72 * time.Hour
	invitationsPerHour  = 10
	invitationInspects  = 30
	invitationAcceptMax = 10
)

type Rights struct {
	CanPrepare bool `json:"can_prepare"`
	CanSubmit  bool `json:"can_submit"`
	CanAccept  bool `json:"can_accept"`
	CanSign    bool `json:"can_sign"`
}

func (r Rights) normalize() Rights {
	if r.CanSubmit {
		r.CanPrepare = true
	}
	if r.CanSign {
		r.CanAccept = true
	}
	return r
}

func (r Rights) any() bool { return r.CanPrepare || r.CanSubmit || r.CanAccept || r.CanSign }

func rightsOf(u domain.User) Rights {
	return Rights{CanPrepare: u.CanPrepare, CanSubmit: u.CanSubmit, CanAccept: u.CanAccept, CanSign: u.CanSign}
}

type EmployeeView struct {
	ID          string `json:"id"`
	FullName    string `json:"full_name"`
	Position    string `json:"position"`
	Phone       string `json:"phone"`
	Permissions Rights `json:"permissions"`
	Me          bool   `json:"me"`
}

type InvitationView struct {
	ID          string    `json:"id"`
	FullName    string    `json:"full_name"`
	Position    string    `json:"position"`
	Phone       string    `json:"phone"`
	Permissions Rights    `json:"permissions"`
	Status      string    `json:"status"`
	InvitedBy   string    `json:"invited_by"`
	ExpiresAt   time.Time `json:"expires_at"`
	CreatedAt   time.Time `json:"created_at"`
}

type TeamView struct {
	Employees   []EmployeeView   `json:"employees"`
	Invitations []InvitationView `json:"invitations"`
	CanManage   bool             `json:"can_manage"`
}

type InviteResult struct {
	Invitation InvitationView `json:"invitation"`
	Token      string         `json:"invitation_token"`
}

type InvitePreview struct {
	CompanyName string    `json:"company_name"`
	FullName    string    `json:"full_name"`
	Position    string    `json:"position"`
	Phone       string    `json:"phone"`
	Permissions Rights    `json:"permissions"`
	ExpiresAt   time.Time `json:"expires_at"`
}

type AuditView struct {
	ID        int64          `json:"id"`
	At        time.Time      `json:"at"`
	Actor     string         `json:"actor"`
	Action    string         `json:"action"`
	Details   map[string]any `json:"details,omitempty"`
	Target    string         `json:"target,omitempty"`
	RequestID string         `json:"request_id,omitempty"`
}

func invitationStatus(i domain.Invitation, now time.Time) string {
	switch {
	case i.AcceptedAt != nil:
		return "ACCEPTED"
	case i.CancelledAt != nil:
		return "CANCELLED"
	case !i.ExpiresAt.After(now):
		return "EXPIRED"
	}
	return "PENDING"
}

func (s *Service) invitationView(ctx context.Context, r port.Repos, i domain.Invitation) InvitationView {
	by := ""
	if u, err := r.Users.ByID(ctx, i.InvitedBy); err == nil {
		by = u.FullName
	}
	return InvitationView{ID: i.ID, FullName: i.FullName, Position: i.Position, Phone: i.Phone,
		Permissions: Rights{i.CanPrepare, i.CanSubmit, i.CanAccept, i.CanSign}, Status: invitationStatus(i, s.Clock.Now()),
		InvitedBy: by, ExpiresAt: i.ExpiresAt, CreatedAt: i.CreatedAt}
}

func requireSigner(a Actor) error {
	if !a.isClient() || !a.CanSign {
		return domain.Forbidden()
	}
	return nil
}

func (s *Service) Team(ctx context.Context, a Actor) (TeamView, error) {
	if !a.isClient() {
		return TeamView{}, domain.Forbidden()
	}
	r := s.Store.Repos()
	members, err := r.Users.ListByCompany(ctx, a.CompanyID)
	if err != nil {
		return TeamView{}, err
	}
	sort.SliceStable(members, func(i, j int) bool { return members[i].CanSign && !members[j].CanSign })
	out := TeamView{Employees: make([]EmployeeView, 0, len(members)), Invitations: []InvitationView{}, CanManage: a.CanSign}
	for _, u := range members {
		phone := maskPhone(u.Phone)
		if a.CanSign || u.ID == a.UserID {
			phone = u.Phone
		}
		out.Employees = append(out.Employees, EmployeeView{ID: u.ID, FullName: u.FullName, Position: u.Position,
			Phone: phone, Permissions: rightsOf(u), Me: u.ID == a.UserID})
	}
	if a.CanSign {
		invs, err := r.Invitations.ListByCompany(ctx, a.CompanyID)
		if err != nil {
			return out, err
		}
		for _, i := range invs {
			if i.AcceptedAt != nil {
				continue
			}
			out.Invitations = append(out.Invitations, s.invitationView(ctx, r, i))
		}
	}
	return out, nil
}

type InviteInput struct {
	FullName string
	Position string
	Phone    string
	Rights   Rights
}

func validateInvite(in InviteInput) (string, []domain.FieldError) {
	var errs []domain.FieldError
	name := strings.TrimSpace(in.FullName)
	if utf8.RuneCountInString(name) < 2 || utf8.RuneCountInString(name) > 80 {
		errs = append(errs, domain.FieldError{Field: "full_name", Code: "invalid", Message: "Укажите имя и фамилию"})
	}
	if utf8.RuneCountInString(strings.TrimSpace(in.Position)) > 80 {
		errs = append(errs, domain.FieldError{Field: "position", Code: "too_long", Message: "Должность слишком длинная"})
	}
	phone, ok := NormalizePhone(in.Phone)
	if !ok {
		errs = append(errs, domain.FieldError{Field: "phone", Code: "invalid", Message: "Укажите телефон в формате +7 900 000-00-00"})
	}
	if !in.Rights.normalize().any() {
		errs = append(errs, domain.FieldError{Field: "permissions", Code: "required", Message: "Выберите хотя бы одно право"})
	}
	return phone, errs
}

func (s *Service) Invite(ctx context.Context, a Actor, in InviteInput) (InviteResult, error) {
	if err := requireSigner(a); err != nil {
		return InviteResult{}, err
	}
	phone, errs := validateInvite(in)
	if len(errs) > 0 {
		return InviteResult{}, domain.Validation(errs...)
	}
	if err := s.allow("invite:"+a.UserID, invitationsPerHour, time.Hour); err != nil {
		return InviteResult{}, err
	}
	rights := in.Rights.normalize()
	var out InviteResult
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		if err := r.Companies.Lock(ctx, a.CompanyID); err != nil {
			return err
		}
		if _, err := r.Users.ByPhone(ctx, phone); err == nil {
			return domain.Conflict("phone_taken", "Этот номер уже зарегистрирован в системе")
		} else if !errors.Is(err, domain.ErrNotFound) {
			return err
		}
		now := s.Clock.Now()
		existing, err := r.Invitations.ListByCompany(ctx, a.CompanyID)
		if err != nil {
			return err
		}
		for _, e := range existing {
			if e.Phone != phone || e.AcceptedAt != nil || e.CancelledAt != nil {
				continue
			}
			if e.ExpiresAt.After(now) {
				return domain.Conflict("invitation_exists", "Этому номеру уже отправлено приглашение: можно отправить его повторно")
			}
			e.CancelledAt = &now
			if err := r.Invitations.Update(ctx, e); err != nil {
				return err
			}
		}
		token, hash, err := s.Tokens.New()
		if err != nil {
			return domain.Internal("не удалось создать приглашение")
		}
		inv := domain.Invitation{ID: s.IDs.NewID(), CompanyID: a.CompanyID, InvitedBy: a.UserID, FullName: strings.TrimSpace(in.FullName),
			Position: strings.TrimSpace(in.Position), Phone: phone, CanPrepare: rights.CanPrepare, CanSubmit: rights.CanSubmit,
			CanAccept: rights.CanAccept, CanSign: rights.CanSign, TokenHash: hash, ExpiresAt: now.Add(invitationTTL), CreatedAt: now}
		if err := r.Invitations.Create(ctx, inv); err != nil {
			return err
		}
		if err := s.audit(ctx, r, a.UserID, auditEvent{Action: "employee.invited", TargetType: "invitation", TargetID: inv.ID,
			Details: map[string]any{"phone": maskPhone(phone), "rights": rights}}); err != nil {
			return err
		}
		out = InviteResult{Invitation: s.invitationView(ctx, r, inv), Token: token}
		return nil
	})
	return out, err
}

func (s *Service) ownInvitation(ctx context.Context, r port.Repos, a Actor, id string) (domain.Invitation, error) {
	inv, err := r.Invitations.ByID(ctx, id)
	if err != nil || inv.CompanyID != a.CompanyID {
		return domain.Invitation{}, domain.ErrNotFound
	}
	return inv, nil
}

func (s *Service) ResendInvitation(ctx context.Context, a Actor, id string) (InviteResult, error) {
	if err := requireSigner(a); err != nil {
		return InviteResult{}, err
	}
	if err := s.allow("invite:"+a.UserID, invitationsPerHour, time.Hour); err != nil {
		return InviteResult{}, err
	}
	var out InviteResult
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		inv, err := s.ownInvitation(ctx, r, a, id)
		if err != nil {
			return err
		}
		if inv.AcceptedAt != nil || inv.CancelledAt != nil {
			return domain.Conflict("invitation_closed", "Приглашение уже принято или отменено")
		}
		if _, err := r.Users.ByPhone(ctx, inv.Phone); err == nil {
			return domain.Conflict("phone_taken", "Этот номер уже зарегистрирован в системе")
		}
		token, hash, err := s.Tokens.New()
		if err != nil {
			return domain.Internal("не удалось создать приглашение")
		}
		inv.TokenHash, inv.ExpiresAt = hash, s.Clock.Now().Add(invitationTTL)
		if err := r.Invitations.Update(ctx, inv); err != nil {
			return err
		}
		if err := s.audit(ctx, r, a.UserID, auditEvent{Action: "employee.invitation_resent", TargetType: "invitation", TargetID: inv.ID}); err != nil {
			return err
		}
		out = InviteResult{Invitation: s.invitationView(ctx, r, inv), Token: token}
		return nil
	})
	return out, err
}

func (s *Service) CancelInvitation(ctx context.Context, a Actor, id string) error {
	if err := requireSigner(a); err != nil {
		return err
	}
	return s.Store.Tx(ctx, func(r port.Repos) error {
		inv, err := s.ownInvitation(ctx, r, a, id)
		if err != nil {
			return err
		}
		if inv.AcceptedAt != nil {
			return domain.Conflict("invitation_closed", "Приглашение уже принято")
		}
		if inv.CancelledAt != nil {
			return nil
		}
		now := s.Clock.Now()
		inv.CancelledAt = &now
		if err := r.Invitations.Update(ctx, inv); err != nil {
			return err
		}
		return s.audit(ctx, r, a.UserID, auditEvent{Action: "employee.invitation_cancelled", TargetType: "invitation", TargetID: inv.ID})
	})
}

func lastSigner(members []domain.User, target string) bool {
	for _, u := range members {
		if u.ID != target && u.CanSign && u.CanAccept && u.Active() {
			return false
		}
	}
	return true
}

func (s *Service) UpdateEmployeeRights(ctx context.Context, a Actor, id string, rights Rights) (EmployeeView, error) {
	if err := requireSigner(a); err != nil {
		return EmployeeView{}, err
	}
	rights = rights.normalize()
	if !rights.any() {
		return EmployeeView{}, domain.Validation(domain.FieldError{Field: "permissions", Code: "required", Message: "Выберите хотя бы одно право"})
	}
	var out EmployeeView
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		if err := r.Companies.Lock(ctx, a.CompanyID); err != nil {
			return err
		}
		members, err := r.Users.ListByCompany(ctx, a.CompanyID)
		if err != nil {
			return err
		}
		var target *domain.User
		for i := range members {
			if members[i].ID == id {
				target = &members[i]
			}
		}
		if target == nil {
			return domain.ErrNotFound
		}
		if target.CanSign && !rights.CanSign && lastSigner(members, target.ID) {
			return domain.Conflict("last_signer", "Нельзя снять право подписи у последнего подписанта компании")
		}
		before := rightsOf(*target)
		target.CanPrepare, target.CanSubmit, target.CanAccept, target.CanSign = rights.CanPrepare, rights.CanSubmit, rights.CanAccept, rights.CanSign
		if err := r.Users.Upsert(ctx, *target); err != nil {
			return err
		}
		if err := s.audit(ctx, r, a.UserID, auditEvent{Action: "employee.rights_changed", TargetType: "user", TargetID: target.ID,
			Details: map[string]any{"before": before, "after": rights}}); err != nil {
			return err
		}
		if err := s.deliver(ctx, r, []domain.User{*target}, notice{Kind: NotifRightsChanged, Title: "Изменились ваши права в кабинете",
			Body: "Руководитель обновил доступ. Новые возможности видны в разделе «Компания и доступ».", Link: "/cabinet/company"}, a.UserID); err != nil {
			return err
		}
		out = EmployeeView{ID: target.ID, FullName: target.FullName, Position: target.Position, Phone: target.Phone,
			Permissions: rights, Me: target.ID == a.UserID}
		return nil
	})
	return out, err
}

func (s *Service) RevokeEmployee(ctx context.Context, a Actor, id string) error {
	if err := requireSigner(a); err != nil {
		return err
	}
	if id == a.UserID {
		return domain.Conflict("self_revoke", "Нельзя отозвать собственный доступ")
	}
	return s.Store.Tx(ctx, func(r port.Repos) error {
		if err := r.Companies.Lock(ctx, a.CompanyID); err != nil {
			return err
		}
		members, err := r.Users.ListByCompany(ctx, a.CompanyID)
		if err != nil {
			return err
		}
		var target *domain.User
		for i := range members {
			if members[i].ID == id {
				target = &members[i]
			}
		}
		if target == nil {
			return domain.ErrNotFound
		}
		if target.CanSign && lastSigner(members, target.ID) {
			return domain.Conflict("last_signer", "Нельзя отозвать доступ у последнего подписанта компании")
		}
		now := s.Clock.Now()
		target.DisabledAt, target.CredentialsVersion = &now, max(target.CredentialsVersion, 1)+1
		if err := r.Users.Upsert(ctx, *target); err != nil {
			return err
		}
		if err := r.Sessions.DeleteByUser(ctx, target.ID); err != nil {
			return err
		}
		return s.audit(ctx, r, a.UserID, auditEvent{Action: "employee.revoked", TargetType: "user", TargetID: target.ID,
			Details: map[string]any{"name": target.FullName}})
	})
}

func (s *Service) CompanyAudit(ctx context.Context, a Actor) ([]AuditView, error) {
	if err := requireSigner(a); err != nil {
		return nil, err
	}
	entries, err := s.Store.Repos().Audit.ListByCompany(ctx, a.CompanyID, 50)
	if err != nil {
		return nil, err
	}
	out := make([]AuditView, 0, len(entries))
	for _, e := range entries {
		out = append(out, AuditView{ID: e.ID, At: e.At, Actor: e.ActorName, Action: e.Action, Details: e.Details, Target: e.TargetID, RequestID: e.RequestID})
	}
	return out, nil
}

var errInvitationInvalid = domain.Gone("invitation_invalid", "Ссылка недействительна или устарела. Попросите руководителя отправить приглашение заново")

func (s *Service) pendingInvitation(ctx context.Context, r port.Repos, token string) (domain.Invitation, error) {
	if token == "" {
		return domain.Invitation{}, errInvitationInvalid
	}
	inv, err := r.Invitations.ByTokenHash(ctx, s.Tokens.Hash(token))
	if err != nil || !inv.Pending(s.Clock.Now()) {
		return domain.Invitation{}, errInvitationInvalid
	}
	return inv, nil
}

func (s *Service) InspectInvitation(ctx context.Context, token string) (InvitePreview, error) {
	if err := s.allow("invite-inspect:"+metaOf(ctx).IP, invitationInspects, 15*time.Minute); err != nil {
		return InvitePreview{}, err
	}
	r := s.Store.Repos()
	inv, err := s.pendingInvitation(ctx, r, token)
	if err != nil {
		return InvitePreview{}, err
	}
	company, err := r.Companies.ByID(ctx, inv.CompanyID)
	if err != nil {
		return InvitePreview{}, err
	}
	return InvitePreview{CompanyName: company.Name, FullName: inv.FullName, Position: inv.Position, Phone: maskPhone(inv.Phone),
		Permissions: Rights{inv.CanPrepare, inv.CanSubmit, inv.CanAccept, inv.CanSign}, ExpiresAt: inv.ExpiresAt}, nil
}

type AcceptInput struct {
	Token    string
	Password string
	Consent  *ConsentInput
}

func (s *Service) AcceptInvitation(ctx context.Context, in AcceptInput, meta ConsentMeta) (LoginResult, error) {
	if err := s.allow("invite-accept:"+metaOf(ctx).IP, invitationAcceptMax, 15*time.Minute); err != nil {
		return LoginResult{}, err
	}
	doc, err := legal.Privacy()
	if err != nil {
		return LoginResult{}, domain.Internal("не удалось загрузить политику обработки данных")
	}
	if in.Consent == nil || in.Consent.DocumentType != doc.Type || in.Consent.DocumentVersion != doc.Version {
		return LoginResult{}, domain.ConsentRequired()
	}
	var user domain.User
	err = s.Store.Tx(ctx, func(r port.Repos) error {
		inv, err := s.pendingInvitation(ctx, r, in.Token)
		if err != nil {
			return err
		}
		if err := r.Companies.Lock(ctx, inv.CompanyID); err != nil {
			return err
		}
		if inv, err = r.Invitations.ByID(ctx, inv.ID); err != nil || !inv.Pending(s.Clock.Now()) {
			return errInvitationInvalid
		}
		if _, err := r.Users.ByPhone(ctx, inv.Phone); err == nil {
			return domain.Conflict("phone_taken", "Этот номер уже зарегистрирован в системе")
		}
		if verr := validatePassword(in.Password, inv.Phone); verr != nil {
			return verr
		}
		hash, err := s.Hasher.Hash(in.Password)
		if err != nil {
			return domain.Internal("не удалось сохранить пароль")
		}
		now := s.Clock.Now()
		user = domain.User{ID: s.IDs.NewID(), Phone: inv.Phone, PasswordHash: hash, Role: domain.RoleEntrepreneur, FullName: inv.FullName,
			Position: inv.Position, CompanyID: inv.CompanyID, CanPrepare: inv.CanPrepare, CanSubmit: inv.CanSubmit, CanAccept: inv.CanAccept,
			CanSign: inv.CanSign, CredentialsVersion: 1, CreatedAt: now}
		if err := r.Users.Upsert(ctx, user); err != nil {
			return err
		}
		inv.AcceptedAt = &now
		if err := r.Invitations.Update(ctx, inv); err != nil {
			return err
		}
		if err := r.Consents.Create(ctx, domain.Consent{ID: s.IDs.NewID(), UserID: user.ID, DocumentType: doc.Type,
			DocumentVersion: doc.Version, AcceptedAt: now, IP: meta.IP, UserAgent: meta.UserAgent}); err != nil {
			return err
		}
		if err := s.audit(ctx, r, user.ID, auditEvent{Action: "employee.joined", TargetType: "invitation", TargetID: inv.ID,
			CompanyID: inv.CompanyID, Details: map[string]any{"invited_by": inv.InvitedBy}}); err != nil {
			return err
		}
		return s.notifyCompany(ctx, r, inv.CompanyID, user.ID, notice{Kind: NotifInviteAccepted, Title: "Сотрудник принял приглашение",
			Body: inv.FullName + " теперь работает в кабинете компании.", Link: "/cabinet/company"},
			func(u domain.User) bool { return u.CanSign })
	})
	if err != nil {
		return LoginResult{}, err
	}
	return s.newSession(ctx, user, s.cfg.SessionTTL)
}
