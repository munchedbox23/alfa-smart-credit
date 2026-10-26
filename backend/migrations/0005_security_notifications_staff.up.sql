ALTER TABLE users
    ADD COLUMN can_decide         boolean     NOT NULL DEFAULT true,
    ADD COLUMN can_manage_policy  boolean     NOT NULL DEFAULT false,
    ADD COLUMN credentials_version integer    NOT NULL DEFAULT 1,
    ADD COLUMN disabled_at        timestamptz;

ALTER TABLE sessions ADD COLUMN credentials_version integer NOT NULL DEFAULT 1;
ALTER TABLE decisions ADD COLUMN override boolean NOT NULL DEFAULT false;
ALTER TABLE policy_versions
    ADD COLUMN note       text NOT NULL DEFAULT '',
    ADD COLUMN created_by text NOT NULL DEFAULT '';

CREATE TABLE product_versions (
    product_id text        NOT NULL REFERENCES products (id),
    version    integer     NOT NULL,
    config     jsonb       NOT NULL,
    note       text        NOT NULL DEFAULT '',
    created_by text        NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (product_id, version)
);

CREATE TABLE notifications (
    id             text PRIMARY KEY,
    user_id        text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind           text        NOT NULL,
    title          text        NOT NULL,
    body           text        NOT NULL DEFAULT '',
    link           text        NOT NULL DEFAULT '',
    application_id text,
    important      boolean     NOT NULL DEFAULT false,
    read_at        timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC, id);
CREATE INDEX notifications_unread_idx ON notifications (user_id) WHERE read_at IS NULL;

CREATE TABLE notification_settings (
    user_id        text PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    important_only boolean NOT NULL DEFAULT false
);

CREATE TABLE application_messages (
    id             text PRIMARY KEY,
    application_id text        NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    author_id      text        NOT NULL REFERENCES users (id),
    author_name    text        NOT NULL,
    author_side    text        NOT NULL CHECK (author_side IN ('CLIENT', 'STAFF')),
    body           text        NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
    created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX application_messages_app_idx ON application_messages (application_id, created_at, id);

CREATE TABLE message_reads (
    application_id text        NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    user_id        text        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    read_at        timestamptz NOT NULL,
    PRIMARY KEY (application_id, user_id)
);

CREATE TABLE company_invitations (
    id           text PRIMARY KEY,
    company_id   text        NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
    invited_by   text        NOT NULL REFERENCES users (id),
    full_name    text        NOT NULL,
    position     text        NOT NULL DEFAULT '',
    phone        text        NOT NULL,
    can_prepare  boolean     NOT NULL DEFAULT false,
    can_submit   boolean     NOT NULL DEFAULT false,
    can_accept   boolean     NOT NULL DEFAULT false,
    can_sign     boolean     NOT NULL DEFAULT false,
    token_hash   text        NOT NULL UNIQUE,
    expires_at   timestamptz NOT NULL,
    accepted_at  timestamptz,
    cancelled_at timestamptz,
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX company_invitations_open_phone_idx
    ON company_invitations (company_id, phone) WHERE accepted_at IS NULL AND cancelled_at IS NULL;

CREATE TABLE audit_log (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    at          timestamptz NOT NULL DEFAULT now(),
    actor_id    text        NOT NULL DEFAULT '',
    actor_name  text        NOT NULL DEFAULT '',
    actor_role  text        NOT NULL DEFAULT '',
    company_id  text        NOT NULL DEFAULT '',
    action      text        NOT NULL,
    target_type text        NOT NULL DEFAULT '',
    target_id   text        NOT NULL DEFAULT '',
    details     jsonb       NOT NULL DEFAULT '{}'::jsonb,
    request_id  text        NOT NULL DEFAULT '',
    ip          text        NOT NULL DEFAULT ''
);
CREATE INDEX audit_log_company_idx ON audit_log (company_id, id DESC);

CREATE FUNCTION audit_log_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'audit_log is append-only';
END;
$$;

CREATE TRIGGER audit_log_no_change BEFORE UPDATE OR DELETE ON audit_log
    FOR EACH ROW EXECUTE FUNCTION audit_log_append_only();
CREATE TRIGGER audit_log_no_truncate BEFORE TRUNCATE ON audit_log
    FOR EACH STATEMENT EXECUTE FUNCTION audit_log_append_only();
