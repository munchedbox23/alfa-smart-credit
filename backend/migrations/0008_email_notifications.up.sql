ALTER TABLE users ADD COLUMN email text NOT NULL DEFAULT '';
ALTER TABLE notification_settings ADD COLUMN email_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE mail_outbox (
    id              text PRIMARY KEY,
    user_id         text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    to_email        text        NOT NULL,
    subject         text        NOT NULL,
    body            text        NOT NULL,
    notification_id text,
    attempts        integer     NOT NULL DEFAULT 0,
    next_attempt_at timestamptz NOT NULL DEFAULT now(),
    sent_at         timestamptz,
    failed_at       timestamptz,
    last_error      text        NOT NULL DEFAULT '',
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mail_outbox_due_idx ON mail_outbox (next_attempt_at) WHERE sent_at IS NULL AND failed_at IS NULL;
