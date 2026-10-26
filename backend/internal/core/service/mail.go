package service

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

const (
	mailMaxAttempts = 8
	mailLease       = 2 * time.Minute
	mailBaseDelay   = time.Minute
	mailHourlyLimit = 20
)

var mailText = map[string]string{
	NotifInfoRequested:    "Банку нужны дополнительные сведения по вашей заявке.",
	NotifApproved:         "По вашей заявке принято решение. Условия готовы к проверке.",
	NotifCounter:          "По вашей заявке принято решение: банк предлагает другие условия.",
	NotifRejected:         "По вашей заявке принято решение.",
	NotifSignatureHandoff: "Вам передали заявку на подпись.",
	NotifDisbursed:        "По заявке завершена выдача.",
	NotifBankMessage:      "У вас новое сообщение от банка.",
	NotifClientMessage:    "У вас новое сообщение от клиента.",
	NotifReviewQueued:     "Появилась новая заявка на ручное рассмотрение.",
	NotifClientAnswered:   "Клиент ответил на запрос сведений.",
	NotifTechFailure:      "Автоматическая проверка заявки завершилась ошибкой.",
}

// enqueueMail ставит письмо в очередь в той же транзакции, что и уведомление. В письме нет сумм,
// причин отказа и данных компании — только напоминание о действии и ссылка в кабинет.
func (s *Service) enqueueMail(ctx context.Context, r port.Repos, u domain.User, n notice, notificationID string) error {
	if !s.cfg.MailEnabled || u.Email == "" {
		return nil
	}
	st, err := r.Notifications.Settings(ctx, u.ID)
	if err != nil || !st.EmailEnabled {
		return err
	}
	now := s.Clock.Now()
	if count, err := r.Mail.CountSince(ctx, u.ID, now.Add(-time.Hour)); err != nil || count >= mailHourlyLimit {
		return err
	}
	text := mailText[n.Kind]
	if text == "" {
		text = n.Title + "."
	}
	link := strings.TrimRight(s.cfg.PublicURL, "/") + n.Link
	body := "Здравствуйте, " + u.FullName + "!\n\n" + text + "\n\n"
	if s.cfg.PublicURL != "" && n.Link != "" {
		body += "Открыть в кабинете: " + link + "\n\n"
	}
	body += "Подробности, суммы и условия — только в кабинете.\nЭто автоматическое письмо учебного прототипа, отвечать на него не нужно."

	return r.Mail.Enqueue(ctx, domain.MailMessage{ID: s.IDs.NewID(), UserID: u.ID, To: u.Email, Subject: n.Title, Body: body,
		NotificationID: notificationID, NextAttemptAt: now, CreatedAt: now})
}

// RunMail отправляет одно письмо из очереди. Доставка «как минимум один раз»: потерянный ответ SMTP может дать повтор.
func (s *Service) RunMail(ctx context.Context) (bool, error) {
	if s.Mailer == nil {
		return false, nil
	}
	repo := s.Store.Repos().Mail
	now := s.Clock.Now()
	m, err := repo.Claim(ctx, now, mailLease)
	if errors.Is(err, domain.ErrNotFound) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	sendErr := s.Mailer.Send(ctx, m.To, m.Subject, m.Body)
	done := s.Clock.Now()
	switch {
	case sendErr == nil:
		return true, repo.MarkSent(ctx, m.ID, done)
	case m.Attempts >= mailMaxAttempts:
		return true, repo.MarkFailed(ctx, m.ID, done, sendErr.Error())
	}
	delay := mailBaseDelay << (m.Attempts - 1)

	return true, repo.Retry(ctx, m.ID, done.Add(delay), sendErr.Error())
}
