package httpapi

import (
	"encoding/json"
	"fmt"
	"net/http"
	"slices"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
)

const heartbeat = 20 * time.Second

func accepts(a service.Actor) func(port.Event) bool {
	return func(e port.Event) bool {
		switch e.Kind {
		case port.EventNotification:
			return slices.Contains(e.UserIDs, a.UserID)
		case port.EventApplication:
			return a.Role == domain.RoleManager || (a.CompanyID != "" && e.CompanyID == a.CompanyID)
		}
		return false
	}
}

// stream отдаёт поток server-sent events: клиент узнаёт, что данные изменились, и сам перечитывает нужное.
// Тела событий не содержат данных заявки — только вид события и идентификатор.
func (s *server) stream(w http.ResponseWriter, r *http.Request, a service.Actor) {
	if s.Events == nil {
		s.writeErr(w, r, &domain.Error{Kind: domain.KindNotFound, Code: "not_found", Message: "Поток событий отключён"})
		return
	}
	events, cancel, ok := s.Events.Subscribe(a.UserID, accepts(a))
	if !ok {
		s.writeErr(w, r, domain.TooManyRequests(time.Second))
		return
	}
	defer cancel()

	ctrl := http.NewResponseController(w)
	h := w.Header()
	h.Set("Content-Type", "text/event-stream")
	h.Set("Cache-Control", "no-cache")
	h.Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	_, _ = fmt.Fprint(w, "retry: 3000\n\n: connected\n\n")
	if err := ctrl.Flush(); err != nil {
		return
	}

	ticker := time.NewTicker(heartbeat)
	defer ticker.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case e := <-events:
			body, _ := json.Marshal(e)
			if _, err := fmt.Fprintf(w, "event: %s\ndata: %s\n\n", e.Kind, body); err != nil {
				return
			}
		case <-ticker.C:
			if _, err := fmt.Fprint(w, ": ping\n\n"); err != nil {
				return
			}
		}
		if err := ctrl.Flush(); err != nil {
			return
		}
	}
}
