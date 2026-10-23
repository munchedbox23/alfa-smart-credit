package service

import (
	"context"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/decision"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

func (s *Service) internalView(ctx context.Context, r port.Repos, app domain.Application, p domain.Product) (*InternalView, error) {
	company, err := r.Companies.ByID(ctx, app.CompanyID)
	if err != nil {
		return nil, err
	}
	iv := &InternalView{
		Company: companyView(company, false), AssignedManagerID: app.AssignedManagerID,
		ManualRouteLocked: app.ManualRouteLocked, ManualRouteReason: app.ManualRouteReason,
		InputSnapshotID: app.SnapshotID, ApprovalBlockers: []string{},
		Stages: []StageRunView{}, Checks: []CheckView{}, Assessments: []AssessmentView{}, InfoRequests: []InfoRequestView{},
	}
	if app.SnapshotID != "" {
		if snap, err := r.Snapshots.ByID(ctx, app.SnapshotID); err == nil {
			iv.Financials = snap.Financials
		}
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
			Score: a.Score, ScoreMeaning: a.ScoreMeaning, Findings: nonNil(a.Findings), MissingFields: nonNil(a.MissingFields),
			Limitations: nonNil(a.Limitations), SnapshotID: a.SnapshotID, Current: a.SnapshotID == app.SnapshotID, CreatedAt: a.CreatedAt})
	}
	reqs, err := r.InfoRequests.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, err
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
