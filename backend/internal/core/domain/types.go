package domain

import (
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type Role string

const (
	RoleEntrepreneur Role = "ENTREPRENEUR"
	RoleManager      Role = "MANAGER"
)

type User struct {
	ID           string
	Phone        string
	PasswordHash string
	Role         Role
	FullName     string
	Position     string
	CompanyID    string
	CanPrepare   bool
	CanSubmit    bool
	CanAccept    bool
	CanSign      bool
	Demo         bool
	CreatedAt    time.Time

	CanDecide       bool
	CanManagePolicy bool

	CredentialsVersion int
	DisabledAt         *time.Time
	Email              string
}

func (u User) Active() bool { return u.DisabledAt == nil }

type Session struct {
	ID                 string
	UserID             string
	TokenHash          string
	ExpiresAt          time.Time
	CreatedAt          time.Time
	CredentialsVersion int
}

type Financials struct {
	ConfirmedMonthlyReceipts *money.Kopecks `json:"confirmed_monthly_receipts"`
	MonthlyOperatingExpenses *money.Kopecks `json:"monthly_operating_expenses"`
	KnownMonthlyDebtPayment  *money.Kopecks `json:"known_monthly_debt_payment"`
	Period                   string         `json:"period"`
	Source                   string         `json:"source"`
	Coverage                 string         `json:"coverage"`
	Currency                 string         `json:"currency"`
}

type Company struct {
	ID               string
	INN              string
	Name             string
	LegalForm        string
	Activity         string
	Region           string
	RegistrationDate string
	BusinessActive   bool
	CurrentOverdue   bool
	Financials       Financials
	Task             FinancingTask
}

type FinancingTask struct {
	Purpose         string           `json:"purpose,omitempty"`
	Title           string           `json:"title"`
	ShortTitle      string           `json:"short_title"`
	Summary         string           `json:"summary"`
	Recommendations []Recommendation `json:"recommendations"`
}

type Recommendation struct {
	ProductID  string        `json:"product_id"`
	Badge      string        `json:"badge"`
	Purpose    string        `json:"purpose"`
	Hint       string        `json:"hint"`
	Reason     string        `json:"reason"`
	Amount     money.Kopecks `json:"amount"`
	TermMonths int           `json:"term_months"`
}

type ProductFamily string

const (
	FamilyCredit       ProductFamily = "CREDIT"
	FamilyCreditLine   ProductFamily = "CREDIT_LINE"
	FamilyOverdraft    ProductFamily = "OVERDRAFT"
	FamilyBusinessCard ProductFamily = "BUSINESS_CARD"
)

type Route string

const (
	RouteAutoEligible Route = "AUTO_ELIGIBLE"
	RouteManagerOnly  Route = "MANAGER_ONLY"
)

type Product struct {
	ID           string
	Family       ProductFamily
	Name         string
	Description  string
	Secured      bool
	Revolving    *bool
	MinAmount    money.Kopecks
	MaxAmount    money.Kopecks
	AllowedTerms []int
	AnnualRate   float64
	Route        Route
	ExtraFields  []string
	Version      int
	Active       bool
	SortOrder    int
}

func (p Product) IsStandardCredit() bool { return p.Family == FamilyCredit && !p.Secured }

func (p Product) HasAnnuity() bool { return p.Family == FamilyCredit }

func (p Product) AllowsTerm(m int) bool {
	for _, t := range p.AllowedTerms {
		if t == m {
			return true
		}
	}
	return false
}

type Offer struct {
	CompanyID     string
	ProductID     string
	PersonalLimit money.Kopecks
	Note          string
}

type Policy struct {
	Version              string
	AutoMaxAmount        money.Kopecks
	MinCoverageRatio     float64
	MaxTrancheTermMonths int
	MaxReceiptDays       int
	Active               bool

	Note      string    `json:"note,omitempty"`
	CreatedBy string    `json:"created_by,omitempty"`
	CreatedAt time.Time `json:"created_at,omitempty"`
}

type ProductVersion struct {
	Product
	Note      string
	CreatedBy string
	CreatedAt time.Time
}

type Status string

const (
	StatusDraft            Status = "DRAFT"
	StatusSubmitted        Status = "SUBMITTED"
	StatusAutoReview       Status = "AUTO_REVIEW"
	StatusManualReview     Status = "MANUAL_REVIEW"
	StatusWaitingForClient Status = "WAITING_FOR_CLIENT"
	StatusApproved         Status = "APPROVED"
	StatusRejected         Status = "REJECTED"
)

func (s Status) Terminal() bool { return s == StatusApproved || s == StatusRejected }

type ProcessingStatus string

const (
	ProcPending   ProcessingStatus = "PENDING"
	ProcRunning   ProcessingStatus = "RUNNING"
	ProcSucceeded ProcessingStatus = "SUCCEEDED"
	ProcFailed    ProcessingStatus = "FAILED"
	ProcSkipped   ProcessingStatus = "SKIPPED"
)

type Stage string

const (
	StageIntake      Stage = "INTAKE"
	StagePreparation Stage = "PREPARATION"
	StageChecks      Stage = "CHECKS"
	StageML          Stage = "ML"
	StageRules       Stage = "RULES"
	StageFinalize    Stage = "FINALIZE"
)

type Application struct {
	ID                  string
	Number              int64
	ClientID            string
	CompanyID           string
	ProductID           string
	ProductVersion      int
	ParentApplicationID string
	Form                Form
	Status              Status
	Version             int
	SnapshotID          string
	ProcessingStage     Stage
	ProcessingStatus    ProcessingStatus
	AssignedManagerID   string
	ManualRouteLocked   bool
	ManualRouteReason   string
	SubmittedAt         *time.Time
	StatusChangedAt     time.Time
	CreatedAt           time.Time
	UpdatedAt           time.Time
}

type Snapshot struct {
	ID            string
	ApplicationID string
	Version       int
	Form          Form
	Company       Company
	Financials    Financials
	Product       Product
	CreatedAt     time.Time
}

type StageRun struct {
	ID            string
	ApplicationID string
	AppVersion    int
	SnapshotID    string
	Stage         Stage
	Attempt       int
	Status        ProcessingStatus
	StartedAt     *time.Time
	FinishedAt    *time.Time
	ErrorCode     string
	ErrorMessage  string
	Summary       string
	Details       map[string]any
	Versions      map[string]string
}

type CheckResult string

const (
	CheckPass    CheckResult = "PASS"
	CheckFail    CheckResult = "FAIL"
	CheckUnknown CheckResult = "UNKNOWN"
)

type Check struct {
	ID                  string
	ApplicationID       string
	SnapshotID          string
	Code                string
	Result              CheckResult
	RequiredForApproval bool
	ReasonCode          string
	SafeSummary         string
	Source              string
	RulesVersion        string
	CheckedAt           time.Time
}

type Assessment struct {
	AnalysisRunID  string
	ApplicationID  string
	AppVersion     int
	SnapshotID     string
	Mode           string
	Outcome        string
	SkipReason     string
	ModelID        string
	ModelVersion   string
	AssessmentType string
	Score          *float64
	ScoreMeaning   string
	Findings       []string
	MissingFields  []string
	Recommendation string
	Limitations    []string
	CreatedAt      time.Time
}

type InfoRequestStatus string

const (
	InfoOpen      InfoRequestStatus = "OPEN"
	InfoAnswered  InfoRequestStatus = "ANSWERED"
	InfoCancelled InfoRequestStatus = "CANCELLED"
)

type InfoRequest struct {
	ID                 string
	ApplicationID      string
	ManagerID          string
	RequestedFields    []string
	ReasonCode         string
	Message            string
	Status             InfoRequestStatus
	Response           map[string]any
	RequestedAtVersion int
	AnsweredAtVersion  int
	CreatedAt          time.Time
	AnsweredAt         *time.Time
}

type DecisionOutcome string

const (
	OutcomeApproved DecisionOutcome = "APPROVED"
	OutcomeRejected DecisionOutcome = "REJECTED"
)

type DecisionSource string

const (
	SourceAutomatic DecisionSource = "AUTOMATIC"
	SourceManager   DecisionSource = "MANAGER"
)

type ApprovedTerms struct {
	Amount         money.Kopecks  `json:"amount"`
	TermMonths     int            `json:"term_months"`
	AnnualRate     float64        `json:"annual_rate"`
	MonthlyPayment *money.Kopecks `json:"monthly_payment,omitempty"`

	ProductID   string `json:"product_id,omitempty"`
	ProductName string `json:"product_name,omitempty"`
}

type Decision struct {
	ID                 string
	ApplicationID      string
	Outcome            DecisionOutcome
	Source             DecisionSource
	ReasonCode         string
	ReasonCodes        []string
	ClientExplanation  string
	InternalComment    string
	ApprovedTerms      *ApprovedTerms
	DecidedBy          string
	DecidedAt          time.Time
	ApplicationVersion int
	ProductVersion     int
	PolicyVersion      string
	SnapshotID         string
	AnalysisRunID      string
	Override           bool
}

type Event struct {
	ID            int64
	ApplicationID string
	Code          string
	AppVersion    int
	ActorType     string
	ActorID       string
	CorrelationID string
	FromStatus    Status
	ToStatus      Status
	Message       string
	Details       map[string]any
	InternalOnly  bool
	CreatedAt     time.Time
}

type JobKind string

const (
	JobProcessApplication JobKind = "PROCESS_APPLICATION"
	JobRefreshAnalysis    JobKind = "REFRESH_ANALYSIS"
	JobRetryStage         JobKind = "RETRY_STAGE"
	JobSimulateDisburse   JobKind = "SIMULATE_DISBURSEMENT"
)

type JobStatus string

const (
	JobQueued    JobStatus = "QUEUED"
	JobRunning   JobStatus = "RUNNING"
	JobSucceeded JobStatus = "SUCCEEDED"
	JobFailed    JobStatus = "FAILED"
	JobCancelled JobStatus = "CANCELLED"
)

type Job struct {
	ID            int64
	ApplicationID string
	SnapshotID    string
	Kind          JobKind
	Stage         Stage
	Status        JobStatus
	Attempt       int
	MaxAttempts   int
	RunAfter      time.Time
	LockedBy      string
	LockedAt      *time.Time
	LastError     string
	DedupKey      string
	CreatedAt     time.Time
	FinishedAt    *time.Time
}

type DisbursementStatus string

const (
	DisbOfferPending  DisbursementStatus = "OFFER_PENDING"
	DisbOfferAccepted DisbursementStatus = "OFFER_ACCEPTED"
	DisbSigned        DisbursementStatus = "SIGNED"
	DisbDisbursed     DisbursementStatus = "DISBURSED"
)

type Disbursement struct {
	ApplicationID string
	Status        DisbursementStatus
	Terms         ApprovedTerms
	CreatedAt     time.Time
	AcceptedAt    *time.Time
	SignedAt      *time.Time
	DisbursedAt   *time.Time
	HandedOffTo   string
	HandedOffBy   string
	HandedOffAt   *time.Time
	SignedBy      string
}

type OperationRecord struct {
	ActorID      string
	Key          string
	Scope        string
	RequestHash  string
	ResponseBody []byte
	CreatedAt    time.Time
}

type Consent struct {
	ID              string
	UserID          string
	DocumentType    string
	DocumentVersion string
	AcceptedAt      time.Time
	IP              string
	UserAgent       string
}

type Notification struct {
	ID            string
	UserID        string
	Kind          string
	Title         string
	Body          string
	Link          string
	ApplicationID string
	Important     bool
	ReadAt        *time.Time
	CreatedAt     time.Time
}

type NotificationSettings struct {
	UserID        string
	ImportantOnly bool
	EmailEnabled  bool
}

type MailMessage struct {
	ID             string
	UserID         string
	To             string
	Subject        string
	Body           string
	NotificationID string
	Attempts       int
	NextAttemptAt  time.Time
	CreatedAt      time.Time
}

type MessageAuthor string

const (
	AuthorClient MessageAuthor = "CLIENT"
	AuthorStaff  MessageAuthor = "STAFF"
)

type Message struct {
	ID            string
	ApplicationID string
	AuthorID      string
	AuthorName    string
	AuthorSide    MessageAuthor
	Text          string
	CreatedAt     time.Time
}

type Invitation struct {
	ID          string
	CompanyID   string
	InvitedBy   string
	FullName    string
	Position    string
	Phone       string
	CanPrepare  bool
	CanSubmit   bool
	CanAccept   bool
	CanSign     bool
	TokenHash   string
	ExpiresAt   time.Time
	AcceptedAt  *time.Time
	CancelledAt *time.Time
	CreatedAt   time.Time
}

func (i Invitation) Pending(now time.Time) bool {
	return i.AcceptedAt == nil && i.CancelledAt == nil && i.ExpiresAt.After(now)
}

type AuditEntry struct {
	ID         int64
	At         time.Time
	ActorID    string
	ActorName  string
	ActorRole  string
	CompanyID  string
	Action     string
	TargetType string
	TargetID   string
	Details    map[string]any
	RequestID  string
	IP         string
}

type AssistantMessage struct {
	ID        string
	UserID    string
	SessionID string
	Role      string
	Text      string
	Source    string
	Fallback  bool
	Evidence  []byte
	CreatedAt time.Time
}

type Document struct {
	ID            string
	ApplicationID string
	MessageID     string
	UploadedBy    string
	UploaderName  string
	Side          MessageAuthor
	Title         string
	FileName      string
	ContentType   string
	Size          int
	SHA256        string
	Data          []byte
	CreatedAt     time.Time
}

type ExternalSource string

const (
	SourceRegistry ExternalSource = "EGRUL"
	SourceFNS      ExternalSource = "FNS_TRANSPARENT"
	SourceBureau   ExternalSource = "BKI"
)

type ExternalStatus string

const (
	ExternalOK          ExternalStatus = "OK"
	ExternalWarn        ExternalStatus = "WARN"
	ExternalAlert       ExternalStatus = "ALERT"
	ExternalUnavailable ExternalStatus = "UNAVAILABLE"
)

type ExternalFact struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

// ExternalCheck — результат запроса к смоделированному внешнему источнику по компании из снимка заявки.
type ExternalCheck struct {
	ID            string
	ApplicationID string
	SnapshotID    string
	Source        ExternalSource
	Status        ExternalStatus
	Title         string
	Summary       string
	Facts         []ExternalFact
	Simulated     bool
	CheckedAt     time.Time
}
