package service

import (
	"context"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/decision"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

func (s *Service) internalView(ctx context.Context, r port.Repos, app domain.Application, p domain.Product, viewerID string) (*InternalView, error) {
	company, err := r.Companies.ByID(ctx, app.CompanyID)
	if err != nil {
		return nil, err
	}
	iv := &InternalView{
		Company: companyView(company, false), AssignedManagerID: app.AssignedManagerID,
		ManualRouteLocked: app.ManualRouteLocked, ManualRouteReason: app.ManualRouteReason,
		InputSnapshotID: app.SnapshotID, ApprovalBlockers: []string{},
		Stages: []StageRunView{}, Checks: []CheckView{}, Assessments: []AssessmentView{}, ExternalChecks: []ExternalCheckView{}, InfoRequests: []InfoRequestView{},
		Discrepancies: []decision.Discrepancy{}, Alternatives: []ProductOption{},
	}
	var snap domain.Snapshot
	hasSnap := false
	if app.SnapshotID != "" {
		if sn, err := r.Snapshots.ByID(ctx, app.SnapshotID); err == nil {
			snap, hasSnap = sn, true
			iv.Financials = snap.Financials
			iv.Discrepancies = decision.Discrepancies(snap)
		}
	}
	if n, err := r.Messages.Unread(ctx, app.ID, viewerID); err == nil {
		iv.UnreadChat = n
	}
	runs, err := r.StageRuns.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, err
	}
	now := s.Clock.Now()
	for _, sr := range runs {
		v := StageRunView{Stage: sr.Stage, Attempt: sr.Attempt, Status: sr.Status, StartedAt: sr.StartedAt, FinishedAt: sr.FinishedAt,
			ErrorCode: sr.ErrorCode, Summary: sr.Summary, Versions: sr.Versions, AppVersion: sr.AppVersion, SnapshotID: sr.SnapshotID}
		if sr.StartedAt != nil {
			end := now
			if sr.FinishedAt != nil {
				end = *sr.FinishedAt
			}
			ms := end.Sub(*sr.StartedAt).Milliseconds()
			v.DurationMS = &ms
		}
		iv.Stages = append(iv.Stages, v)
	}
	checks, err := r.Checks.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, err
	}
	for _, c := range checks {
		iv.Checks = append(iv.Checks, CheckView{Code: c.Code, Result: c.Result, RequiredForApproval: c.RequiredForApproval,
			ReasonCode: c.ReasonCode, Summary: c.SafeSummary, Source: c.Source, RulesVersion: c.RulesVersion,
			CheckedAt: c.CheckedAt, Current: c.SnapshotID == app.SnapshotID})
	}
	asm, err := r.Assessments.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, err
	}
	for _, a := range asm {
		iv.Assessments = append(iv.Assessments, AssessmentView{AnalysisRunID: a.AnalysisRunID, Mode: a.Mode, Outcome: a.Outcome,
			SkipReason: a.SkipReason, ModelID: a.ModelID, ModelVersion: a.ModelVersion, AssessmentType: a.AssessmentType,
			Score: a.Score, ScoreMeaning: a.ScoreMeaning, Recommendation: a.Recommendation, Findings: nonNil(a.Findings), MissingFields: nonNil(a.MissingFields),
			Limitations: nonNil(a.Limitations), SnapshotID: a.SnapshotID, Current: a.SnapshotID == app.SnapshotID, CreatedAt: a.CreatedAt})
	}
	ext, err := r.ExternalChecks.ListBySnapshot(ctx, app.ID, app.SnapshotID)
	if err != nil {
		return nil, err
	}
	iv.ExternalChecks = externalViews(ext)
	reqs, err := r.InfoRequests.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, err
	}
	var current *domain.Assessment
	for i := range asm {
		if asm[i].SnapshotID == app.SnapshotID {
			current = &asm[i]
		}
	}
	for _, q := range reqs {
		iv.InfoRequests = append(iv.InfoRequests, infoView(q, true))
	}
	if app.Status == domain.StatusManualReview || app.Status == domain.StatusWaitingForClient {
		iv.ApprovalBlockers = decision.ApprovalBlockers(checks, app.SnapshotID)
		if app.ProcessingStatus == domain.ProcPending || app.ProcessingStatus == domain.ProcRunning || app.ProcessingStatus == domain.ProcFailed {
			iv.ApprovalBlockers = append(iv.ApprovalBlockers, "ANALYSIS_IN_PROGRESS")
		}
	}

	if hasSnap {
		pol, err := s.policyFor(ctx, r, app)
		if err != nil {
			return nil, err
		}
		offers, _ := r.Offers.ListByCompany(ctx, app.CompanyID)
		limit := effectiveLimit(snap.Product, offers)
		_, open := firstOpen(reqs)
		if !app.Status.Terminal() {
			for _, alt := range s.alternativeProducts(ctx, r, app, snap.Product, offers) {
				iv.Alternatives = append(iv.Alternatives, ProductOption{ID: alt.ID, Name: alt.Name, Family: alt.Family, MinAmount: alt.MinAmount,
					MaxAmount: alt.MaxAmount, PersonalLimit: effectiveLimit(alt, offers), AllowedTerms: nonNil(alt.AllowedTerms), AnnualRate: alt.AnnualRate, HasAnnuity: alt.HasAnnuity()})
			}
		}
		advice := decision.Advise(decision.AdviceInput{Snapshot: snap, Policy: pol, Checks: checks, Assessment: current, External: ext,
			PersonalLimit: limit, OpenRequest: open})
		iv.Advice, iv.PolicyVersion, iv.PersonalLimit = &advice, pol.Version, &limit
	}

	if app.SnapshotID != "" && p.HasAnnuity() {
		for _, c := range checks {
			if c.SnapshotID == app.SnapshotID && c.Code == decision.CheckCoverage && c.Result != domain.CheckUnknown {
				if snap, err := r.Snapshots.ByID(ctx, app.SnapshotID); err == nil {
					pol, _ := r.Policies.Active(ctx)
					res := decision.Evaluate(decision.Input{Snapshot: snap, Policy: pol, ManualRouteLocked: true, Now: now})
					if res.CoverageRatio != nil {
						iv.Coverage = &CoverageView{Ratio: *res.CoverageRatio, Threshold: pol.MinCoverageRatio}
					}
				}
			}
		}
	}
	return iv, nil
}

func firstOpen(reqs []domain.InfoRequest) (domain.InfoRequest, bool) {
	for _, q := range reqs {
		if q.Status == domain.InfoOpen {
			return q, true
		}
	}
	return domain.InfoRequest{}, false
}

func (s *Service) policyFor(ctx context.Context, r port.Repos, app domain.Application) (domain.Policy, error) {
	if app.Status.Terminal() {
		if d, err := r.Decisions.ByApplication(ctx, app.ID); err == nil && d.PolicyVersion != "" {
			if p, err := r.Policies.ByVersion(ctx, d.PolicyVersion); err == nil {
				return p, nil
			}
		}
	}
	return r.Policies.Active(ctx)
}
