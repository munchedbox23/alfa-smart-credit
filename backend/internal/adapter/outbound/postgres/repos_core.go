package postgres

import (
	"context"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type users struct{ base }

const userCols = `id, phone, password_hash, role, full_name, position, COALESCE(company_id, ''), can_prepare, can_submit, can_accept, can_sign, demo, created_at,
	can_decide, can_manage_policy, credentials_version, disabled_at, email`

func scanUser(row interface{ Scan(...any) error }) (domain.User, error) {
	var u domain.User
	var role string
	err := row.Scan(&u.ID, &u.Phone, &u.PasswordHash, &role, &u.FullName, &u.Position, &u.CompanyID, &u.CanPrepare, &u.CanSubmit, &u.CanAccept, &u.CanSign, &u.Demo, &u.CreatedAt,
		&u.CanDecide, &u.CanManagePolicy, &u.CredentialsVersion, &u.DisabledAt, &u.Email)
	u.Role = domain.Role(role)
	return u, mapErr(err)
}

func (r *users) ByID(ctx context.Context, id string) (domain.User, error) {
	return scanUser(r.q.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE id = $1`, id))
}
func (r *users) ByPhone(ctx context.Context, phone string) (domain.User, error) {
	return scanUser(r.q.QueryRow(ctx, `SELECT `+userCols+` FROM users WHERE phone = $1`, phone))
}
func (r *users) Upsert(ctx context.Context, u domain.User) error {
	if u.CredentialsVersion < 1 {
		u.CredentialsVersion = 1
	}
	_, err := r.q.Exec(ctx, `
		INSERT INTO users (id, phone, password_hash, role, full_name, position, company_id,
			can_prepare, can_submit, can_accept, can_sign, demo, can_decide, can_manage_policy, credentials_version, disabled_at, email)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
		ON CONFLICT (id) DO UPDATE SET phone = EXCLUDED.phone, password_hash = EXCLUDED.password_hash,
			role = EXCLUDED.role, full_name = EXCLUDED.full_name, position = EXCLUDED.position,
			company_id = EXCLUDED.company_id, can_prepare = EXCLUDED.can_prepare, can_submit = EXCLUDED.can_submit,
			can_accept = EXCLUDED.can_accept, can_sign = EXCLUDED.can_sign, demo = EXCLUDED.demo,
			can_decide = EXCLUDED.can_decide, can_manage_policy = EXCLUDED.can_manage_policy,
			credentials_version = GREATEST(users.credentials_version, EXCLUDED.credentials_version),
			disabled_at = EXCLUDED.disabled_at, email = EXCLUDED.email`,
		u.ID, u.Phone, u.PasswordHash, string(u.Role), u.FullName, u.Position, nz(u.CompanyID), u.CanPrepare, u.CanSubmit,
		u.CanAccept, u.CanSign, u.Demo, u.CanDecide, u.CanManagePolicy, u.CredentialsVersion, u.DisabledAt, u.Email)
	return mapErr(err)
}
func (r *users) ListByCompany(ctx context.Context, companyID string) ([]domain.User, error) {
	rows, err := r.q.Query(ctx, `SELECT `+userCols+` FROM users WHERE company_id = $1 AND disabled_at IS NULL ORDER BY phone`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.User
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}
func (r *users) ListStaff(ctx context.Context) ([]domain.User, error) {
	rows, err := r.q.Query(ctx, `SELECT `+userCols+` FROM users WHERE role = 'MANAGER' AND disabled_at IS NULL ORDER BY phone`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.User
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}
func (r *users) ListDemo(ctx context.Context) ([]domain.User, error) {
	rows, err := r.q.Query(ctx, `SELECT `+userCols+` FROM users WHERE demo ORDER BY (role = 'MANAGER'), phone`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.User
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}

type sessions struct{ base }

func (r *sessions) Create(ctx context.Context, s domain.Session) error {
	_, err := r.q.Exec(ctx, `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, credentials_version) VALUES ($1,$2,$3,$4,$5,$6)`,
		s.ID, s.UserID, s.TokenHash, s.ExpiresAt, s.CreatedAt, max(s.CredentialsVersion, 1))
	return mapErr(err)
}
func (r *sessions) ByTokenHash(ctx context.Context, h string) (domain.Session, error) {
	var s domain.Session
	err := r.q.QueryRow(ctx, `SELECT id, user_id, token_hash, expires_at, created_at, credentials_version FROM sessions WHERE token_hash = $1`, h).
		Scan(&s.ID, &s.UserID, &s.TokenHash, &s.ExpiresAt, &s.CreatedAt, &s.CredentialsVersion)
	return s, mapErr(err)
}

func (r *sessions) DeleteByTokenHash(ctx context.Context, h string) error {
	_, err := r.q.Exec(ctx, `DELETE FROM sessions WHERE token_hash = $1`, h)
	return mapErr(err)
}

func (r *sessions) DeleteByUser(ctx context.Context, userID string) error {
	_, err := r.q.Exec(ctx, `DELETE FROM sessions WHERE user_id = $1`, userID)
	return mapErr(err)
}

type consents struct{ base }

func (r *consents) Create(ctx context.Context, c domain.Consent) error {
	_, err := r.q.Exec(ctx, `INSERT INTO consents (id, user_id, document_type, document_version, accepted_at, ip, user_agent)
		VALUES ($1,$2,$3,$4,$5,$6,$7)`,
		c.ID, c.UserID, c.DocumentType, c.DocumentVersion, c.AcceptedAt, c.IP, c.UserAgent)
	return mapErr(err)
}
func (r *consents) ListByUser(ctx context.Context, userID string) ([]domain.Consent, error) {
	rows, err := r.q.Query(ctx, `SELECT id, user_id, document_type, document_version, accepted_at, ip, user_agent
		FROM consents WHERE user_id = $1 ORDER BY accepted_at`, userID)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	var out []domain.Consent
	for rows.Next() {
		var c domain.Consent
		if err := rows.Scan(&c.ID, &c.UserID, &c.DocumentType, &c.DocumentVersion, &c.AcceptedAt, &c.IP, &c.UserAgent); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

type companies struct{ base }

func (r *companies) ByID(ctx context.Context, id string) (domain.Company, error) {
	var c domain.Company
	var fin, task []byte
	err := r.q.QueryRow(ctx, `SELECT id, inn, name, legal_form, activity, region, registration_date,
		business_active, current_overdue, financials, task FROM companies WHERE id = $1`, id).
		Scan(&c.ID, &c.INN, &c.Name, &c.LegalForm, &c.Activity, &c.Region, &c.RegistrationDate, &c.BusinessActive, &c.CurrentOverdue, &fin, &task)
	if err != nil {
		return c, mapErr(err)
	}
	if err := unjs(fin, &c.Financials); err != nil {
		return c, err
	}
	return c, unjs(task, &c.Task)
}
func (r *companies) Upsert(ctx context.Context, c domain.Company) error {
	_, err := r.q.Exec(ctx, `
		INSERT INTO companies (id, inn, name, legal_form, activity, region, registration_date, business_active, current_overdue, financials, task)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
		ON CONFLICT (id) DO UPDATE SET inn = EXCLUDED.inn, name = EXCLUDED.name, legal_form = EXCLUDED.legal_form,
			activity = EXCLUDED.activity, region = EXCLUDED.region, registration_date = EXCLUDED.registration_date,
			business_active = EXCLUDED.business_active, current_overdue = EXCLUDED.current_overdue, financials = EXCLUDED.financials,
			task = EXCLUDED.task`,
		c.ID, c.INN, c.Name, c.LegalForm, c.Activity, c.Region, c.RegistrationDate, c.BusinessActive, c.CurrentOverdue, js(c.Financials), js(c.Task))
	return mapErr(err)
}

func (r *companies) Lock(ctx context.Context, id string) error {
	var one int
	return mapErr(r.q.QueryRow(ctx, `SELECT 1 FROM companies WHERE id = $1 FOR UPDATE`, id).Scan(&one))
}

type products struct{ base }

const productCols = `id, family, name, description, secured, revolving, min_amount, max_amount, allowed_terms,
	annual_rate::float8, route, extra_fields, version, is_active, sort_order`

func scanProduct(row interface{ Scan(...any) error }) (domain.Product, error) {
	var p domain.Product
	var fam, route string
	var terms []int32
	var minA, maxA int64
	err := row.Scan(&p.ID, &fam, &p.Name, &p.Description, &p.Secured, &p.Revolving, &minA, &maxA, &terms,
		&p.AnnualRate, &route, &p.ExtraFields, &p.Version, &p.Active, &p.SortOrder)
	p.Family, p.Route = domain.ProductFamily(fam), domain.Route(route)
	p.MinAmount, p.MaxAmount, p.AllowedTerms = money.Kopecks(minA), money.Kopecks(maxA), ints(terms)
	return p, mapErr(err)
}

func (r *products) List(ctx context.Context) ([]domain.Product, error) {
	rows, err := r.q.Query(ctx, `SELECT `+productCols+` FROM products WHERE is_active ORDER BY sort_order, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Product
	for rows.Next() {
		p, err := scanProduct(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}
func (r *products) ListAll(ctx context.Context) ([]domain.Product, error) {
	rows, err := r.q.Query(ctx, `SELECT `+productCols+` FROM products ORDER BY sort_order, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Product
	for rows.Next() {
		p, err := scanProduct(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}
func (r *products) Versions(ctx context.Context, id string) ([]domain.ProductVersion, error) {
	rows, err := r.q.Query(ctx, `SELECT config, note, created_by, created_at FROM product_versions WHERE product_id = $1 ORDER BY version DESC`, id)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	var out []domain.ProductVersion
	for rows.Next() {
		var v domain.ProductVersion
		var cfg []byte
		if err := rows.Scan(&cfg, &v.Note, &v.CreatedBy, &v.CreatedAt); err != nil {
			return nil, err
		}
		if err := unjs(cfg, &v.Product); err != nil {
			return nil, err
		}
		out = append(out, v)
	}
	return out, rows.Err()
}
func (r *products) AppendVersion(ctx context.Context, v domain.ProductVersion) error {
	_, err := r.q.Exec(ctx, `INSERT INTO product_versions (product_id, version, config, note, created_by, created_at) VALUES ($1,$2,$3,$4,$5,$6)`,
		v.ID, v.Version, js(v.Product), v.Note, v.CreatedBy, v.CreatedAt)
	return mapErr(err)
}
func (r *products) ByID(ctx context.Context, id string) (domain.Product, error) {
	return scanProduct(r.q.QueryRow(ctx, `SELECT `+productCols+` FROM products WHERE id = $1`, id))
}
func (r *products) Upsert(ctx context.Context, p domain.Product) error {
	_, err := r.q.Exec(ctx, `
		INSERT INTO products (id, family, name, description, secured, revolving, min_amount, max_amount, allowed_terms,
			annual_rate, route, extra_fields, version, is_active, sort_order)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
		ON CONFLICT (id) DO UPDATE SET family = EXCLUDED.family, name = EXCLUDED.name, description = EXCLUDED.description,
			secured = EXCLUDED.secured, revolving = EXCLUDED.revolving, min_amount = EXCLUDED.min_amount,
			max_amount = EXCLUDED.max_amount, allowed_terms = EXCLUDED.allowed_terms, annual_rate = EXCLUDED.annual_rate,
			route = EXCLUDED.route, extra_fields = EXCLUDED.extra_fields, version = EXCLUDED.version,
			is_active = EXCLUDED.is_active, sort_order = EXCLUDED.sort_order`,
		p.ID, string(p.Family), p.Name, p.Description, p.Secured, p.Revolving, int64(p.MinAmount), int64(p.MaxAmount),
		int32s(p.AllowedTerms), p.AnnualRate, string(p.Route), strs(p.ExtraFields), p.Version, p.Active, p.SortOrder)
	return mapErr(err)
}

type offers struct{ base }

func (r *offers) ListByCompany(ctx context.Context, companyID string) ([]domain.Offer, error) {
	rows, err := r.q.Query(ctx, `SELECT company_id, product_id, personal_limit, note FROM client_offers WHERE company_id = $1`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Offer
	for rows.Next() {
		var o domain.Offer
		var lim int64
		if err := rows.Scan(&o.CompanyID, &o.ProductID, &lim, &o.Note); err != nil {
			return nil, err
		}
		o.PersonalLimit = money.Kopecks(lim)
		out = append(out, o)
	}
	return out, rows.Err()
}
func (r *offers) Upsert(ctx context.Context, o domain.Offer) error {
	_, err := r.q.Exec(ctx, `
		INSERT INTO client_offers (company_id, product_id, personal_limit, note) VALUES ($1,$2,$3,$4)
		ON CONFLICT (company_id, product_id) DO UPDATE SET personal_limit = EXCLUDED.personal_limit,
			note = EXCLUDED.note, updated_at = now()`, o.CompanyID, o.ProductID, int64(o.PersonalLimit), o.Note)
	return mapErr(err)
}

type policies struct{ base }

func scanPolicy(row interface{ Scan(...any) error }) (domain.Policy, error) {
	var cfg []byte
	var p domain.Policy
	var version string
	var active bool
	var createdAt time.Time
	var note, createdBy string
	if err := row.Scan(&version, &cfg, &active, &createdAt, &note, &createdBy); err != nil {
		return p, mapErr(err)
	}
	if err := unjs(cfg, &p); err != nil {
		return p, err
	}
	p.Version, p.Active, p.CreatedAt, p.Note, p.CreatedBy = version, active, createdAt, note, createdBy
	return p, nil
}

const policyCols = `version, config, is_active, created_at, note, created_by`

func (r *policies) Active(ctx context.Context) (domain.Policy, error) {
	return scanPolicy(r.q.QueryRow(ctx, `SELECT `+policyCols+` FROM policy_versions WHERE is_active`))
}
func (r *policies) ByVersion(ctx context.Context, version string) (domain.Policy, error) {
	return scanPolicy(r.q.QueryRow(ctx, `SELECT `+policyCols+` FROM policy_versions WHERE version = $1`, version))
}
func (r *policies) List(ctx context.Context) ([]domain.Policy, error) {
	rows, err := r.q.Query(ctx, `SELECT `+policyCols+` FROM policy_versions ORDER BY created_at DESC, version DESC`)
	if err != nil {
		return nil, mapErr(err)
	}
	defer rows.Close()
	var out []domain.Policy
	for rows.Next() {
		p, err := scanPolicy(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}
func (r *policies) Upsert(ctx context.Context, p domain.Policy) error {
	if _, err := r.q.Exec(ctx, `UPDATE policy_versions SET is_active = false WHERE is_active AND version <> $1`, p.Version); err != nil {
		return mapErr(err)
	}
	_, err := r.q.Exec(ctx, `
		INSERT INTO policy_versions (version, config, is_active, note, created_by) VALUES ($1, $2, true, $3, $4)
		ON CONFLICT (version) DO UPDATE SET config = EXCLUDED.config, is_active = true,
			note = EXCLUDED.note, created_by = EXCLUDED.created_by`, p.Version, js(p), p.Note, p.CreatedBy)
	return mapErr(err)
}

type applications struct{ base }

const appCols = `id, number, client_id, company_id, product_id, product_version, COALESCE(parent_application_id, ''),
	form, status, application_version, COALESCE(snapshot_id, ''), COALESCE(processing_stage, ''),
	COALESCE(processing_status, ''), COALESCE(assigned_manager_id, ''), manual_route_locked, manual_route_reason,
	submitted_at, status_changed_at, created_at, updated_at`

func scanApp(row interface{ Scan(...any) error }) (domain.Application, error) {
	var a domain.Application
	var form []byte
	var status, stage, proc string
	err := row.Scan(&a.ID, &a.Number, &a.ClientID, &a.CompanyID, &a.ProductID, &a.ProductVersion, &a.ParentApplicationID,
		&form, &status, &a.Version, &a.SnapshotID, &stage, &proc, &a.AssignedManagerID, &a.ManualRouteLocked,
		&a.ManualRouteReason, &a.SubmittedAt, &a.StatusChangedAt, &a.CreatedAt, &a.UpdatedAt)
	if err != nil {
		return a, mapErr(err)
	}
	a.Status, a.ProcessingStage, a.ProcessingStatus = domain.Status(status), domain.Stage(stage), domain.ProcessingStatus(proc)
	return a, unjs(form, &a.Form)
}

func (r *applications) Create(ctx context.Context, a domain.Application) (domain.Application, error) {
	row := r.q.QueryRow(ctx, `
		INSERT INTO applications (id, number, client_id, company_id, product_id, product_version, parent_application_id,
			form, status, application_version, snapshot_id, processing_stage, processing_status, assigned_manager_id,
			manual_route_locked, manual_route_reason, submitted_at, status_changed_at, created_at, updated_at)
		VALUES ($1, COALESCE(NULLIF($2::bigint, 0), nextval(pg_get_serial_sequence('applications', 'number'))),
			$3,$4,$5,$6,$7,$8,$9,1,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
		RETURNING `+appCols,
		a.ID, a.Number, a.ClientID, a.CompanyID, a.ProductID, a.ProductVersion, nz(a.ParentApplicationID), js(a.Form),
		string(a.Status), nz(a.SnapshotID), nz(string(a.ProcessingStage)), nz(string(a.ProcessingStatus)), nz(a.AssignedManagerID),
		a.ManualRouteLocked, a.ManualRouteReason, a.SubmittedAt, a.StatusChangedAt, a.CreatedAt, a.UpdatedAt)
	return scanApp(row)
}

func (r *applications) ByID(ctx context.Context, id string) (domain.Application, error) {
	return scanApp(r.q.QueryRow(ctx, `SELECT `+appCols+` FROM applications WHERE id = $1`, id))
}

const updateSet = `form = $2, status = $3, snapshot_id = $4, processing_stage = $5, processing_status = $6,
	assigned_manager_id = $7, manual_route_locked = $8, manual_route_reason = $9, submitted_at = $10,
	status_changed_at = $11, updated_at = $12`

func updateArgs(a domain.Application) []any {
	return []any{a.ID, js(a.Form), string(a.Status), nz(a.SnapshotID), nz(string(a.ProcessingStage)), nz(string(a.ProcessingStatus)),
		nz(a.AssignedManagerID), a.ManualRouteLocked, a.ManualRouteReason, a.SubmittedAt, a.StatusChangedAt, a.UpdatedAt}
}

func (r *applications) Update(ctx context.Context, a domain.Application, expected int) (domain.Application, error) {
	args := append(updateArgs(a), expected)
	row := r.q.QueryRow(ctx, `UPDATE applications SET `+updateSet+`, application_version = application_version + 1
		WHERE id = $1 AND application_version = $13 RETURNING `+appCols, args...)
	out, err := scanApp(row)
	if err == domain.ErrNotFound {
		var exists bool
		if e := r.q.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM applications WHERE id = $1)`, a.ID).Scan(&exists); e == nil && exists {
			return a, domain.ErrVersionConflict
		}
	}
	return out, err
}

func (r *applications) UpdateNoBump(ctx context.Context, a domain.Application) error {
	tag, err := r.q.Exec(ctx, `UPDATE applications SET `+updateSet+` WHERE id = $1`, updateArgs(a)...)
	if err != nil {
		return mapErr(err)
	}
	if tag.RowsAffected() == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func (r *applications) list(ctx context.Context, where string, args ...any) ([]domain.Application, error) {
	rows, err := r.q.Query(ctx, `SELECT `+appCols+` FROM applications `+where, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []domain.Application
	for rows.Next() {
		a, err := scanApp(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, a)
	}
	return out, rows.Err()
}

func (r *applications) ListByCompany(ctx context.Context, companyID string) ([]domain.Application, error) {
	return r.list(ctx, `WHERE company_id = $1 ORDER BY created_at DESC, number DESC`, companyID)
}

func (r *applications) ListQueue(ctx context.Context, f port.QueueFilter) ([]domain.Application, error) {
	statuses := make([]string, 0, len(f.Statuses))
	for _, s := range f.Statuses {
		statuses = append(statuses, string(s))
	}
	return r.list(ctx, `WHERE status <> 'DRAFT'
		AND (cardinality($1::text[]) = 0 OR status = ANY($1))
		AND ($2 = '' OR product_id = $2)
		AND ($3 <> 'me' OR assigned_manager_id = $4)
		AND ($3 <> 'none' OR assigned_manager_id IS NULL)
		AND (NOT $5 OR processing_status = 'FAILED')
		ORDER BY submitted_at, number`, statuses, f.ProductID, f.Assignee, f.ManagerID, f.TechnicalError)
}

func (r *applications) ListSubmittedBetween(ctx context.Context, from, to time.Time) ([]domain.Application, error) {
	return r.list(ctx, `WHERE submitted_at >= $1 AND submitted_at < $2 ORDER BY submitted_at`, from, to)
}

type snapshots struct{ base }

type snapshotData struct {
	Form       domain.Form       `json:"form"`
	Company    domain.Company    `json:"company"`
	Financials domain.Financials `json:"financials"`
	Product    domain.Product    `json:"product"`
}

func (r *snapshots) Create(ctx context.Context, s domain.Snapshot) (domain.Snapshot, error) {
	data := snapshotData{Form: s.Form, Company: s.Company, Financials: s.Financials, Product: s.Product}
	_, err := r.q.Exec(ctx, `INSERT INTO input_snapshots (id, application_id, application_version, data, created_at) VALUES ($1,$2,$3,$4,$5)`,
		s.ID, s.ApplicationID, s.Version, js(data), s.CreatedAt)
	return s, mapErr(err)
}
func (r *snapshots) ByID(ctx context.Context, id string) (domain.Snapshot, error) {
	var s domain.Snapshot
	var raw []byte
	err := r.q.QueryRow(ctx, `SELECT id, application_id, application_version, data, created_at FROM input_snapshots WHERE id = $1`, id).
		Scan(&s.ID, &s.ApplicationID, &s.Version, &raw, &s.CreatedAt)
	if err != nil {
		return s, mapErr(err)
	}
	var d snapshotData
	if err := unjs(raw, &d); err != nil {
		return s, err
	}
	s.Form, s.Company, s.Financials, s.Product = d.Form, d.Company, d.Financials, d.Product
	return s, nil
}
