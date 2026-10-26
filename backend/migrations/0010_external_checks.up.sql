CREATE TABLE external_checks (
    seq            bigserial PRIMARY KEY,
    id             text        NOT NULL UNIQUE,
    application_id text        NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    snapshot_id    text        NOT NULL REFERENCES input_snapshots (id),
    source         text        NOT NULL CHECK (source IN ('EGRUL', 'FNS_TRANSPARENT', 'BKI')),
    status         text        NOT NULL CHECK (status IN ('OK', 'WARN', 'ALERT', 'UNAVAILABLE')),
    title          text        NOT NULL,
    summary        text        NOT NULL,
    facts          jsonb       NOT NULL DEFAULT '[]',
    simulated      boolean     NOT NULL DEFAULT true,
    checked_at     timestamptz NOT NULL
);
CREATE INDEX external_checks_application_idx ON external_checks (application_id, snapshot_id);
