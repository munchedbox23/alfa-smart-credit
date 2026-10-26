package service

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const minNote = 10

type PolicyView struct {
	Version              string        `json:"version"`
	Active               bool          `json:"active"`
	AutoMaxAmount        money.Kopecks `json:"auto_max_amount"`
	MinCoverageRatio     float64       `json:"min_coverage_ratio"`
	MaxTrancheTermMonths int           `json:"max_tranche_term_months"`
	MaxReceiptDays       int           `json:"max_receipt_days"`
	Note                 string        `json:"note,omitempty"`
	CreatedBy            string        `json:"created_by,omitempty"`
	CreatedAt            time.Time     `json:"created_at"`
}

func (s *Service) policyView(ctx context.Context, r port.Repos, p domain.Policy) PolicyView {
	by := p.CreatedBy
	if u, err := r.Users.ByID(ctx, p.CreatedBy); err == nil {
		by = u.FullName
	}
	return PolicyView{Version: p.Version, Active: p.Active, AutoMaxAmount: p.AutoMaxAmount, MinCoverageRatio: p.MinCoverageRatio,
		MaxTrancheTermMonths: p.MaxTrancheTermMonths, MaxReceiptDays: p.MaxReceiptDays, Note: p.Note, CreatedBy: by, CreatedAt: p.CreatedAt}
}

func (s *Service) Policies(ctx context.Context, a Actor) ([]PolicyView, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	r := s.Store.Repos()
	list, err := r.Policies.List(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]PolicyView, 0, len(list))
	for _, p := range list {
		out = append(out, s.policyView(ctx, r, p))
	}
	return out, nil
}

type PolicyInput struct {
	AutoMaxAmount        money.Kopecks
	MinCoverageRatio     float64
	MaxTrancheTermMonths int
	MaxReceiptDays       int
	Note                 string
}

func (s *Service) CreatePolicy(ctx context.Context, a Actor, in PolicyInput) (PolicyView, error) {
	if !a.isManager() || !a.CanManagePolicy {
		return PolicyView{}, domain.Forbidden()
	}
	var errs []domain.FieldError
	bad := func(field, msg string) {
		errs = append(errs, domain.FieldError{Field: field, Code: "invalid", Message: msg})
	}
	if in.AutoMaxAmount < 100_000_00 || in.AutoMaxAmount > 100_000_000_00 {
		bad("auto_max_amount", "Порог автоматического решения: от 100 000 ₽ до 100 000 000 ₽")
	}
	if in.MinCoverageRatio < 1.0 || in.MinCoverageRatio > 3.0 {
		bad("min_coverage_ratio", "Покрытие: от 1,0 до 3,0")
	}
	if in.MaxTrancheTermMonths < 1 || in.MaxTrancheTermMonths > 36 {
		bad("max_tranche_term_months", "Срок транша: от 1 до 36 месяцев")
	}
	if in.MaxReceiptDays < 1 || in.MaxReceiptDays > 90 {
		bad("max_receipt_days", "Срок ожидания поступления: от 1 до 90 дней")
	}
	if utf8.RuneCountInString(strings.TrimSpace(in.Note)) < minNote {
		errs = append(errs, domain.FieldError{Field: "note", Code: "required", Message: "Опишите, что и зачем меняется (не короче 10 символов)"})
	}
	if len(errs) > 0 {
		return PolicyView{}, domain.Validation(errs...)
	}
	var out PolicyView
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		list, err := r.Policies.List(ctx)
		if err != nil {
			return err
		}
		now := s.Clock.Now()
		day := now.Format("2006-01-02")
		n := 1
		for _, p := range list {
			if strings.HasPrefix(p.Version, "policy-"+day) {
				n++
			}
		}
		p := domain.Policy{Version: fmt.Sprintf("policy-%s.%d", day, n), AutoMaxAmount: in.AutoMaxAmount, MinCoverageRatio: in.MinCoverageRatio,
			MaxTrancheTermMonths: in.MaxTrancheTermMonths, MaxReceiptDays: in.MaxReceiptDays, Active: true,
			Note: strings.TrimSpace(in.Note), CreatedBy: a.UserID, CreatedAt: now}
		if err := r.Policies.Upsert(ctx, p); err != nil {
			return err
		}
		if err := s.audit(ctx, r, a.UserID, auditEvent{Action: "policy.created", TargetType: "policy", TargetID: p.Version,
			CompanyID: "bank", Details: map[string]any{"note": p.Note}}); err != nil {
			return err
		}
		out = s.policyView(ctx, r, p)
		return nil
	})
	return out, err
}

type ProductVersionView struct {
	Version      int           `json:"version"`
	Name         string        `json:"name"`
	Description  string        `json:"description"`
	MinAmount    money.Kopecks `json:"min_amount"`
	MaxAmount    money.Kopecks `json:"max_amount"`
	AllowedTerms []int         `json:"allowed_terms_months"`
	AnnualRate   float64       `json:"annual_rate"`
	Route        domain.Route  `json:"route"`
	Active       bool          `json:"active"`
	Note         string        `json:"note,omitempty"`
	CreatedBy    string        `json:"created_by,omitempty"`
	CreatedAt    time.Time     `json:"created_at"`
}

type StaffProductView struct {
	ID           string               `json:"id"`
	Family       domain.ProductFamily `json:"family"`
	Secured      bool                 `json:"secured"`
	Current      ProductVersionView   `json:"current"`
	VersionCount int                  `json:"version_count"`
}

