package service_test

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

type sentMail struct{ to, subject, body string }

type fakeMailer struct {
	sent []sentMail
	fail error
}

func (f *fakeMailer) Send(_ context.Context, to, subject, body string) error {
	if f.fail != nil {
		return f.fail
	}
	f.sent = append(f.sent, sentMail{to, subject, body})
	return nil
}

func mailEnv(t *testing.T) (*env, *fakeMailer) {
	t.Helper()
	e := newEnv(t)
	m := &fakeMailer{}
	deps := e.svc.Deps
	deps.Mailer = m
	e.svc = service.New(deps, service.Config{AssessmentMode: "RULES_ONLY", MaxAttempts: 2, MailEnabled: true, PublicURL: "https://cabinet.example/"})
	return e, m
}

func drainMail(t *testing.T, e *env) {
	t.Helper()
	for i := 0; i < 20; i++ {
		did, err := e.svc.RunMail(e.ctx)
		if err != nil {
			t.Fatal(err)
		}
		if !did {
			return
		}
	}
}

func TestImportantNotificationsAreDuplicatedByEmail(t *testing.T) {
	e, mailer := mailEnv(t)
	anna, ivan := e.client(seed.UserMayak), e.client(seed.UserMayakSigner)

	if _, err := e.svc.UpdateNotificationSettings(e.ctx, anna, service.NotificationSettingsView{EmailEnabled: true}); err == nil {
		t.Fatal("без адреса письма не включаются")
	}
	for _, bad := range []string{"not-an-email", "a@b", "Анна <anna@example.com>", "anna@example.com\r\nBcc: x@y.z"} {
		if _, err := e.svc.UpdateNotificationSettings(e.ctx, anna, service.NotificationSettingsView{Email: bad, EmailEnabled: true}); err == nil {
			t.Fatalf("адрес %q должен быть отклонён", bad)
		}
	}
	st, err := e.svc.UpdateNotificationSettings(e.ctx, anna, service.NotificationSettingsView{Email: "anna@example.com", EmailEnabled: true})
	if err != nil || !st.EmailEnabled || st.Email != "anna@example.com" || !st.EmailAvailable {
		t.Fatalf("settings = %+v %v", st, err)
	}

	v := e.submit(e.client(seed.UserMayak), e.draft(anna, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	drainMail(t, e)
	if len(mailer.sent) != 1 {
		t.Fatalf("письмо получает только тот, кто его включил: %+v", mailer.sent)
	}
	m := mailer.sent[0]
	if m.to != "anna@example.com" || m.subject != "Заявка одобрена" || !strings.Contains(m.body, "Здравствуйте, Анна Кузнецова") ||
		!strings.Contains(m.body, "https://cabinet.example/cabinet/applications/"+v.ID) {
		t.Fatalf("mail = %+v", m)
	}
	for _, secret := range []string{"1 200 000", "1200000", "Пекарня", "24 мес"} {
		if strings.Contains(m.body, secret) {
			t.Fatalf("в письме не должно быть данных заявки (%q): %s", secret, m.body)
		}
	}

	if _, err := e.svc.HandOffOffer(e.ctx, anna, service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.UpdateNotificationSettings(e.ctx, ivan, service.NotificationSettingsView{Email: "ivan@example.com"}); err != nil {
		t.Fatal(err)
	}
	drainMail(t, e)
	if len(mailer.sent) != 1 {
		t.Fatalf("у Ивана почта выключена: %+v", mailer.sent)
	}
	if _, err := e.svc.UpdateNotificationSettings(e.ctx, anna, service.NotificationSettingsView{Email: "anna@example.com", EmailEnabled: false}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.SignContract(e.ctx, e.client(seed.UserMayakSigner), service.OfferActionInput{ID: v.ID}); err != nil {
		t.Fatal(err)
	}
	e.work()
	drainMail(t, e)
	if len(mailer.sent) != 1 {
		t.Fatalf("после отключения писем нет: %+v", mailer.sent)
	}
}

func TestUnimportantNotificationsAreNotMailed(t *testing.T) {
	e, mailer := mailEnv(t)
	signer := e.client(seed.UserMayakSigner)
	if _, err := e.svc.UpdateNotificationSettings(e.ctx, e.client(seed.UserMayak), service.NotificationSettingsView{Email: "anna@example.com", EmailEnabled: true}); err != nil {
		t.Fatal(err)
	}
	if _, err := e.svc.UpdateEmployeeRights(e.ctx, signer, seed.UserMayak, service.Rights{CanPrepare: true, CanSubmit: true}); err != nil {
		t.Fatal(err)
	}
	drainMail(t, e)
	if len(mailer.sent) != 0 {
		t.Fatalf("уведомление о правах не важное: %+v", mailer.sent)
	}
}

func TestMailRetriesWithBackoffAndGivesUp(t *testing.T) {
	e, mailer := mailEnv(t)
	anna := e.client(seed.UserMayak)
	if _, err := e.svc.UpdateNotificationSettings(e.ctx, anna, service.NotificationSettingsView{Email: "anna@example.com", EmailEnabled: true}); err != nil {
		t.Fatal(err)
	}
	e.submit(anna, e.draft(anna, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()

	mailer.fail = errors.New("smtp недоступен")
	if did, err := e.svc.RunMail(e.ctx); err != nil || !did {
		t.Fatalf("первая попытка: %v %v", did, err)
	}
	if did, _ := e.svc.RunMail(e.ctx); did {
		t.Fatal("повтор должен ждать задержку")
	}
	e.clock.Advance(90 * time.Second)
	if did, _ := e.svc.RunMail(e.ctx); !did {
		t.Fatal("после задержки повторяем")
	}
	mailer.fail = nil
	e.clock.Advance(3 * time.Minute)
	if did, _ := e.svc.RunMail(e.ctx); !did || len(mailer.sent) != 1 {
		t.Fatalf("после восстановления письмо уходит: %+v", mailer.sent)
	}
	if did, _ := e.svc.RunMail(e.ctx); did {
		t.Fatal("отправленное письмо не повторяется")
	}

}

func TestMailGivesUpAfterTheLastAttempt(t *testing.T) {
	e, mailer := mailEnv(t)
	anna := e.client(seed.UserMayak)
	if _, err := e.svc.UpdateNotificationSettings(e.ctx, anna, service.NotificationSettingsView{Email: "anna@example.com", EmailEnabled: true}); err != nil {
		t.Fatal(err)
	}
	e.submit(anna, e.draft(anna, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	mailer.fail = errors.New("smtp недоступен")
	attempts := 0
	for i := 0; i < 20; i++ {
		e.clock.Advance(3 * time.Hour)
		if did, _ := e.svc.RunMail(e.ctx); did {
			attempts++
		}
	}
	if attempts != 8 {
		t.Fatalf("попыток отправки: %d, ожидалось 8", attempts)
	}
	mailer.fail = nil
	e.clock.Advance(24 * time.Hour)
	if did, _ := e.svc.RunMail(e.ctx); did {
		t.Fatal("после исчерпания попыток письмо не отправляется")
	}
}
