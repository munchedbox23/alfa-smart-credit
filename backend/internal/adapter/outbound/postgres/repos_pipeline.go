package postgres

import (
	"context"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
)

type stageRuns struct{ base }

const stageCols = `id, application_id, application_version, snapshot_id, stage, attempt, processing_status,
	started_at, finished_at, error_code, error_message, summary, versions, details`

func (r *stageRuns) Create(ctx context.Context, s domain.StageRun) (domain.StageRun, error) {
	_, err := r.q.Exec(ctx, `INSERT INTO stage_runs (`+stageCols+`) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
		s.ID, s.ApplicationID, s.AppVersion, s.SnapshotID, string(s.Stage), s.Attempt, string(s.Status), s.StartedAt, s.FinishedAt,
		s.ErrorCode, s.ErrorMessage, s.Summary, js(orEmptyStr(s.Versions)), js(orEmptyAny(s.Details)))
	return s, mapErr(err)
}

func (r *stageRuns) Update(ctx context.Context, s domain.StageRun) error {
	tag, err := r.q.Exec(ctx, `UPDATE stage_runs SET processing_status = $2, started_at = $3, finished_at = $4, error_code = $5,
		error_message = $6, summary = $7, versions = $8, details = $9 WHERE id = $1`,
		s.ID, string(s.Status), s.StartedAt, s.FinishedAt, s.ErrorCode, s.ErrorMessage, s.Summary,
		js(orEmptyStr(s.Versions)), js(orEmptyAny(s.Details)))
	if err != nil {
		return mapErr(err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func (r *stageRuns) ListByApplication(ctx context.Context, appID string) ([]domain.StageRun, error) {
	rows, err := r.q.Query(ctx, `SELECT `+stageCols+` FROM stage_runs WHERE application_id = $1 ORDER BY seq`, appID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.StageRun
	for rows.Next() {
		var s domain.StageRun
		var stage, st string
		var ver, det []byte
		if err := rows.Scan(&s.ID, &s.ApplicationID, &s.AppVersion, &s.SnapshotID, &stage, &s.Attempt, &st, &s.StartedAt, &s.FinishedAt,
			&s.ErrorCode, &s.ErrorMessage, &s.Summary, &ver, &det); err != nil {
			return nil, err
		}
		s.Stage, s.Status = domain.Stage(stage), domain.ProcessingStatus(st)
		if err := unjs(ver, &s.Versions); err != nil {
			return nil, err
		}
		if err := unjs(det, &s.Details); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func orEmptyStr(m map[string]string) map[string]string {
	if m == nil {
		return map[string]string{}
	}
	return m
}
func orEmptyAny(m map[string]any) map[string]any {
	if m == nil {
		return map[string]any{}
	}
	return m
}

type checks struct{ base }

func (r *checks) ReplaceForSnapshot(ctx context.Context, appID, snapshotID string, cs []domain.Check) error {
	if _, err := r.q.Exec(ctx, `DELETE FROM checks WHERE application_id = $1 AND snapshot_id = $2`, appID, snapshotID); err != nil {
		return mapErr(err)
	}
	for _, c := range cs {
		if _, err := r.q.Exec(ctx, `INSERT INTO checks (id, application_id, snapshot_id, check_code, result, required_for_approval,
			reason_code, safe_summary, source, rules_version, checked_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
			c.ID, appID, snapshotID, c.Code, string(c.Result), c.RequiredForApproval, c.ReasonCode, c.SafeSummary, c.Source,
			c.RulesVersion, c.CheckedAt); err != nil {
			return mapErr(err)
		}
	}
	return nil
}

