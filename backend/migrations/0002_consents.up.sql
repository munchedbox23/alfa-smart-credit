-- Журнал согласий пользователей с версиями юридических документов
CREATE TABLE consents (
    id               text PRIMARY KEY,
    user_id          text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    document_type    text        NOT NULL,
    document_version text        NOT NULL,
    accepted_at      timestamptz NOT NULL,
    ip               text        NOT NULL DEFAULT '',
    user_agent       text        NOT NULL DEFAULT ''
);
CREATE INDEX consents_user_idx ON consents (user_id, document_type, accepted_at);
