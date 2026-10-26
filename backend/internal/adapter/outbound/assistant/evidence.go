package assistant

import (
	"math"
	"strconv"
	"strings"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const (
	maxFacts     = 24
	maxReasons   = 6
	maxActions   = 3
	maxVersions  = 6
	maxFieldRune = 200
)

var provenances = map[string]bool{port.ProvenanceBankData: true, port.ProvenanceClientInput: true, port.ProvenanceBankRules: true}

type rawEvidence struct {
	Versions map[string]string `json:"versions"`
	Facts    []struct {
		ID         string `json:"id"`
		Label      string `json:"label"`
		Value      string `json:"value"`
		Provenance string `json:"provenance"`
		Source     string `json:"source"`
	} `json:"facts"`
	Reasons []struct {
		Code       string `json:"code"`
		Label      string `json:"label"`
		Provenance string `json:"provenance"`
	} `json:"reasons"`
	Actions []struct {
		Code       string `json:"code"`
		Label      string `json:"label"`
		ProductID  string `json:"product_id"`
		Amount     string `json:"amount"`
		TermMonths int    `json:"term_months"`
	} `json:"actions"`
}

func cut(s string) string {
	s = strings.TrimSpace(s)
	if r := []rune(s); len(r) > maxFieldRune {
		return string(r[:maxFieldRune])
	}

	return s
}

// clean оставляет только известные поля и источники: чужой сервис не должен добавить в ответ произвольное содержимое.
func (e *rawEvidence) clean() *port.AssistantEvidence {
	if e == nil {
		return nil
	}
	out := &port.AssistantEvidence{Versions: map[string]string{}, Facts: []port.EvidenceFact{}, Reasons: []port.EvidenceReason{}, Actions: []port.EvidenceAction{}}
	for k, v := range e.Versions {
		if len(out.Versions) >= maxVersions {
			break
		}
		if k = cut(k); k != "" {
			out.Versions[k] = cut(v)
		}
	}
	for _, f := range e.Facts {
		if len(out.Facts) >= maxFacts {
			break
		}
		if !provenances[f.Provenance] || cut(f.ID) == "" || cut(f.Label) == "" {
			continue
		}
		out.Facts = append(out.Facts, port.EvidenceFact{ID: cut(f.ID), Label: cut(f.Label), Value: cut(f.Value), Provenance: f.Provenance, Source: cut(f.Source)})
	}
	for _, r := range e.Reasons {
		if len(out.Reasons) >= maxReasons {
			break
		}
		if provenances[r.Provenance] && cut(r.Code) != "" {
			out.Reasons = append(out.Reasons, port.EvidenceReason{Code: cut(r.Code), Label: cut(r.Label), Provenance: r.Provenance})
		}
	}
	for _, a := range e.Actions {
		if len(out.Actions) >= maxActions {
			break
		}
		amount, err := strconv.ParseFloat(strings.TrimSpace(a.Amount), 64)
		if a.Code != port.ActionPrepareApplication || err != nil || math.IsNaN(amount) || math.IsInf(amount, 0) || amount <= 0 || a.TermMonths <= 0 || cut(a.ProductID) == "" {
			continue
		}
		out.Actions = append(out.Actions, port.EvidenceAction{Code: a.Code, Label: cut(a.Label), ProductID: cut(a.ProductID), Amount: money.FromRubles(amount), TermMonths: a.TermMonths})
	}

	return out
}
