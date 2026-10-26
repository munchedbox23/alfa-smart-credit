package domain

import (
	"errors"
	"time"
)

type Kind int

const (
	KindInternal Kind = iota
	KindBadRequest
	KindValidation
	KindUnauthorized
	KindForbidden
	KindNotFound
	KindConflict
	KindTooManyRequests
	KindGone
)

type FieldError struct {
	Field   string `json:"field"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

type Error struct {
	Kind       Kind
	Code       string
	Message    string
	Fields     []FieldError
	Retryable  bool
	RetryAfter time.Duration
}

func (e *Error) Error() string { return e.Code + ": " + e.Message }

var (
	ErrNotFound        = &Error{Kind: KindNotFound, Code: "not_found", Message: "Не найдено"}
	ErrVersionConflict = &Error{Kind: KindConflict, Code: "version_conflict", Message: "Заявка изменилась, обновите данные"}
	ErrAlreadyExists   = &Error{Kind: KindConflict, Code: "already_exists", Message: "Уже существует"}
)

func BadRequest(msg string) *Error {
	return &Error{Kind: KindBadRequest, Code: "bad_request", Message: msg}
}
func Unauthorized() *Error {
	return &Error{Kind: KindUnauthorized, Code: "unauthorized", Message: "Требуется вход"}
}
func Forbidden() *Error {
	return &Error{Kind: KindForbidden, Code: "forbidden", Message: "Недостаточно прав"}
}
func Conflict(code, msg string) *Error { return &Error{Kind: KindConflict, Code: code, Message: msg} }
func TooManyRequests(after time.Duration) *Error {
	return &Error{Kind: KindTooManyRequests, Code: "rate_limited", Message: "Слишком много попыток. Повторите позже", Retryable: true, RetryAfter: after}
}
func Gone(code, msg string) *Error { return &Error{Kind: KindGone, Code: code, Message: msg} }
func Internal(msg string) *Error {
	return &Error{Kind: KindInternal, Code: "internal", Message: msg, Retryable: true}
}
func Validation(fields ...FieldError) *Error {
	return &Error{Kind: KindValidation, Code: "validation_failed", Message: "Проверьте выделенные поля", Fields: fields}
}

func ConsentRequired() *Error {
	msg := "Подтвердите согласие на обработку персональных данных"
	return &Error{Kind: KindValidation, Code: "consent_required", Message: msg,
		Fields: []FieldError{{Field: "consent", Code: "required", Message: msg}}}
}

func AsError(err error) (*Error, bool) {
	var e *Error
	if errors.As(err, &e) {
		return e, true
	}
	return nil, false
}