func productVersionView(p domain.Product, note, by string, at time.Time) ProductVersionView {
	return ProductVersionView{Version: p.Version, Name: p.Name, Description: p.Description, MinAmount: p.MinAmount, MaxAmount: p.MaxAmount,
		AllowedTerms: p.AllowedTerms, AnnualRate: p.AnnualRate, Route: p.Route, Active: p.Active, Note: note, CreatedBy: by, CreatedAt: at}
}

func (s *Service) versionsOf(ctx context.Context, r port.Repos, p domain.Product) ([]domain.ProductVersion, error) {
	vs, err := r.Products.Versions(ctx, p.ID)
	if err != nil {
		return nil, err
	}
	if len(vs) == 0 {
		return []domain.ProductVersion{{Product: p, Note: "Исходная версия каталога"}}, nil
	}
	return vs, nil
}

func (s *Service) StaffProducts(ctx context.Context, a Actor) ([]StaffProductView, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	r := s.Store.Repos()
	all, err := r.Products.ListAll(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]StaffProductView, 0, len(all))
	for _, p := range all {
		vs, err := s.versionsOf(ctx, r, p)
		if err != nil {
			return nil, err
		}
		cur := productVersionView(p, vs[0].Note, s.userName(ctx, r, vs[0].CreatedBy), vs[0].CreatedAt)
		out = append(out, StaffProductView{ID: p.ID, Family: p.Family, Secured: p.Secured, Current: cur, VersionCount: len(vs)})
	}
	return out, nil
}

func (s *Service) userName(ctx context.Context, r port.Repos, id string) string {
	if id == "" {
		return ""
	}
	if u, err := r.Users.ByID(ctx, id); err == nil {
		return u.FullName
	}
	return ""
}

func (s *Service) ProductVersions(ctx context.Context, a Actor, id string) ([]ProductVersionView, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	r := s.Store.Repos()
	p, err := r.Products.ByID(ctx, id)
	if err != nil {
		return nil, err
	}
	vs, err := s.versionsOf(ctx, r, p)
	if err != nil {
		return nil, err
	}
	out := make([]ProductVersionView, 0, len(vs))
	for _, v := range vs {
		out = append(out, productVersionView(v.Product, v.Note, s.userName(ctx, r, v.CreatedBy), v.CreatedAt))
	}
	return out, nil
}

type ProductInput struct {
	Description  string
	MinAmount    money.Kopecks
	MaxAmount    money.Kopecks
	AllowedTerms []int
	AnnualRate   float64
	Route        domain.Route
	Active       bool
	Note         string
}

func (s *Service) UpdateProduct(ctx context.Context, a Actor, id string, in ProductInput) (ProductVersionView, error) {
	if !a.isManager() || !a.CanManagePolicy {
		return ProductVersionView{}, domain.Forbidden()
	}
	var errs []domain.FieldError
	bad := func(field, code, msg string) {
		errs = append(errs, domain.FieldError{Field: field, Code: code, Message: msg})
	}
	if in.MinAmount <= 0 || in.MaxAmount < in.MinAmount {
		bad("max_amount", "invalid", "Максимальная сумма не может быть меньше минимальной")
	}
	if in.AnnualRate < 0 || in.AnnualRate > 60 {
		bad("annual_rate", "invalid", "Ставка: от 0 до 60% годовых")
	}
	terms := slices.Clone(in.AllowedTerms)
	slices.Sort(terms)
	terms = slices.Compact(terms)
	if len(terms) == 0 || terms[0] < 1 || terms[len(terms)-1] > 120 {
		bad("allowed_terms_months", "invalid", "Сроки: от 1 до 120 месяцев, хотя бы один")
	}
	if in.Route != domain.RouteAutoEligible && in.Route != domain.RouteManagerOnly {
		bad("route", "invalid", "Маршрут: автоматический или специалист")
	}
	if utf8.RuneCountInString(strings.TrimSpace(in.Note)) < minNote {
		bad("note", "required", "Опишите, что и зачем меняется (не короче 10 символов)")
	}
	if len(errs) > 0 {
		return ProductVersionView{}, domain.Validation(errs...)
	}
	var out ProductVersionView
	err := s.Store.Tx(ctx, func(r port.Repos) error {
		p, err := r.Products.ByID(ctx, id)
		if err != nil {
			return err
		}
		now := s.Clock.Now()
		if existing, err := r.Products.Versions(ctx, p.ID); err != nil {
			return err
		} else if len(existing) == 0 {
			if err := r.Products.AppendVersion(ctx, domain.ProductVersion{Product: p, Note: "Исходная версия каталога", CreatedAt: now}); err != nil {
				return err
			}
		}
		if p.Route == domain.RouteManagerOnly && in.Route == domain.RouteAutoEligible && !p.IsStandardCredit() {
			return domain.Conflict("route_not_allowed", "Автоматическое решение возможно только для кредита без залога")
		}
		p.Description, p.MinAmount, p.MaxAmount, p.AllowedTerms = strings.TrimSpace(in.Description), in.MinAmount, in.MaxAmount, terms
		p.AnnualRate, p.Route, p.Active = in.AnnualRate, in.Route, in.Active
		p.Version++
		if err := r.Products.Upsert(ctx, p); err != nil {
			return err
		}
		note := strings.TrimSpace(in.Note)
		if err := r.Products.AppendVersion(ctx, domain.ProductVersion{Product: p, Note: note, CreatedBy: a.UserID, CreatedAt: now}); err != nil {
			return err
		}
		if err := s.audit(ctx, r, a.UserID, auditEvent{Action: "product.version_created", TargetType: "product", TargetID: p.ID, CompanyID: "bank",
			Details: map[string]any{"version": p.Version, "note": note}}); err != nil {
			return err
		}
		out = productVersionView(p, note, s.userName(ctx, r, a.UserID), now)
		return nil
	})
	return out, err
}
