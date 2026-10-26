package port

import (
	"context"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type UserRepo interface {
	ByID(ctx context.Context, id string) (domain.User, error)
	ByPhone(ctx context.Context, phone string) (domain.User, error)
	Upsert(ctx context.Context, u domain.User) error

	ListDemo(ctx context.Context) ([]domain.User, error)
	ListByCompany(ctx context.Context, companyID string) ([]domain.User, error)
	ListStaff(ctx context.Context) ([]domain.User, error)
}

type SessionRepo interface {
	Create(ctx context.Context, s domain.Session) error
	ByTokenHash(ctx context.Context, hash string) (domain.Session, error)
	DeleteByTokenHash(ctx context.Context, hash string) error
	DeleteByUser(ctx context.Context, userID string) error
}

type ConsentRepo interface {
	Create(ctx context.Context, c domain.Consent) error
	ListByUser(ctx context.Context, userID string) ([]domain.Consent, error)
}

type CompanyRepo interface {
	ByID(ctx context.Context, id string) (domain.Company, error)
	Upsert(ctx context.Context, c domain.Company) error

	Lock(ctx context.Context, id string) error
}

type ProductRepo interface {
	List(ctx context.Context) ([]domain.Product, error)
	ListAll(ctx context.Context) ([]domain.Product, error)
	ByID(ctx context.Context, id string) (domain.Product, error)
	Upsert(ctx context.Context, p domain.Product) error

	Versions(ctx context.Context, id string) ([]domain.ProductVersion, error)
	AppendVersion(ctx context.Context, v domain.ProductVersion) error
}

type OfferRepo interface {
	ListByCompany(ctx context.Context, companyID string) ([]domain.Offer, error)
	Upsert(ctx context.Context, o domain.Offer) error
}

type PolicyRepo interface {
	Active(ctx context.Context) (domain.Policy, error)
	Upsert(ctx context.Context, p domain.Policy) error

	List(ctx context.Context) ([]domain.Policy, error)
	ByVersion(ctx context.Context, version string) (domain.Policy, error)
}

type QueueFilter struct {
	Statuses  []domain.Status
	ProductID string

	Assignee  string
	ManagerID string

	TechnicalError bool
}

type ApplicationRepo interface {
	Create(ctx context.Context, a domain.Application) (domain.Application, error)
	ByID(ctx context.Context, id string) (domain.Application, error)

	Update(ctx context.Context, a domain.Application, expectedVersion int) (domain.Application, error)

	UpdateNoBump(ctx context.Context, a domain.Application) error
	ListByCompany(ctx context.Context, companyID string) ([]domain.Application, error)
	ListQueue(ctx context.Context, f QueueFilter) ([]domain.Application, error)

	ListSubmittedBetween(ctx context.Context, from, to time.Time) ([]domain.Application, error)
}

type SnapshotRepo interface {
	Create(ctx context.Context, s domain.Snapshot) (domain.Snapshot, error)
	ByID(ctx context.Context, id string) (domain.Snapshot, error)
}

type StageRunRepo interface {
	Create(ctx context.Context, r domain.StageRun) (domain.StageRun, error)
	Update(ctx context.Context, r domain.StageRun) error
	ListByApplication(ctx context.Context, appID string) ([]domain.StageRun, error)
}

type CheckRepo interface {
	ReplaceForSnapshot(ctx context.Context, appID, snapshotID string, checks []domain.Check) error
	ListByApplication(ctx context.Context, appID string) ([]domain.Check, error)
}

type ExternalCheckRepo interface {
	ReplaceForSnapshot(ctx context.Context, appID, snapshotID string, checks []domain.ExternalCheck) error
	ListBySnapshot(ctx context.Context, appID, snapshotID string) ([]domain.ExternalCheck, error)
}

// ExternalSources — проверки компании во внешних источниках (ЕГРЮЛ/ЕГРИП, «Прозрачный бизнес», БКИ).
// В прототипе их заменяет детерминированный мок; недоступный источник возвращает UNAVAILABLE, а не ошибку.
type ExternalSources interface {
	Check(ctx context.Context, snap domain.Snapshot) ([]domain.ExternalCheck, error)
}

type AssessmentRepo interface {
	Save(ctx context.Context, a domain.Assessment) (domain.Assessment, error)
	ListByApplication(ctx context.Context, appID string) ([]domain.Assessment, error)
}

type InfoRequestRepo interface {
	Create(ctx context.Context, r domain.InfoRequest) (domain.InfoRequest, error)
	Open(ctx context.Context, appID string) (domain.InfoRequest, error)
	Update(ctx context.Context, r domain.InfoRequest) error
	ListByApplication(ctx context.Context, appID string) ([]domain.InfoRequest, error)
}

type DecisionRepo interface {
	Create(ctx context.Context, d domain.Decision) (domain.Decision, error)
	ByApplication(ctx context.Context, appID string) (domain.Decision, error)
}

type EventRepo interface {
	Append(ctx context.Context, e domain.Event) error
	ListByApplication(ctx context.Context, appID string) ([]domain.Event, error)
}

type JobRepo interface {
	Enqueue(ctx context.Context, j domain.Job) (domain.Job, error)

	Claim(ctx context.Context, workerID string, now time.Time) (domain.Job, error)
	Complete(ctx context.Context, id int64, now time.Time) error

	Fail(ctx context.Context, id int64, errMsg string, retryAt *time.Time, now time.Time) error

	RecoverStale(ctx context.Context, lockedBefore time.Time) (int, error)
	ListByApplication(ctx context.Context, appID string) ([]domain.Job, error)
}

type DisbursementRepo interface {
	Get(ctx context.Context, appID string) (domain.Disbursement, error)
	Upsert(ctx context.Context, d domain.Disbursement) error
}

type OperationRepo interface {
	Get(ctx context.Context, actorID, key string) (domain.OperationRecord, error)
	Save(ctx context.Context, r domain.OperationRecord) error
}

type NotificationRepo interface {
	Create(ctx context.Context, n domain.Notification) error
	Page(ctx context.Context, userID string, importantOnly bool, offset, limit int) (items []domain.Notification, total int, err error)
	Unread(ctx context.Context, userID string, importantOnly bool) (int, error)
	MarkRead(ctx context.Context, userID, id string, at time.Time) error
	MarkAllRead(ctx context.Context, userID string, at time.Time) error
	Settings(ctx context.Context, userID string) (domain.NotificationSettings, error)
	PutSettings(ctx context.Context, s domain.NotificationSettings) error
}

type MessageRepo interface {
	Create(ctx context.Context, m domain.Message) error
	ListByApplication(ctx context.Context, appID string) ([]domain.Message, error)
	MarkRead(ctx context.Context, appID, userID string, at time.Time) error
	Unread(ctx context.Context, appID, userID string) (int, error)
}

type InvitationRepo interface {
	Create(ctx context.Context, i domain.Invitation) error
	ByID(ctx context.Context, id string) (domain.Invitation, error)
	ByTokenHash(ctx context.Context, hash string) (domain.Invitation, error)
	ListByCompany(ctx context.Context, companyID string) ([]domain.Invitation, error)
	Update(ctx context.Context, i domain.Invitation) error
}

type AuditRepo interface {
	Append(ctx context.Context, e domain.AuditEntry) error
	ListByCompany(ctx context.Context, companyID string, limit int) ([]domain.AuditEntry, error)
}

type AssistantHistoryRepo interface {
	Append(ctx context.Context, m domain.AssistantMessage) error
	List(ctx context.Context, userID string, limit int) ([]domain.AssistantMessage, error)
	Clear(ctx context.Context, userID string) error
}

type DocumentRepo interface {
	Create(ctx context.Context, d domain.Document) error
	ByID(ctx context.Context, id string) (domain.Document, error)
	ListByApplication(ctx context.Context, appID string) ([]domain.Document, error)
	Delete(ctx context.Context, id string) error
}

type MailRepo interface {
	Enqueue(ctx context.Context, m domain.MailMessage) error
	Claim(ctx context.Context, now time.Time, lease time.Duration) (domain.MailMessage, error)
	MarkSent(ctx context.Context, id string, at time.Time) error
	Retry(ctx context.Context, id string, at time.Time, cause string) error
	MarkFailed(ctx context.Context, id string, at time.Time, cause string) error
	CountSince(ctx context.Context, userID string, since time.Time) (int, error)
}

type Mailer interface {
	Send(ctx context.Context, to, subject, body string) error
}

type RateLimiter interface {
	Allow(key string, limit int, window time.Duration) (ok bool, retryAfter time.Duration)
}

type Repos struct {
	Users          UserRepo
	Sessions       SessionRepo
	Consents       ConsentRepo
	Companies      CompanyRepo
	Products       ProductRepo
	Offers         OfferRepo
	Policies       PolicyRepo
	Applications   ApplicationRepo
	Snapshots      SnapshotRepo
	StageRuns      StageRunRepo
	Checks         CheckRepo
	Assessments    AssessmentRepo
	ExternalChecks ExternalCheckRepo
	InfoRequests   InfoRequestRepo
	Decisions      DecisionRepo
	Events         EventRepo
	Jobs           JobRepo
	Disbursements  DisbursementRepo
	Operations     OperationRepo

	Notifications NotificationRepo
	Messages      MessageRepo
	Invitations   InvitationRepo
	Audit         AuditRepo

	AssistantHistory AssistantHistoryRepo
	Documents        DocumentRepo
	Mail             MailRepo

	OnCommit func(func())
}

type Event struct {
	Kind          string   `json:"kind"`
	ApplicationID string   `json:"application_id,omitempty"`
	CompanyID     string   `json:"-"`
	UserIDs       []string `json:"-"`
}

const (
	EventApplication  = "application"
	EventNotification = "notification"
)

type EventPublisher interface {
	Publish(e Event)
}

type EventSource interface {
	Subscribe(userID string, accept func(Event) bool) (events <-chan Event, cancel func(), ok bool)
}

type Store interface {
	Repos() Repos

	Tx(ctx context.Context, fn func(Repos) error) error

	Ping(ctx context.Context) error
}

type Clock interface{ Now() time.Time }

type IDGenerator interface{ NewID() string }

type PasswordHasher interface {
	Hash(password string) (string, error)
	Verify(hash, password string) bool
}

type TokenIssuer interface {
	New() (token, hash string, err error)
	Hash(token string) string
}

type ScoreRequest struct {
	AnalysisRunID        string
	ApplicationID        string
	ApplicationVersion   int
	InputSnapshotID      string
	FeatureSchemaVersion string
	Snapshot             domain.Snapshot
}

type ScoreResponse struct {
	AnalysisRunID   string
	ApplicationID   string
	ApplicationVer  int
	InputSnapshotID string
	ModelID         string
	ModelVersion    string
	AssessmentType  string
	Score           *float64
	ScoreMeaning    string
	Findings        []string
	MissingFields   []string
	Recommendation  string
	Limitations     []string
}

type Scorer interface {
	Assess(ctx context.Context, req ScoreRequest) (ScoreResponse, error)
}

type Assistant interface {
	Reply(ctx context.Context, userID string, message string, sessionID string) (AssistantReply, error)
}

type AssistantReply struct {
	Reply     string             `json:"reply"`
	SessionID string             `json:"session_id,omitempty"`
	Source    string             `json:"source"`
	Fallback  bool               `json:"fallback"`
	Evidence  *AssistantEvidence `json:"evidence,omitempty"`
}

// AssistantEvidence — на чём основан ответ ассистента: факты с происхождением, причины, версии и допустимые действия.
// Формулировку пишет модель, а факты и действия берутся только из результатов инструментов.
type AssistantEvidence struct {
	Versions map[string]string `json:"versions"`
	Facts    []EvidenceFact    `json:"facts"`
	Reasons  []EvidenceReason  `json:"reasons"`
	Actions  []EvidenceAction  `json:"actions"`
}

type EvidenceFact struct {
	ID         string `json:"id"`
	Label      string `json:"label"`
	Value      string `json:"value"`
	Provenance string `json:"provenance"`
	Source     string `json:"source,omitempty"`
}

type EvidenceReason struct {
	Code       string `json:"code"`
	Label      string `json:"label"`
	Provenance string `json:"provenance"`
}

type EvidenceAction struct {
	Code       string        `json:"code"`
	Label      string        `json:"label"`
	ProductID  string        `json:"product_id"`
	Amount     money.Kopecks `json:"amount"`
	TermMonths int           `json:"term_months"`
}

const (
	ProvenanceBankData    = "bank_data"
	ProvenanceClientInput = "client_input"
	ProvenanceBankRules   = "bank_rules"

	ActionPrepareApplication = "prepare_application"
)

// RecommendCandidate — продукт, доступный компании, с личным лимитом банка.
type RecommendCandidate struct {
	ProductID     string
	Family        domain.ProductFamily
	Name          string
	Secured       bool
	Revolving     *bool
	MinAmount     money.Kopecks
	MaxAmount     money.Kopecks
	PersonalLimit *money.Kopecks
	AllowedTerms  []int
	AnnualRate    float64
}

type RecommendRequest struct {
	CompanyID  string
	Company    domain.Company
	Purpose    string
	Amount     *money.Kopecks
	TermMonths *int
	Candidates []RecommendCandidate
}

type RecommendedItem struct {
	ProductID           string
	Rank                int
	ApprovalProbability float64
	Eligible            bool
	Badge               string
	Hint                string
	Reason              string
	SuggestedAmount     money.Kopecks
	SuggestedTermMonths int
}

type RecommendResponse struct {
	ModelID           string
	ModelVersion      string
	ApprovalThreshold float64
	Items             []RecommendedItem
}

// Recommender ранжирует витрину предложений (ML-сервис).
type Recommender interface {
	Recommend(ctx context.Context, req RecommendRequest) (RecommendResponse, error)
}
