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
}

type SessionRepo interface {
	Create(ctx context.Context, s domain.Session) error
	ByTokenHash(ctx context.Context, hash string) (domain.Session, error)
	DeleteByTokenHash(ctx context.Context, hash string) error
}

type ConsentRepo interface {
	Create(ctx context.Context, c domain.Consent) error
	ListByUser(ctx context.Context, userID string) ([]domain.Consent, error)
}

type CompanyRepo interface {
	ByID(ctx context.Context, id string) (domain.Company, error)
	Upsert(ctx context.Context, c domain.Company) error
}

type ProductRepo interface {
	List(ctx context.Context) ([]domain.Product, error)
	ByID(ctx context.Context, id string) (domain.Product, error)
	Upsert(ctx context.Context, p domain.Product) error
}

type OfferRepo interface {
	ListByCompany(ctx context.Context, companyID string) ([]domain.Offer, error)
	Upsert(ctx context.Context, o domain.Offer) error
}

type PolicyRepo interface {
	Active(ctx context.Context) (domain.Policy, error)
	Upsert(ctx context.Context, p domain.Policy) error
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

type Repos struct {
	Users         UserRepo
	Sessions      SessionRepo
	Consents      ConsentRepo
	Companies     CompanyRepo
	Products      ProductRepo
	Offers        OfferRepo
	Policies      PolicyRepo
	Applications  ApplicationRepo
	Snapshots     SnapshotRepo
	StageRuns     StageRunRepo
	Checks        CheckRepo
	Assessments   AssessmentRepo
	InfoRequests  InfoRequestRepo
	Decisions     DecisionRepo
	Events        EventRepo
	Jobs          JobRepo
	Disbursements DisbursementRepo
	Operations    OperationRepo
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
	Reply     string `json:"reply"`
	SessionID string `json:"session_id,omitempty"`
	Source    string `json:"source"`
	Fallback  bool   `json:"fallback"`
}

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
