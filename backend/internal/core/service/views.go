package service

import (
	"context"
	"slices"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/decision"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type CompanyView struct {
	ID               string             `json:"id"`
	INN              string             `json:"inn"`
	Name             string             `json:"name"`
	LegalForm        string             `json:"legal_form"`
	Activity         string             `json:"activity"`
	Region           string             `json:"region"`
	RegistrationDate string             `json:"registration_date"`
	Financials       *domain.Financials `json:"financials,omitempty"`
}

type Permissions struct {
	CanPrepare bool `json:"can_prepare"`
	CanSubmit  bool `json:"can_submit"`
	CanAccept  bool `json:"can_accept"`
	CanSign    bool `json:"can_sign"`

	CanDecide       bool `json:"can_decide"`
	CanManagePolicy bool `json:"can_manage_policy"`
}

type UserView struct {
	ID          string       `json:"id"`
	Role        domain.Role  `json:"role"`
	FullName    string       `json:"full_name"`
	Position    string       `json:"position"`
	Phone       string       `json:"phone"`
	Permissions Permissions  `json:"permissions"`
	Company     *CompanyView `json:"company,omitempty"`
}

func companyView(c domain.Company, withFinancials bool) *CompanyView {
	v := &CompanyView{ID: c.ID, INN: c.INN, Name: c.Name, LegalForm: c.LegalForm, Activity: c.Activity,
		Region: c.Region, RegistrationDate: c.RegistrationDate}
	if withFinancials {
		f := c.Financials
		v.Financials = &f
	}
	return v
}

func (s *Service) userView(ctx context.Context, r port.Repos, u domain.User) (UserView, error) {
	v := UserView{ID: u.ID, Role: u.Role, FullName: u.FullName, Position: u.Position, Phone: u.Phone,
		Permissions: Permissions{CanPrepare: u.CanPrepare, CanSubmit: u.CanSubmit, CanAccept: u.CanAccept, CanSign: u.CanSign,
			CanDecide: u.CanDecide, CanManagePolicy: u.CanManagePolicy}}
	if u.CompanyID != "" {
		c, err := r.Companies.ByID(ctx, u.CompanyID)
		if err != nil {
			return v, err
		}
		v.Company = companyView(c, true)
	}
	return v, nil
}

func (s *Service) Me(ctx context.Context, a Actor) (UserView, error) {
	r := s.Store.Repos()
	u, err := r.Users.ByID(ctx, a.UserID)
	if err != nil {
		return UserView{}, domain.Unauthorized()
	}
	return s.userView(ctx, r, u)
}

type OfferView struct {
	ProductID     string               `json:"product_id"`
	Family        domain.ProductFamily `json:"family"`
	Name          string               `json:"name"`
	Description   string               `json:"description"`
	Secured       bool                 `json:"secured"`
	Revolving     *bool                `json:"revolving,omitempty"`
	MinAmount     money.Kopecks        `json:"min_amount"`
	MaxAmount     money.Kopecks        `json:"max_amount"`
	PersonalLimit *money.Kopecks       `json:"personal_limit,omitempty"`
	LimitNote     string               `json:"limit_note,omitempty"`
	AllowedTerms  []int                `json:"allowed_terms_months"`
	AnnualRate    float64              `json:"annual_rate"`
	Route         domain.Route         `json:"route"`
	ExtraFields   []string             `json:"extra_fields"`
	HasAnnuity    bool                 `json:"has_annuity"`
	AmountLabel   string               `json:"amount_label"`
	TermLabel     string               `json:"term_label"`
	Demo          bool                 `json:"demo"`
}

func toOffer(p domain.Product, o *domain.Offer) OfferView {
	v := OfferView{ProductID: p.ID, Family: p.Family, Name: p.Name, Description: p.Description,
		Secured: p.Secured, Revolving: p.Revolving, MinAmount: p.MinAmount, MaxAmount: p.MaxAmount,
		AllowedTerms: p.AllowedTerms, AnnualRate: p.AnnualRate, Route: p.Route,
		ExtraFields: nonNil(p.ExtraFields), HasAnnuity: p.HasAnnuity(), Demo: true,
		AmountLabel: "Желаемый лимит", TermLabel: "Срок договора"}
	if p.Family == domain.FamilyCredit {
		v.AmountLabel, v.TermLabel = "Сумма кредита", "Срок кредита"
	}
	if o != nil {
		l := o.PersonalLimit
		if l > p.MaxAmount {
			l = p.MaxAmount
		}
		v.PersonalLimit, v.LimitNote = &l, o.Note
	}
	return v
}

