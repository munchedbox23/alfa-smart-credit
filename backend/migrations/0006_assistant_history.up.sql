CREATE TABLE assistant_messages (
    id         text PRIMARY KEY,
    user_id    text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    session_id text        NOT NULL DEFAULT '',
    role       text        NOT NULL CHECK (role IN ('user', 'assistant')),
    body       text        NOT NULL,
    source     text        NOT NULL DEFAULT '',
    fallback   boolean     NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assistant_messages_user_idx ON assistant_messages (user_id, created_at, id);