func (r *checks) ListByApplication(ctx context.Context, appID string) ([]domain.Check, error) {
	rows, err := r.q.Query(ctx, `SELECT id, application_id, snapshot_id, check_code, result, required_for_approval,
		reason_code, safe_summary, source, rules_version, checked_at FROM checks WHERE application_id = $1 ORDER BY seq`, appID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Check
	for rows.Next() {
		var c domain.Check
		var res string
		if err := rows.Scan(&c.ID, &c.ApplicationID, &c.SnapshotID, &c.Code, &res, &c.RequiredForApproval, &c.ReasonCode,
			&c.SafeSummary, &c.Source, &c.RulesVersion, &c.CheckedAt); err != nil {
			return nil, err
		}
		c.Result = domain.CheckResult(res)
		out = append(out, c)
	}
	return out, rows.Err()
}

type assessments struct{ base }

func (r *assessments) Save(ctx context.Context, a domain.Assessment) (domain.Assessment, error) {
	_, err := r.q.Exec(ctx, `INSERT INTO ml_assessments (analysis_run_id, application_id, application_version, snapshot_id, mode, outcome,
		skip_reason, model_id, model_version, assessment_type, score, score_meaning, findings, missing_fields, recommendation,
		limitations, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
		a.AnalysisRunID, a.ApplicationID, a.AppVersion, a.SnapshotID, a.Mode, a.Outcome, a.SkipReason, a.ModelID, a.ModelVersion,
		a.AssessmentType, a.Score, a.ScoreMeaning, js(strs(a.Findings)), js(strs(a.MissingFields)), a.Recommendation,
		js(strs(a.Limitations)), a.CreatedAt)
	return a, mapErr(err)
}

func (r *assessments) ListByApplication(ctx context.Context, appID string) ([]domain.Assessment, error) {
	rows, err := r.q.Query(ctx, `SELECT analysis_run_id, application_id, application_version, snapshot_id, mode, outcome,
		skip_reason, model_id, model_version, assessment_type, score, score_meaning, findings, missing_fields, recommendation,
		limitations, created_at FROM ml_assessments WHERE application_id = $1 ORDER BY seq`, appID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Assessment
	for rows.Next() {
		var a domain.Assessment
		var f, m, l []byte
		if err := rows.Scan(&a.AnalysisRunID, &a.ApplicationID, &a.AppVersion, &a.SnapshotID, &a.Mode, &a.Outcome, &a.SkipReason,
			&a.ModelID, &a.ModelVersion, &a.AssessmentType, &a.Score, &a.ScoreMeaning, &f, &m, &a.Recommendation, &l, &a.CreatedAt); err != nil {
			return nil, err
		}
		if err := unjs(f, &a.Findings); err != nil {
			return nil, err
		}
		if err := unjs(m, &a.MissingFields); err != nil {
			return nil, err
		}
		if err := unjs(l, &a.Limitations); err != nil {
			return nil, err
		}
		out = append(out, a)
	}
	return out, rows.Err()
}

type infoRequests struct{ base }

const infoCols = `id, application_id, manager_id, requested_fields, reason_code, message, status, response,
	requested_at_version, answered_at_version, created_at, answered_at`

func scanInfo(row interface{ Scan(...any) error }) (domain.InfoRequest, error) {
	var q domain.InfoRequest
	var st string
	var resp []byte
	err := row.Scan(&q.ID, &q.ApplicationID, &q.ManagerID, &q.RequestedFields, &q.ReasonCode, &q.Message, &st, &resp,
		&q.RequestedAtVersion, &q.AnsweredAtVersion, &q.CreatedAt, &q.AnsweredAt)
	if err != nil {
		return q, mapErr(err)
	}
	q.Status = domain.InfoRequestStatus(st)
	return q, unjs(resp, &q.Response)
}

func (r *infoRequests) Create(ctx context.Context, q domain.InfoRequest) (domain.InfoRequest, error) {
	var resp any
	if q.Response != nil {
		resp = js(q.Response)
	}
	_, err := r.q.Exec(ctx, `INSERT INTO information_requests (id, application_id, manager_id, requested_fields, reason_code, message,
		status, response, requested_at_version, answered_at_version, created_at, answered_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
		q.ID, q.ApplicationID, q.ManagerID, strs(q.RequestedFields), q.ReasonCode, q.Message, string(q.Status), resp,
		q.RequestedAtVersion, q.AnsweredAtVersion, q.CreatedAt, q.AnsweredAt)
	return q, mapErr(err)
}

func (r *infoRequests) Open(ctx context.Context, appID string) (domain.InfoRequest, error) {
	return scanInfo(r.q.QueryRow(ctx, `SELECT `+infoCols+` FROM information_requests WHERE application_id = $1 AND status = 'OPEN'`, appID))
}

func (r *infoRequests) Update(ctx context.Context, q domain.InfoRequest) error {
	var resp any
	if q.Response != nil {
		resp = js(q.Response)
	}
	tag, err := r.q.Exec(ctx, `UPDATE information_requests SET status = $2, response = $3, answered_at_version = $4, answered_at = $5 WHERE id = $1`,
		q.ID, string(q.Status), resp, q.AnsweredAtVersion, q.AnsweredAt)
	if err != nil {
		return mapErr(err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func (r *infoRequests) ListByApplication(ctx context.Context, appID string) ([]domain.InfoRequest, error) {
	rows, err := r.q.Query(ctx, `SELECT `+infoCols+` FROM information_requests WHERE application_id = $1 ORDER BY seq`, appID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.InfoRequest
	for rows.Next() {
		q, err := scanInfo(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, q)
	}
	return out, rows.Err()
}

type decisions struct{ base }

func (r *decisions) Create(ctx context.Context, d domain.Decision) (domain.Decision, error) {
	var terms any
	if d.ApprovedTerms != nil {
		terms = js(d.ApprovedTerms)
	}
	_, err := r.q.Exec(ctx, `INSERT INTO decisions (id, application_id, outcome, decision_source, reason_code, reason_codes,
		client_explanation, internal_comment, approved_terms, decided_by, decided_at, application_version, product_version,
		policy_version, snapshot_id, analysis_run_id, override) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
		d.ID, d.ApplicationID, string(d.Outcome), string(d.Source), d.ReasonCode, strs(d.ReasonCodes), d.ClientExplanation,
		d.InternalComment, terms, nz(d.DecidedBy), d.DecidedAt, d.ApplicationVersion, d.ProductVersion, d.PolicyVersion,
		d.SnapshotID, nz(d.AnalysisRunID), d.Override)
	return d, mapErr(err)
}

func (r *decisions) ByApplication(ctx context.Context, appID string) (domain.Decision, error) {
	var d domain.Decision
	var out, src string
	var terms []byte
	err := r.q.QueryRow(ctx, `SELECT id, application_id, outcome, decision_source, reason_code, reason_codes, client_explanation,
		internal_comment, approved_terms, COALESCE(decided_by, ''), decided_at, application_version, product_version, policy_version,
		snapshot_id, COALESCE(analysis_run_id, ''), override FROM decisions WHERE application_id = $1`, appID).
		Scan(&d.ID, &d.ApplicationID, &out, &src, &d.ReasonCode, &d.ReasonCodes, &d.ClientExplanation, &d.InternalComment, &terms,
			&d.DecidedBy, &d.DecidedAt, &d.ApplicationVersion, &d.ProductVersion, &d.PolicyVersion, &d.SnapshotID, &d.AnalysisRunID, &d.Override)
	if err != nil {
		return d, mapErr(err)
	}
	d.Outcome, d.Source = domain.DecisionOutcome(out), domain.DecisionSource(src)
	if len(terms) > 0 {
		d.ApprovedTerms = &domain.ApprovedTerms{}
		if err := unjs(terms, d.ApprovedTerms); err != nil {
			return d, err
		}
	}
	return d, nil
}

type events struct{ base }

func (r *events) Append(ctx context.Context, e domain.Event) error {
	_, err := r.q.Exec(ctx, `INSERT INTO events (application_id, event_code, application_version, actor_type, actor_id, correlation_id,
		from_status, to_status, message, details, internal_only, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
		e.ApplicationID, e.Code, e.AppVersion, e.ActorType, nz(e.ActorID), e.CorrelationID, string(e.FromStatus), string(e.ToStatus),
		e.Message, js(orEmptyAny(e.Details)), e.InternalOnly, e.CreatedAt)
	return mapErr(err)
}

func (r *events) ListByApplication(ctx context.Context, appID string) ([]domain.Event, error) {
	rows, err := r.q.Query(ctx, `SELECT id, application_id, event_code, application_version, actor_type, COALESCE(actor_id, ''),
		correlation_id, from_status, to_status, message, details, internal_only, created_at FROM events WHERE application_id = $1 ORDER BY id`, appID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Event
	for rows.Next() {
		var e domain.Event
		var from, to string
		var det []byte
		if err := rows.Scan(&e.ID, &e.ApplicationID, &e.Code, &e.AppVersion, &e.ActorType, &e.ActorID, &e.CorrelationID, &from, &to,
			&e.Message, &det, &e.InternalOnly, &e.CreatedAt); err != nil {
			return nil, err
		}
		e.FromStatus, e.ToStatus = domain.Status(from), domain.Status(to)
		if err := unjs(det, &e.Details); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

type jobs struct{ base }

const jobCols = `id, application_id, COALESCE(snapshot_id, ''), kind, stage, status, attempt, max_attempts, run_after,
	locked_by, locked_at, last_error, dedup_key, created_at, finished_at`

func scanJob(row interface{ Scan(...any) error }) (domain.Job, error) {
	var j domain.Job
	var kind, stage, status string
	err := row.Scan(&j.ID, &j.ApplicationID, &j.SnapshotID, &kind, &stage, &status, &j.Attempt, &j.MaxAttempts, &j.RunAfter,
		&j.LockedBy, &j.LockedAt, &j.LastError, &j.DedupKey, &j.CreatedAt, &j.FinishedAt)
	j.Kind, j.Stage, j.Status = domain.JobKind(kind), domain.Stage(stage), domain.JobStatus(status)
	return j, mapErr(err)
}

func (r *jobs) Enqueue(ctx context.Context, j domain.Job) (domain.Job, error) {
	if j.MaxAttempts < 1 {
		j.MaxAttempts = 2
	}
	return scanJob(r.q.QueryRow(ctx, `
		INSERT INTO jobs (application_id, snapshot_id, kind, stage, max_attempts, run_after, dedup_key, created_at)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
		ON CONFLICT (dedup_key) DO UPDATE SET dedup_key = EXCLUDED.dedup_key
		RETURNING `+jobCols,
		j.ApplicationID, nz(j.SnapshotID), string(j.Kind), string(j.Stage), j.MaxAttempts, j.RunAfter, j.DedupKey, j.CreatedAt))
}

func (r *jobs) Claim(ctx context.Context, worker string, now time.Time) (domain.Job, error) {
	return scanJob(r.q.QueryRow(ctx, `
		UPDATE jobs SET status = 'RUNNING', attempt = attempt + 1, locked_by = $1, locked_at = $2
		WHERE id = (SELECT id FROM jobs WHERE status = 'QUEUED' AND run_after <= $2
			ORDER BY run_after, id FOR UPDATE SKIP LOCKED LIMIT 1)
		RETURNING `+jobCols, worker, now))
}

func (r *jobs) Complete(ctx context.Context, id int64, now time.Time) error {
	_, err := r.q.Exec(ctx, `UPDATE jobs SET status = 'SUCCEEDED', finished_at = $2 WHERE id = $1`, id, now)
	return mapErr(err)
}

func (r *jobs) Fail(ctx context.Context, id int64, msg string, retryAt *time.Time, now time.Time) error {
	if retryAt != nil {
		_, err := r.q.Exec(ctx, `UPDATE jobs SET status = 'QUEUED', last_error = $2, run_after = $3, locked_by = '', locked_at = NULL WHERE id = $1`,
			id, msg, *retryAt)
		return mapErr(err)
	}
	_, err := r.q.Exec(ctx, `UPDATE jobs SET status = 'FAILED', last_error = $2, finished_at = $3 WHERE id = $1`, id, msg, now)
	return mapErr(err)
}

func (r *jobs) RecoverStale(ctx context.Context, before time.Time) (int, error) {
	tag, err := r.q.Exec(ctx, `UPDATE jobs SET status = 'QUEUED', locked_by = '', locked_at = NULL
		WHERE status = 'RUNNING' AND locked_at < $1`, before)
	return int(tag.RowsAffected()), mapErr(err)
}

func (r *jobs) ListByApplication(ctx context.Context, appID string) ([]domain.Job, error) {
	rows, err := r.q.Query(ctx, `SELECT `+jobCols+` FROM jobs WHERE application_id = $1 ORDER BY id`, appID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Job
	for rows.Next() {
		j, err := scanJob(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, j)
	}
	return out, rows.Err()
}

type disbursements struct{ base }

func (r *disbursements) Get(ctx context.Context, appID string) (domain.Disbursement, error) {
	var d domain.Disbursement
	var st string
	var terms []byte
	err := r.q.QueryRow(ctx, `SELECT application_id, status, terms, created_at, accepted_at, signed_at, disbursed_at,
		COALESCE(handed_off_to, ''), COALESCE(handed_off_by, ''), handed_off_at, COALESCE(signed_by, '')
		FROM disbursements WHERE application_id = $1`, appID).
		Scan(&d.ApplicationID, &st, &terms, &d.CreatedAt, &d.AcceptedAt, &d.SignedAt, &d.DisbursedAt,
			&d.HandedOffTo, &d.HandedOffBy, &d.HandedOffAt, &d.SignedBy)
	if err != nil {
		return d, mapErr(err)
	}
	d.Status = domain.DisbursementStatus(st)
	return d, unjs(terms, &d.Terms)
}

func (r *disbursements) Upsert(ctx context.Context, d domain.Disbursement) error {
	_, err := r.q.Exec(ctx, `INSERT INTO disbursements (application_id, status, terms, created_at, accepted_at, signed_at, disbursed_at,
			handed_off_to, handed_off_by, handed_off_at, signed_by)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
		ON CONFLICT (application_id) DO UPDATE SET status = EXCLUDED.status, terms = EXCLUDED.terms,
			accepted_at = EXCLUDED.accepted_at, signed_at = EXCLUDED.signed_at, disbursed_at = EXCLUDED.disbursed_at,
			handed_off_to = EXCLUDED.handed_off_to, handed_off_by = EXCLUDED.handed_off_by, handed_off_at = EXCLUDED.handed_off_at,
			signed_by = EXCLUDED.signed_by`,
		d.ApplicationID, string(d.Status), js(d.Terms), d.CreatedAt, d.AcceptedAt, d.SignedAt, d.DisbursedAt,
		nz(d.HandedOffTo), nz(d.HandedOffBy), d.HandedOffAt, nz(d.SignedBy))
	return mapErr(err)
}

type operations struct{ base }

func (r *operations) Get(ctx context.Context, actorID, key string) (domain.OperationRecord, error) {
	var o domain.OperationRecord
	err := r.q.QueryRow(ctx, `SELECT actor_id, operation_key, scope, request_hash, response_body, created_at
		FROM operation_keys WHERE actor_id = $1 AND operation_key = $2`, actorID, key).
		Scan(&o.ActorID, &o.Key, &o.Scope, &o.RequestHash, &o.ResponseBody, &o.CreatedAt)
	return o, mapErr(err)
}

func (r *operations) Save(ctx context.Context, o domain.OperationRecord) error {
	_, err := r.q.Exec(ctx, `INSERT INTO operation_keys (actor_id, operation_key, scope, request_hash, response_body, created_at)
		VALUES ($1,$2,$3,$4,$5,$6)`, o.ActorID, o.Key, o.Scope, o.RequestHash, o.ResponseBody, o.CreatedAt)
	return mapErr(err)
}