func nonNil[T any](s []T) []T {
	if s == nil {
		return []T{}
	}
	return s
}

func (s *Service) Catalog(ctx context.Context) ([]OfferView, error) {
	ps, err := s.Store.Repos().Products.List(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]OfferView, 0, len(ps))
	for _, p := range ps {
		out = append(out, toOffer(p, nil))
	}
	return out, nil
}

func (s *Service) Offers(ctx context.Context, a Actor) ([]OfferView, error) {
	r := s.Store.Repos()
	ps, err := r.Products.List(ctx)
	if err != nil {
		return nil, err
	}
	var offers []domain.Offer
	if a.CompanyID != "" {
		if offers, err = r.Offers.ListByCompany(ctx, a.CompanyID); err != nil {
			return nil, err
		}
	}
	by := map[string]domain.Offer{}
	for _, o := range offers {
		by[o.ProductID] = o
	}
	out := make([]OfferView, 0, len(ps))
	for _, p := range ps {
		if o, ok := by[p.ID]; ok {
			out = append(out, toOffer(p, &o))
		} else {
			out = append(out, toOffer(p, nil))
		}
	}
	return out, nil
}

type TaskView struct {
	Title      string `json:"title"`
	ShortTitle string `json:"short_title"`
	Summary    string `json:"summary"`
}

type RecommendationView struct {
	ProductID          string        `json:"product_id"`
	Rank               int           `json:"rank"`
	Badge              string        `json:"badge"`
	Purpose            string        `json:"purpose"`
	Hint               string        `json:"hint"`
	Reason             string        `json:"reason"`
	SuggestedAmount    money.Kopecks `json:"suggested_amount"`
	SuggestedTermMonth int           `json:"suggested_term_months"`

	// Заполняются, когда подбор сделал ML-сервис.
	ApprovalProbability *float64 `json:"approval_probability,omitempty"`
	Eligible            *bool    `json:"eligible,omitempty"`
}

const (
	RecommendationSourceRules = "RULES"
	RecommendationSourceML    = "ML"
)

type PersonalOffersView struct {
	Items           []OfferView          `json:"items"`
	Task            *TaskView            `json:"task,omitempty"`
	Recommendations []RecommendationView `json:"recommendations"`

	// Source: ML — витрину ранжировал ML-сервис; RULES — подбор из задачи компании.
	Source            string   `json:"source"`
	ModelID           string   `json:"model_id,omitempty"`
	ApprovalThreshold *float64 `json:"approval_threshold,omitempty"`
}

const recommendTimeout = 3 * time.Second

func (s *Service) PersonalOffers(ctx context.Context, a Actor) (PersonalOffersView, error) {
	items, err := s.Offers(ctx, a)
	if err != nil {
		return PersonalOffersView{}, err
	}
	out := PersonalOffersView{Items: items, Recommendations: []RecommendationView{}, Source: RecommendationSourceRules}
	if a.CompanyID == "" {
		return out, nil
	}
	company, err := s.Store.Repos().Companies.ByID(ctx, a.CompanyID)
	if err != nil {
		return out, err
	}
	task := company.Task
	if task.Title != "" {
		out.Task = &TaskView{Title: task.Title, ShortTitle: task.ShortTitle, Summary: task.Summary}
	}
	byID := map[string]OfferView{}
	for _, o := range items {
		byID[o.ProductID] = o
	}
	if s.Recommender != nil {
		if resp, recs, ok := s.mlRecommendations(ctx, company, items, byID); ok {
			threshold := resp.ApprovalThreshold
			out.Recommendations, out.Source, out.ModelID, out.ApprovalThreshold = recs, RecommendationSourceML, resp.ModelID, &threshold
			return out, nil
		}
	}
	for _, rec := range task.Recommendations {
		o, ok := byID[rec.ProductID]
		if !ok || o.PersonalLimit == nil || !slices.Contains(o.AllowedTerms, rec.TermMonths) {
			continue
		}
		out.Recommendations = append(out.Recommendations, RecommendationView{
			ProductID: rec.ProductID, Rank: len(out.Recommendations) + 1, Badge: rec.Badge, Purpose: rec.Purpose, Hint: rec.Hint, Reason: rec.Reason,
			SuggestedAmount: min(rec.Amount, *o.PersonalLimit), SuggestedTermMonth: rec.TermMonths,
		})
	}
	return out, nil
}

