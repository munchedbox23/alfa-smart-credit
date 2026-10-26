package service_test

import (
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

func (e *env) login(phone, password string) service.LoginResult {
	e.t.Helper()
	res, err := e.svc.Login(e.ctx, phone, password, false, privacyConsent(e.t), service.ConsentMeta{})
	if err != nil {
		e.t.Fatalf("login %s: %v", phone, err)
	}
	return res
}

func (e *env) actorOf(token string) service.Actor {
	e.t.Helper()
	a, err := e.svc.Authenticate(e.ctx, token)
	if err != nil {
		e.t.Fatalf("authenticate: %v", err)
	}
	return a
}

func TestPasswordChangeRevokesEverySession(t *testing.T) {
	e := newEnv(t)
	first, second := e.login("+79990000001", seed.DemoPassword), e.login("+79990000001", seed.DemoPassword)
	actor := e.actorOf(first.Token)

	_, err := e.svc.ChangePassword(e.ctx, actor, service.PasswordInput{Current: "wrong-pass1", New: "Новый-пароль-2026"})
	if de := assertCode(t, err, "validation_failed"); de.Fields[0].Field != "current_password" {
		t.Fatalf("fields = %+v", de.Fields)
	}
	for _, weak := range []string{"short1", "onlyletters", "12345678"} {
		_, err = e.svc.ChangePassword(e.ctx, actor, service.PasswordInput{Current: seed.DemoPassword, New: weak})
		assertCode(t, err, "validation_failed")
	}
	_, err = e.svc.ChangePassword(e.ctx, actor, service.PasswordInput{Current: seed.DemoPassword, New: seed.DemoPassword})
	assertCode(t, err, "validation_failed")

	res, err := e.svc.ChangePassword(e.ctx, actor, service.PasswordInput{Current: seed.DemoPassword, New: "Новый-пароль-2026"})
	if err != nil {
		t.Fatal(err)
	}
	for _, old := range []string{first.Token, second.Token} {
		if _, err := e.svc.Authenticate(e.ctx, old); err == nil {
			t.Fatal("старая сессия должна быть отозвана")
		}
	}
	e.actorOf(res.Token)
	if _, err := e.svc.Login(e.ctx, "+79990000001", seed.DemoPassword, false, privacyConsent(t), service.ConsentMeta{}); err == nil {
		t.Fatal("старый пароль не должен работать")
	}
	e.login("+79990000001", "Новый-пароль-2026")
}

func TestLogoutAllRevokesEverySession(t *testing.T) {
	e := newEnv(t)
	a, b := e.login("+79990000006", seed.DemoPassword), e.login("+79990000006", seed.DemoPassword)
	if err := e.svc.LogoutAll(e.ctx, e.actorOf(a.Token)); err != nil {
		t.Fatal(err)
	}
	for _, tok := range []string{a.Token, b.Token} {
		if _, err := e.svc.Authenticate(e.ctx, tok); err == nil {
			t.Fatal("сессия должна быть отозвана")
		}
	}
	e.login("+79990000006", seed.DemoPassword)
}

func TestLoginIsThrottled(t *testing.T) {
	e := newEnv(t)
	e.svc.Limiter = system.NewRateLimiterWithClock(e.clock.Now)
	ctx := service.WithMeta(e.ctx, service.RequestMeta{IP: "198.51.100.9"})
	var last error
	for i := 0; i < 31; i++ {
		_, last = e.svc.Login(ctx, "+79990000001", "wrong-pass1", false, nil, service.ConsentMeta{})
	}
	de := assertCode(t, last, "rate_limited")
	if de.RetryAfter <= 0 {
		t.Fatalf("retry-after = %v", de.RetryAfter)
	}
	if _, err := e.svc.Login(ctx, "+79990000001", seed.DemoPassword, false, privacyConsent(t), service.ConsentMeta{}); err == nil {
		t.Fatal("правильный пароль не должен обходить лимит")
	}
	other := service.WithMeta(e.ctx, service.RequestMeta{IP: "198.51.100.77"})
	if _, err := e.svc.Login(other, "+79990000001", seed.DemoPassword, false, privacyConsent(t), service.ConsentMeta{}); err != nil {
		t.Fatalf("другой адрес не должен быть заблокирован: %v", err)
	}
	e.clock.Advance(16 * time.Minute)
	if _, err := e.svc.Login(ctx, "+79990000001", seed.DemoPassword, false, privacyConsent(t), service.ConsentMeta{}); err != nil {
		t.Fatalf("после окна вход должен работать: %v", err)
	}
}

func TestInvitationLifecycle(t *testing.T) {
	e := newEnv(t)
	signer, accountant := e.client(seed.UserMayakSigner), e.client(seed.UserMayakAccountant)
	in := service.InviteInput{FullName: "Дмитрий Новиков", Position: "Финансовый директор", Phone: "+7 900 111-22-33",
		Rights: service.Rights{CanSubmit: true}}

	if _, err := e.svc.Invite(e.ctx, accountant, in); err == nil {
		t.Fatal("сотрудник без права подписи не должен приглашать")
	}
	if _, err := e.svc.Invite(e.ctx, signer, service.InviteInput{FullName: "Д", Phone: "123"}); err == nil {
		t.Fatal("пустые права и неверный телефон должны отклоняться")
	}
	inv, err := e.svc.Invite(e.ctx, signer, in)
	if err != nil || inv.Token == "" || inv.Invitation.Status != "PENDING" {
		t.Fatalf("invite = %+v %v", inv, err)
	}
	if !inv.Invitation.Permissions.CanPrepare || !inv.Invitation.Permissions.CanSubmit || inv.Invitation.Permissions.CanSign {
		t.Fatalf("права должны быть нормализованы: %+v", inv.Invitation.Permissions)
	}
	if _, err := e.svc.Invite(e.ctx, signer, in); err == nil {
		t.Fatal("повторное приглашение на тот же номер должно отклоняться")
	} else {
		assertCode(t, err, "invitation_exists")
	}
	if _, err := e.svc.Invite(e.ctx, signer, service.InviteInput{FullName: "Иван Петров", Phone: "+79990000006", Rights: service.Rights{CanPrepare: true}}); err == nil {
		t.Fatal("номер существующего пользователя должен отклоняться")
	} else {
		assertCode(t, err, "phone_taken")
	}

	team, err := e.svc.Team(e.ctx, signer)
	if err != nil || len(team.Invitations) != 1 || !team.CanManage {
		t.Fatalf("team = %+v %v", team, err)
	}
	if t2, _ := e.svc.Team(e.ctx, accountant); len(t2.Invitations) != 0 || t2.CanManage {
		t.Fatalf("сотрудник не должен видеть приглашения: %+v", t2)
	}

	preview, err := e.svc.InspectInvitation(e.ctx, inv.Token)
	if err != nil || preview.CompanyName != "ООО «Пекарня Маяк»" || preview.Phone == "+79001112233" {
		t.Fatalf("preview = %+v %v", preview, err)
	}

	resent, err := e.svc.ResendInvitation(e.ctx, signer, inv.Invitation.ID)
	if err != nil || resent.Token == inv.Token {
		t.Fatalf("resend = %+v %v", resent, err)
	}
	if _, err := e.svc.InspectInvitation(e.ctx, inv.Token); err == nil {
		t.Fatal("прежняя ссылка должна перестать работать")
	} else {
		assertCode(t, err, "invitation_invalid")
	}

	meta := service.ConsentMeta{IP: "203.0.113.5"}
	if _, err := e.svc.AcceptInvitation(e.ctx, service.AcceptInput{Token: resent.Token, Password: "Dmitry-2026-pass"}, meta); err == nil {
		t.Fatal("без согласия принять приглашение нельзя")
	}
	if _, err := e.svc.AcceptInvitation(e.ctx, service.AcceptInput{Token: resent.Token, Password: "short", Consent: privacyConsent(t)}, meta); err == nil {
		t.Fatal("слабый пароль должен отклоняться")
	}
	res, err := e.svc.AcceptInvitation(e.ctx, service.AcceptInput{Token: resent.Token, Password: "Dmitry-2026-pass", Consent: privacyConsent(t)}, meta)
	if err != nil {
		t.Fatal(err)
	}
	actor := e.actorOf(res.Token)
	if actor.CompanyID != seed.CompanyMayak || !actor.CanSubmit || !actor.CanPrepare || actor.CanSign {
		t.Fatalf("actor = %+v", actor)
	}
	if _, err := e.svc.AcceptInvitation(e.ctx, service.AcceptInput{Token: resent.Token, Password: "Dmitry-2026-pass", Consent: privacyConsent(t)}, meta); err == nil {
		t.Fatal("приглашение нельзя использовать повторно")
	}
	e.login("+79001112233", "Dmitry-2026-pass")

	n, err := e.svc.ListNotifications(e.ctx, signer, 0, 10)
	if err != nil || n.Unread == 0 || n.Items[0].Kind != service.NotifInviteAccepted {
		t.Fatalf("подписант должен получить уведомление: %+v %v", n, err)
	}

	cancelled, err := e.svc.Invite(e.ctx, signer, service.InviteInput{FullName: "Ольга Ветрова", Phone: "+79002223344", Rights: service.Rights{CanPrepare: true}})
	if err != nil {
		t.Fatal(err)
	}
	if err := e.svc.CancelInvitation(e.ctx, signer, cancelled.Invitation.ID); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.InspectInvitation(e.ctx, cancelled.Token); err == nil {
		t.Fatal("отменённое приглашение должно быть недействительным")
	}
}

func TestExpiredInvitationIsRejected(t *testing.T) {
	e := newEnv(t)
	signer := e.client(seed.UserMayakSigner)
	inv, err := e.svc.Invite(e.ctx, signer, service.InviteInput{FullName: "Пётр Сидоров", Phone: "+79003334455", Rights: service.Rights{CanPrepare: true}})
	if err != nil {
		t.Fatal(err)
	}
	e.clock.Advance(73 * time.Hour)
	if _, err := e.svc.InspectInvitation(e.ctx, inv.Token); err == nil {
		t.Fatal("просроченное приглашение должно быть недействительным")
	}
	again, err := e.svc.Invite(e.ctx, signer, service.InviteInput{FullName: "Пётр Сидоров", Phone: "+79003334455", Rights: service.Rights{CanPrepare: true}})
	if err != nil || again.Token == inv.Token {
		t.Fatalf("после истечения можно пригласить заново: %+v %v", again, err)
	}
}

func TestRevokingAccessEndsSessionsAndLogin(t *testing.T) {
	e := newEnv(t)
	signer := e.client(seed.UserMayakSigner)
	session := e.login("+79990000008", seed.DemoPassword)

	if err := e.svc.RevokeEmployee(e.ctx, signer, seed.UserMayakSigner); err == nil {
		t.Fatal("нельзя отозвать собственный доступ")
	} else {
		assertCode(t, err, "self_revoke")
	}
	if err := e.svc.RevokeEmployee(e.ctx, e.client(seed.UserMayak), seed.UserMayakAccountant); err == nil {
		t.Fatal("без права подписи отзывать доступ нельзя")
	}
	if err := e.svc.RevokeEmployee(e.ctx, e.client(seed.UserVertikalSigner), seed.UserMayakAccountant); err == nil {
		t.Fatal("чужая компания не должна находить сотрудника")
	}
	if err := e.svc.RevokeEmployee(e.ctx, signer, seed.UserMayakAccountant); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.Authenticate(e.ctx, session.Token); err == nil {
		t.Fatal("сессия отозванного сотрудника должна закончиться")
	}
	if _, err := e.svc.Login(e.ctx, "+79990000008", seed.DemoPassword, false, privacyConsent(t), service.ConsentMeta{}); err == nil {
		t.Fatal("отозванный сотрудник не должен входить")
	}
	team, _ := e.svc.Team(e.ctx, signer)
	for _, m := range team.Employees {
		if m.ID == seed.UserMayakAccountant {
			t.Fatal("отозванный сотрудник не должен быть в списке")
		}
	}
	if _, err := e.svc.DemoSession(e.ctx, seed.UserMayakAccountant); err == nil {
		t.Fatal("демо-вход отозванного сотрудника должен отклоняться")
	}
}

func TestLastSignerIsProtected(t *testing.T) {
	e := newEnv(t)
	signer := e.client(seed.UserMayakSigner)
	_, err := e.svc.UpdateEmployeeRights(e.ctx, signer, seed.UserMayakSigner, service.Rights{CanPrepare: true, CanSubmit: true})
	assertCode(t, err, "last_signer")

	granted, err := e.svc.UpdateEmployeeRights(e.ctx, signer, seed.UserMayak, service.Rights{CanSign: true})
	if err != nil || !granted.Permissions.CanSign || !granted.Permissions.CanAccept {
		t.Fatalf("granted = %+v %v", granted, err)
	}
	if _, err := e.svc.UpdateEmployeeRights(e.ctx, signer, seed.UserMayakSigner, service.Rights{CanPrepare: true}); err != nil {
		t.Fatalf("после появления второго подписанта право можно снять: %v", err)
	}
	n, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserMayak), 0, 10)
	if n.Unread == 0 || n.Items[0].Kind != service.NotifRightsChanged {
		t.Fatalf("сотрудник должен узнать об изменении прав: %+v", n)
	}
	if got := e.actorOf(e.login("+79990000001", seed.DemoPassword).Token); !got.CanSign {
		t.Fatalf("права читаются при каждом запросе: %+v", got)
	}
}

