package service

import (
	"context"
	"sort"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type FunnelStep struct {
	Code         string `json:"code"`
	Title        string `json:"title"`
	Applications int    `json:"applications"`
}

type StageTime struct {
	Status         domain.Status `json:"status"`
	Title          string        `json:"title"`
	MedianMinutes  *float64      `json:"median_minutes"`
	AverageMinutes *float64      `json:"average_minutes"`
	Transitions    int           `json:"transitions"`
}

type OutcomeCount struct {
	Outcome   string `json:"outcome"`
	Decisions int    `json:"decisions"`
}

type Analytics struct {
	From            time.Time      `json:"date_from"`
	To              time.Time      `json:"date_to"`
	Funnel          []FunnelStep   `json:"funnel"`
	StageTimes      []StageTime    `json:"stage_times"`
	Automatic       []OutcomeCount `json:"automatic_outcomes"`
	Manual          []OutcomeCount `json:"manual_outcomes"`
	ManualRouted    int            `json:"manual_routed"`
	Overrides       int            `json:"manual_overrides"`
	CurrentStatuses map[string]int `json:"current_statuses"`
	DisbursedAmount money.Kopecks  `json:"disbursed_amount"`
	ReviewOverdue   int            `json:"review_overdue"`
	Synthetic       bool           `json:"synthetic"`
}

func statusTitleStage(st domain.Status) string {
	switch st {
	case domain.StatusSubmitted:
		return "Приём заявки"
	case domain.StatusAutoReview:
		return "Автоматическая проверка"
	case domain.StatusManualReview:
		return "Ручное рассмотрение"
	case domain.StatusWaitingForClient:
		return "Ожидание клиента"
	case domain.StatusApproved:
		return "Принятие и подписание"
	}
	return statusLabel(st)
}

func (s *Service) Analytics(ctx context.Context, a Actor, from, to time.Time) (Analytics, error) {
	if !a.isManager() {
		return Analytics{}, domain.Forbidden()
	}
	if !to.After(from) {
		return Analytics{}, domain.Validation(domain.FieldError{Field: "date_to", Code: "invalid", Message: "date_to должна быть позже date_from"})
	}
	r := s.Store.Repos()
	apps, err := r.Applications.ListSubmittedBetween(ctx, from, to)
	if err != nil {
		return Analytics{}, err
	}
	out := Analytics{From: from, To: to, Synthetic: true, CurrentStatuses: map[string]int{}, Funnel: []FunnelStep{}, StageTimes: []StageTime{},
		Automatic: []OutcomeCount{}, Manual: []OutcomeCount{}}
	var submitted, decided, approved, accepted, signed, disbursed int
	autoBy, manualBy := map[string]int{}, map[string]int{}
	durations := map[domain.Status][]float64{}
	for _, app := range apps {
		submitted++
		d, derr := r.Decisions.ByApplication(ctx, app.ID)
		if derr == nil {
			decided++
			if d.Source == domain.SourceAutomatic {
				autoBy[string(d.Outcome)]++
			} else {
				manualBy[string(d.Outcome)]++
				if d.Override {
					out.Overrides++
				}
			}
			if d.Outcome == domain.OutcomeApproved {
				approved++
				if disb, err := r.Disbursements.Get(ctx, app.ID); err == nil {
					switch disb.Status {
					case domain.DisbDisbursed:
						disbursed++
						signed++
						accepted++
						out.DisbursedAmount += disb.Terms.Amount
					case domain.DisbSigned:
						signed++
						accepted++
					case domain.DisbOfferAccepted:
						accepted++
					}
				}
			}
		}
		evs, err := r.Events.ListByApplication(ctx, app.ID)
		if err != nil {
			return Analytics{}, err
		}
		var current domain.Status
		var since time.Time
		for _, e := range evs {
			if e.Code == "ROUTED_TO_MANAGER" || e.Code == "ESCALATED_AFTER_TECHNICAL_ERROR" {
				out.ManualRouted++
			}
			if e.ToStatus == "" {
				continue
			}
			if current != "" {
				durations[current] = append(durations[current], e.CreatedAt.Sub(since).Minutes())
			}
			current, since = e.ToStatus, e.CreatedAt
		}
		if app.Status == domain.StatusManualReview && s.Clock.Now().Sub(app.StatusChangedAt) > ReviewSLA {
			out.ReviewOverdue++
		}
	}
	all, err := r.Applications.ListQueue(ctx, port.QueueFilter{})
	if err != nil {
		return out, err
	}
	for _, app := range all {
		out.CurrentStatuses[string(app.Status)]++
	}
	out.Funnel = []FunnelStep{
		{"submitted", "Подано", submitted}, {"decided", "Решение принято", decided}, {"approved", "Одобрено", approved},
		{"accepted", "Условия приняты", accepted}, {"signed", "Договор подписан", signed}, {"disbursed", "Деньги выданы", disbursed},
	}
	for _, st := range []domain.Status{domain.StatusSubmitted, domain.StatusAutoReview, domain.StatusManualReview, domain.StatusWaitingForClient} {
		v := durations[st]
		if len(v) == 0 {
			continue
		}
		avg, med := meanAndMedian(v)
		out.StageTimes = append(out.StageTimes, StageTime{Status: st, Title: statusTitleStage(st), MedianMinutes: &med, AverageMinutes: &avg, Transitions: len(v)})
	}
	out.Automatic, out.Manual = outcomes(autoBy), outcomes(manualBy)
	return out, nil
}

func meanAndMedian(v []float64) (mean, median float64) {
	sorted := append([]float64(nil), v...)
	sort.Float64s(sorted)
	var sum float64
	for _, x := range sorted {
		sum += x
	}
	mean = sum / float64(len(sorted))
	median = sorted[len(sorted)/2]
	if len(sorted)%2 == 0 {
		median = (sorted[len(sorted)/2-1] + sorted[len(sorted)/2]) / 2
	}
	return mean, median
}

func outcomes(m map[string]int) []OutcomeCount {
	out := make([]OutcomeCount, 0, len(m))
	for k, v := range m {
		out = append(out, OutcomeCount{Outcome: k, Decisions: v})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Outcome < out[j].Outcome })
	return out
}
