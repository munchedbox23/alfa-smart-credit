package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/api"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/inbound/httpapi"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/inbound/worker"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/assistant"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/external"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/mail"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/memory"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/mlclient"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/postgres"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/adapter/outbound/system"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/config"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
	"github.com/munchedbox23/alfa-smart-credit/backend/migrations"
)

func main() {
	if err := run(); err != nil {
		slog.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	var lvl slog.Level
	if lvl.UnmarshalText([]byte(cfg.LogLevel)) != nil {
		lvl = slog.LevelInfo
	}
	log := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: lvl}))
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	hasher := system.Bcrypt{}

	var store port.Store
	if cfg.DatabaseURL != "" {
		pool, err := postgres.Connect(ctx, cfg.DatabaseURL)
		if err != nil {
			return err
		}
		defer pool.Close()
		if cfg.AutoMigrate {
			applied, err := postgres.Migrate(ctx, pool, migrations.FS)
			if err != nil {
				return err
			}
			log.Info("migrations applied", "versions", applied)
		}
		store = postgres.New(pool)
		log.Info("storage: postgres")
	} else {
		store = memory.New()
		log.Warn("DATABASE_URL is empty: in-memory storage, data is lost on restart")
	}
	if cfg.SeedDemo {
		if err := seed.Load(ctx, store.Repos(), hasher); err != nil {
			return err
		}
		log.Info("demo data loaded", "policy", seed.PolicyVersion)
	}

	var scorer port.Scorer
	var recommender port.Recommender
	if cfg.MLBaseURL != "" {
		ml := mlclient.New(cfg.MLBaseURL, cfg.MLTimeout)
		recommender = ml
		if cfg.AssessmentMode == "MODEL" {
			scorer = ml
		}
		log.Info("ml service configured", "base_url", cfg.MLBaseURL, "scoring", scorer != nil)
	}
	var assistantClient port.Assistant = assistant.Stub{}
	if cfg.AssistantBaseURL != "" {
		assistantClient, err = assistant.NewHTTP(cfg.AssistantBaseURL, cfg.AssistantTimeout)
		if err != nil {
			return err
		}
		log.Info("assistant: connected to configured HTTP service")
	} else {
		log.Info("assistant: local demo fallback")
	}

	hub := system.NewHub()
	var mailer port.Mailer
	if cfg.SMTPHost != "" {
		mailer = mail.SMTP{Host: cfg.SMTPHost, Port: cfg.SMTPPort, From: cfg.SMTPFrom, Username: cfg.SMTPUsername, Password: cfg.SMTPPassword, StartTLS: cfg.SMTPStartTLS}
		log.Info("mail: SMTP configured", "host", cfg.SMTPHost, "port", cfg.SMTPPort)
	} else {
		log.Info("mail: disabled (SMTP_HOST is empty)")
	}
	deps := service.Deps{
		Store: store, Clock: system.Clock{}, IDs: system.UUID{}, Hasher: hasher, Tokens: system.Tokens{},
		Scorer: scorer, Assistant: assistantClient, Recommender: recommender,
		Limiter: system.NewRateLimiter(), Bus: hub, Mailer: mailer, DemoScenarios: seed.DemoScenarios(), External: external.Mock{Clock: system.Clock{}},
	}
	svcConfig := service.Config{AssessmentMode: cfg.AssessmentMode, MaxAttempts: cfg.MaxAttempts, SessionTTL: cfg.SessionTTL, RememberTTL: cfg.RememberTTL,
		MailEnabled: mailer != nil, PublicURL: cfg.PublicURL}
	svc := service.New(deps, svcConfig)

	if cfg.SeedDemo {
		if _, err := seed.Portfolio(ctx, deps, svcConfig, time.Now(), log); err != nil {
			log.Warn("seed portfolio failed", "err", err)
		}
	}

	if cfg.RunWorker {
		w := &worker.Worker{Svc: svc, Interval: cfg.PollInterval, Log: log}
		go w.Run(ctx)
	}
	srv := &http.Server{
		Addr: cfg.HTTPAddr,
		Handler: httpapi.NewRouter(httpapi.Deps{Svc: svc, Store: store, Log: log, AllowedOrigin: cfg.AllowedOrigin,
			OpenAPI: api.OpenAPI, Clock: system.Clock{}, Events: hub}),
		ReadHeaderTimeout: 5 * time.Second,
	}
	errCh := make(chan error, 1)
	go func() { errCh <- srv.ListenAndServe() }()
	log.Info("listening", "addr", cfg.HTTPAddr, "assessment_mode", cfg.AssessmentMode)

	select {
	case err := <-errCh:
		if !errors.Is(err, http.ErrServerClosed) {
			return err
		}
	case <-ctx.Done():
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return srv.Shutdown(shutdown)
	}
	return nil
}
