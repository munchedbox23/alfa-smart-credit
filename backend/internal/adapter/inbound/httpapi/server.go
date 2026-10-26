package httpapi

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strconv"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
)

type Deps struct {
	Svc           *service.Service
	Store         port.Store
	Log           *slog.Logger
	AllowedOrigin string
	OpenAPI       []byte
	Clock         port.Clock
	Events        port.EventSource
}

type server struct{ Deps }

type ctxKey int

const requestIDKey ctxKey = 1

func requestID(ctx context.Context) string {
	s, _ := ctx.Value(requestIDKey).(string)
	return s
}

type ErrorBody struct {
	Code        string              `json:"code"`
	Message     string              `json:"message"`
	FieldErrors []domain.FieldError `json:"field_errors"`
	RequestID   string              `json:"request_id"`
	Retryable   bool                `json:"retryable"`
}

func NewRouter(d Deps) http.Handler {
	s := &server{d}
	mux := http.NewServeMux()
	const p = "/api/v1"

	mux.HandleFunc("GET "+p+"/healthz", s.healthz)
	mux.HandleFunc("GET "+p+"/openapi.yaml", s.openapi)
	mux.HandleFunc("GET "+p+"/demo-profiles", s.demoProfiles)
	mux.HandleFunc("GET "+p+"/demo-scenarios", s.demoScenarios)
	mux.HandleFunc("GET "+p+"/catalog", s.catalog)
	mux.HandleFunc("GET "+p+"/documents/privacy", s.privacyDocument)
	mux.HandleFunc("POST "+p+"/auth/login", s.login)
	mux.HandleFunc("POST "+p+"/auth/logout", s.logout)
	mux.HandleFunc("POST "+p+"/demo-sessions", s.demoSession)
	mux.HandleFunc("POST "+p+"/auth/invitations/inspect", s.inspectInvitation)
	mux.HandleFunc("POST "+p+"/auth/invitations/accept", s.acceptInvitation)
	mux.HandleFunc("POST "+p+"/auth/password", s.auth(s.changePassword))
	mux.HandleFunc("POST "+p+"/auth/logout-all", s.auth(s.logoutAll))

	mux.HandleFunc("GET "+p+"/events/stream", s.auth(s.stream))
	mux.HandleFunc("GET "+p+"/me", s.auth(s.me))
	mux.HandleFunc("GET "+p+"/offers", s.auth(s.offers))
	mux.HandleFunc("GET "+p+"/applications", s.auth(s.listApplications))
	mux.HandleFunc("POST "+p+"/applications", s.auth(s.createApplication))
	mux.HandleFunc("GET "+p+"/applications/{id}", s.auth(s.getApplication))
	mux.HandleFunc("PATCH "+p+"/applications/{id}", s.auth(s.patchApplication))
	mux.HandleFunc("POST "+p+"/applications/{id}/submit", s.auth(s.submit))
	mux.HandleFunc("GET "+p+"/applications/{id}/events", s.auth(s.events))
	mux.HandleFunc("POST "+p+"/applications/{id}/information-responses", s.auth(s.respond))
	mux.HandleFunc("POST "+p+"/applications/{id}/offer/accept", s.auth(s.acceptOffer))
	mux.HandleFunc("POST "+p+"/applications/{id}/offer/sign", s.auth(s.signOffer))
	mux.HandleFunc("POST "+p+"/applications/{id}/offer/handoff", s.auth(s.handOffOffer))
	mux.HandleFunc("POST "+p+"/assistant/messages", s.auth(s.assistant))
	mux.HandleFunc("GET "+p+"/assistant/history", s.auth(s.assistantHistory))
	mux.HandleFunc("DELETE "+p+"/assistant/history", s.auth(s.clearAssistantHistory))
	mux.HandleFunc("GET "+p+"/applications/{id}/messages", s.auth(s.conversation))
	mux.HandleFunc("POST "+p+"/applications/{id}/messages", s.auth(s.postMessage))
	mux.HandleFunc("POST "+p+"/applications/{id}/messages/read", s.auth(s.readConversation))
	mux.HandleFunc("GET "+p+"/applications/{id}/documents", s.auth(s.documents))
	mux.HandleFunc("POST "+p+"/applications/{id}/documents", s.auth(s.uploadDocument))
	mux.HandleFunc("GET "+p+"/applications/{id}/documents/{docId}/content", s.auth(s.documentContent))
	mux.HandleFunc("DELETE "+p+"/applications/{id}/documents/{docId}", s.auth(s.deleteDocument))
	mux.HandleFunc("GET "+p+"/applications/{id}/files", s.auth(s.files))
	mux.HandleFunc("GET "+p+"/applications/{id}/files/{kind}", s.auth(s.renderFile))

	mux.HandleFunc("GET "+p+"/company/team", s.auth(s.team))
	mux.HandleFunc("POST "+p+"/company/invitations", s.auth(s.invite))
	mux.HandleFunc("POST "+p+"/company/invitations/{id}/resend", s.auth(s.resendInvitation))
	mux.HandleFunc("DELETE "+p+"/company/invitations/{id}", s.auth(s.cancelInvitation))
	mux.HandleFunc("PATCH "+p+"/company/employees/{id}", s.auth(s.updateEmployee))
	mux.HandleFunc("DELETE "+p+"/company/employees/{id}/access", s.auth(s.revokeEmployee))
	mux.HandleFunc("GET "+p+"/company/audit", s.auth(s.companyAudit))

	mux.HandleFunc("GET "+p+"/notifications", s.auth(s.notifications))
	mux.HandleFunc("GET "+p+"/notifications/unread-count", s.auth(s.unreadNotifications))
	mux.HandleFunc("POST "+p+"/notifications/read-all", s.auth(s.readAllNotifications))
	mux.HandleFunc("GET "+p+"/notifications/settings", s.auth(s.notificationSettings))
	mux.HandleFunc("PUT "+p+"/notifications/settings", s.auth(s.putNotificationSettings))
	mux.HandleFunc("POST "+p+"/notifications/{id}/read", s.auth(s.readNotification))

	mux.HandleFunc("GET "+p+"/manager/applications", s.auth(s.queue))
	mux.HandleFunc("GET "+p+"/manager/applications/page", s.auth(s.queuePage))
	mux.HandleFunc("GET "+p+"/manager/metrics", s.auth(s.metrics))
	mux.HandleFunc("GET "+p+"/manager/analytics", s.auth(s.analytics))
	mux.HandleFunc("GET "+p+"/manager/policies", s.auth(s.policies))
	mux.HandleFunc("POST "+p+"/manager/policies", s.auth(s.createPolicy))
	mux.HandleFunc("GET "+p+"/manager/products", s.auth(s.staffProducts))
	mux.HandleFunc("GET "+p+"/manager/products/{id}/versions", s.auth(s.productVersions))
	mux.HandleFunc("PUT "+p+"/manager/products/{id}", s.auth(s.updateProduct))
	mux.HandleFunc("POST "+p+"/manager/applications/{id}/claim", s.auth(s.claim))
	mux.HandleFunc("POST "+p+"/manager/applications/{id}/information-requests", s.auth(s.requestInfo))
	mux.HandleFunc("POST "+p+"/manager/applications/{id}/decision", s.auth(s.decide))
	mux.HandleFunc("POST "+p+"/manager/applications/{id}/retry", s.auth(s.retry))

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		s.writeErr(w, r, &domain.Error{Kind: domain.KindNotFound, Code: "not_found", Message: "Маршрут не найден"})
	})
	return chain(mux, s.metaMW, s.requestIDMW, s.recoverMW, s.corsMW, s.securityHeadersMW, s.logMW)
}

