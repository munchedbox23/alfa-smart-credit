"""Pydantic contracts of the ML service.

`/v1/assessments` mirrors the Go client in `backend/internal/adapter/outbound/mlclient`.
`/v1/recommendations` is the showcase contract that Go will call instead of the
hard-coded company recommendations.
"""

from pydantic import BaseModel, ConfigDict, Field, field_validator

PURPOSES = ["WORKING_CAPITAL", "CASH_GAP", "SEASONAL_PURCHASE", "EQUIPMENT", "OTHER"]
FAMILIES = ["CREDIT", "CREDIT_LINE", "OVERDRAFT", "BUSINESS_CARD"]


class Features(BaseModel):
    """Feature snapshot exactly as the Go backend serialises it."""

    model_config = ConfigDict(extra="ignore")

    requested_amount_kopecks: int = Field(default=0, ge=0)
    requested_term_months: int = Field(default=0, ge=0)
    annual_rate: float = Field(default=0, ge=0)
    need_purpose: str = "OTHER"
    confirmed_monthly_receipts_kopecks: int | None = None
    monthly_operating_expenses_kopecks: int | None = None
    known_monthly_debt_payment_kopecks: int | None = None
    business_active: bool = True
    current_overdue: bool = False
    legal_form: str = ""
    secured: bool = False
    product_family: str = "CREDIT"
    # Go marshals a nil slice as null, so accept None and normalise it.
    missing_financial_fields: list[str] = Field(default_factory=list)

    @field_validator("missing_financial_fields", mode="before")
    @classmethod
    def _none_as_empty(cls, value: object) -> object:
        return [] if value is None else value


class AssessmentRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    analysis_run_id: str
    application_id: str
    application_version: int
    input_snapshot_id: str
    feature_schema_version: str = ""
    product_id: str = ""
    features: Features


class AssessmentResponse(BaseModel):
    analysis_run_id: str
    application_id: str
    application_version: int
    input_snapshot_id: str
    model_id: str
    model_version: str
    assessment_type: str
    score: float | None
    score_meaning: str
    findings: list[str]
    missing_fields: list[str]
    recommendation: str
    limitations: list[str]


class CompanyProfile(BaseModel):
    """What the bank already knows about the company (same fields Go keeps in the snapshot)."""

    model_config = ConfigDict(extra="ignore")

    legal_form: str = "ООО"
    business_active: bool = True
    current_overdue: bool = False
    confirmed_monthly_receipts_kopecks: int | None = None
    monthly_operating_expenses_kopecks: int | None = None
    known_monthly_debt_payment_kopecks: int | None = None


class FinancingNeed(BaseModel):
    """Optional description of the task; the showcase works without it."""

    model_config = ConfigDict(extra="ignore")

    purpose: str = "OTHER"
    amount_kopecks: int | None = Field(default=None, ge=0)
    term_months: int | None = Field(default=None, ge=1)


class Candidate(BaseModel):
    """A product the company may apply for, with its personal limit when the bank set one."""

    model_config = ConfigDict(extra="ignore")

    product_id: str
    family: str
    name: str = ""
    secured: bool = False
    revolving: bool | None = None
    min_amount_kopecks: int = Field(ge=0)
    max_amount_kopecks: int = Field(ge=0)
    personal_limit_kopecks: int | None = Field(default=None, ge=0)
    allowed_terms_months: list[int] = Field(min_length=1)
    annual_rate: float = Field(ge=0)


class RecommendationRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    company_id: str = ""
    company: CompanyProfile
    need: FinancingNeed = Field(default_factory=FinancingNeed)
    candidates: list[Candidate] | None = None
    min_items: int | None = Field(default=None, ge=1, le=6)
    max_items: int | None = Field(default=None, ge=1, le=6)
    approval_threshold: float | None = Field(default=None, ge=0, le=1)


class ShowcaseItem(BaseModel):
    product_id: str
    rank: int
    approval_probability: float
    eligible: bool
    relevance: float
    badge: str
    hint: str
    reason: str
    suggested_amount_kopecks: int
    suggested_term_months: int


class RecommendationResponse(BaseModel):
    company_id: str
    model_id: str
    model_version: str
    approval_model_id: str
    approval_model_version: str
    approval_threshold: float
    items: list[ShowcaseItem]
    limitations: list[str]
