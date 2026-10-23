package service

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/decision"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type QueueQuery struct {
	Statuses       []domain.Status
	ProductID      string
	Assignee       string
	TechnicalError bool
}

func (s *Service) Queue(ctx context.Context, a Actor, q QueueQuery) ([]ApplicationListItem, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	r := s.Store.Repos()
	apps, err := r.Applications.ListQueue(ctx, port.QueueFilter{Statuses: q.Statuses, ProductID: q.ProductID,
		Assignee: q.Assignee, ManagerID: a.UserID, TechnicalError: q.TechnicalError})
	if err != nil {
		return nil, err
	}
	return s.listItems(ctx, r, apps, true)
}

type ClaimInput struct {
	ID              string
	ExpectedVersion int
	OperationKey    string
}

func (s *Service) Claim(ctx context.Context, a Actor, in ClaimInput) (any, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "claim:"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if app.AssignedManagerID == a.UserID {
			return s.buildView(ctx, r, a, app)
		}
		if app.AssignedManagerID != "" {
			return nil, domain.Conflict("already_claimed", "Заявку уже взял другой менеджер")
		}
		if app.Status != domain.StatusManualReview && app.Status != domain.StatusWaitingForClient {
			return nil, domain.Conflict("not_claimable", "Заявку сейчас нельзя взять в работу")
		}
		if in.ExpectedVersion > 0 && app.Version != in.ExpectedVersion {
			return nil, domain.ErrVersionConflict
		}
		app.AssignedManagerID, app.UpdatedAt = a.UserID, s.Clock.Now()
		app, err = r.Applications.Update(ctx, app, app.Version)
		if err != nil {
			return nil, err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "MANAGER_ASSIGNED", AppVersion: app.Version,
			ActorType: "MANAGER", ActorID: a.UserID, Message: "Заявка взята в работу", InternalOnly: true}); err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

type RequestInfoInput struct {
	ID              string
	ExpectedVersion int
	OperationKey    string
	Fields          []string
	ReasonCode      string
	Message         string
}

func (s *Service) RequestInformation(ctx context.Context, a Actor, in RequestInfoInput) (any, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "request_info:"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if err := requireVersion(app, in.ExpectedVersion); err != nil {
			return nil, err
		}
		if app.AssignedManagerID != a.UserID {
			return nil, domain.Conflict("not_assigned", "Заявка не назначена вам")
		}
		if app.Status != domain.StatusManualReview {
			return nil, domain.Conflict("invalid_status", "Запрос возможен только в ручном рассмотрении")
		}
		var errs []domain.FieldError
		if len(in.Fields) == 0 {
			errs = append(errs, domain.FieldError{Field: "fields", Code: "required", Message: "Выберите хотя бы одно поле"})
		}
		seen := map[string]bool{}
		for _, f := range in.Fields {
			if !domain.RequestableFields[f] {
				errs = append(errs, domain.FieldError{Field: "fields", Code: "invalid", Message: "Поле нельзя запросить: " + f})
			}
			seen[f] = true
		}
		if len(seen) != len(in.Fields) {
			errs = append(errs, domain.FieldError{Field: "fields", Code: "duplicate", Message: "Поля не должны повторяться"})
		}
		if strings.TrimSpace(in.ReasonCode) == "" {
			errs = append(errs, domain.FieldError{Field: "reason_code", Code: "required", Message: "Укажите причину"})
		}
		if strings.TrimSpace(in.Message) == "" {
			errs = append(errs, domain.FieldError{Field: "message", Code: "required", Message: "Напишите сообщение клиенту"})
		}
		if len(errs) > 0 {
			return nil, domain.Validation(errs...)
		}
		now := s.Clock.Now()
		if _, err := r.InfoRequests.Create(ctx, domain.InfoRequest{ID: s.IDs.NewID(), ApplicationID: app.ID, ManagerID: a.UserID,
			RequestedFields: in.Fields, ReasonCode: in.ReasonCode, Message: strings.TrimSpace(in.Message),
			Status: domain.InfoOpen, RequestedAtVersion: app.Version, CreatedAt: now}); err != nil {
			return nil, err
		}
		prev := app.Status
		app.Status, app.StatusChangedAt, app.UpdatedAt = domain.StatusWaitingForClient, now, now
		app, err = r.Applications.Update(ctx, app, in.ExpectedVersion)
		if err != nil {
			return nil, err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "INFORMATION_REQUESTED", AppVersion: app.Version,
			ActorType: "MANAGER", ActorID: a.UserID, FromStatus: prev, ToStatus: app.Status,
			Message: "Менеджер запросил сведения", Details: map[string]any{"fields": in.Fields, "reason_code": in.ReasonCode}}); err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

