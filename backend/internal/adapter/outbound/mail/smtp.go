package mail

import (
	"context"
	"crypto/tls"
	"encoding/base64"
	"errors"
	"fmt"
	"mime"
	"net"
	"net/mail"
	"net/smtp"
	"strings"
	"time"
)

type SMTP struct {
	Host     string
	Port     string
	From     string
	Username string
	Password string
	StartTLS bool
	Timeout  time.Duration
}

func (c SMTP) timeout() time.Duration {
	if c.Timeout > 0 {
		return c.Timeout
	}

	return 15 * time.Second
}

func clean(s string) string {
	return strings.NewReplacer("\r", " ", "\n", " ").Replace(s)
}

func wrap76(s string) string {
	var b strings.Builder
	for len(s) > 76 {
		b.WriteString(s[:76] + "\r\n")
		s = s[76:]
	}
	b.WriteString(s)

	return b.String()
}

func (c SMTP) message(to, subject, body string) []byte {
	from := mail.Address{Address: c.From}
	headers := []string{
		"From: " + from.String(),
		"To: " + clean(to),
		"Subject: " + mime.QEncoding.Encode("utf-8", clean(subject)),
		"Date: " + time.Now().UTC().Format(time.RFC1123Z),
		"MIME-Version: 1.0",
		"Content-Type: text/plain; charset=UTF-8",
		"Content-Transfer-Encoding: base64",
		"Auto-Submitted: auto-generated",
	}

	return []byte(strings.Join(headers, "\r\n") + "\r\n\r\n" + wrap76(base64.StdEncoding.EncodeToString([]byte(body))) + "\r\n")
}

// Send отправляет одно письмо. Ответы и адреса очищаются от переводов строк, чтобы нельзя было подставить заголовки.
func (c SMTP) Send(ctx context.Context, to, subject, body string) error {
	if _, err := mail.ParseAddress(to); err != nil || strings.ContainsAny(to, "\r\n") {
		return errors.New("некорректный адрес получателя")
	}
	dialer := net.Dialer{Timeout: c.timeout()}
	conn, err := dialer.DialContext(ctx, "tcp", net.JoinHostPort(c.Host, c.Port))
	if err != nil {
		return fmt.Errorf("smtp: подключение: %w", err)
	}
	_ = conn.SetDeadline(time.Now().Add(c.timeout()))
	client, err := smtp.NewClient(conn, c.Host)
	if err != nil {
		conn.Close()
		return fmt.Errorf("smtp: приветствие: %w", err)
	}
	defer client.Close()
	if c.StartTLS {
		if err := client.StartTLS(&tls.Config{ServerName: c.Host, MinVersion: tls.VersionTLS12}); err != nil {
			return fmt.Errorf("smtp: starttls: %w", err)
		}
	}
	if c.Username != "" {
		if err := client.Auth(smtp.PlainAuth("", c.Username, c.Password, c.Host)); err != nil {
			return fmt.Errorf("smtp: вход: %w", err)
		}
	}
	if err := client.Mail(c.From); err != nil {
		return fmt.Errorf("smtp: отправитель: %w", err)
	}
	if err := client.Rcpt(to); err != nil {
		return fmt.Errorf("smtp: получатель: %w", err)
	}
	w, err := client.Data()
	if err != nil {
		return fmt.Errorf("smtp: data: %w", err)
	}
	if _, err := w.Write(c.message(to, subject, body)); err != nil {
		return fmt.Errorf("smtp: запись: %w", err)
	}
	if err := w.Close(); err != nil {
		return fmt.Errorf("smtp: завершение: %w", err)
	}

	return client.Quit()
}
