package system

import (
	"sync"
	"time"
)

type RateLimiter struct {
	mu     sync.Mutex
	now    func() time.Time
	hits   map[string][]time.Time
	sweeps int
}

func NewRateLimiter() *RateLimiter {
	return &RateLimiter{now: func() time.Time { return time.Now().UTC() }, hits: map[string][]time.Time{}}
}

func NewRateLimiterWithClock(now func() time.Time) *RateLimiter {
	return &RateLimiter{now: now, hits: map[string][]time.Time{}}
}

func (l *RateLimiter) Allow(key string, limit int, window time.Duration) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := l.now()
	cutoff := now.Add(-window)
	kept := l.hits[key][:0]
	for _, t := range l.hits[key] {
		if t.After(cutoff) {
			kept = append(kept, t)
		}
	}
	if len(kept) >= limit {
		l.hits[key] = kept
		return false, kept[0].Add(window).Sub(now)
	}
	l.hits[key] = append(kept, now)
	if l.sweeps++; l.sweeps%512 == 0 {
		l.sweep(now, window)
	}
	return true, 0
}

func (l *RateLimiter) sweep(now time.Time, window time.Duration) {
	for k, ts := range l.hits {
		if len(ts) == 0 || ts[len(ts)-1].Before(now.Add(-window)) {
			delete(l.hits, k)
		}
	}
}
