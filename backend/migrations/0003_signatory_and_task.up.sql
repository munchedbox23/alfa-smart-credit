ALTER TABLE users ADD COLUMN can_sign boolean NOT NULL DEFAULT false;

ALTER TABLE companies ADD COLUMN task jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE disbursements
    ADD COLUMN handed_off_to text REFERENCES users (id),
    ADD COLUMN handed_off_by text REFERENCES users (id),
    ADD COLUMN handed_off_at timestamptz,
    ADD COLUMN signed_by text REFERENCES users (id);
