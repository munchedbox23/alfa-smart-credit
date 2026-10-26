package assistant

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

const maxReplyBytes = 64 << 10

const unavailableReply = "Ассистент временно недоступен. Статус заявки и подтверждённые условия можно проверить в кабинете. Попробуйте задать вопрос позже."

type HTTP struct {
	endpoint string
	client   *http.Client
}

func NewHTTP(baseURL string, timeout time.Duration) (*HTTP, error) {
	u, err := url.Parse(strings.TrimRight(baseURL, "/"))
	if err != nil || u == nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return nil, fmt.Errorf("ASSISTANT_BASE_URL: ожидается http(s) URL сервиса")
	}
	if timeout <= 0 {
		return nil, errors.New("ASSISTANT_TIMEOUT_SECONDS: требуется положительное время")
	}
	return &HTTP{endpoint: strings.TrimRight(u.String(), "/") + "/chat", client: &http.Client{Timeout: timeout}}, nil
}

func fallback() port.AssistantReply {
	return port.AssistantReply{Reply: unavailableReply, Source: "fallback", Fallback: true}
}

func (h *HTTP) Reply(ctx context.Context, userID, message, sessionID string) (port.AssistantReply, error) {
	payload := struct {
		UserID    string `json:"user_id"`
		Message   string `json:"message"`
		SessionID string `json:"session_id,omitempty"`
	}{UserID: userID, Message: message, SessionID: sessionID}
	body, err := json.Marshal(payload)
	if err != nil {
		return fallback(), nil
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, h.endpoint, bytes.NewReader(body))
	if err != nil {
		return fallback(), nil
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := h.client.Do(req)
	if err != nil {
		return fallback(), nil
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fallback(), nil
	}
	var result struct {
		Reply     string       `json:"reply"`
		SessionID string       `json:"session_id"`
		Source    string       `json:"source"`
		Evidence  *rawEvidence `json:"evidence"`
	}
	dec := json.NewDecoder(io.LimitReader(resp.Body, maxReplyBytes+1))
	if err := dec.Decode(&result); err != nil || result.Source != "mock" || strings.TrimSpace(result.Reply) == "" || result.SessionID == "" {
		return fallback(), nil
	}
	if len(result.Reply) > maxReplyBytes {
		return fallback(), nil
	}
	return port.AssistantReply{Reply: result.Reply, SessionID: result.SessionID, Source: result.Source, Evidence: result.Evidence.clean()}, nil
}