type DecideInput struct {
	ID                string
	ExpectedVersion   int
	OperationKey      string
	Outcome           domain.DecisionOutcome
	ReasonCode        string
	ClientExplanation string
	InternalComment   string
	Amount            *money.Kopecks
	TermMonths        *int
}

func (s *Service) Decide(ctx context.Context, a Actor, in DecideInput) (any, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "decide:"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if app.Status.Terminal() {
			return nil, domain.Conflict("already_decided", "По заявке уже принято решение")
		}
		if err := requireVersion(app, in.ExpectedVersion); err != nil {
			return nil, err
		}
		if app.AssignedManagerID != a.UserID {
			return nil, domain.Conflict("not_assigned", "Заявка не назначена вам")
		}
		if app.Status != domain.StatusManualReview {
			return nil, domain.Conflict("invalid_status", "Решение возможно только в ручном рассмотрении")
		}
		if _, err := r.InfoRequests.Open(ctx, app.ID); err == nil {
			return nil, domain.Conflict("open_request", "Пока открыт запрос сведений, решение недоступно")
		}
		var errs []domain.FieldError
		if strings.TrimSpace(in.ReasonCode) == "" {
			errs = append(errs, domain.FieldError{Field: "reason_code", Code: "required", Message: "Укажите причину"})
		}
		if strings.TrimSpace(in.ClientExplanation) == "" {
			errs = append(errs, domain.FieldError{Field: "client_explanation", Code: "required", Message: "Напишите пояснение клиенту"})
		}
		if in.Outcome != domain.OutcomeApproved && in.Outcome != domain.OutcomeRejected {
			errs = append(errs, domain.FieldError{Field: "outcome", Code: "invalid", Message: "APPROVED или REJECTED"})
		}
		p, err := r.Products.ByID(ctx, app.ProductID)
		if err != nil {
			return nil, err
		}
		var terms *domain.ApprovedTerms
		if in.Outcome == domain.OutcomeApproved {
			if in.Amount == nil || in.TermMonths == nil {
				errs = append(errs, domain.FieldError{Field: "approved_terms", Code: "required", Message: "Укажите сумму и срок"})
			} else {
				offers, _ := r.Offers.ListByCompany(ctx, app.CompanyID)
				limit := effectiveLimit(p, offers)
				if *in.Amount < p.MinAmount || *in.Amount > limit {
					errs = append(errs, domain.FieldError{Field: "amount", Code: "out_of_range", Message: "Сумма вне допустимых пределов продукта и лимита клиента"})
				}
				if !p.AllowsTerm(*in.TermMonths) {
					errs = append(errs, domain.FieldError{Field: "term_months", Code: "term_not_allowed", Message: "Срок недоступен для продукта"})
				}
				if len(errs) == 0 {
					terms = &domain.ApprovedTerms{Amount: *in.Amount, TermMonths: *in.TermMonths, AnnualRate: p.AnnualRate}
					if p.HasAnnuity() {
						if ann, err := money.CalcAnnuity(*in.Amount, *in.TermMonths, p.AnnualRate); err == nil {
							terms.MonthlyPayment = &ann.Monthly
						}
					}
				}
			}
			checks, err := r.Checks.ListByApplication(ctx, app.ID)
			if err != nil {
				return nil, err
			}
			if b := decision.ApprovalBlockers(checks, app.SnapshotID); len(b) > 0 {
				return nil, domain.Conflict("approval_blocked", "Обязательные проверки не пройдены или не завершены: "+strings.Join(b, ", "))
			}
		}
		if len(errs) > 0 {
			return nil, domain.Validation(errs...)
		}
		pol, err := r.Policies.Active(ctx)
		if err != nil {
			return nil, err
		}
		now := s.Clock.Now()
		d, err := s.finalize(ctx, r, app, finalizeArgs{
			Outcome: in.Outcome, Source: domain.SourceManager, ReasonCode: in.ReasonCode, ReasonCodes: []string{in.ReasonCode},
			Explanation: strings.TrimSpace(in.ClientExplanation), Comment: in.InternalComment, Terms: terms,
			By: a.UserID, ActorType: "MANAGER", Policy: pol.Version, Now: now, Product: p,
		}, in.ExpectedVersion)
		if err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, d)
	})
}

