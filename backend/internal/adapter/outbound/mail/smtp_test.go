package mail

import (
	"bufio"
	"context"
	"encoding/base64"
	"mime"
	"net"
	"strings"
	"testing"
	"time"
)

type capture struct {
	from, rcpt string
	data       string
}

func fakeServer(t *testing.T) (string, string, <-chan capture) {
	t.Helper()
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { ln.Close() })
	out := make(chan capture, 1)
	go func() {
		conn, err := ln.Accept()
		if err != nil {
			return
		}
		defer conn.Close()
		rd := bufio.NewReader(conn)
		write := func(s string) { _, _ = conn.Write([]byte(s + "\r\n")) }
		write("220 test ESMTP")
		var c capture
		inData := false
		var data strings.Builder
		for {
			line, err := rd.ReadString('\n')
			if err != nil {
				return
			}
			line = strings.TrimRight(line, "\r\n")
			if inData {
				if line == "." {
					c.data = data.String()
					inData = false
					write("250 queued")
					continue
				}
				data.WriteString(line + "\n")
				continue
			}
			switch {
			case strings.HasPrefix(line, "EHLO"), strings.HasPrefix(line, "HELO"):
				write("250 test")
			case strings.HasPrefix(line, "MAIL FROM:"):
				c.from = line
				write("250 ok")
			case strings.HasPrefix(line, "RCPT TO:"):
				c.rcpt = line
				write("250 ok")
			case line == "DATA":
				inData = true
				write("354 go")
			case line == "QUIT":
				write("221 bye")
				out <- c
				return
			default:
				write("250 ok")
			}
		}
	}()
	host, port, _ := net.SplitHostPort(ln.Addr().String())

	return host, port, out
}

func TestSendDeliversUTF8MessageWithSafeHeaders(t *testing.T) {
	host, port, got := fakeServer(t)
	m := SMTP{Host: host, Port: port, From: "kabinet@alfa-demo.local", Timeout: 5 * time.Second}
	if err := m.Send(context.Background(), "anna@example.com", "Заявка одобрена\r\nBcc: evil@example.com", "Здравствуйте, Анна!\nОткрыть в кабинете."); err != nil {
		t.Fatal(err)
	}
	select {
	case c := <-got:
		if !strings.Contains(c.from, "kabinet@alfa-demo.local") || !strings.Contains(c.rcpt, "anna@example.com") {
			t.Fatalf("envelope = %+v", c)
		}
		head, body, _ := strings.Cut(c.data, "\n\n")
		if strings.Contains(head, "\nBcc:") || !strings.Contains(head, "Content-Type: text/plain; charset=UTF-8") {
			t.Fatalf("headers = %q", head)
		}
		var subject string
		for _, line := range strings.Split(head, "\n") {
			if strings.HasPrefix(line, "Subject: ") {
				subject, _ = new(mime.WordDecoder).DecodeHeader(strings.TrimPrefix(line, "Subject: "))
			}
		}
		if !strings.HasPrefix(subject, "Заявка одобрена") {
			t.Fatalf("subject = %q", subject)
		}
		decoded, err := base64.StdEncoding.DecodeString(strings.ReplaceAll(strings.TrimSpace(body), "\n", ""))
		if err != nil || !strings.Contains(string(decoded), "Здравствуйте, Анна!") {
			t.Fatalf("body = %q %v", decoded, err)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("сообщение не дошло")
	}
}

func TestSendRejectsBadRecipientAndUnreachableServer(t *testing.T) {
	m := SMTP{Host: "127.0.0.1", Port: "1", From: "a@b.c", Timeout: time.Second}
	if err := m.Send(context.Background(), "bad\r\nrcpt@example.com", "s", "b"); err == nil {
		t.Fatal("некорректный получатель")
	}
	if err := m.Send(context.Background(), "ok@example.com", "s", "b"); err == nil {
		t.Fatal("недоступный сервер должен давать ошибку для повтора")
	}
}
