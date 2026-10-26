package service

import (
	"context"
	"slices"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

// vetEvidence оставляет только те действия ассистента, которые каталог банка действительно допускает для компании:
// продукт активен, сумма в пределах личного лимита, срок разрешён. Сервис ассистента этого не знает и не решает.
func (s *Service) vetEvidence(ctx context.Context, a Actor, e *port.AssistantEvidence) *port.AssistantEvidence {
	if e == nil || len(e.Actions) == 0 {
		return e
	}
	r := s.Store.Repos()
	offers, _ := r.Offers.ListByCompany(ctx, a.CompanyID)
	kept := make([]port.EvidenceAction, 0, len(e.Actions))
	for _, act := range e.Actions {
		p, err := r.Products.ByID(ctx, act.ProductID)
		if err != nil || !p.Active {
			continue
		}
		limit := effectiveLimit(p, offers)
		if act.Amount < p.MinAmount || act.Amount > limit || !slices.Contains(p.AllowedTerms, act.TermMonths) {
			continue
		}
		act.Label = "Подготовить заявку: " + p.Name
		kept = append(kept, act)
	}
	e.Actions = kept

	return e
}