// mlRecommendations спрашивает ML-сервис и переводит ответ в витрину. Любая ошибка
// или пустой ответ означают откат к подбору по правилам, клиент этого не замечает.
func (s *Service) mlRecommendations(ctx context.Context, company domain.Company, items []OfferView,
	byID map[string]OfferView) (port.RecommendResponse, []RecommendationView, bool) {
	req := port.RecommendRequest{CompanyID: company.ID, Company: company, Purpose: company.Task.Purpose}
	if req.Purpose == "" {
		req.Purpose = domain.PurposeOther
	}
	if recs := company.Task.Recommendations; len(recs) > 0 {
		amount, term := recs[0].Amount, recs[0].TermMonths
		req.Amount, req.TermMonths = &amount, &term
	}
	for _, o := range items {
		if o.PersonalLimit == nil {
			continue
		}
		req.Candidates = append(req.Candidates, port.RecommendCandidate{ProductID: o.ProductID, Family: o.Family, Name: o.Name,
			Secured: o.Secured, Revolving: o.Revolving, MinAmount: o.MinAmount, MaxAmount: o.MaxAmount, PersonalLimit: o.PersonalLimit,
			AllowedTerms: o.AllowedTerms, AnnualRate: o.AnnualRate})
	}
	if len(req.Candidates) == 0 {
		return port.RecommendResponse{}, nil, false
	}
	ctx, cancel := context.WithTimeout(ctx, recommendTimeout)
	defer cancel()
	resp, err := s.Recommender.Recommend(ctx, req)
	if err != nil {
		return port.RecommendResponse{}, nil, false
	}
	out := make([]RecommendationView, 0, len(resp.Items))
	for _, it := range resp.Items {
		o, ok := byID[it.ProductID]
		if !ok || o.PersonalLimit == nil || !slices.Contains(o.AllowedTerms, it.SuggestedTermMonths) {
			continue
		}
		amount := min(it.SuggestedAmount, *o.PersonalLimit, o.MaxAmount)
		if amount < o.MinAmount {
			continue
		}
		p, e := it.ApprovalProbability, it.Eligible
		out = append(out, RecommendationView{ProductID: it.ProductID, Rank: len(out) + 1, Badge: it.Badge, Hint: it.Hint,
			Reason: it.Reason, SuggestedAmount: amount, SuggestedTermMonth: it.SuggestedTermMonths,
			ApprovalProbability: &p, Eligible: &e})
	}
	if len(out) == 0 {
		return port.RecommendResponse{}, nil, false
	}
	return resp, out, true
}

func effectiveLimit(p domain.Product, offers []domain.Offer) money.Kopecks {
	limit := p.MaxAmount
	for _, o := range offers {
		if o.ProductID == p.ID && o.PersonalLimit < limit {
			limit = o.PersonalLimit
		}
	}
	return limit
}

type ProductRef struct {
	ID     string               `json:"id"`
	Name   string               `json:"name"`
	Family domain.ProductFamily `json:"family"`
}

type Processing struct {
	Stage  domain.Stage            `json:"stage,omitempty"`
	Status domain.ProcessingStatus `json:"status,omitempty"`
}

type Step struct {
	Code    string `json:"code"`
	Title   string `json:"title"`
	Caption string `json:"caption"`
	State   string `json:"state"`
}

type AnnuityView struct {
	MonthlyPayment money.Kopecks `json:"monthly_payment"`
	TotalPayment   money.Kopecks `json:"total_payment"`
	Overpayment    money.Kopecks `json:"overpayment"`
	AnnualRate     float64       `json:"annual_rate"`
}

type InfoRequestView struct {
	ID              string                   `json:"id"`
	Status          domain.InfoRequestStatus `json:"status"`
	RequestedFields []string                 `json:"requested_fields"`
	Message         string                   `json:"message"`
	CreatedAt       time.Time                `json:"created_at"`
	AnsweredAt      *time.Time               `json:"answered_at,omitempty"`
	Response        map[string]any           `json:"response,omitempty"`
	ReasonCode      string                   `json:"reason_code,omitempty"`
}

type DecisionView struct {
	Outcome           domain.DecisionOutcome `json:"outcome"`
	Source            domain.DecisionSource  `json:"source,omitempty"`
	ClientExplanation string                 `json:"client_explanation"`
	ApprovedTerms     *domain.ApprovedTerms  `json:"approved_terms,omitempty"`
	Differences       []string               `json:"differences,omitempty"`
	DecidedAt         time.Time              `json:"decided_at"`

	ReasonCode      string   `json:"reason_code,omitempty"`
	ReasonCodes     []string `json:"reason_codes,omitempty"`
	InternalComment string   `json:"internal_comment,omitempty"`
	DecidedBy       string   `json:"decided_by,omitempty"`
	PolicyVersion   string   `json:"policy_version,omitempty"`
	Override        bool     `json:"override,omitempty"`
}

