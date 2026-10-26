package service

import (
	"context"
	"encoding/json"
	"sort"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type DurationStat struct {
	AverageSeconds *float64 `json:"average_seconds"`
	MedianSeconds  *float64 `json:"median_seconds"`
	Count          int      `json:"count"`
}

type Metrics struct {
	From                   time.Time    `json:"date_from"`
	To                     time.Time    `json:"date_to"`
	CalculatedAt           time.Time    `json:"calculated_at"`
	SubmittedCount         int          `json:"submitted_count"`
	CompletedCount         int          `json:"completed_count"`
	AutomaticCompleted     int          `json:"automatic_completed_count"`
	AutomaticDecisionShare *float64     `json:"automatic_decision_share"`
	DecisionTime           DurationStat `json:"decision_time_seconds"`
	ClientWait             DurationStat `json:"client_wait_seconds"`
	ReviewTime             DurationStat `json:"review_time_seconds"`
	Synthetic              bool         `json:"synthetic"`
}

func stat(v []float64) DurationStat {
	st := DurationStat{Count: len(v)}
	if len(v) == 0 {
		return st
	}
	sort.Float64s(v)
	sum := 0.0
	for _, x := range v {
		sum += x
	}
	avg := sum / float64(len(v))
	med := v[len(v)/2]
	if len(v)%2 == 0 {
		med = (v[len(v)/2-1] + v[len(v)/2]) / 2
	}
	st.AverageSeconds, st.MedianSeconds = &avg, &med
	return st
}

func (s *Service) Metrics(ctx context.Context, a Actor, from, to time.Time) (Metrics, error) {
	if !a.isManager() {
		return Metrics{}, domain.Forbidden()
	}
	if !to.After(from) {
		return Metrics{}, domain.Validation(domain.FieldError{Field: "date_to", Code: "invalid", Message: "date_to должна быть позже date_from"})
	}
	r := s.Store.Repos()
	now := s.Clock.Now()
	apps, err := r.Applications.ListSubmittedBetween(ctx, from, to)
	if err != nil {
		return Metrics{}, err
	}
	m := Metrics{From: from, To: to, CalculatedAt: now, Synthetic: true}
	var decisionT, waitT, reviewT []float64
	for _, app := range apps {
		if app.SubmittedAt == nil {
			continue
		}
		m.SubmittedCount++
		if !app.Status.Terminal() {
			continue
		}
		d, err := r.Decisions.ByApplication(ctx, app.ID)
		if err != nil {
			continue
		}
		m.CompletedCount++
		if d.Source == domain.SourceAutomatic {
			m.AutomaticCompleted++
		}
		total := d.DecidedAt.Sub(*app.SubmittedAt).Seconds()
		wait := s.clientWait(ctx, app.ID, d.DecidedAt)
		decisionT = append(decisionT, total)
		waitT = append(waitT, wait)
		reviewT = append(reviewT, total-wait)
	}
	if m.CompletedCount > 0 {
		share := 100 * float64(m.AutomaticCompleted) / float64(m.CompletedCount)
		m.AutomaticDecisionShare = &share
	}
	m.DecisionTime, m.ClientWait, m.ReviewTime = stat(decisionT), stat(waitT), stat(reviewT)
	return m, nil
}

func (s *Service) clientWait(ctx context.Context, appID string, until time.Time) float64 {
	evs, err := s.Store.Repos().Events.ListByApplication(ctx, appID)
	if err != nil {
		return 0
	}
	var total float64
	var start *time.Time
	for _, e := range evs {
		e := e
		if e.ToStatus == domain.StatusWaitingForClient && start == nil {
			start = &e.CreatedAt
		}
		if e.FromStatus == domain.StatusWaitingForClient && start != nil {
			total += e.CreatedAt.Sub(*start).Seconds()
			start = nil
		}
	}
	if start != nil {
		total += until.Sub(*start).Seconds()
	}
	return total
}

const assistantHistoryLimit = 60

type AssistantHistoryItem struct {
	ID        string          `json:"id"`
	Role      string          `json:"role"`
	Text      string          `json:"text"`
	Source    string          `json:"source,omitempty"`
	Evidence  json.RawMessage `json:"evidence,omitempty"`
	CreatedAt time.Time       `json:"created_at"`
}

type AssistantHistoryView struct {
	Items     []AssistantHistoryItem `json:"items"`
	SessionID string                 `json:"session_id,omitempty"`
}

func (s *Service) AssistantReply(ctx context.Context, a Actor, message, appID, sessionID string) (port.AssistantReply, error) {
	if !a.isClient() {
		return port.AssistantReply{}, domain.Forbidden()
	}
	message = strings.TrimSpace(message)
	if message == "" {
		return port.AssistantReply{}, domain.Validation(domain.FieldError{Field: "message", Code: "required", Message: "Введите сообщение"})
	}
	if len([]rune(message)) > 2000 {
		return port.AssistantReply{}, domain.Validation(domain.FieldError{Field: "message", Code: "too_long", Message: "Сообщение слишком длинное"})
	}
	if err := s.allow("assistant:"+a.UserID, 20, time.Minute); err != nil {
		return port.AssistantReply{}, err
	}
	var appContext string
	if appID != "" {
		view, err := s.GetApplication(ctx, a, appID)
		if err != nil {
			return port.AssistantReply{}, err
		}
		appContext = assistantContext(view)
	}
	if s.Assistant == nil {
		return port.AssistantReply{}, domain.Conflict("assistant_unavailable", "Ассистент пока не подключён")
	}
	reply, err := s.Assistant.Reply(ctx, a.UserID, withContext(appContext, message), sessionID)
	if err != nil {
		return reply, err
	}
	now := s.Clock.Now()
	history := s.Store.Repos().AssistantHistory
	session := reply.SessionID
	if err := history.Append(ctx, domain.AssistantMessage{ID: s.IDs.NewID(), UserID: a.UserID, SessionID: session, Role: "user", Text: message, CreatedAt: now}); err != nil {
		return reply, err
	}
	reply.Evidence = s.vetEvidence(ctx, a, reply.Evidence)
	var evidence []byte
	if reply.Evidence != nil {
		evidence, _ = json.Marshal(reply.Evidence)
	}
	err = history.Append(ctx, domain.AssistantMessage{ID: s.IDs.NewID(), UserID: a.UserID, SessionID: session, Role: "assistant", Text: reply.Reply,
		Source: reply.Source, Fallback: reply.Fallback, Evidence: evidence, CreatedAt: now.Add(time.Millisecond)})
	return reply, err
}

func (s *Service) AssistantHistory(ctx context.Context, a Actor) (AssistantHistoryView, error) {
	if !a.isClient() {
		return AssistantHistoryView{}, domain.Forbidden()
	}
	items, err := s.Store.Repos().AssistantHistory.List(ctx, a.UserID, assistantHistoryLimit)
	if err != nil {
		return AssistantHistoryView{}, err
	}
	out := AssistantHistoryView{Items: make([]AssistantHistoryItem, 0, len(items))}
	for _, m := range items {
		out.Items = append(out.Items, AssistantHistoryItem{ID: m.ID, Role: m.Role, Text: m.Text, Source: m.Source, Evidence: m.Evidence, CreatedAt: m.CreatedAt})
		if m.SessionID != "" && !m.Fallback {
			out.SessionID = m.SessionID
		}
	}
	return out, nil
}

func (s *Service) ClearAssistantHistory(ctx context.Context, a Actor) error {
	if !a.isClient() {
		return domain.Forbidden()
	}
	return s.Store.Repos().AssistantHistory.Clear(ctx, a.UserID)
}
