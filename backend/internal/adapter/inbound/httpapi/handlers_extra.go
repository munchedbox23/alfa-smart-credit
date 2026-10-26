package httpapi

import (
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func (s *server) changePassword(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	res, err := s.Svc.ChangePassword(r.Context(), a, service.PasswordInput{Current: in.CurrentPassword, New: in.NewPassword})
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.writeJSON(w, http.StatusOK, s.startSession(w, r, res, false))
}

func (s *server) logoutAll(w http.ResponseWriter, r *http.Request, a service.Actor) {
	if err := s.Svc.LogoutAll(r.Context(), a); err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.clearSessionCookie(w, r)
	w.WriteHeader(http.StatusNoContent)
}

func (s *server) inspectInvitation(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Token string `json:"token"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.InspectInvitation(r.Context(), in.Token)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) acceptInvitation(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Token    string `json:"token"`
		Password string `json:"password"`
		Consent  *struct {
			DocumentType    string `json:"document_type"`
			DocumentVersion string `json:"document_version"`
		} `json:"consent"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	input := service.AcceptInput{Token: in.Token, Password: in.Password}
	if in.Consent != nil {
		input.Consent = &service.ConsentInput{DocumentType: in.Consent.DocumentType, DocumentVersion: in.Consent.DocumentVersion}
	}
	res, err := s.Svc.AcceptInvitation(r.Context(), input, service.ConsentMeta{IP: clientIP(r), UserAgent: truncate(r.UserAgent(), 300)})
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	s.writeJSON(w, http.StatusCreated, s.startSession(w, r, res, false))
}

func (s *server) team(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.Team(r.Context(), a)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) invite(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		FullName    string         `json:"full_name"`
		Position    string         `json:"position"`
		Phone       string         `json:"phone"`
		Permissions service.Rights `json:"permissions"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.Invite(r.Context(), a, service.InviteInput{FullName: in.FullName, Position: in.Position, Phone: in.Phone, Rights: in.Permissions})
	s.result(w, r, http.StatusCreated, v, err)
}

func (s *server) resendInvitation(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.ResendInvitation(r.Context(), a, r.PathValue("id"))
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) cancelInvitation(w http.ResponseWriter, r *http.Request, a service.Actor) {
	s.noContent(w, r, s.Svc.CancelInvitation(r.Context(), a, r.PathValue("id")))
}

func (s *server) updateEmployee(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		Permissions service.Rights `json:"permissions"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.UpdateEmployeeRights(r.Context(), a, r.PathValue("id"), in.Permissions)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) revokeEmployee(w http.ResponseWriter, r *http.Request, a service.Actor) {
	s.noContent(w, r, s.Svc.RevokeEmployee(r.Context(), a, r.PathValue("id")))
}

func (s *server) companyAudit(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.CompanyAudit(r.Context(), a)
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) noContent(w http.ResponseWriter, r *http.Request, err error) {
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func intParam(r *http.Request, key string, def int) (int, error) {
	raw := r.URL.Query().Get(key)
	if raw == "" {
		return def, nil
	}
	n, err := strconv.Atoi(raw)
	if err != nil {
		return 0, domain.BadRequest(key + ": целое число")
	}
	return n, nil
}

func (s *server) notifications(w http.ResponseWriter, r *http.Request, a service.Actor) {
	page, err := intParam(r, "page", 0)
	if err == nil {
		var size int
		if size, err = intParam(r, "size", 10); err == nil {
			v, e := s.Svc.ListNotifications(r.Context(), a, page, size)
			s.result(w, r, http.StatusOK, v, e)
			return
		}
	}
	s.writeErr(w, r, err)
}

func (s *server) unreadNotifications(w http.ResponseWriter, r *http.Request, a service.Actor) {
	n, err := s.Svc.UnreadNotifications(r.Context(), a)
	s.result(w, r, http.StatusOK, map[string]int{"unread": n}, err)
}

func (s *server) readNotification(w http.ResponseWriter, r *http.Request, a service.Actor) {
	s.noContent(w, r, s.Svc.MarkNotificationRead(r.Context(), a, r.PathValue("id")))
}

func (s *server) readAllNotifications(w http.ResponseWriter, r *http.Request, a service.Actor) {
	s.noContent(w, r, s.Svc.MarkAllNotificationsRead(r.Context(), a))
}

func (s *server) notificationSettings(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.NotificationSettings(r.Context(), a)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) putNotificationSettings(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in service.NotificationSettingsView
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.UpdateNotificationSettings(r.Context(), a, in)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) conversation(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.Conversation(r.Context(), a, r.PathValue("id"))
	s.result(w, r, http.StatusOK, v, err)
}

const maxUploadBody = 3*service.MaxDocumentBytes + 1<<20

func isMultipart(r *http.Request) bool {
	return strings.HasPrefix(r.Header.Get("Content-Type"), "multipart/form-data")
}

// readUploads читает multipart-форму: поля и файлы под ключом field. Файл читается с запасом в один байт,
// чтобы сервис мог отличить слишком большой файл от допустимого.
func readUploads(w http.ResponseWriter, r *http.Request, field string) (map[string]string, []service.Upload, error) {
	r.Body = http.MaxBytesReader(w, r.Body, maxUploadBody)
	if err := r.ParseMultipartForm(maxUploadBody); err != nil {
		return nil, nil, domain.BadRequest("Не удалось прочитать форму: файл слишком большой или повреждён")
	}
	fields := map[string]string{}
	for key, values := range r.MultipartForm.Value {
		if len(values) > 0 {
			fields[key] = values[0]
		}
	}
	var uploads []service.Upload
	for _, header := range r.MultipartForm.File[field] {
		file, err := header.Open()
		if err != nil {
			return nil, nil, domain.BadRequest("Не удалось прочитать файл")
		}
		data, err := io.ReadAll(io.LimitReader(file, service.MaxDocumentBytes+1))
		file.Close()
		if err != nil {
			return nil, nil, domain.BadRequest("Не удалось прочитать файл")
		}
		uploads = append(uploads, service.Upload{FileName: header.Filename, Data: data})
	}

	return fields, uploads, nil
}

func (s *server) postMessage(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var text string
	var uploads []service.Upload
	if isMultipart(r) {
		fields, files, err := readUploads(w, r, "files")
		if err != nil {
			s.writeErr(w, r, err)
			return
		}
		text, uploads = fields["text"], files
	} else {
		var in struct {
			Text string `json:"text"`
		}
		if err := decode(r, &in); err != nil {
			s.writeErr(w, r, err)
			return
		}
		text = in.Text
	}
	v, err := s.Svc.PostMessage(r.Context(), a, r.PathValue("id"), text, uploads)
	s.result(w, r, http.StatusCreated, v, err)
}

func (s *server) documents(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.Documents(r.Context(), a, r.PathValue("id"))
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) uploadDocument(w http.ResponseWriter, r *http.Request, a service.Actor) {
	if !isMultipart(r) {
		s.writeErr(w, r, domain.BadRequest("Ожидается multipart/form-data с файлом в поле file"))
		return
	}
	fields, files, err := readUploads(w, r, "file")
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	if len(files) != 1 {
		s.writeErr(w, r, domain.Validation(domain.FieldError{Field: "file", Code: "required", Message: "Приложите один файл"}))
		return
	}
	v, err := s.Svc.UploadDocument(r.Context(), a, r.PathValue("id"), fields["title"], files[0])
	s.result(w, r, http.StatusCreated, v, err)
}

func (s *server) documentContent(w http.ResponseWriter, r *http.Request, a service.Actor) {
	doc, err := s.Svc.DocumentContent(r.Context(), a, r.PathValue("id"), r.PathValue("docId"))
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	h := w.Header()
	h.Set("Content-Type", doc.ContentType)
	h.Set("Content-Length", strconv.Itoa(len(doc.Data)))
	h.Set("Content-Disposition", contentDisposition(doc.FileName, "attachment"))
	h.Set("Cache-Control", "private, no-store")
	h.Set("Content-Security-Policy", "sandbox; default-src 'none'")
	h.Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(doc.Data)
}

func contentDisposition(name, kind string) string {
	ascii := strings.Map(func(r rune) rune {
		if r < 0x20 || r > 0x7e || r == '"' || r == '\\' {
			return '_'
		}
		return r
	}, name)

	return kind + `; filename="` + ascii + `"; filename*=UTF-8''` + url.PathEscape(name)
}

func (s *server) deleteDocument(w http.ResponseWriter, r *http.Request, a service.Actor) {
	s.noContent(w, r, s.Svc.DeleteDocument(r.Context(), a, r.PathValue("id"), r.PathValue("docId")))
}

func (s *server) readConversation(w http.ResponseWriter, r *http.Request, a service.Actor) {
	s.noContent(w, r, s.Svc.MarkConversationRead(r.Context(), a, r.PathValue("id")))
}

func (s *server) queuePage(w http.ResponseWriter, r *http.Request, a service.Actor) {
	q := r.URL.Query()
	page, err := intParam(r, "page", 0)
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	size, err := intParam(r, "size", 20)
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.QueuePage(r.Context(), a, service.QueuePageQuery{Group: q.Get("group"), Query: q.Get("q"), Sort: q.Get("sort"),
		Page: page, Size: size, Assignee: q.Get("assignee")})
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) analytics(w http.ResponseWriter, r *http.Request, a service.Actor) {
	q := r.URL.Query()
	now := s.Clock.Now()
	from, to := now.AddDate(0, 0, -30), now.Add(time.Minute)
	if v := q.Get("date_from"); v != "" {
		t, ok := parseTime(v)
		if !ok {
			s.writeErr(w, r, domain.Validation(domain.FieldError{Field: "date_from", Code: "invalid", Message: "Формат ГГГГ-ММ-ДД или RFC3339"}))
			return
		}
		from = t
	}
	if v := q.Get("date_to"); v != "" {
		t, ok := parseTime(v)
		if !ok {
			s.writeErr(w, r, domain.Validation(domain.FieldError{Field: "date_to", Code: "invalid", Message: "Формат ГГГГ-ММ-ДД или RFC3339"}))
			return
		}
		to = t
	}
	v, err := s.Svc.Analytics(r.Context(), a, from, to)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) policies(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.Policies(r.Context(), a)
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) createPolicy(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		AutoMaxAmount        money.Kopecks `json:"auto_max_amount"`
		MinCoverageRatio     float64       `json:"min_coverage_ratio"`
		MaxTrancheTermMonths int           `json:"max_tranche_term_months"`
		MaxReceiptDays       int           `json:"max_receipt_days"`
		Note                 string        `json:"note"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.CreatePolicy(r.Context(), a, service.PolicyInput{AutoMaxAmount: in.AutoMaxAmount, MinCoverageRatio: in.MinCoverageRatio,
		MaxTrancheTermMonths: in.MaxTrancheTermMonths, MaxReceiptDays: in.MaxReceiptDays, Note: in.Note})
	s.result(w, r, http.StatusCreated, v, err)
}

func (s *server) staffProducts(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.StaffProducts(r.Context(), a)
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) productVersions(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.ProductVersions(r.Context(), a, r.PathValue("id"))
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) updateProduct(w http.ResponseWriter, r *http.Request, a service.Actor) {
	var in struct {
		Description  string        `json:"description"`
		MinAmount    money.Kopecks `json:"min_amount"`
		MaxAmount    money.Kopecks `json:"max_amount"`
		AllowedTerms []int         `json:"allowed_terms_months"`
		AnnualRate   float64       `json:"annual_rate"`
		Route        domain.Route  `json:"route"`
		Active       bool          `json:"active"`
		Note         string        `json:"note"`
	}
	if err := decode(r, &in); err != nil {
		s.writeErr(w, r, err)
		return
	}
	v, err := s.Svc.UpdateProduct(r.Context(), a, r.PathValue("id"), service.ProductInput{Description: in.Description, MinAmount: in.MinAmount,
		MaxAmount: in.MaxAmount, AllowedTerms: in.AllowedTerms, AnnualRate: in.AnnualRate, Route: in.Route, Active: in.Active, Note: in.Note})
	s.result(w, r, http.StatusOK, v, err)
}

func isPrivateAddr(host string) bool {
	h := strings.TrimSpace(host)
	return h == "127.0.0.1" || h == "::1" || strings.HasPrefix(h, "10.") || strings.HasPrefix(h, "192.168.") ||
		strings.HasPrefix(h, "172.16.") || strings.HasPrefix(h, "172.17.") || strings.HasPrefix(h, "172.18.") ||
		strings.HasPrefix(h, "172.19.") || strings.HasPrefix(h, "172.2") || strings.HasPrefix(h, "172.30.") || strings.HasPrefix(h, "172.31.")
}

func (s *server) assistantHistory(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.AssistantHistory(r.Context(), a)
	s.result(w, r, http.StatusOK, v, err)
}

func (s *server) clearAssistantHistory(w http.ResponseWriter, r *http.Request, a service.Actor) {
	s.noContent(w, r, s.Svc.ClearAssistantHistory(r.Context(), a))
}

func (s *server) files(w http.ResponseWriter, r *http.Request, a service.Actor) {
	v, err := s.Svc.Files(r.Context(), a, r.PathValue("id"))
	s.result(w, r, http.StatusOK, map[string]any{"items": v}, err)
}

func (s *server) renderFile(w http.ResponseWriter, r *http.Request, a service.Actor) {
	f, err := s.Svc.RenderFile(r.Context(), a, r.PathValue("id"), r.PathValue("kind"))
	if err != nil {
		s.writeErr(w, r, err)
		return
	}
	disposition := "attachment"
	if f.Inline {
		disposition = "inline"
	}
	h := w.Header()
	h.Set("Content-Type", f.ContentType)
	h.Set("Content-Length", strconv.Itoa(len(f.Data)))
	h.Set("Content-Disposition", contentDisposition(f.Name, disposition))
	h.Set("Cache-Control", "private, no-store")
	h.Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(f.Data)
}
