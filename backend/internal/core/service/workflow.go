package service

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/decision"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

func (s *Service) RunOnce(ctx context.Context) (bool, error) {
	now := s.Clock.Now()
	job, err := s.Store.Repos().Jobs.Claim(ctx, s.cfg.WorkerID, now)
	if err != nil {
		if errors.Is(err, domain.ErrNotFound) {
			return false, nil
		}
		return false, err
	}
	jobErr := s.handle(ctx, job)
	r := s.Store.Repos()
	done := s.Clock.Now()
	if jobErr == nil {
		return true, r.Jobs.Complete(ctx, job.ID, done)
	}
	var retryAt *time.Time
	if job.Attempt < job.MaxAttempts {
		t := done.Add(time.Second)
		retryAt = &t
	}
	if err := r.Jobs.Fail(ctx, job.ID, jobErr.Error(), retryAt, done); err != nil {
		return true, err
	}
	if retryAt == nil {
		s.onJobExhausted(ctx, job, jobErr)
	}
	return true, nil
}

func (s *Service) Recover(ctx context.Context) (int, error) {
	return s.Store.Repos().Jobs.RecoverStale(ctx, s.Clock.Now().Add(-s.cfg.StaleJobAfter))
}

func (s *Service) handle(ctx context.Context, job domain.Job) error {
	switch job.Kind {
	case domain.JobProcessApplication, domain.JobRefreshAnalysis, domain.JobRetryStage:
		return s.process(ctx, job)
	case domain.JobSimulateDisburse:
		return s.disburse(ctx, job)
	}
	return fmt.Errorf("unknown job kind %q", job.Kind)
}

type techError struct{ code, msg string }

func (e techError) Error() string { return e.code + ": " + e.msg }

func (s *Service) nextAttempt(ctx context.Context, appID, snapshotID string, stage domain.Stage) int {
	runs, _ := s.Store.Repos().StageRuns.ListByApplication(ctx, appID)
	n := 1
	for _, r := range runs {
		if r.SnapshotID == snapshotID && r.Stage == stage {
			n++
		}
	}
	return n
}

func (s *Service) beginRun(ctx context.Context, app domain.Application, stage domain.Stage) (domain.StageRun, error) {
	now := s.Clock.Now()
	run, err := s.Store.Repos().StageRuns.Create(ctx, domain.StageRun{ID: s.IDs.NewID(), ApplicationID: app.ID, AppVersion: app.Version,
		SnapshotID: app.SnapshotID, Stage: stage, Attempt: s.nextAttempt(ctx, app.ID, app.SnapshotID, stage),
		Status: domain.ProcRunning, StartedAt: &now})
	return run, err
}

func (s *Service) endRun(ctx context.Context, run domain.StageRun, st domain.ProcessingStatus, summary string, versions map[string]string) error {
	now := s.Clock.Now()
	run.Status, run.FinishedAt, run.Summary, run.Versions = st, &now, summary, versions
	return s.Store.Repos().StageRuns.Update(ctx, run)
}

func (s *Service) setProcessing(ctx context.Context, appID string, stage domain.Stage, st domain.ProcessingStatus) (domain.Application, error) {
	r := s.Store.Repos()
	app, err := r.Applications.ByID(ctx, appID)
	if err != nil {
		return app, err
	}
	app.ProcessingStage, app.ProcessingStatus, app.UpdatedAt = stage, st, s.Clock.Now()
	return app, r.Applications.UpdateNoBump(ctx, app)
}