func (s *server) writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// catalogMaxAge ограничивает, как долго клиент и прокси могут не перепроверять справочник.
const catalogMaxAge = 60

// writeCacheableJSON отдаёт публичный справочник с ETag: неизменившийся ответ клиент получает как 304.
func (s *server) writeCacheableJSON(w http.ResponseWriter, r *http.Request, v any) {
	body, err := json.Marshal(v)
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	sum := sha256.Sum256(body)
	etag := `"` + hex.EncodeToString(sum[:8]) + `"`
	w.Header().Set("ETag", etag)
	w.Header().Set("Cache-Control", "public, max-age="+strconv.Itoa(catalogMaxAge)+", must-revalidate")
	if r.Header.Get("If-None-Match") == etag {
		w.WriteHeader(http.StatusNotModified)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(append(body, '\n'))
}

func httpStatus(k domain.Kind) int {
	switch k {
	case domain.KindBadRequest:
		return http.StatusBadRequest
	case domain.KindValidation:
		return http.StatusUnprocessableEntity
	case domain.KindUnauthorized:
		return http.StatusUnauthorized
	case domain.KindForbidden:
		return http.StatusForbidden
	case domain.KindNotFound:
		return http.StatusNotFound
	case domain.KindConflict:
		return http.StatusConflict
	case domain.KindTooManyRequests:
		return http.StatusTooManyRequests
	case domain.KindGone:
		return http.StatusGone
	}
	return http.StatusInternalServerError
}

func (s *server) writeErr(w http.ResponseWriter, r *http.Request, err error) {
	body := ErrorBody{Code: "internal", Message: "Внутренняя ошибка", FieldErrors: []domain.FieldError{}, Retryable: true, RequestID: requestID(r.Context())}
	status := http.StatusInternalServerError
	if de, ok := domain.AsError(err); ok {
		status = httpStatus(de.Kind)
		body.Code, body.Message, body.Retryable = de.Code, de.Message, de.Retryable
		if de.RetryAfter > 0 {
			w.Header().Set("Retry-After", strconv.Itoa(int(de.RetryAfter.Seconds())+1))
		}
		if de.Fields != nil {
			body.FieldErrors = de.Fields
		}
	} else {
		s.Log.Error("unhandled error", "err", err, "request_id", body.RequestID, "path", r.URL.Path)
	}
	s.writeJSON(w, status, body)
}

func decode(r *http.Request, dst any) error {
	dec := json.NewDecoder(io.LimitReader(r.Body, 1<<20))
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		if errors.Is(err, io.EOF) {
			return domain.BadRequest("Пустое тело запроса")
		}
		return domain.BadRequest("Некорректный JSON: " + err.Error())
	}
	return nil
}