type PersonRef struct {
	ID       string `json:"id"`
	FullName string `json:"full_name"`
	Position string `json:"position"`
}

type HandOffView struct {
	Signer PersonRef `json:"signer"`
	By     PersonRef `json:"by"`
	At     time.Time `json:"at"`
}

type ScheduleRowView struct {
	Number    int           `json:"number"`
	Date      time.Time     `json:"date"`
	Payment   money.Kopecks `json:"payment"`
	Principal money.Kopecks `json:"principal"`
	Interest  money.Kopecks `json:"interest"`
	Balance   money.Kopecks `json:"balance"`
}

type SchedulePreview struct {
	NextPaymentDate time.Time         `json:"next_payment_date"`
	MonthlyPayment  money.Kopecks     `json:"monthly_payment"`
	TotalPayment    money.Kopecks     `json:"total_payment"`
	Overpayment     money.Kopecks     `json:"overpayment"`
	Months          int               `json:"months"`
	Rows            []ScheduleRowView `json:"rows"`
}

type DisbursementView struct {
	Status      domain.DisbursementStatus `json:"status"`
	Terms       domain.ApprovedTerms      `json:"terms"`
	Simulated   bool                      `json:"simulated"`
	AcceptedAt  *time.Time                `json:"accepted_at,omitempty"`
	SignedAt    *time.Time                `json:"signed_at,omitempty"`
	DisbursedAt *time.Time                `json:"disbursed_at,omitempty"`
	HandOff     *HandOffView              `json:"hand_off,omitempty"`
	SignedBy    *PersonRef                `json:"signed_by,omitempty"`
	Schedule    *SchedulePreview          `json:"schedule,omitempty"`
}

type StageRunView struct {
	Stage      domain.Stage            `json:"stage"`
	Attempt    int                     `json:"attempt"`
	Status     domain.ProcessingStatus `json:"status"`
	StartedAt  *time.Time              `json:"started_at,omitempty"`
	FinishedAt *time.Time              `json:"finished_at,omitempty"`
	DurationMS *int64                  `json:"duration_ms,omitempty"`
	ErrorCode  string                  `json:"error_code,omitempty"`
	Summary    string                  `json:"summary,omitempty"`
	Versions   map[string]string       `json:"versions,omitempty"`
	AppVersion int                     `json:"application_version"`
	SnapshotID string                  `json:"input_snapshot_id"`
}

type CheckView struct {
	Code                string             `json:"code"`
	Result              domain.CheckResult `json:"result"`
	RequiredForApproval bool               `json:"required_for_approval"`
	ReasonCode          string             `json:"reason_code,omitempty"`
	Summary             string             `json:"summary"`
	Source              string             `json:"source"`
	RulesVersion        string             `json:"rules_version"`
	CheckedAt           time.Time          `json:"checked_at"`
	Current             bool               `json:"current"`
}

type ExternalCheckView struct {
	Source    domain.ExternalSource `json:"source"`
	Status    domain.ExternalStatus `json:"status"`
	Title     string                `json:"title"`
	Summary   string                `json:"summary"`
	Facts     []domain.ExternalFact `json:"facts"`
	Simulated bool                  `json:"simulated"`
	CheckedAt time.Time             `json:"checked_at"`
}

type AssessmentView struct {
	AnalysisRunID  string    `json:"analysis_run_id"`
	Mode           string    `json:"mode"`
	Outcome        string    `json:"outcome"`
	SkipReason     string    `json:"skip_reason,omitempty"`
	ModelID        string    `json:"model_id,omitempty"`
	ModelVersion   string    `json:"model_version,omitempty"`
	AssessmentType string    `json:"assessment_type,omitempty"`
	Score          *float64  `json:"score"`
	ScoreMeaning   string    `json:"score_meaning,omitempty"`
	Recommendation string    `json:"recommendation,omitempty"`
	Findings       []string  `json:"findings"`
	MissingFields  []string  `json:"missing_fields"`
	Limitations    []string  `json:"limitations"`
	SnapshotID     string    `json:"input_snapshot_id"`
	Current        bool      `json:"current"`
	CreatedAt      time.Time `json:"created_at"`
}

type CoverageView struct {
	Ratio     float64 `json:"ratio"`
	Threshold float64 `json:"threshold"`
}

