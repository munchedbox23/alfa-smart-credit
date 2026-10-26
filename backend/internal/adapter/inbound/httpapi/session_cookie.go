package httpapi

import (
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
)

const (
	SessionCookieName = "alfa_session"
	AuthModeHeader    = "X-Auth-Mode"
	authModeBearer    = "bearer"
)

func isHTTPS(r *http.Request) bool {
	return r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https")
}

func (s *server) startSession(w http.ResponseWriter, r *http.Request, res service.LoginResult, remember bool) service.LoginResult {
	cookie := &http.Cookie{
		Name:     SessionCookieName,
		Value:    res.Token,
		Path:     "/",
		HttpOnly: true,
		Secure:   isHTTPS(r),
		SameSite: http.SameSiteLaxMode,
	}
	if remember {
		cookie.Expires = res.ExpiresAt
		cookie.MaxAge = int(time.Until(res.ExpiresAt).Seconds())
	}
	http.SetCookie(w, cookie)
	if !strings.EqualFold(r.Header.Get(AuthModeHeader), authModeBearer) {
		res.Token = ""
	}
	return res
}

func (s *server) clearSessionCookie(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{
		Name:     SessionCookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   isHTTPS(r),
		SameSite: http.SameSiteLaxMode,
	})
}

func requestToken(r *http.Request) (token string, fromCookie bool) {
	if header := r.Header.Get("Authorization"); strings.HasPrefix(header, "Bearer ") {
		return strings.TrimPrefix(header, "Bearer "), false
	}
	if c, err := r.Cookie(SessionCookieName); err == nil {
		return c.Value, true
	}
	return "", false
}

func isSafeMethod(method string) bool {
	return method == http.MethodGet || method == http.MethodHead || method == http.MethodOptions
}

func (s *server) sameOrigin(r *http.Request) bool {
	source := r.Header.Get("Origin")
	if source == "" {
		source = r.Header.Get("Referer")
	}
	if source == "" {
		return false
	}
	u, err := url.Parse(source)
	if err != nil || u.Host == "" {
		return false
	}
	return u.Host == r.Host || (s.AllowedOrigin != "" && source == s.AllowedOrigin)
}