func (s *Service) process(ctx context.Context, job domain.Job) error {
	r := s.Store.Repos()
	app, err := r.Applications.ByID(ctx, job.ApplicationID)
	if err != nil {
		return err
	}
	if app.SnapshotID != job.SnapshotID || app.Status.Terminal() || app.Status == domain.StatusDraft {
		return nil
	}
	snap, err := r.Snapshots.ByID(ctx, job.SnapshotID)
	if err != nil {
		return err
	}
	pol, err := r.Policies.Active(ctx)
	if err != nil {
		return err
	}

	if app.Status == domain.StatusSubmitted {
		prev := app.Status
		now := s.Clock.Now()
		app.Status, app.StatusChangedAt, app.UpdatedAt = domain.StatusAutoReview, now, now
		app.ProcessingStage, app.ProcessingStatus = domain.StagePreparation, domain.ProcRunning
		if app, err = r.Applications.Update(ctx, app, app.Version); err != nil {
			return err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "AUTO_REVIEW_STARTED", AppVersion: app.Version,
			ActorType: "SYSTEM", FromStatus: prev, ToStatus: app.Status, Message: "Началась автоматическая проверка"}); err != nil {
			return err
		}
	}

	run, err := s.beginRun(ctx, app, domain.StagePreparation)
	if err != nil {
		return err
	}
	summary := "Профиль и финансовые признаки собраны (источник: " + snap.Financials.Source + ")"
	versions := map[string]string{"policy": pol.Version}
	if s.External != nil {
		n, err := s.checkExternal(ctx, app, snap)
		if err != nil {
			return err
		}
		summary += "; опрошено внешних источников (демо): " + fmt.Sprint(n)
		versions["external"] = "simulated"
	}
	if err := s.endRun(ctx, run, domain.ProcSucceeded, summary, versions); err != nil {
		return err
	}

	asm, err := s.assess(ctx, app, snap, pol)
	if err != nil {
		return err
	}

	rrun, err := s.beginRun(ctx, app, domain.StageRules)
	if err != nil {
		return err
	}
	res := decision.Evaluate(decision.Input{Snapshot: snap, Policy: pol, ManualRouteLocked: app.ManualRouteLocked,
		MLRequired: s.cfg.AssessmentMode == "MODEL", Assessment: &asm, Now: s.Clock.Now()})
	for i := range res.Checks {
		res.Checks[i].ID = s.IDs.NewID()
	}
	versions = map[string]string{"policy": pol.Version, "product": fmt.Sprint(snap.Product.Version), "snapshot": snap.ID}
	if err := r.Checks.ReplaceForSnapshot(ctx, app.ID, snap.ID, res.Checks); err != nil {
		return err
	}
	summary = "Правила применены: " + string(res.Outcome)
	if res.ReasonCode != "" {
		summary += " (" + res.ReasonCode + ")"
	}
	if err := s.endRun(ctx, rrun, domain.ProcSucceeded, summary, versions); err != nil {
		return err
	}
	return s.route(ctx, job, snap, pol, res, asm)
}

func (s *Service) assess(ctx context.Context, app domain.Application, snap domain.Snapshot, pol domain.Policy) (domain.Assessment, error) {
	r := s.Store.Repos()
	run, err := s.beginRun(ctx, app, domain.StageML)
	if err != nil {
		return domain.Assessment{}, err
	}
	base := domain.Assessment{AnalysisRunID: s.IDs.NewID(), ApplicationID: app.ID, AppVersion: app.Version,
		SnapshotID: snap.ID, CreatedAt: s.Clock.Now()}

	if s.cfg.AssessmentMode != "MODEL" || s.Scorer == nil {
		base.Mode, base.Outcome, base.SkipReason = "RULES_ONLY", "SKIPPED", "Режим RULES_ONLY: ML-этап пропущен"
		if _, err := r.Assessments.Save(ctx, base); err != nil {
			return base, err
		}
		return base, s.endRun(ctx, run, domain.ProcSkipped, base.SkipReason, map[string]string{"mode": "RULES_ONLY"})
	}

	base.Mode = "MODEL"
	resp, err := s.Scorer.Assess(ctx, port.ScoreRequest{AnalysisRunID: base.AnalysisRunID, ApplicationID: app.ID,
		ApplicationVersion: app.Version, InputSnapshotID: snap.ID, FeatureSchemaVersion: s.cfg.FeatureSchemaVersion, Snapshot: snap})
	if err == nil {
		err = validateScore(base, resp)
	}
	if err != nil {
		base.Outcome, base.SkipReason = "ERROR", err.Error()
		_, _ = r.Assessments.Save(ctx, base)
		_ = s.endRunFailed(ctx, run, "ML_ERROR", err.Error())
		_, _ = s.setProcessing(ctx, app.ID, domain.StageML, domain.ProcFailed)
		return base, techError{"ML_ERROR", err.Error()}
	}
	base.Outcome, base.ModelID, base.ModelVersion = "OK", resp.ModelID, resp.ModelVersion
	base.AssessmentType, base.Score, base.ScoreMeaning = resp.AssessmentType, resp.Score, resp.ScoreMeaning
	base.Findings, base.MissingFields, base.Recommendation, base.Limitations = resp.Findings, resp.MissingFields, resp.Recommendation, resp.Limitations
	if _, err := r.Assessments.Save(ctx, base); err != nil {
		return base, err
	}
	return base, s.endRun(ctx, run, domain.ProcSucceeded, "Оценка получена", map[string]string{"model": resp.ModelID, "model_version": resp.ModelVersion})
}

func (s *Service) endRunFailed(ctx context.Context, run domain.StageRun, code, msg string) error {
	now := s.Clock.Now()
	run.Status, run.FinishedAt, run.ErrorCode, run.ErrorMessage, run.Summary = domain.ProcFailed, &now, code, msg, "Техническая ошибка этапа"
	return s.Store.Repos().StageRuns.Update(ctx, run)
}

