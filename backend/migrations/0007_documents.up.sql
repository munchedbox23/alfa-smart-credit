CREATE TABLE application_documents (
    id             text PRIMARY KEY,
    application_id text        NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    message_id     text REFERENCES application_messages (id) ON DELETE CASCADE,
    uploaded_by    text        NOT NULL REFERENCES users (id),
    uploader_side  text        NOT NULL CHECK (uploader_side IN ('CLIENT', 'STAFF')),
    title          text        NOT NULL,
    file_name      text        NOT NULL,
    content_type   text        NOT NULL CHECK (content_type IN ('application/pdf', 'image/png', 'image/jpeg')),
    size_bytes     integer     NOT NULL CHECK (size_bytes BETWEEN 1 AND 5242880),
    sha256         text        NOT NULL,
    data           bytea       NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX application_documents_app_idx ON application_documents (application_id, created_at, id);
