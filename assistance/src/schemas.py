"""Validated inputs shared by the assistant and its two read-only tools."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, StrictBool, field_validator, model_validator
from pydantic_core import core_schema


def _annotation(schema: object) -> type:
    """
    Wrap a core schema in a class that fields can use as an annotation.

    Pydantic inlines that schema into JSON Schema. Enums, patterns, and lengths
    stay visible to the model, without importing `typing`.

    Returns:
        `type`: Annotation class bound to `schema`
    """

    class Annotation:
        """Carry one prebuilt core schema for a field annotation."""

        @classmethod
        def __get_pydantic_core_schema__(cls, source: object, handler: object) -> object:
            """
            Return the schema captured when this annotation was built.

            The source type and handler are part of the Pydantic hook. This
            annotation is already complete, so both are unused.

            Returns:
                `object`: Pydantic core schema
            """
            return schema

    return Annotation


def constrained_string(
    *,
    strict: bool = False,
    min_length: int | None = None,
    max_length: int | None = None,
    pattern: str | None = None,
    strip_whitespace: bool = False,
) -> type:
    """
    Build a string annotation with length, pattern, and whitespace rules.

    Strict mode rejects values that are not already strings. Whitespace trimming
    runs before the length check, matching the previous constrained-string fields.

    Returns:
        `type`: Annotation class for the configured string
    """
    options: dict[str, object] = {"strict": strict, "strip_whitespace": strip_whitespace}
    if min_length is not None:
        options["min_length"] = min_length
    if max_length is not None:
        options["max_length"] = max_length
    if pattern is not None:
        options["pattern"] = pattern
    return _annotation(core_schema.str_schema(**options))


def closed_string(*values: str) -> type:
    """
    Build a string annotation limited to an explicit set of values.

    JSON Schema receives an inline enum, the same shape a literal list produced.
    The model therefore still sees the allowed product ids and purposes.

    Returns:
        `type`: Annotation class for one closed set of strings
    """
    return _annotation(core_schema.literal_schema(list(values)))


ProductId = closed_string(
    "credit_unsecured",
    "credit_secured",
    "line_revolving_unsecured",
    "line_revolving_secured",
    "line_nonrevolving_secured",
    "overdraft",
    "business_card",
)
NeedPurpose = closed_string(
    "WORKING_CAPITAL", "CASH_GAP", "SEASONAL_PURCHASE", "EQUIPMENT", "OTHER"
)
MAX_RUBLES = Decimal("92233720368547758.07")
Rubles = constrained_string(strict=True, max_length=20, pattern=r"^[0-9]+\.[0-9]{2}$")
# Booleans and numeric strings are not month counts. Zero is not a term.
PositiveMonths = _annotation(core_schema.int_schema(strict=True, gt=0))
ShortText = constrained_string(strict=True, max_length=1000)


class CreditRequest(BaseModel):
    """Describe a financing need without creating a credit application.

    Money uses ruble strings with two decimal places, for example ``800000.00``.
    Unknown fields remain ``None``. Bank identity, sources, and flags are never
    accepted from the model or from client-supplied input.
    """

    model_config = ConfigDict(extra="forbid")

    product_id: ProductId | None = None
    need_purpose: NeedPurpose | None = None
    requested_amount: Rubles | None = None
    requested_term_months: PositiveMonths | None = None
    funds_needed_by: date | None = None
    not_urgent: StrictBool | None = None
    desired_monthly_payment: Rubles | None = None
    business_description: ShortText | None = None
    need_text: ShortText | None = None

    collateral_available: StrictBool | None = None
    collateral_type: ShortText | None = None
    estimated_collateral_value: Rubles | None = None
    guarantor_available: StrictBool | None = None
    tranche_term_months: PositiveMonths | None = None
    expected_receipt_amount: Rubles | None = None
    expected_receipt_date: date | None = None
    asset_cost: Rubles | None = None
    own_contribution: Rubles | None = None

    confirmed_monthly_receipts: Rubles | None = None
    monthly_operating_expenses: Rubles | None = None
    known_monthly_debt_payment: Rubles | None = None

    @field_validator("funds_needed_by", "expected_receipt_date", mode="before")
    @classmethod
    def validate_iso_date(cls, value: object) -> date | None:
        """
        Accept a calendar date, or `None`.

        Numeric timestamps and non-ISO strings are rejected. A `date` instance
        passes through. A string must be exactly `YYYY-MM-DD` and name a real day.

        Returns:
            `date | None`: Parsed calendar date, or `None` when the field is unset

        Raises:
            ValueError: If the value is not a real ISO calendar date
        """
        if value is None or type(value) is date:
            return value
        if isinstance(value, str) and len(value) == 10:
            try:
                parsed = date.fromisoformat(value)
            except ValueError as error:
                raise ValueError("Use a valid date in YYYY-MM-DD format") from error
            # fromisoformat accepts some dates whose canonical form differs.
            if parsed.isoformat() == value:
                return parsed
        raise ValueError("Use a valid date in YYYY-MM-DD format")

    @field_validator(
        "requested_amount",
        "desired_monthly_payment",
        "estimated_collateral_value",
        "expected_receipt_amount",
        "asset_cost",
        "own_contribution",
        "confirmed_monthly_receipts",
        "monthly_operating_expenses",
        "known_monthly_debt_payment",
    )
    @classmethod
    def validate_money_range(cls, value: str | None) -> str | None:
        """
        Reject ruble amounts above the signed 64-bit minor-unit ceiling.

        The pattern has already required two decimal places. This check bounds
        the magnitude. `None` means the client has not given the amount yet.

        Returns:
            `str | None`: The original ruble string when it is inside the ceiling

        Raises:
            ValueError: If the amount exceeds `MAX_RUBLES`
        """
        if value is not None and Decimal(value) > MAX_RUBLES:
            raise ValueError(f"Amount in rubles must not exceed {MAX_RUBLES}")
        return value

    @field_validator(
        "requested_amount",
        "desired_monthly_payment",
        "estimated_collateral_value",
        "expected_receipt_amount",
        "asset_cost",
    )
    @classmethod
    def validate_positive_money(cls, value: str | None) -> str | None:
        """
        Require a positive ruble string for amounts the client is asking to use.

        Declared expenses and debt payments may be zero. Requested amounts,
        collateral, receipts, asset cost, and own contribution may not.

        Returns:
            `str | None`: The original ruble string when it is positive

        Raises:
            ValueError: If the amount is zero or negative
        """
        if value is not None and Decimal(value) <= 0:
            raise ValueError("Amount must be a positive ruble string with two decimal places")
        return value

    @model_validator(mode="after")
    def validate_urgency_choice(self) -> "CreditRequest":
        """
        Keep a deadline and "not urgent" from being set together.

        The two fields describe the same choice. A date means the funds are
        needed by that day. `not_urgent=true` means no date.

        Returns:
            `CreditRequest`: This request, unchanged, when the choice is consistent

        Raises:
            ValueError: If both `funds_needed_by` and `not_urgent=true` are set
        """
        if self.not_urgent is True and self.funds_needed_by is not None:
            raise ValueError("Choose funds_needed_by or not_urgent=true, not both")
        return self
