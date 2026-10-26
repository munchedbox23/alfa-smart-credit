package httpapi

import (
	"net"
	"net/http"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/legal"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func (s *server) healthz(w http.ResponseWriter, r *http.Request) {
	status, code := "ok", http.StatusOK
	if s.Store != nil {
		if err := s.Store.Ping(r.Context()); err != nil {
			status, code = "database_unavailable", http.StatusServiceUnavailable
		}
	}
	s.writeJSON(w, code, map[string]string{"status": status})
}

func (s *server) openapi(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/yaml; charset=utf-8")
	_, _ = w.Write(s.OpenAPI)
}

func (s *server) demoProfiles(w http.ResponseWriter, r *http.Request) {
	v, err := s.Svc.DemoProfiles(r.Context())
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) demoScenarios(w http.ResponseWriter, r *http.Request) {
	v, err := s.Svc.ListDemoScenarios(r.Context())
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) catalog(w http.ResponseWriter, r *http.Request) {
	v, err := s.Svc.Catalog(r.Context())
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.writeCacheableJSON(w, r, map[string]any{"items": v})
}

func (s *server) login(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Phone    string `json:"phone"`
		Password string `json:"password"`
		Remember bool   `json:"remember"`
		Consent  *struct {
			DocumentType    string `json:"document_type"`
			DocumentVersion string `json:"document_version"`
		} `json:"consent"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	var consent *service.ConsentInput
	if in.Consent != nil {
		consent = &service.ConsentInput{DocumentType: in.Consent.DocumentType, DocumentVersion: in.Consent.DocumentVersion}
	}
	meta := service.ConsentMeta{IP: clientIP(r), UserAgent: truncate(r.UserAgent(), 300)}
	v, err := s.Svc.Login(r.Context(), in.Phone, in.Password, in.Remember, consent, meta)
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.writeJSON(w, http.StatusOK, s.startSession(w, r, v, in.Remember))
}

func (s *server) logout(w http.ResponseWriter, r *http.Request) {
	token, _ := requestToken(r)
	if err := s.Svc.Logout(r.Context(), token); err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.clearSessionCookie(w, r)
	w.WriteHeader(http.StatusNoContent)
}

func (s *server) privacyDocument(w http.ResponseWriter, r *http.Request) {
	doc, err := legal.Privacy()
	if err != nil {
		s.writeErr(w, r, domain.Internal("документ недоступен"))
		return
	}
	s.writeCacheableJSON(w, r, doc)
}

func clientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	if real := strings.TrimSpace(r.Header.Get("X-Real-IP")); real != "" && isPrivateAddr(host) {
		return real
	}
	return host
}

func truncate(s string, n int) string {
	if r := []rune(s); len(r) > n {
		return string(r[:n])
	}
	return s
}

func (s *server) demoSession(w http.ResponseWriter, r *http.Request) {
	var in struct {
		ProfileID string `json:"profile_id"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.DemoSession(r.Context(), in.ProfileID)
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.writeJSON(w, http.StatusCreated, s.startSession(w, r, v, false))
}

func (s *server) me(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.Me(r.Context(), a)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) offers(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.PersonalOffers(r.Context(), a)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) listApplications(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.ListApplications(r.Context(), a)
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) createApplication(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		ProductID    string      `json:"product_id"`
		Values       domain.Form `json:"values"`
		OperationKey string      `json:"operation_key"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.CreateApplication(r.Context(), a, service.CreateApplicationInput{
		ProductID: in.ProductID, Values: in.Values, OperationKey: opKey(r, in.OperationKey)})
	s.result(w, r, http.StatusCreated, v, err)
}

func (s *server) getApplication(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.GetApplication(r.Context(), a, r.PathValue("id"))
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) patchApplication(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		ExpectedVersion int         `json:"expected_version"`
		Values          domain.Form `json:"values"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.PatchApplication(r.Context(), a, service.PatchApplicationInput{
		ID: r.PathValue("id"), ExpectedVersion: in.ExpectedVersion, Values: in.Values})
	s.result(w, r, http.StatusOK, v, err)
}

type versioned struct {
	ExpectedVersion int    `json:"expected_version"`
	OperationKey    string `json:"operation_key"`
}

func (s *server) submit(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in versioned
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.SubmitApplication(r.Context(), a, service.SubmitInput{
		ID: r.PathValue("id"), ExpectedVersion: in.ExpectedVersion, OperationKey: opKey(r, in.OperationKey)})
	s.result(w, r, http.StatusAccepted, v, err)
}