func validateScore(req domain.Assessment, resp port.ScoreResponse) error {
	switch {
	case resp.AnalysisRunID != req.AnalysisRunID:
		return errors.New("ответ ML относится к другому запуску")
	case resp.ApplicationID != req.ApplicationID || resp.InputSnapshotID != req.SnapshotID:
		return errors.New("ответ ML относится к другой заявке или снимку")
	case resp.ApplicationVer != req.AppVersion:
		return errors.New("ответ ML относится к другой версии заявки")
	case resp.ModelID == "" || resp.ModelVersion == "" || resp.AssessmentType == "":
		return errors.New("ответ ML несовместим: нет модели, версии или типа оценки")
	case resp.Score != nil && (*resp.Score < 0 || *resp.Score > 1):
		return errors.New("ответ ML несовместим: score вне [0,1]")
	case resp.Score != nil && resp.ScoreMeaning == "":
		return errors.New("ответ ML несовместим: не указан смысл оценки")
	}
	return nil
}

func (s *Service) route(ctx context.Context, job domain.Job, snap domain.Snapshot, pol domain.Policy, res decision.Result, asm domain.Assessment) error {
	return s.Store.Tx(ctx, func(r port.Repos) error {
		app, err := r.Applications.ByID(ctx, job.ApplicationID)
		if err != nil {
			return err
		}
		if app.SnapshotID != job.SnapshotID || app.Status.Terminal() {
			return nil
		}
		now := s.Clock.Now()
		switch res.Outcome {
		case decision.AutoApprove, decision.AutoReject:
			outcome := domain.OutcomeApproved
			if res.Outcome == decision.AutoReject {
				outcome = domain.OutcomeRejected
			}
			_, err := s.finalize(ctx, r, app, finalizeArgs{Outcome: outcome, Source: domain.SourceAutomatic, ReasonCode: res.ReasonCode,
				ReasonCodes: res.ReasonCodes, Explanation: res.ClientMessage, Terms: res.Terms, ActorType: "SYSTEM",
				Policy: pol.Version, AnalysisRun: asm.AnalysisRunID, Now: now, Product: snap.Product}, app.Version)
			return err
		default:
			prev := app.Status
			app.ProcessingStage, app.ProcessingStatus, app.UpdatedAt = domain.StageRules, domain.ProcSucceeded, now
			if prev == domain.StatusAutoReview {
				app.Status, app.StatusChangedAt = domain.StatusManualReview, now
				app.ManualRouteLocked = true
				if app.ManualRouteReason == "" {
					app.ManualRouteReason = res.ReasonCode
				}
				if app, err = r.Applications.Update(ctx, app, app.Version); err != nil {
					return err
				}
				if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "ROUTED_TO_MANAGER", AppVersion: app.Version,
					ActorType: "SYSTEM", FromStatus: prev, ToStatus: app.Status, Message: "Заявка передана менеджеру",
					Details: map[string]any{"reason_codes": res.ReasonCodes, "missing_fields": res.MissingFields}}); err != nil {
					return err
				}
				return s.notifyStaff(ctx, r, "", "", notice{Kind: NotifReviewQueued, Title: "Новая заявка на ручное рассмотрение",
					Body: appRef(app, s.companyName(ctx, r, app.CompanyID)), Link: staffLink(app.ID), Important: true, AppID: app.ID})
			}
			if err := r.Applications.UpdateNoBump(ctx, app); err != nil {
				return err
			}
			return s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "ANALYSIS_REFRESHED", AppVersion: app.Version,
				ActorType: "SYSTEM", Message: "Проверки обновлены по новым данным", InternalOnly: true})
		}
	})
}

func (s *Service) onJobExhausted(ctx context.Context, job domain.Job, cause error) {
	var te techError
	if !errors.As(cause, &te) {
		te = techError{"JOB_FAILED", cause.Error()}
	}
	_ = s.Store.Tx(ctx, func(r port.Repos) error {
		app, err := r.Applications.ByID(ctx, job.ApplicationID)
		if err != nil || app.SnapshotID != job.SnapshotID || app.Status.Terminal() {
			return nil
		}
		now := s.Clock.Now()
		app.ProcessingStatus, app.UpdatedAt = domain.ProcFailed, now
		if app.Status == domain.StatusAutoReview {
			prev := app.Status
			app.Status, app.StatusChangedAt, app.ManualRouteLocked = domain.StatusManualReview, now, true
			app.ManualRouteReason = decision.ReasonMLUnavailable
			if app, err = r.Applications.Update(ctx, app, app.Version); err != nil {
				return err
			}
			if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "ESCALATED_AFTER_TECHNICAL_ERROR", AppVersion: app.Version,
				ActorType: "SYSTEM", FromStatus: prev, ToStatus: app.Status, Message: "Автоматическая проверка не завершилась, заявка передана менеджеру",
				Details: map[string]any{"error_code": te.code}}); err != nil {
				return err
			}
			return s.notifyStaff(ctx, r, "", "", notice{Kind: NotifTechFailure, Title: "Сбой автоматической проверки",
				Body: appRef(app, s.companyName(ctx, r, app.CompanyID)) + " передана на ручное рассмотрение.", Link: staffLink(app.ID), Important: true, AppID: app.ID})
		}
		return r.Applications.UpdateNoBump(ctx, app)
	})
}