type RetryInput struct {
	ID           string
	OperationKey string
}

func (s *Service) Retry(ctx context.Context, a Actor, in RetryInput) (any, error) {
	if !a.isManager() {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "retry:"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if app.ProcessingStatus != domain.ProcFailed || app.Status.Terminal() {
			return nil, domain.Conflict("retry_not_allowed", "Повтор сейчас недоступен")
		}
		runs, err := r.StageRuns.ListByApplication(ctx, app.ID)
		if err != nil {
			return nil, err
		}
		now := s.Clock.Now()
		app.ProcessingStatus, app.UpdatedAt = domain.ProcPending, now
		if err := r.Applications.UpdateNoBump(ctx, app); err != nil {
			return nil, err
		}
		kind := domain.JobRetryStage
		if _, err := r.Jobs.Enqueue(ctx, domain.Job{ApplicationID: app.ID, SnapshotID: app.SnapshotID, Kind: kind, Stage: app.ProcessingStage,
			MaxAttempts: s.cfg.MaxAttempts, RunAfter: now, DedupKey: "retry:" + app.ID + ":" + itoa(int64(len(runs))), CreatedAt: now}); err != nil {
			return nil, err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "STAGE_RETRY_QUEUED", AppVersion: app.Version,
			ActorType: "MANAGER", ActorID: a.UserID, Message: "Повтор этапа поставлен в очередь", InternalOnly: true}); err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

type finalizeArgs struct {
	Outcome     domain.DecisionOutcome
	Source      domain.DecisionSource
	ReasonCode  string
	ReasonCodes []string
	Explanation string
	Comment     string
	Terms       *domain.ApprovedTerms
	By          string
	ActorType   string
	Policy      string
	AnalysisRun string
	Now         time.Time
	Product     domain.Product
}

func (s *Service) finalize(ctx context.Context, r port.Repos, app domain.Application, f finalizeArgs, expectedVersion int) (domain.Application, error) {
	newVersion := app.Version + 1
	if _, err := r.Decisions.Create(ctx, domain.Decision{
		ID: s.IDs.NewID(), ApplicationID: app.ID, Outcome: f.Outcome, Source: f.Source, ReasonCode: f.ReasonCode,
		ReasonCodes: f.ReasonCodes, ClientExplanation: f.Explanation, InternalComment: f.Comment, ApprovedTerms: f.Terms,
		DecidedBy: f.By, DecidedAt: f.Now, ApplicationVersion: newVersion, ProductVersion: app.ProductVersion,
		PolicyVersion: f.Policy, SnapshotID: app.SnapshotID, AnalysisRunID: f.AnalysisRun,
	}); err != nil {
		if errors.Is(err, domain.ErrAlreadyExists) {
			return app, domain.Conflict("already_decided", "По заявке уже принято решение")
		}
		return app, err
	}
	prev := app.Status
	app.Status, app.StatusChangedAt, app.UpdatedAt = domain.Status(f.Outcome), f.Now, f.Now
	app.ProcessingStatus = domain.ProcSucceeded
	app.ProcessingStage = domain.StageFinalize
	app, err := r.Applications.Update(ctx, app, expectedVersion)
	if err != nil {
		return app, err
	}
	code := "APPLICATION_" + string(f.Outcome)
	if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: code, AppVersion: app.Version, ActorType: f.ActorType,
		ActorID: f.By, FromStatus: prev, ToStatus: app.Status, Message: "Решение принято",
		Details: map[string]any{"source": string(f.Source), "reason_code": f.ReasonCode}}); err != nil {
		return app, err
	}
	if f.Outcome == domain.OutcomeApproved && f.Terms != nil {
		if err := r.Disbursements.Upsert(ctx, domain.Disbursement{ApplicationID: app.ID, Status: domain.DisbOfferPending,
			Terms: *f.Terms, CreatedAt: f.Now}); err != nil {
			return app, err
		}
	}
	return app, nil
}