type InternalView struct {
	Company           *CompanyView        `json:"company"`
	Financials        domain.Financials   `json:"financials"`
	AssignedManagerID string              `json:"assigned_manager_id,omitempty"`
	ManualRouteLocked bool                `json:"manual_route_locked"`
	ManualRouteReason string              `json:"manual_route_reason,omitempty"`
	ApprovalBlockers  []string            `json:"approval_blockers"`
	Stages            []StageRunView      `json:"stages"`
	Checks            []CheckView         `json:"checks"`
	Assessments       []AssessmentView    `json:"assessments"`
	ExternalChecks    []ExternalCheckView `json:"external_checks"`
	InfoRequests      []InfoRequestView   `json:"info_requests"`
	InputSnapshotID   string              `json:"input_snapshot_id"`
	Coverage          *CoverageView       `json:"coverage,omitempty"`

	Advice        *decision.Advice       `json:"advice,omitempty"`
	Discrepancies []decision.Discrepancy `json:"discrepancies"`
	PolicyVersion string                 `json:"policy_version,omitempty"`
	PersonalLimit *money.Kopecks         `json:"personal_limit,omitempty"`
	UnreadChat    int                    `json:"unread_chat_count"`
	Alternatives  []ProductOption        `json:"alternative_products"`
}

type ProductOption struct {
	ID            string               `json:"id"`
	Name          string               `json:"name"`
	Family        domain.ProductFamily `json:"family"`
	MinAmount     money.Kopecks        `json:"min_amount"`
	MaxAmount     money.Kopecks        `json:"max_amount"`
	PersonalLimit money.Kopecks        `json:"personal_limit"`
	AllowedTerms  []int                `json:"allowed_terms_months"`
	AnnualRate    float64              `json:"annual_rate"`
	HasAnnuity    bool                 `json:"has_annuity"`
}

type ApplicationView struct {
	ID               string              `json:"id"`
	Number           int64               `json:"number"`
	Product          ProductRef          `json:"product"`
	Status           domain.Status       `json:"status"`
	Version          int                 `json:"application_version"`
	Processing       Processing          `json:"processing"`
	Form             domain.Form         `json:"form"`
	FieldErrors      []domain.FieldError `json:"field_errors"`
	Annuity          *AnnuityView        `json:"annuity,omitempty"`
	AmountLabel      string              `json:"amount_label"`
	TermLabel        string              `json:"term_label"`
	SubmittedAt      *time.Time          `json:"submitted_at,omitempty"`
	StatusChangedAt  time.Time           `json:"status_changed_at"`
	CreatedAt        time.Time           `json:"created_at"`
	UpdatedAt        time.Time           `json:"updated_at"`
	Steps            []Step              `json:"steps"`
	AvailableActions []string            `json:"available_actions"`
	InfoRequest      *InfoRequestView    `json:"open_information_request,omitempty"`
	Decision         *DecisionView       `json:"decision,omitempty"`
	Disbursement     *DisbursementView   `json:"disbursement,omitempty"`
	Internal         *InternalView       `json:"internal,omitempty"`
}

type ApplicationListItem struct {
	ID              string         `json:"id"`
	Number          int64          `json:"number"`
	Title           string         `json:"title"`
	Product         ProductRef     `json:"product"`
	CompanyName     string         `json:"company_name,omitempty"`
	NeedPurpose     string         `json:"need_purpose,omitempty"`
	NeedText        string         `json:"need_text,omitempty"`
	RequestedAmount *money.Kopecks `json:"requested_amount,omitempty"`
	RequestedTerm   *int           `json:"requested_term_months,omitempty"`
	Status          domain.Status  `json:"status"`
	StatusLabel     string         `json:"status_label"`
	Version         int            `json:"application_version"`
	SubmittedAt     *time.Time     `json:"submitted_at,omitempty"`
	UpdatedAt       time.Time      `json:"updated_at"`
	PrimaryAction   string         `json:"primary_action"`

	DisbursementStatus domain.DisbursementStatus `json:"disbursement_status,omitempty"`
	HandedOff          bool                      `json:"handed_off,omitempty"`

	ManualRouteReason string `json:"manual_route_reason,omitempty"`
	AssignedManagerID string `json:"assigned_manager_id,omitempty"`
	WaitingSeconds    *int64 `json:"waiting_seconds,omitempty"`
	TechnicalError    bool   `json:"technical_error,omitempty"`

	UnreadChat int `json:"unread_chat_count,omitempty"`
}

func statusLabel(s domain.Status) string {
	switch s {
	case domain.StatusDraft:
		return "Черновик"
	case domain.StatusSubmitted:
		return "Принята"
	case domain.StatusAutoReview:
		return "Рассматривается"
	case domain.StatusManualReview:
		return "Рассматривается менеджером"
	case domain.StatusWaitingForClient:
		return "Нужны сведения"
	case domain.StatusApproved:
		return "Одобрено"
	case domain.StatusRejected:
		return "Отказ"
	}
	return string(s)
}
