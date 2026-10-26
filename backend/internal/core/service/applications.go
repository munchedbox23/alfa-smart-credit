package service

import (
	"context"
	"errors"
	"sort"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func (s *Service) loadApp(ctx context.Context, r port.Repos, a Actor, id string) (domain.Application, error) {
	app, err := r.Applications.ByID(ctx, id)
	if err != nil {
		return app, err
	}
	switch {
	case a.isClient() && app.CompanyID == a.CompanyID:
		return app, nil
	case a.isManager() && app.Status != domain.StatusDraft:
		return app, nil
	}
	return domain.Application{}, domain.ErrNotFound
}

func requireVersion(app domain.Application, expected int) error {
	if expected <= 0 {
		return domain.BadRequest("Укажите expected_version")
	}
	if app.Version != expected {
		return domain.ErrVersionConflict
	}
	return nil
}

type CreateApplicationInput struct {
	ProductID    string
	Values       domain.Form
	OperationKey string
}

func (s *Service) CreateApplication(ctx context.Context, a Actor, in CreateApplicationInput) (any, error) {
	if !a.isClient() || !a.CanPrepare {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "create_application", in, func(r port.Repos) (any, error) {
		p, err := r.Products.ByID(ctx, in.ProductID)
		if err != nil || !p.Active {
			return nil, domain.BadRequest("Неизвестный продукт")
		}
		if bad := s.hardErrors(ctx, r, a, p, in.Values); len(bad) > 0 {
			return nil, domain.Validation(bad...)
		}
		now := s.Clock.Now()
		app, err := r.Applications.Create(ctx, domain.Application{
			ID: s.IDs.NewID(), ClientID: a.UserID, CompanyID: a.CompanyID,
			ProductID: p.ID, ProductVersion: p.Version, Form: in.Values,
			Status: domain.StatusDraft, StatusChangedAt: now, CreatedAt: now, UpdatedAt: now,
		})
		if err != nil {
			return nil, err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "DRAFT_CREATED", AppVersion: app.Version,
			ActorType: "ENTREPRENEUR", ActorID: a.UserID, ToStatus: domain.StatusDraft, Message: "Черновик создан"}); err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

type PatchApplicationInput struct {
	ID              string
	ExpectedVersion int
	Values          domain.Form
}

func (s *Service) PatchApplication(ctx context.Context, a Actor, in PatchApplicationInput) (any, error) {
	if !a.isClient() || !a.CanPrepare {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, "", "", nil, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if err := requireVersion(app, in.ExpectedVersion); err != nil {
			return nil, err
		}
		if app.Status != domain.StatusDraft {
			return nil, domain.Conflict("not_a_draft", "Отправленную заявку нельзя редактировать")
		}
		p, err := r.Products.ByID(ctx, app.ProductID)
		if err != nil {
			return nil, err
		}
		if bad := s.hardErrors(ctx, r, a, p, in.Values); len(bad) > 0 {
			return nil, domain.Validation(bad...)
		}
		merged, err := app.Form.Merge(in.Values)
		if err != nil {
			return nil, domain.Internal("не удалось сохранить поля")
		}
		app.Form = merged
		app.UpdatedAt = s.Clock.Now()
		app, err = r.Applications.Update(ctx, app, in.ExpectedVersion)
		if err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

func (s *Service) hardErrors(ctx context.Context, r port.Repos, a Actor, p domain.Product, f domain.Form) []domain.FieldError {
	in, err := s.validateInput(ctx, r, a, p, false)
	if err != nil {
		return nil
	}
	var out []domain.FieldError
	for _, e := range domain.ValidateForm(in, f) {
		switch e.Code {
		case "invalid", "too_long", "conflict":
			out = append(out, e)
		}
	}
	return out
}

func (s *Service) validateInput(ctx context.Context, r port.Repos, a Actor, p domain.Product, final bool) (domain.ValidateInput, error) {
	pol, err := r.Policies.Active(ctx)
	if err != nil {
		return domain.ValidateInput{}, err
	}
	var offers []domain.Offer
	if a.CompanyID != "" {
		if offers, err = r.Offers.ListByCompany(ctx, a.CompanyID); err != nil {
			return domain.ValidateInput{}, err
		}
	}
	return domain.ValidateInput{Product: p, Limit: effectiveLimit(p, offers), Policy: pol, Now: s.Clock.Now(), Final: final}, nil
}

type SubmitInput struct {
	ID              string
	ExpectedVersion int
	OperationKey    string
}

func (s *Service) SubmitApplication(ctx context.Context, a Actor, in SubmitInput) (any, error) {
	if !a.isClient() || !a.CanSubmit {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "submit:"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if app.Status != domain.StatusDraft {
			return nil, domain.Conflict("already_submitted", "Заявка уже отправлена")
		}
		if err := requireVersion(app, in.ExpectedVersion); err != nil {
			return nil, err
		}
		p, err := r.Products.ByID(ctx, app.ProductID)
		if err != nil {
			return nil, err
		}
		vin, err := s.validateInput(ctx, r, a, p, true)
		if err != nil {
			return nil, err
		}
		if errs := domain.ValidateForm(vin, app.Form); len(errs) > 0 {
			return nil, domain.Validation(errs...)
		}
		company, err := r.Companies.ByID(ctx, app.CompanyID)
		if err != nil {
			return nil, err
		}
		now := s.Clock.Now()
		newVersion := app.Version + 1
		snap, err := r.Snapshots.Create(ctx, domain.Snapshot{
			ID: s.IDs.NewID(), ApplicationID: app.ID, Version: newVersion, Form: app.Form,
			Company: company, Financials: domain.OverlayFinancials(company.Financials, app.Form),
			Product: p, CreatedAt: now,
		})
		if err != nil {
			return nil, err
		}
		prev := app.Status
		app.Status, app.SnapshotID = domain.StatusSubmitted, snap.ID
		app.SubmittedAt, app.StatusChangedAt, app.UpdatedAt = &now, now, now
		app.ProcessingStage, app.ProcessingStatus = domain.StageIntake, domain.ProcSucceeded
		app, err = r.Applications.Update(ctx, app, in.ExpectedVersion)
		if err != nil {
			return nil, err
		}
		if _, err := r.StageRuns.Create(ctx, domain.StageRun{ID: s.IDs.NewID(), ApplicationID: app.ID, AppVersion: app.Version,
			SnapshotID: snap.ID, Stage: domain.StageIntake, Attempt: 1, Status: domain.ProcSucceeded,
			StartedAt: &now, FinishedAt: &now, Summary: "Заявка принята, снимок входа сохранён"}); err != nil {
			return nil, err
		}
		if _, err := r.Jobs.Enqueue(ctx, domain.Job{ApplicationID: app.ID, SnapshotID: snap.ID, Kind: domain.JobProcessApplication,
			MaxAttempts: s.cfg.MaxAttempts, RunAfter: now, DedupKey: "process:" + app.ID + ":" + snap.ID, CreatedAt: now}); err != nil {
			return nil, err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "APPLICATION_SUBMITTED", AppVersion: app.Version,
			ActorType: "ENTREPRENEUR", ActorID: a.UserID, FromStatus: prev, ToStatus: app.Status, Message: "Заявка отправлена"}); err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

type RespondInput struct {
	ID              string
	ExpectedVersion int
	OperationKey    string
	RequestID       string
	Values          domain.Form
}

func (s *Service) RespondToInformationRequest(ctx context.Context, a Actor, in RespondInput) (any, error) {
	if !a.isClient() || !a.CanSubmit {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "respond:"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if err := requireVersion(app, in.ExpectedVersion); err != nil {
			return nil, err
		}
		if app.Status != domain.StatusWaitingForClient {
			return nil, domain.Conflict("no_open_request", "По заявке нет открытого запроса сведений")
		}
		req, err := r.InfoRequests.Open(ctx, app.ID)
		if err != nil {
			return nil, domain.Conflict("no_open_request", "По заявке нет открытого запроса сведений")
		}
		if in.RequestID != "" && in.RequestID != req.ID {
			return nil, domain.Conflict("request_closed", "Запрос уже закрыт или заменён")
		}

		want := map[string]bool{}
		for _, f := range req.RequestedFields {
			want[f] = true
		}
		got := map[string]bool{}
		var errs []domain.FieldError
		for _, k := range in.Values.Keys() {
			got[k] = true
			if !want[k] {
				errs = append(errs, domain.FieldError{Field: k, Code: "not_requested", Message: "Это поле не запрашивалось"})
			}
		}
		for _, f := range req.RequestedFields {
			if !got[f] {
				errs = append(errs, domain.FieldError{Field: f, Code: "required", Message: "Заполните поле"})
			}
		}
		p, err := r.Products.ByID(ctx, app.ProductID)
		if err != nil {
			return nil, err
		}
		vin, err := s.validateInput(ctx, r, a, p, false)
		if err != nil {
			return nil, err
		}
		for _, e := range domain.ValidateForm(vin, in.Values) {
			if got[e.Field] {
				errs = append(errs, e)
			}
		}
		if len(errs) > 0 {
			return nil, domain.Validation(errs...)
		}

		merged, err := app.Form.Merge(in.Values)
		if err != nil {
			return nil, domain.Internal("не удалось сохранить ответ")
		}
		company, err := r.Companies.ByID(ctx, app.CompanyID)
		if err != nil {
			return nil, err
		}
		now := s.Clock.Now()
		newVersion := app.Version + 1
		snap, err := r.Snapshots.Create(ctx, domain.Snapshot{
			ID: s.IDs.NewID(), ApplicationID: app.ID, Version: newVersion, Form: merged,
			Company: company, Financials: domain.OverlayFinancials(company.Financials, merged),
			Product: p, CreatedAt: now,
		})
		if err != nil {
			return nil, err
		}
		resp := map[string]any{}
		for _, k := range in.Values.Keys() {
			resp[k] = true
		}
		req.Status, req.Response, req.AnsweredAtVersion, req.AnsweredAt = domain.InfoAnswered, resp, newVersion, &now
		if err := r.InfoRequests.Update(ctx, req); err != nil {
			return nil, err
		}
		prev := app.Status
		app.Form, app.SnapshotID = merged, snap.ID
		app.Status, app.StatusChangedAt, app.UpdatedAt = domain.StatusManualReview, now, now
		app.ManualRouteReason = "INFO_RECEIVED"
		app.ProcessingStage, app.ProcessingStatus = domain.StageChecks, domain.ProcPending
		app, err = r.Applications.Update(ctx, app, in.ExpectedVersion)
		if err != nil {
			return nil, err
		}
		if _, err := r.Jobs.Enqueue(ctx, domain.Job{ApplicationID: app.ID, SnapshotID: snap.ID, Kind: domain.JobRefreshAnalysis,
			MaxAttempts: s.cfg.MaxAttempts, RunAfter: now, DedupKey: "refresh:" + app.ID + ":" + snap.ID, CreatedAt: now}); err != nil {
			return nil, err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "INFORMATION_PROVIDED", AppVersion: app.Version,
			ActorType: "ENTREPRENEUR", ActorID: a.UserID, FromStatus: prev, ToStatus: app.Status,
			Message: "Клиент ответил на запрос сведений"}); err != nil {
			return nil, err
		}
		if err := s.notifyStaff(ctx, r, app.AssignedManagerID, "", notice{Kind: NotifClientAnswered, Title: "Клиент ответил на запрос сведений",
			Body: appRef(app, s.companyName(ctx, r, app.CompanyID)), Link: staffLink(app.ID), Important: true, AppID: app.ID}); err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

func (s *Service) ListApplications(ctx context.Context, a Actor) ([]ApplicationListItem, error) {
	if !a.isClient() {
		return nil, domain.Forbidden()
	}
	r := s.Store.Repos()
	apps, err := r.Applications.ListByCompany(ctx, a.CompanyID)
	if err != nil {
		return nil, err
	}
	sort.Slice(apps, func(i, j int) bool { return apps[i].CreatedAt.After(apps[j].CreatedAt) })
	return s.listItems(ctx, r, apps, false, a.UserID)
}

func (s *Service) listItems(ctx context.Context, r port.Repos, apps []domain.Application, forManager bool, viewerID string) ([]ApplicationListItem, error) {
	products := map[string]domain.Product{}
	companies := map[string]string{}
	out := make([]ApplicationListItem, 0, len(apps))
	for _, app := range apps {
		p, ok := products[app.ProductID]
		if !ok {
			var err error
			if p, err = r.Products.ByID(ctx, app.ProductID); err != nil {
				return nil, err
			}
			products[app.ProductID] = p
		}
		it := ApplicationListItem{
			ID: app.ID, Number: app.Number, Product: ProductRef{ID: p.ID, Name: p.Name, Family: p.Family},
			NeedPurpose: app.Form.NeedPurpose, NeedText: app.Form.NeedText, RequestedAmount: app.Form.RequestedAmount,
			RequestedTerm: app.Form.RequestedTermMonths, Status: app.Status, StatusLabel: statusLabel(app.Status),
			Version: app.Version, SubmittedAt: app.SubmittedAt, UpdatedAt: app.UpdatedAt,
		}
		subject := p.Name
		if app.Form.NeedText != "" {
			subject = app.Form.NeedText
		}
		if app.Status == domain.StatusDraft {
			it.Title = "Черновик · " + subject
		} else {
			it.Title = "№" + itoa(app.Number) + " · " + subject
		}
		if n, err := r.Messages.Unread(ctx, app.ID, viewerID); err == nil {
			it.UnreadChat = n
		}
		if app.Status == domain.StatusApproved {
			if d, err := r.Disbursements.Get(ctx, app.ID); err == nil {
				it.DisbursementStatus, it.HandedOff = d.Status, d.HandedOffTo != ""
			}
		}
		if forManager {
			name, ok := companies[app.CompanyID]
			if !ok {
				if c, err := r.Companies.ByID(ctx, app.CompanyID); err == nil {
					name = c.Name
				}
				companies[app.CompanyID] = name
			}
			it.CompanyName = name
			it.ManualRouteReason, it.AssignedManagerID = app.ManualRouteReason, app.AssignedManagerID
			it.TechnicalError = app.ProcessingStatus == domain.ProcFailed
			if app.SubmittedAt != nil && !app.Status.Terminal() {
				w := int64(s.Clock.Now().Sub(app.StatusChangedAt).Seconds())
				it.WaitingSeconds = &w
			}
			it.PrimaryAction = managerPrimaryAction(app)
		} else {
			it.PrimaryAction = clientPrimaryAction(app)
		}
		out = append(out, it)
	}
	return out, nil
}

func clientPrimaryAction(app domain.Application) string {
	switch app.Status {
	case domain.StatusDraft:
		return "continue"
	case domain.StatusApproved:
		return "view_terms"
	case domain.StatusWaitingForClient:
		return "respond"
	}
	return "open"
}

func managerPrimaryAction(app domain.Application) string {
	if app.Status.Terminal() {
		return "open"
	}
	if app.AssignedManagerID == "" && (app.Status == domain.StatusManualReview || app.Status == domain.StatusWaitingForClient) {
		return "claim"
	}
	return "open"
}

func (s *Service) GetApplication(ctx context.Context, a Actor, id string) (ApplicationView, error) {
	r := s.Store.Repos()
	app, err := s.loadApp(ctx, r, a, id)
	if err != nil {
		return ApplicationView{}, err
	}
	return s.buildView(ctx, r, a, app)
}

type EventView struct {
	ID         int64          `json:"id"`
	Code       string         `json:"code"`
	Message    string         `json:"message"`
	FromStatus domain.Status  `json:"from_status,omitempty"`
	ToStatus   domain.Status  `json:"to_status,omitempty"`
	Version    int            `json:"application_version"`
	Actor      string         `json:"actor"`
	CreatedAt  string         `json:"created_at"`
	Details    map[string]any `json:"details,omitempty"`
}

func (s *Service) Events(ctx context.Context, a Actor, id string) ([]EventView, error) {
	r := s.Store.Repos()
	app, err := s.loadApp(ctx, r, a, id)
	if err != nil {
		return nil, err
	}
	evs, err := r.Events.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, err
	}
	out := make([]EventView, 0, len(evs))
	for _, e := range evs {
		if e.InternalOnly && !a.isManager() {
			continue
		}
		v := EventView{ID: e.ID, Code: e.Code, Message: e.Message, FromStatus: e.FromStatus, ToStatus: e.ToStatus,
			Version: e.AppVersion, Actor: e.ActorType, CreatedAt: e.CreatedAt.UTC().Format("2006-01-02T15:04:05Z")}
		if a.isManager() {
			v.Details = e.Details
		}
		out = append(out, v)
	}
	return out, nil
}

func (s *Service) buildView(ctx context.Context, r port.Repos, a Actor, app domain.Application) (ApplicationView, error) {
	p, err := r.Products.ByID(ctx, app.ProductID)
	if err != nil {
		return ApplicationView{}, err
	}
	v := ApplicationView{
		ID: app.ID, Number: app.Number, Product: ProductRef{ID: p.ID, Name: p.Name, Family: p.Family},
		Status: app.Status, Version: app.Version, Form: app.Form, FieldErrors: []domain.FieldError{},
		Processing:  Processing{Stage: app.ProcessingStage, Status: app.ProcessingStatus},
		SubmittedAt: app.SubmittedAt, StatusChangedAt: app.StatusChangedAt, CreatedAt: app.CreatedAt, UpdatedAt: app.UpdatedAt,
		AmountLabel: "Желаемый лимит", TermLabel: "Срок договора",
	}
	if p.Family == domain.FamilyCredit {
		v.AmountLabel, v.TermLabel = "Сумма кредита", "Срок кредита"
	}
	if p.HasAnnuity() && app.Form.RequestedAmount != nil && app.Form.RequestedTermMonths != nil {
		if ann, err := money.CalcAnnuity(*app.Form.RequestedAmount, *app.Form.RequestedTermMonths, p.AnnualRate); err == nil {
			v.Annuity = &AnnuityView{MonthlyPayment: ann.Monthly, TotalPayment: ann.Total, Overpayment: ann.Overpayment, AnnualRate: p.AnnualRate}
		}
	}
	if app.Status == domain.StatusDraft {
		if vin, err := s.validateInput(ctx, r, Actor{UserID: app.ClientID, Role: domain.RoleEntrepreneur, CompanyID: app.CompanyID}, p, false); err == nil {
			if errs := domain.ValidateForm(vin, app.Form); errs != nil {
				v.FieldErrors = errs
			}
		}
	}

	dec, derr := r.Decisions.ByApplication(ctx, app.ID)
	hasDec := derr == nil
	if hasDec {
		v.Decision = decisionView(dec, app.Form, a.isManager())
		if dec.Outcome == domain.OutcomeApproved {
			if d, err := r.Disbursements.Get(ctx, app.ID); err == nil {
				v.Disbursement = &DisbursementView{Status: d.Status, Terms: d.Terms, Simulated: true,
					AcceptedAt: d.AcceptedAt, SignedAt: d.SignedAt, DisbursedAt: d.DisbursedAt, Schedule: schedulePreview(d)}
				if d.HandedOffTo != "" {
					if v.Disbursement.HandOff, err = s.handOffView(ctx, r, d); err != nil {
						return v, err
					}
				}
				if d.SignedBy != "" {
					if signer, err := r.Users.ByID(ctx, d.SignedBy); err == nil {
						v.Disbursement.SignedBy = &PersonRef{ID: signer.ID, FullName: signer.FullName, Position: signer.Position}
					}
				}
			}
		}
	}
	if req, err := r.InfoRequests.Open(ctx, app.ID); err == nil {
		iv := infoView(req, a.isManager())
		v.InfoRequest = &iv
	}
	v.Steps = buildSteps(app, v.Decision, v.Disbursement)
	if a.isManager() {
		iv, err := s.internalView(ctx, r, app, p, a.UserID)
		if err != nil {
			return v, err
		}
		v.Internal = iv
	}
	v.AvailableActions = availableActions(a, app, v.InfoRequest != nil, v.Disbursement, v.Internal)
	return v, nil
}

func (s *Service) handOffView(ctx context.Context, r port.Repos, d domain.Disbursement) (*HandOffView, error) {
	signer, err := r.Users.ByID(ctx, d.HandedOffTo)
	if err != nil {
		return nil, err
	}
	by, err := r.Users.ByID(ctx, d.HandedOffBy)
	if err != nil {
		return nil, err
	}
	ref := func(u domain.User) PersonRef { return PersonRef{ID: u.ID, FullName: u.FullName, Position: u.Position} }
	h := &HandOffView{Signer: ref(signer), By: ref(by)}
	if d.HandedOffAt != nil {
		h.At = *d.HandedOffAt
	}
	return h, nil
}

func infoView(r domain.InfoRequest, manager bool) InfoRequestView {
	v := InfoRequestView{ID: r.ID, Status: r.Status, RequestedFields: nonNil(r.RequestedFields), Message: r.Message,
		CreatedAt: r.CreatedAt, AnsweredAt: r.AnsweredAt}
	if manager {
		v.ReasonCode, v.Response = r.ReasonCode, r.Response
	}
	return v
}

func decisionView(d domain.Decision, requested domain.Form, manager bool) *DecisionView {
	v := &DecisionView{Outcome: d.Outcome, ClientExplanation: d.ClientExplanation, ApprovedTerms: d.ApprovedTerms, DecidedAt: d.DecidedAt}
	if d.ApprovedTerms != nil {
		if d.ApprovedTerms.ProductID != "" {
			v.Differences = append(v.Differences, "product")
		}
		if requested.RequestedAmount != nil && *requested.RequestedAmount != d.ApprovedTerms.Amount {
			v.Differences = append(v.Differences, "amount")
		}
		if requested.RequestedTermMonths != nil && *requested.RequestedTermMonths != d.ApprovedTerms.TermMonths {
			v.Differences = append(v.Differences, "term_months")
		}
	}
	if manager {
		v.Source, v.ReasonCode, v.ReasonCodes = d.Source, d.ReasonCode, d.ReasonCodes
		v.InternalComment, v.DecidedBy, v.PolicyVersion, v.Override = d.InternalComment, d.DecidedBy, d.PolicyVersion, d.Override
	}
	return v
}

func buildSteps(app domain.Application, dec *DecisionView, disb *DisbursementView) []Step {
	st := func(code, title, caption, state string) Step { return Step{code, title, caption, state} }
	if app.Status == domain.StatusApproved {
		d := "pending"
		offer, sign, pay := st("offer", "Предложение", "Проверить условия", "current"), st("signing", "Подписание", "Следующий этап", "pending"), st("payout", "Получение денег", "На расчётный счёт", "pending")
		if disb != nil {
			switch disb.Status {
			case domain.DisbOfferAccepted:
				offer.State, offer.Caption = "done", "Условия приняты"
				sign.State, sign.Caption = "current", "Подписать договор"
			case domain.DisbSigned:
				offer.State, offer.Caption, sign.State, sign.Caption = "done", "Условия приняты", "done", "Подписано"
				pay.State, pay.Caption = "current", "Зачисление"
			case domain.DisbDisbursed:
				offer.State, offer.Caption, sign.State, sign.Caption = "done", "Условия приняты", "done", "Подписано"
				pay.State, pay.Caption = "done", "Деньги на счёте"
			}
		}
		_ = d
		return []Step{st("decision", "Решение", "Одобрено", "done"), offer, sign, pay}
	}
	submitted := app.Status != domain.StatusDraft
	steps := []Step{st("submitted", "Заявка", "Подана", "pending"), st("review", "Рассмотрение", "Проверка данных", "pending"), st("decision", "Решение", "Ожидается", "pending")}
	if !submitted {
		steps[0].State, steps[0].Caption = "current", "Черновик"
		return steps
	}
	steps[0].State = "done"
	switch app.Status {
	case domain.StatusSubmitted, domain.StatusAutoReview, domain.StatusManualReview:
		steps[1].State = "current"
		if app.Status == domain.StatusManualReview {
			steps[1].Caption = "Рассматривает менеджер"
		}
	case domain.StatusWaitingForClient:
		steps[1].State, steps[1].Caption = "current", "Нужны ваши сведения"
	case domain.StatusRejected:
		steps[1].State = "done"
		steps[2].State, steps[2].Caption = "done", "Отказ"
	}
	return steps
}

func availableActions(a Actor, app domain.Application, openReq bool, disb *DisbursementView, in *InternalView) []string {
	acts := []string{}
	if a.isClient() {
		switch app.Status {
		case domain.StatusDraft:
			if a.CanPrepare {
				acts = append(acts, "edit")
			}
			if a.CanSubmit {
				acts = append(acts, "submit")
			}
		case domain.StatusWaitingForClient:
			if openReq && a.CanSubmit {
				acts = append(acts, "respond")
			}
		case domain.StatusApproved:
			if disb != nil {
				switch {
				case disb.Status == domain.DisbOfferPending && a.CanAccept && a.CanSign:
					acts = append(acts, "accept_offer", "sign")
				case disb.Status == domain.DisbOfferPending && a.CanAccept:
					acts = append(acts, "accept_offer")
				case disb.Status == domain.DisbOfferAccepted && a.CanSign:
					acts = append(acts, "sign")
				case disb.Status == domain.DisbOfferPending && disb.HandOff == nil:
					acts = append(acts, "hand_off")
				}
			}
		}
		return acts
	}

	if app.Status.Terminal() || app.Status == domain.StatusDraft {
		return acts
	}
	inReview := app.Status == domain.StatusManualReview || app.Status == domain.StatusWaitingForClient
	mine := app.AssignedManagerID == a.UserID
	if inReview && app.AssignedManagerID == "" {
		acts = append(acts, "claim")
	}
	if mine && app.Status == domain.StatusManualReview && !openReq {
		acts = append(acts, "request_information")
		if a.CanDecide {
			acts = append(acts, "reject")
			if in != nil && len(in.ApprovalBlockers) == 0 {
				acts = append(acts, "approve", "counter_offer")
			}
		}
	}
	if app.ProcessingStatus == domain.ProcFailed {
		acts = append(acts, "retry")
	}
	return acts
}

func itoa(n int64) string {
	if n == 0 {
		return "0"
	}
	neg := n < 0
	if neg {
		n = -n
	}
	var b [20]byte
	i := len(b)
	for n > 0 {
		i--
		b[i] = byte('0' + n%10)
		n /= 10
	}
	if neg {
		i--
		b[i] = '-'
	}
	return string(b[i:])
}

var _ = errors.Is