func (s *server) events(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.Events(r.Context(), a, r.PathValue("id"))
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) respond(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		versioned
		RequestID string      `json:"request_id"`
		Values    domain.Form `json:"values"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.RespondToInformationRequest(r.Context(), a, service.RespondInput{
		ID: r.PathValue("id"), ExpectedVersion: in.ExpectedVersion, OperationKey: opKey(r, in.OperationKey),
		RequestID: in.RequestID, Values: in.Values})
	s.result(w, r, http.StatusAccepted, v, err)
}

func (s *server) acceptOffer(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in versioned
	if err := decodeOptional(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.AcceptOffer(r.Context(), a, service.OfferActionInput{ID: r.PathValue("id"), OperationKey: opKey(r, in.OperationKey)})
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) signOffer(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in versioned
	if err := decodeOptional(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.SignContract(r.Context(), a, service.OfferActionInput{ID: r.PathValue("id"), OperationKey: opKey(r, in.OperationKey)})
	s.result(w, r, http.StatusAccepted, v, err)
}

func (s *server) handOffOffer(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in versioned
	if err := decodeOptional(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.HandOffOffer(r.Context(), a, service.OfferActionInput{ID: r.PathValue("id"), OperationKey: opKey(r, in.OperationKey)})
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) assistant(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		Message       string `json:"message"`
		ApplicationID string `json:"application_id"`
		SessionID     string `json:"session_id"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	reply, err := s.Svc.AssistantReply(r.Context(), a, in.Message, in.ApplicationID, in.SessionID)
	s.result(w, r, http.StatusOK, reply, err)
}

func (s *server) queue(w http.ResponseWriter, r *http.Request, a service.Actor) {
	q := r.URL.Query()
	in := service.QueueQuery{ProductID: q.Get("product_id"), Assignee: q.Get("assignee"), TechnicalError: q.Get("technical_error") == "true"}
	if v := q.Get("status"); v != "" {
		for _, st := range strings.Split(v, ",") {
			in.Statuses = append(in.Statuses, domain.Status(strings.TrimSpace(st)))
		}
	}
	items, err := s.Svc.Queue(r.Context(), a, in)
	s.result(w, r, http.StatusOK, map[string]any{"items": items}, err)
}

func parseTime(v string) (time.Time, bool) {
	for _, layout := range []string{time.RFC3339, "2006-01-02"} {
		if t, err := time.Parse(layout, v); err == nil {
			return t.UTC(), true
		}
	}
	return time.Time{}, false
}

func (s *server) metrics(w http.ResponseWriter, r *http.Request, a service.Actor) {
	q := r.URL.Query()
	now := s.Clock.Now()
	from, to := now.AddDate(0, 0, -30), now.Add(time.Minute)
	var errs []domain.FieldError
	if v := q.Get("date_from"); v != "" {
		if t, ok := parseTime(v); ok {
			from = t
		} else {
			errs = append(errs, domain.FieldError{Field: "date_from", Code: "invalid", Message: "Формат ГГГГ-ММ-ДД или RFC3339"})
		}
	}
	if v := q.Get("date_to"); v != "" {
		if t, ok := parseTime(v); ok {
			to = t
		} else {
			errs = append(errs, domain.FieldError{Field: "date_to", Code: "invalid", Message: "Формат ГГГГ-ММ-ДД или RFC3339"})
		}
	}
	if len(errs) > 0 {
		s.writeErr(w, r, domain.Validation(errs...))
		return
	}
	v, err := s.Svc.Metrics(r.Context(), a, from, to)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) claim(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in versioned
	if err := decodeOptional(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.Claim(r.Context(), a, service.ClaimInput{ID: r.PathValue("id"), ExpectedVersion: in.ExpectedVersion, OperationKey: opKey(r, in.OperationKey)})
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) requestInfo(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		versioned
		RequestedFields []string `json:"requested_fields"`
		ReasonCode      string   `json:"reason_code"`
		Message         string   `json:"message"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.RequestInformation(r.Context(), a, service.RequestInfoInput{ID: r.PathValue("id"), ExpectedVersion: in.ExpectedVersion,
		OperationKey: opKey(r, in.OperationKey), Fields: in.RequestedFields, ReasonCode: in.ReasonCode, Message: in.Message})
	s.result(w, r, http.StatusCreated, v, err)
}

func (s *server) decide(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		versioned
		Outcome           domain.DecisionOutcome `json:"outcome"`
		ReasonCode        string                 `json:"reason_code"`
		ClientExplanation string                 `json:"client_explanation"`
		InternalComment   string                 `json:"internal_comment"`
		ProductID         string                 `json:"product_id"`
		ApprovedTerms     *struct {
			Amount     money.Kopecks `json:"amount"`
			TermMonths int           `json:"term_months"`
		} `json:"approved_terms"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	d := service.DecideInput{ID: r.PathValue("id"), ExpectedVersion: in.ExpectedVersion, OperationKey: opKey(r, in.OperationKey),
		Outcome: in.Outcome, ReasonCode: in.ReasonCode, ClientExplanation: in.ClientExplanation, InternalComment: in.InternalComment,
		ProductID: in.ProductID}
	if in.ApprovedTerms != nil {
		d.Amount, d.TermMonths = &in.ApprovedTerms.Amount, &in.ApprovedTerms.TermMonths
	}
	v, err := s.Svc.Decide(r.Context(), a, d)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) retry(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in versioned
	if err := decodeOptional(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.Retry(r.Context(), a, service.RetryInput{ID: r.PathValue("id"), OperationKey: opKey(r, in.OperationKey)})
	s.result(w, r, http.StatusAccepted, v, err)
}