func TestRightsChangeTakesEffectWithoutNewLogin(t *testing.T) {
	e := newEnv(t)
	signer := e.client(seed.UserMayakSigner)
	session := e.login("+79990000008", seed.DemoPassword)
	if e.actorOf(session.Token).CanSubmit {
		t.Fatal("у бухгалтера нет права подачи")
	}
	if _, err := e.svc.UpdateEmployeeRights(e.ctx, signer, seed.UserMayakAccountant, service.Rights{CanPrepare: true, CanSubmit: true}); err != nil {
		t.Fatal(err)
	}
	if !e.actorOf(session.Token).CanSubmit {
		t.Fatal("новое право должно действовать в той же сессии")
	}
}

func TestCompanyAuditTrailIsSignerOnlyAndAppendOnlyInService(t *testing.T) {
	e := newEnv(t)
	signer := e.client(seed.UserMayakSigner)
	e.login("+79990000006", seed.DemoPassword)
	if _, err := e.svc.Invite(e.ctx, signer, service.InviteInput{FullName: "Анна Ким", Phone: "+79004445566", Rights: service.Rights{CanPrepare: true}}); err != nil {
		t.Fatal(err)
	}
	items, err := e.svc.CompanyAudit(e.ctx, signer)
	if err != nil || len(items) < 2 {
		t.Fatalf("audit = %+v %v", items, err)
	}
	actions := map[string]bool{}
	for _, it := range items {
		actions[it.Action] = true
		if it.Actor == "" {
			t.Fatalf("в записи должен быть исполнитель: %+v", it)
		}
	}
	if !actions["auth.login"] || !actions["employee.invited"] {
		t.Fatalf("actions = %v", actions)
	}
	if _, err := e.svc.CompanyAudit(e.ctx, e.client(seed.UserMayakAccountant)); err == nil {
		t.Fatal("журнал только для подписанта")
	}
	if _, err := e.svc.CompanyAudit(e.ctx, e.client(seed.UserManager1)); err == nil {
		t.Fatal("сотрудник банка не читает журнал компании")
	}
}