func decodeOptional(r *http.Request, dst any) error {
	if r.ContentLength == 0 {
		return nil
	}
	if err := decode(r, dst); err != nil {
		if de, ok := domain.AsError(err); ok && de.Message == "Пустое тело запроса" {
			return nil
		}
		return err
	}
	return nil
}

func opKey(r *http.Request, bodyKey string) string {
	if bodyKey != "" {
		return bodyKey
	}
	return r.Header.Get("X-Operation-Key")
}

type authed func(w http.ResponseWriter, r *http.Request, a service.Actor)

func (s *server) auth(h authed) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		tok, fromCookie := requestToken(r)
		if fromCookie && !isSafeMethod(r.Method) && !s.sameOrigin(r) {
			s.writeErr(w, r, &domain.Error{Kind: domain.KindForbidden, Code: "csrf_rejected", Message: "Запрос отправлен с другого сайта"})
			return
		}
		a, err := s.Svc.Authenticate(r.Context(), tok)
		if err != nil {
			s.writeErr(w, r, err)
			return
		}
		h(w, r, a)
	}
}

func (s *server) result(w http.ResponseWriter, r *http.Request, status int, v any, err error) {
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.writeJSON(w, status, v)
}

func chain(h http.Handler, mws ...func(http.Handler) http.Handler) http.Handler {
	for _, mw := range mws {
		h = mw(h)
	}
	return h
}

func (s *server) requestIDMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id := r.Header.Get("X-Request-ID")
		if id == "" || len(id) > 64 {
			var b [8]byte
			_, _ = rand.Read(b[:])
			id = hex.EncodeToString(b[:])
		}
		w.Header().Set("X-Request-ID", id)
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), requestIDKey, id)))
	})
}

func (s *server) recoverMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if v := recover(); v != nil {
				s.Log.Error("panic", "panic", v, "request_id", requestID(r.Context()))
				s.writeErr(w, r, domain.Internal("Внутренняя ошибка"))
			}
		}()
		next.ServeHTTP(w, r)
	})
}

func (s *server) corsMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if s.AllowedOrigin != "" {
			h := w.Header()
			h.Set("Access-Control-Allow-Origin", s.AllowedOrigin)
			h.Set("Vary", "Origin")
			h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Request-ID, X-Operation-Key, X-Auth-Mode")
			h.Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
			h.Set("Access-Control-Expose-Headers", "X-Request-ID")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

type statusWriter struct {
	http.ResponseWriter
	status int
}

func (sw *statusWriter) WriteHeader(c int) { sw.status = c; sw.ResponseWriter.WriteHeader(c) }

func (sw *statusWriter) Unwrap() http.ResponseWriter { return sw.ResponseWriter }

func (s *server) logMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		sw := &statusWriter{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(sw, r)
		s.Log.Info("http", "method", r.Method, "path", r.URL.Path, "status", sw.status,
			"ms", time.Since(start).Milliseconds(), "request_id", requestID(r.Context()))
	})
}

func (s *server) metaMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ctx := service.WithMeta(r.Context(), service.RequestMeta{IP: clientIP(r), UserAgent: truncate(r.UserAgent(), 300), RequestID: requestID(r.Context())})
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func (s *server) securityHeadersMW(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		h.Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
		h.Set("Cache-Control", "no-store")
		if isHTTPS(r) {
			h.Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		}
		next.ServeHTTP(w, r)
	})
}
