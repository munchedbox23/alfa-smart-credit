package config

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

type Config struct {
	HTTPAddr         string
	DatabaseURL      string
	LogLevel         string
	AssessmentMode   string
	MLBaseURL        string
	MLTimeout        time.Duration
	AssistantBaseURL string
	AssistantTimeout time.Duration
	PollInterval     time.Duration
	MaxAttempts      int
	AutoMigrate      bool
	SeedDemo         bool
	AllowedOrigin    string
	SessionTTL       time.Duration
	RememberTTL      time.Duration
	RunWorker        bool
	SMTPHost         string
	SMTPPort         string
	SMTPFrom         string
	SMTPUsername     string
	SMTPPassword     string
	SMTPStartTLS     bool
	PublicURL        string
}

func Load() (Config, error) {
	c := Config{
		HTTPAddr:         env("HTTP_ADDR", ":8080"),
		DatabaseURL:      os.Getenv("DATABASE_URL"),
		LogLevel:         env("LOG_LEVEL", "info"),
		AssessmentMode:   env("ASSESSMENT_MODE", "RULES_ONLY"),
		MLBaseURL:        os.Getenv("ML_BASE_URL"),
		AssistantBaseURL: os.Getenv("ASSISTANT_BASE_URL"),
		AllowedOrigin:    env("ALLOWED_ORIGIN", "http://localhost:5173"),
		AutoMigrate:      env("AUTO_MIGRATE", "true") == "true",
		SeedDemo:         env("SEED_DEMO", "true") == "true",
		RunWorker:        env("RUN_WORKER", "true") == "true",
		SMTPHost:         os.Getenv("SMTP_HOST"),
		SMTPPort:         env("SMTP_PORT", "587"),
		SMTPFrom:         env("SMTP_FROM", "kabinet@alfa-demo.local"),
		SMTPUsername:     os.Getenv("SMTP_USERNAME"),
		SMTPPassword:     os.Getenv("SMTP_PASSWORD"),
		SMTPStartTLS:     env("SMTP_STARTTLS", "false") == "true",
		PublicURL:        os.Getenv("PUBLIC_URL"),
	}
	var err error
	if c.MLTimeout, err = seconds("ML_TIMEOUT_SECONDS", 15); err != nil {
		return c, err
	}
	if c.AssistantTimeout, err = seconds("ASSISTANT_TIMEOUT_SECONDS", 30); err != nil {
		return c, err
	}
	if c.PollInterval, err = seconds("POLL_INTERVAL_SECONDS", 3); err != nil {
		return c, err
	}
	ttl, err := seconds("SESSION_TTL_HOURS", 12)
	if err != nil {
		return c, err
	}
	c.SessionTTL = ttl * 3600
	rememberDays, err := seconds("SESSION_REMEMBER_DAYS", 30)
	if err != nil {
		return c, err
	}
	c.RememberTTL = rememberDays * 24 * 3600
	n, err := strconv.Atoi(env("MAX_ATTEMPTS", "2"))
	if err != nil || n < 1 {
		return c, fmt.Errorf("MAX_ATTEMPTS: положительное целое")
	}
	c.MaxAttempts = n
	switch c.AssessmentMode {
	case "RULES_ONLY":
	case "MODEL":
		if c.MLBaseURL == "" {
			return c, fmt.Errorf("ML_BASE_URL обязателен при ASSESSMENT_MODE=MODEL")
		}
	default:
		return c, fmt.Errorf("ASSESSMENT_MODE: RULES_ONLY или MODEL")
	}
	return c, nil
}

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func seconds(key string, def int) (time.Duration, error) {
	n, err := strconv.Atoi(env(key, strconv.Itoa(def)))
	if err != nil || n < 1 {
		return 0, fmt.Errorf("%s: положительное целое", key)
	}
	return time.Duration(n) * time.Second, nil
}