func TestInvitedEmployeeIsScopedToTheirCompany(t *testing.T) {
	e := newEnv(t)
	inv, err := e.svc.Invite(e.ctx, e.client(seed.UserVertikalSigner), service.InviteInput{FullName: "Мила Ким", Phone: "+79005556677", Rights: service.Rights{CanPrepare: true}})
	if err != nil {
		t.Fatal(err)
	}
	res, err := e.svc.AcceptInvitation(e.ctx, service.AcceptInput{Token: inv.Token, Password: "Mila-2026-pass", Consent: privacyConsent(t)}, service.ConsentMeta{})
	if err != nil {
		t.Fatal(err)
	}
	actor := e.actorOf(res.Token)
	mayak := e.client(seed.UserMayak)
	v := e.draft(mayak, seed.ProdCreditUnsecured, baseForm(1_200_000, 24))
	if _, err := e.svc.GetApplication(e.ctx, actor, v.ID); err == nil || !isNotFound(err) {
		t.Fatalf("чужая заявка не должна открываться: %v", err)
	}
	if actor.Role != domain.RoleEntrepreneur {
		t.Fatal("приглашённый — предприниматель")
	}
}

func isNotFound(err error) bool {
	de, ok := domain.AsError(err)
	return ok && de.Kind == domain.KindNotFound
}
