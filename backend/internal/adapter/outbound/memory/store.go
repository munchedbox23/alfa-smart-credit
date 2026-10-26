package memory

import (
	"context"
	"maps"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type data struct {
	users       map[string]domain.User
	sessions    map[string]domain.Session
	consents    []domain.Consent
	companies   map[string]domain.Company
	products    map[string]domain.Product
	offers      map[string]domain.Offer
	policy      *domain.Policy
	apps        map[string]domain.Application
	nextNumber  int64
	snapshots   map[string]domain.Snapshot
	stageRuns   []domain.StageRun
	checks      []domain.Check
	external    []domain.ExternalCheck
	assessments []domain.Assessment
	infoReqs    []domain.InfoRequest
	decisions   map[string]domain.Decision
	events      []domain.Event
	eventSeq    int64
	jobs        []domain.Job
	jobSeq      int64
	disb        map[string]domain.Disbursement
	ops         map[string]domain.OperationRecord

	policies        []domain.Policy
	productVersions map[string][]domain.ProductVersion
	notifications   []domain.Notification
	notifSettings   map[string]domain.NotificationSettings
	messages        []domain.Message
	messageReads    map[string]time.Time
	invitations     []domain.Invitation
	audit           []domain.AuditEntry
	auditSeq        int64
	assistant       []domain.AssistantMessage
	documents       []domain.Document
	mail            []mailRow
}

type mailRow struct {
	domain.MailMessage
	sent, failed bool
	leaseUntil   time.Time
}

func newData() *data {
	return &data{
		users: map[string]domain.User{}, sessions: map[string]domain.Session{}, companies: map[string]domain.Company{},
		products: map[string]domain.Product{}, offers: map[string]domain.Offer{}, apps: map[string]domain.Application{},
		nextNumber: 1042, snapshots: map[string]domain.Snapshot{}, decisions: map[string]domain.Decision{},
		disb: map[string]domain.Disbursement{}, ops: map[string]domain.OperationRecord{},
		productVersions: map[string][]domain.ProductVersion{}, notifSettings: map[string]domain.NotificationSettings{},
		messageReads: map[string]time.Time{},
	}
}

func (d *data) clone() *data {
	c := *d
	c.users, c.sessions, c.companies = maps.Clone(d.users), maps.Clone(d.sessions), maps.Clone(d.companies)
	c.products, c.offers, c.apps = maps.Clone(d.products), maps.Clone(d.offers), maps.Clone(d.apps)
	c.snapshots, c.decisions, c.disb, c.ops = maps.Clone(d.snapshots), maps.Clone(d.decisions), maps.Clone(d.disb), maps.Clone(d.ops)
	c.consents = slices.Clone(d.consents)
	c.stageRuns, c.checks, c.assessments = slices.Clone(d.stageRuns), slices.Clone(d.checks), slices.Clone(d.assessments)
	c.infoReqs, c.events, c.jobs = slices.Clone(d.infoReqs), slices.Clone(d.events), slices.Clone(d.jobs)
	if d.policy != nil {
		p := *d.policy
		c.policy = &p
	}
	c.policies, c.notifications, c.messages = slices.Clone(d.policies), slices.Clone(d.notifications), slices.Clone(d.messages)
	c.invitations, c.audit = slices.Clone(d.invitations), slices.Clone(d.audit)
	c.external = slices.Clone(d.external)
	c.assistant, c.documents, c.mail = slices.Clone(d.assistant), slices.Clone(d.documents), slices.Clone(d.mail)
	c.notifSettings, c.messageReads = maps.Clone(d.notifSettings), maps.Clone(d.messageReads)
	c.productVersions = make(map[string][]domain.ProductVersion, len(d.productVersions))
	for k, v := range d.productVersions {
		c.productVersions[k] = slices.Clone(v)
	}
	return &c
}

type Store struct {
	mu sync.Mutex
	d  *data
}

func New() *Store { return &Store{d: newData()} }

type locker interface {
	Lock()
	Unlock()
}
type nop struct{}

func (nop) Lock()   {}
func (nop) Unlock() {}

func (s *Store) Ping(context.Context) error { return nil }

func (s *Store) Repos() port.Repos { return s.build(&s.mu, nil) }

func (s *Store) Tx(ctx context.Context, fn func(port.Repos) error) error {
	var hooks []func()
	err := func() error {
		s.mu.Lock()
		defer s.mu.Unlock()
		backup := s.d.clone()
		if err := fn(s.build(nop{}, &hooks)); err != nil {
			s.d = backup
			return err
		}
		return nil
	}()
	if err == nil {
		for _, hook := range hooks {
			hook()
		}
	}
	return err
}

func (s *Store) build(l locker, hooks *[]func()) port.Repos {
	b := base{s: s, l: l}
	return port.Repos{
		Users: &users{b}, Sessions: &sessions{b}, Consents: &consents{b}, Companies: &companies{b}, Products: &products{b},
		Offers: &offers{b}, Policies: &policies{b}, Applications: &applications{b}, Snapshots: &snapshots{b},
		StageRuns: &stageRuns{b}, Checks: &checks{b}, ExternalChecks: &externalChecks{b}, Assessments: &assessments{b}, InfoRequests: &infoRequests{b},
		Decisions: &decisions{b}, Events: &events{b}, Jobs: &jobs{b}, Disbursements: &disbursements{b},
		Operations: &operations{b}, Notifications: &notifications{b}, Messages: &messages{b},
		Invitations: &invitations{b}, Audit: &audit{b}, AssistantHistory: &assistantHistory{b}, Documents: &documents{b}, Mail: &mail{b},
		OnCommit: func(f func()) {
			if hooks == nil {
				f()
				return
			}
			*hooks = append(*hooks, f)
		},
	}
}

type base struct {
	s *Store
	l locker
}

func (b *base) lock() func() {
	b.l.Lock()
	return b.l.Unlock
}
func (b *base) d() *data { return b.s.d }

type users struct{ base }

func (r *users) ByID(_ context.Context, id string) (domain.User, error) {
	defer r.lock()()
	if u, ok := r.d().users[id]; ok {
		return u, nil
	}
	return domain.User{}, domain.ErrNotFound
}
func (r *users) ByPhone(_ context.Context, phone string) (domain.User, error) {
	defer r.lock()()
	for _, u := range r.d().users {
		if u.Phone == phone {
			return u, nil
		}
	}
	return domain.User{}, domain.ErrNotFound
}
func (r *users) Upsert(_ context.Context, u domain.User) error {
	defer r.lock()()
	r.d().users[u.ID] = u
	return nil
}
func (r *users) ListByCompany(_ context.Context, companyID string) ([]domain.User, error) {
	defer r.lock()()
	var out []domain.User
	for _, u := range r.d().users {
		if u.CompanyID == companyID && u.Active() {
			out = append(out, u)
		}
	}
	slices.SortFunc(out, func(a, b domain.User) int { return strings.Compare(a.Phone, b.Phone) })
	return out, nil
}
func (r *users) ListStaff(_ context.Context) ([]domain.User, error) {
	defer r.lock()()
	var out []domain.User
	for _, u := range r.d().users {
		if u.Role == domain.RoleManager && u.Active() {
			out = append(out, u)
		}
	}
	slices.SortFunc(out, func(a, b domain.User) int { return strings.Compare(a.Phone, b.Phone) })
	return out, nil
}
func (r *users) ListDemo(_ context.Context) ([]domain.User, error) {
	defer r.lock()()
	var out []domain.User
	for _, u := range r.d().users {
		if u.Demo {
			out = append(out, u)
		}
	}
	slices.SortFunc(out, func(a, b domain.User) int {
		if a.Role != b.Role {
			if a.Role == domain.RoleEntrepreneur {
				return -1
			}
			return 1
		}
		return compare(a.Phone, b.Phone)
	})
	return out, nil
}

func compare(a, b string) int {
	switch {
	case a < b:
		return -1
	case a > b:
		return 1
	}
	return 0
}

type sessions struct{ base }

func (r *sessions) Create(_ context.Context, s domain.Session) error {
	defer r.lock()()
	r.d().sessions[s.TokenHash] = s
	return nil
}
func (r *sessions) ByTokenHash(_ context.Context, h string) (domain.Session, error) {
	defer r.lock()()
	if s, ok := r.d().sessions[h]; ok {
		return s, nil
	}
	return domain.Session{}, domain.ErrNotFound
}

func (r *sessions) DeleteByTokenHash(_ context.Context, h string) error {
	defer r.lock()()
	delete(r.d().sessions, h)
	return nil
}

func (r *sessions) DeleteByUser(_ context.Context, userID string) error {
	defer r.lock()()
	for h, sess := range r.d().sessions {
		if sess.UserID == userID {
			delete(r.d().sessions, h)
		}
	}
	return nil
}

type consents struct{ base }

func (r *consents) Create(_ context.Context, c domain.Consent) error {
	defer r.lock()()
	r.d().consents = append(r.d().consents, c)
	return nil
}
func (r *consents) ListByUser(_ context.Context, userID string) ([]domain.Consent, error) {
	defer r.lock()()
	var out []domain.Consent
	for _, c := range r.d().consents {
		if c.UserID == userID {
			out = append(out, c)
		}
	}
	return out, nil
}

type companies struct{ base }

func (r *companies) ByID(_ context.Context, id string) (domain.Company, error) {
	defer r.lock()()
	if c, ok := r.d().companies[id]; ok {
		return c, nil
	}
	return domain.Company{}, domain.ErrNotFound
}
func (r *companies) Upsert(_ context.Context, c domain.Company) error {
	defer r.lock()()
	r.d().companies[c.ID] = c
	return nil
}

func (r *companies) Lock(_ context.Context, id string) error {
	defer r.lock()()
	if _, ok := r.d().companies[id]; !ok {
		return domain.ErrNotFound
	}
	return nil
}

type products struct{ base }

func (r *products) List(_ context.Context) ([]domain.Product, error) {
	defer r.lock()()
	var out []domain.Product
	for _, p := range r.d().products {
		if p.Active {
			out = append(out, p)
		}
	}
	slices.SortFunc(out, func(a, b domain.Product) int { return a.SortOrder - b.SortOrder })
	return out, nil
}
func (r *products) ListAll(_ context.Context) ([]domain.Product, error) {
	defer r.lock()()
	out := make([]domain.Product, 0, len(r.d().products))
	for _, p := range r.d().products {
		out = append(out, p)
	}
	slices.SortFunc(out, func(a, b domain.Product) int { return a.SortOrder - b.SortOrder })
	return out, nil
}
func (r *products) Versions(_ context.Context, id string) ([]domain.ProductVersion, error) {
	defer r.lock()()
	out := slices.Clone(r.d().productVersions[id])
	slices.SortFunc(out, func(a, b domain.ProductVersion) int { return b.Version - a.Version })
	return out, nil
}
func (r *products) AppendVersion(_ context.Context, v domain.ProductVersion) error {
	defer r.lock()()
	for _, x := range r.d().productVersions[v.ID] {
		if x.Version == v.Version {
			return domain.ErrAlreadyExists
		}
	}
	r.d().productVersions[v.ID] = append(r.d().productVersions[v.ID], v)
	return nil
}
func (r *products) ByID(_ context.Context, id string) (domain.Product, error) {
	defer r.lock()()
	if p, ok := r.d().products[id]; ok {
		return p, nil
	}
	return domain.Product{}, domain.ErrNotFound
}
func (r *products) Upsert(_ context.Context, p domain.Product) error {
	defer r.lock()()
	r.d().products[p.ID] = p
	return nil
}

type offers struct{ base }

func (r *offers) ListByCompany(_ context.Context, id string) ([]domain.Offer, error) {
	defer r.lock()()
	var out []domain.Offer
	for _, o := range r.d().offers {
		if o.CompanyID == id {
			out = append(out, o)
		}
	}
	return out, nil
}
func (r *offers) Upsert(_ context.Context, o domain.Offer) error {
	defer r.lock()()
	r.d().offers[o.CompanyID+"|"+o.ProductID] = o
	return nil
}

type policies struct{ base }

func (r *policies) Active(_ context.Context) (domain.Policy, error) {
	defer r.lock()()
	if p := r.d().policy; p != nil {
		return *p, nil
	}
	return domain.Policy{}, domain.ErrNotFound
}
func (r *policies) Upsert(_ context.Context, p domain.Policy) error {
	defer r.lock()()
	d := r.d()
	p.Active = true
	d.policy = &p
	for i := range d.policies {
		d.policies[i].Active = false
	}
	for i, x := range d.policies {
		if x.Version == p.Version {
			d.policies[i] = p
			return nil
		}
	}
	d.policies = append(d.policies, p)
	return nil
}
func (r *policies) List(_ context.Context) ([]domain.Policy, error) {
	defer r.lock()()
	out := slices.Clone(r.d().policies)
	slices.SortStableFunc(out, func(a, b domain.Policy) int { return b.CreatedAt.Compare(a.CreatedAt) })
	return out, nil
}
func (r *policies) ByVersion(_ context.Context, version string) (domain.Policy, error) {
	defer r.lock()()
	for _, p := range r.d().policies {
		if p.Version == version {
			return p, nil
		}
	}
	return domain.Policy{}, domain.ErrNotFound
}

type applications struct{ base }

func (r *applications) Create(_ context.Context, a domain.Application) (domain.Application, error) {
	defer r.lock()()
	d := r.d()
	if a.ID == "" {
		return a, domain.Internal("id required")
	}
	if a.Number == 0 {
		a.Number = d.nextNumber
		d.nextNumber++
	}
	a.Version = 1
	d.apps[a.ID] = a
	return a, nil
}
func (r *applications) ByID(_ context.Context, id string) (domain.Application, error) {
	defer r.lock()()
	if a, ok := r.d().apps[id]; ok {
		return a, nil
	}
	return domain.Application{}, domain.ErrNotFound
}
func (r *applications) Update(_ context.Context, a domain.Application, expected int) (domain.Application, error) {
	defer r.lock()()
	cur, ok := r.d().apps[a.ID]
	if !ok {
		return a, domain.ErrNotFound
	}
	if cur.Version != expected {
		return a, domain.ErrVersionConflict
	}
	a.Version = expected + 1
	r.d().apps[a.ID] = a
	return a, nil
}
func (r *applications) UpdateNoBump(_ context.Context, a domain.Application) error {
	defer r.lock()()
	cur, ok := r.d().apps[a.ID]
	if !ok {
		return domain.ErrNotFound
	}
	a.Version = cur.Version
	r.d().apps[a.ID] = a
	return nil
}
func (r *applications) ListByCompany(_ context.Context, companyID string) ([]domain.Application, error) {
	defer r.lock()()
	var out []domain.Application
	for _, a := range r.d().apps {
		if a.CompanyID == companyID {
			out = append(out, a)
		}
	}
	return out, nil
}
func (r *applications) ListQueue(_ context.Context, f port.QueueFilter) ([]domain.Application, error) {
	defer r.lock()()
	var out []domain.Application
	for _, a := range r.d().apps {
		if a.Status == domain.StatusDraft {
			continue
		}
		if len(f.Statuses) > 0 && !slices.Contains(f.Statuses, a.Status) {
			continue
		}
		if f.ProductID != "" && a.ProductID != f.ProductID {
			continue
		}
		switch f.Assignee {
		case "me":
			if a.AssignedManagerID != f.ManagerID {
				continue
			}
		case "none":
			if a.AssignedManagerID != "" {
				continue
			}
		}
		if f.TechnicalError && a.ProcessingStatus != domain.ProcFailed {
			continue
		}
		out = append(out, a)
	}
	slices.SortFunc(out, func(a, b domain.Application) int {
		switch {
		case a.SubmittedAt == nil || b.SubmittedAt == nil:
			return int(a.Number - b.Number)
		case a.SubmittedAt.Before(*b.SubmittedAt):
			return -1
		case a.SubmittedAt.After(*b.SubmittedAt):
			return 1
		}
		return int(a.Number - b.Number)
	})
	return out, nil
}
func (r *applications) ListSubmittedBetween(_ context.Context, from, to time.Time) ([]domain.Application, error) {
	defer r.lock()()
	var out []domain.Application
	for _, a := range r.d().apps {
		if a.SubmittedAt != nil && !a.SubmittedAt.Before(from) && a.SubmittedAt.Before(to) {
			out = append(out, a)
		}
	}
	return out, nil
}

type snapshots struct{ base }

func (r *snapshots) Create(_ context.Context, s domain.Snapshot) (domain.Snapshot, error) {
	defer r.lock()()
	r.d().snapshots[s.ID] = s
	return s, nil
}
func (r *snapshots) ByID(_ context.Context, id string) (domain.Snapshot, error) {
	defer r.lock()()
	if s, ok := r.d().snapshots[id]; ok {
		return s, nil
	}
	return domain.Snapshot{}, domain.ErrNotFound
}

type stageRuns struct{ base }

func (r *stageRuns) Create(_ context.Context, s domain.StageRun) (domain.StageRun, error) {
	defer r.lock()()
	r.d().stageRuns = append(r.d().stageRuns, s)
	return s, nil
}
func (r *stageRuns) Update(_ context.Context, s domain.StageRun) error {
	defer r.lock()()
	for i, x := range r.d().stageRuns {
		if x.ID == s.ID {
			r.d().stageRuns[i] = s
			return nil
		}
	}
	return domain.ErrNotFound
}
func (r *stageRuns) ListByApplication(_ context.Context, id string) ([]domain.StageRun, error) {
	defer r.lock()()
	var out []domain.StageRun
	for _, x := range r.d().stageRuns {
		if x.ApplicationID == id {
			out = append(out, x)
		}
	}
	return out, nil
}

type checks struct{ base }

func (r *checks) ReplaceForSnapshot(_ context.Context, appID, snapID string, cs []domain.Check) error {
	defer r.lock()()
	d := r.d()
	d.checks = slices.DeleteFunc(slices.Clone(d.checks), func(c domain.Check) bool {
		return c.ApplicationID == appID && c.SnapshotID == snapID
	})
	d.checks = append(d.checks, cs...)
	return nil
}
func (r *checks) ListByApplication(_ context.Context, id string) ([]domain.Check, error) {
	defer r.lock()()
	var out []domain.Check
	for _, c := range r.d().checks {
		if c.ApplicationID == id {
			out = append(out, c)
		}
	}
	return out, nil
}

type assessments struct{ base }

func (r *assessments) Save(_ context.Context, a domain.Assessment) (domain.Assessment, error) {
	defer r.lock()()
	r.d().assessments = append(r.d().assessments, a)
	return a, nil
}
func (r *assessments) ListByApplication(_ context.Context, id string) ([]domain.Assessment, error) {
	defer r.lock()()
	var out []domain.Assessment
	for _, a := range r.d().assessments {
		if a.ApplicationID == id {
			out = append(out, a)
		}
	}
	return out, nil
}

type infoRequests struct{ base }

func (r *infoRequests) Create(_ context.Context, q domain.InfoRequest) (domain.InfoRequest, error) {
	defer r.lock()()
	for _, x := range r.d().infoReqs {
		if x.ApplicationID == q.ApplicationID && x.Status == domain.InfoOpen {
			return q, domain.Conflict("open_request_exists", "По заявке уже есть открытый запрос сведений")
		}
	}
	r.d().infoReqs = append(r.d().infoReqs, q)
	return q, nil
}
func (r *infoRequests) Open(_ context.Context, appID string) (domain.InfoRequest, error) {
	defer r.lock()()
	for _, x := range r.d().infoReqs {
		if x.ApplicationID == appID && x.Status == domain.InfoOpen {
			return x, nil
		}
	}
	return domain.InfoRequest{}, domain.ErrNotFound
}
func (r *infoRequests) Update(_ context.Context, q domain.InfoRequest) error {
	defer r.lock()()
	for i, x := range r.d().infoReqs {
		if x.ID == q.ID {
			r.d().infoReqs[i] = q
			return nil
		}
	}
	return domain.ErrNotFound
}
func (r *infoRequests) ListByApplication(_ context.Context, id string) ([]domain.InfoRequest, error) {
	defer r.lock()()
	var out []domain.InfoRequest
	for _, x := range r.d().infoReqs {
		if x.ApplicationID == id {
			out = append(out, x)
		}
	}
	return out, nil
}

type decisions struct{ base }

func (r *decisions) Create(_ context.Context, dc domain.Decision) (domain.Decision, error) {
	defer r.lock()()
	if _, ok := r.d().decisions[dc.ApplicationID]; ok {
		return dc, domain.ErrAlreadyExists
	}
	r.d().decisions[dc.ApplicationID] = dc
	return dc, nil
}
func (r *decisions) ByApplication(_ context.Context, id string) (domain.Decision, error) {
	defer r.lock()()
	if x, ok := r.d().decisions[id]; ok {
		return x, nil
	}
	return domain.Decision{}, domain.ErrNotFound
}

type events struct{ base }

func (r *events) Append(_ context.Context, e domain.Event) error {
	defer r.lock()()
	r.d().eventSeq++
	e.ID = r.d().eventSeq
	r.d().events = append(r.d().events, e)
	return nil
}
func (r *events) ListByApplication(_ context.Context, id string) ([]domain.Event, error) {
	defer r.lock()()
	var out []domain.Event
	for _, e := range r.d().events {
		if e.ApplicationID == id {
			out = append(out, e)
		}
	}
	return out, nil
}

type jobs struct{ base }

func (r *jobs) Enqueue(_ context.Context, j domain.Job) (domain.Job, error) {
	defer r.lock()()
	d := r.d()
	for _, x := range d.jobs {
		if x.DedupKey == j.DedupKey {
			return x, nil
		}
	}
	d.jobSeq++
	j.ID, j.Status = d.jobSeq, domain.JobQueued
	d.jobs = append(d.jobs, j)
	return j, nil
}
func (r *jobs) Claim(_ context.Context, worker string, now time.Time) (domain.Job, error) {
	defer r.lock()()
	d := r.d()
	best := -1
	for i, j := range d.jobs {
		if j.Status == domain.JobQueued && !j.RunAfter.After(now) && (best < 0 || j.ID < d.jobs[best].ID) {
			best = i
		}
	}
	if best < 0 {
		return domain.Job{}, domain.ErrNotFound
	}
	j := &d.jobs[best]
	j.Status, j.Attempt, j.LockedBy, j.LockedAt = domain.JobRunning, j.Attempt+1, worker, &now
	return *j, nil
}
func (r *jobs) find(id int64) *domain.Job {
	for i := range r.d().jobs {
		if r.d().jobs[i].ID == id {
			return &r.d().jobs[i]
		}
	}
	return nil
}
func (r *jobs) Complete(_ context.Context, id int64, now time.Time) error {
	defer r.lock()()
	if j := r.find(id); j != nil {
		j.Status, j.FinishedAt = domain.JobSucceeded, &now
		return nil
	}
	return domain.ErrNotFound
}
func (r *jobs) Fail(_ context.Context, id int64, msg string, retryAt *time.Time, now time.Time) error {
	defer r.lock()()
	j := r.find(id)
	if j == nil {
		return domain.ErrNotFound
	}
	j.LastError = msg
	if retryAt != nil {
		j.Status, j.RunAfter, j.LockedBy, j.LockedAt = domain.JobQueued, *retryAt, "", nil
		return nil
	}
	j.Status, j.FinishedAt = domain.JobFailed, &now
	return nil
}
func (r *jobs) RecoverStale(_ context.Context, before time.Time) (int, error) {
	defer r.lock()()
	n := 0
	for i := range r.d().jobs {
		j := &r.d().jobs[i]
		if j.Status == domain.JobRunning && j.LockedAt != nil && j.LockedAt.Before(before) {
			j.Status, j.LockedBy, j.LockedAt = domain.JobQueued, "", nil
			n++
		}
	}
	return n, nil
}
func (r *jobs) ListByApplication(_ context.Context, id string) ([]domain.Job, error) {
	defer r.lock()()
	var out []domain.Job
	for _, j := range r.d().jobs {
		if j.ApplicationID == id {
			out = append(out, j)
		}
	}
	return out, nil
}

type disbursements struct{ base }

func (r *disbursements) Get(_ context.Context, id string) (domain.Disbursement, error) {
	defer r.lock()()
	if x, ok := r.d().disb[id]; ok {
		return x, nil
	}
	return domain.Disbursement{}, domain.ErrNotFound
}
func (r *disbursements) Upsert(_ context.Context, x domain.Disbursement) error {
	defer r.lock()()
	r.d().disb[x.ApplicationID] = x
	return nil
}

type operations struct{ base }

func (r *operations) Get(_ context.Context, actor, key string) (domain.OperationRecord, error) {
	defer r.lock()()
	if x, ok := r.d().ops[actor+"|"+key]; ok {
		return x, nil
	}
	return domain.OperationRecord{}, domain.ErrNotFound
}
func (r *operations) Save(_ context.Context, x domain.OperationRecord) error {
	defer r.lock()()
	r.d().ops[x.ActorID+"|"+x.Key] = x
	return nil
}

type notifications struct{ base }

func (r *notifications) Create(_ context.Context, n domain.Notification) error {
	defer r.lock()()
	r.d().notifications = append(r.d().notifications, n)
	return nil
}

func (r *notifications) visible(userID string, importantOnly bool) []domain.Notification {
	var out []domain.Notification
	for _, n := range r.d().notifications {
		if n.UserID == userID && (!importantOnly || n.Important) {
			out = append(out, n)
		}
	}
	slices.SortStableFunc(out, func(a, b domain.Notification) int { return b.CreatedAt.Compare(a.CreatedAt) })
	return out
}

func (r *notifications) Page(_ context.Context, userID string, importantOnly bool, offset, limit int) ([]domain.Notification, int, error) {
	defer r.lock()()
	all := r.visible(userID, importantOnly)
	total := len(all)
	if offset >= total {
		return []domain.Notification{}, total, nil
	}
	end := min(offset+limit, total)
	return all[offset:end], total, nil
}
func (r *notifications) Unread(_ context.Context, userID string, importantOnly bool) (int, error) {
	defer r.lock()()
	n := 0
	for _, x := range r.visible(userID, importantOnly) {
		if x.ReadAt == nil {
			n++
		}
	}
	return n, nil
}
func (r *notifications) MarkRead(_ context.Context, userID, id string, at time.Time) error {
	defer r.lock()()
	for i, n := range r.d().notifications {
		if n.ID == id && n.UserID == userID {
			if n.ReadAt == nil {
				r.d().notifications[i].ReadAt = &at
			}
			return nil
		}
	}
	return domain.ErrNotFound
}
func (r *notifications) MarkAllRead(_ context.Context, userID string, at time.Time) error {
	defer r.lock()()
	for i, n := range r.d().notifications {
		if n.UserID == userID && n.ReadAt == nil {
			r.d().notifications[i].ReadAt = &at
		}
	}
	return nil
}
func (r *notifications) Settings(_ context.Context, userID string) (domain.NotificationSettings, error) {
	defer r.lock()()
	if s, ok := r.d().notifSettings[userID]; ok {
		return s, nil
	}
	return domain.NotificationSettings{UserID: userID}, nil
}
func (r *notifications) PutSettings(_ context.Context, s domain.NotificationSettings) error {
	defer r.lock()()
	r.d().notifSettings[s.UserID] = s
	return nil
}

type messages struct{ base }

func (r *messages) Create(_ context.Context, m domain.Message) error {
	defer r.lock()()
	r.d().messages = append(r.d().messages, m)
	return nil
}
func (r *messages) ListByApplication(_ context.Context, appID string) ([]domain.Message, error) {
	defer r.lock()()
	out := []domain.Message{}
	for _, m := range r.d().messages {
		if m.ApplicationID == appID {
			out = append(out, m)
		}
	}
	slices.SortStableFunc(out, func(a, b domain.Message) int { return a.CreatedAt.Compare(b.CreatedAt) })
	return out, nil
}
func (r *messages) MarkRead(_ context.Context, appID, userID string, at time.Time) error {
	defer r.lock()()
	r.d().messageReads[appID+"|"+userID] = at
	return nil
}
func (r *messages) Unread(_ context.Context, appID, userID string) (int, error) {
	defer r.lock()()
	last := r.d().messageReads[appID+"|"+userID]
	n := 0
	for _, m := range r.d().messages {
		if m.ApplicationID == appID && m.AuthorID != userID && m.CreatedAt.After(last) {
			n++
		}
	}
	return n, nil
}

type invitations struct{ base }

func (r *invitations) Create(_ context.Context, i domain.Invitation) error {
	defer r.lock()()
	for _, x := range r.d().invitations {
		if x.CompanyID == i.CompanyID && x.Phone == i.Phone && x.AcceptedAt == nil && x.CancelledAt == nil {
			return domain.ErrAlreadyExists
		}
		if x.TokenHash == i.TokenHash {
			return domain.ErrAlreadyExists
		}
	}
	r.d().invitations = append(r.d().invitations, i)
	return nil
}
func (r *invitations) ByID(_ context.Context, id string) (domain.Invitation, error) {
	defer r.lock()()
	for _, x := range r.d().invitations {
		if x.ID == id {
			return x, nil
		}
	}
	return domain.Invitation{}, domain.ErrNotFound
}
func (r *invitations) ByTokenHash(_ context.Context, hash string) (domain.Invitation, error) {
	defer r.lock()()
	for _, x := range r.d().invitations {
		if x.TokenHash == hash {
			return x, nil
		}
	}
	return domain.Invitation{}, domain.ErrNotFound
}
func (r *invitations) ListByCompany(_ context.Context, companyID string) ([]domain.Invitation, error) {
	defer r.lock()()
	var out []domain.Invitation
	for _, x := range r.d().invitations {
		if x.CompanyID == companyID {
			out = append(out, x)
		}
	}
	slices.SortStableFunc(out, func(a, b domain.Invitation) int { return b.CreatedAt.Compare(a.CreatedAt) })
	return out, nil
}
func (r *invitations) Update(_ context.Context, i domain.Invitation) error {
	defer r.lock()()
	for k, x := range r.d().invitations {
		if x.ID == i.ID {
			r.d().invitations[k] = i
			return nil
		}
	}
	return domain.ErrNotFound
}

type audit struct{ base }

func (r *audit) Append(_ context.Context, e domain.AuditEntry) error {
	defer r.lock()()
	r.d().auditSeq++
	e.ID = r.d().auditSeq
	r.d().audit = append(r.d().audit, e)
	return nil
}
func (r *audit) ListByCompany(_ context.Context, companyID string, limit int) ([]domain.AuditEntry, error) {
	defer r.lock()()
	out := []domain.AuditEntry{}
	all := r.d().audit
	for i := len(all) - 1; i >= 0 && len(out) < limit; i-- {
		if all[i].CompanyID == companyID {
			out = append(out, all[i])
		}
	}
	return out, nil
}

type assistantHistory struct{ base }

func (r *assistantHistory) Append(_ context.Context, m domain.AssistantMessage) error {
	defer r.lock()()
	r.d().assistant = append(r.d().assistant, m)
	return nil
}
func (r *assistantHistory) List(_ context.Context, userID string, limit int) ([]domain.AssistantMessage, error) {
	defer r.lock()()
	var mine []domain.AssistantMessage
	for _, m := range r.d().assistant {
		if m.UserID == userID {
			mine = append(mine, m)
		}
	}
	if len(mine) > limit {
		mine = mine[len(mine)-limit:]
	}
	return mine, nil
}
func (r *assistantHistory) Clear(_ context.Context, userID string) error {
	defer r.lock()()
	d := r.d()
	d.assistant = slices.DeleteFunc(slices.Clone(d.assistant), func(m domain.AssistantMessage) bool { return m.UserID == userID })
	return nil
}

type documents struct{ base }

func (r *documents) Create(_ context.Context, d domain.Document) error {
	defer r.lock()()
	d.Data = slices.Clone(d.Data)
	r.d().documents = append(r.d().documents, d)
	return nil
}
func (r *documents) ByID(_ context.Context, id string) (domain.Document, error) {
	defer r.lock()()
	for _, d := range r.d().documents {
		if d.ID == id {
			d.Data = slices.Clone(d.Data)
			return d, nil
		}
	}
	return domain.Document{}, domain.ErrNotFound
}
func (r *documents) ListByApplication(_ context.Context, appID string) ([]domain.Document, error) {
	defer r.lock()()
	out := []domain.Document{}
	for _, d := range r.d().documents {
		if d.ApplicationID == appID {
			d.Data = nil
			out = append(out, d)
		}
	}
	slices.SortStableFunc(out, func(a, b domain.Document) int { return a.CreatedAt.Compare(b.CreatedAt) })
	return out, nil
}
func (r *documents) Delete(_ context.Context, id string) error {
	defer r.lock()()
	docs := r.d().documents
	for i, d := range docs {
		if d.ID == id {
			r.d().documents = slices.Delete(slices.Clone(docs), i, i+1)
			return nil
		}
	}
	return domain.ErrNotFound
}

type mail struct{ base }

func (r *mail) Enqueue(_ context.Context, m domain.MailMessage) error {
	defer r.lock()()
	r.d().mail = append(r.d().mail, mailRow{MailMessage: m})
	return nil
}
func (r *mail) Claim(_ context.Context, now time.Time, lease time.Duration) (domain.MailMessage, error) {
	defer r.lock()()
	rows := r.d().mail
	best := -1
	for i, m := range rows {
		if m.sent || m.failed || m.NextAttemptAt.After(now) || m.leaseUntil.After(now) {
			continue
		}
		if best < 0 || m.NextAttemptAt.Before(rows[best].NextAttemptAt) {
			best = i
		}
	}
	if best < 0 {
		return domain.MailMessage{}, domain.ErrNotFound
	}
	rows[best].Attempts++
	rows[best].leaseUntil = now.Add(lease)
	return rows[best].MailMessage, nil
}
func (r *mail) find(id string) *mailRow {
	for i := range r.d().mail {
		if r.d().mail[i].ID == id {
			return &r.d().mail[i]
		}
	}
	return nil
}
func (r *mail) MarkSent(_ context.Context, id string, _ time.Time) error {
	defer r.lock()()
	if m := r.find(id); m != nil {
		m.sent = true
		return nil
	}
	return domain.ErrNotFound
}
func (r *mail) Retry(_ context.Context, id string, at time.Time, _ string) error {
	defer r.lock()()
	if m := r.find(id); m != nil {
		m.NextAttemptAt, m.leaseUntil = at, time.Time{}
		return nil
	}
	return domain.ErrNotFound
}
func (r *mail) MarkFailed(_ context.Context, id string, _ time.Time, _ string) error {
	defer r.lock()()
	if m := r.find(id); m != nil {
		m.failed = true
		return nil
	}
	return domain.ErrNotFound
}
func (r *mail) CountSince(_ context.Context, userID string, since time.Time) (int, error) {
	defer r.lock()()
	n := 0
	for _, m := range r.d().mail {
		if m.UserID == userID && !m.CreatedAt.Before(since) {
			n++
		}
	}
	return n, nil
}

type externalChecks struct{ base }

func (r *externalChecks) ReplaceForSnapshot(_ context.Context, appID, snapID string, cs []domain.ExternalCheck) error {
	defer r.lock()()
	d := r.d()
	d.external = slices.DeleteFunc(slices.Clone(d.external), func(c domain.ExternalCheck) bool {
		return c.ApplicationID == appID && c.SnapshotID == snapID
	})
	d.external = append(d.external, cs...)
	return nil
}

func (r *externalChecks) ListBySnapshot(_ context.Context, appID, snapID string) ([]domain.ExternalCheck, error) {
	defer r.lock()()
	var out []domain.ExternalCheck
	for _, c := range r.d().external {
		if c.ApplicationID == appID && c.SnapshotID == snapID {
			out = append(out, c)
		}
	}
	return out, nil
}
