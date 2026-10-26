package worker

import (
	"context"
	"log/slog"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
)

type Worker struct {
	Svc      *service.Service
	Interval time.Duration
	Log      *slog.Logger
}

func (w *Worker) Run(ctx context.Context) {
	if n, err := w.Svc.Recover(ctx); err != nil {
		w.Log.Error("worker recover failed", "err", err)
	} else if n > 0 {
		w.Log.Info("worker recovered stale jobs", "count", n)
	}
	t := time.NewTicker(w.Interval)
	defer t.Stop()
	for {

		for ctx.Err() == nil {
			did, err := w.Svc.RunOnce(ctx)
			if err != nil {
				w.Log.Error("worker job failed", "err", err)
				break
			}
			if !did {
				break
			}
		}
		for ctx.Err() == nil {
			did, err := w.Svc.RunMail(ctx)
			if err != nil {
				w.Log.Error("mail worker failed", "err", err)
				break
			}
			if !did {
				break
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}
