package system

import (
	"sync"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

const (
	subscriberBuffer  = 32
	maxStreamsPerUser = 5
)

type subscriber struct {
	userID string
	accept func(port.Event) bool
	ch     chan port.Event
}

type Hub struct {
	mu   sync.Mutex
	subs map[*subscriber]struct{}
	open map[string]int
}

func NewHub() *Hub {
	return &Hub{subs: map[*subscriber]struct{}{}, open: map[string]int{}}
}

func (h *Hub) Subscribe(userID string, accept func(port.Event) bool) (<-chan port.Event, func(), bool) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.open[userID] >= maxStreamsPerUser {
		return nil, nil, false
	}
	sub := &subscriber{userID: userID, accept: accept, ch: make(chan port.Event, subscriberBuffer)}
	h.subs[sub] = struct{}{}
	h.open[userID]++
	var once sync.Once
	cancel := func() {
		once.Do(func() {
			h.mu.Lock()
			defer h.mu.Unlock()
			delete(h.subs, sub)
			if h.open[userID]--; h.open[userID] <= 0 {
				delete(h.open, userID)
			}
		})
	}

	return sub.ch, cancel, true
}

// Publish не блокируется: если подписчик не успевает, событие пропускается —
// клиент всё равно периодически перечитывает данные.
func (h *Hub) Publish(e port.Event) {
	h.mu.Lock()
	defer h.mu.Unlock()
	for sub := range h.subs {
		if !sub.accept(e) {
			continue
		}
		select {
		case sub.ch <- e:
		default:
		}
	}
}
