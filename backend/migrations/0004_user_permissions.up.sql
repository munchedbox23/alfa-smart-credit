ALTER TABLE users
    ADD COLUMN can_prepare boolean NOT NULL DEFAULT true,
    ADD COLUMN can_submit boolean NOT NULL DEFAULT true,
    ADD COLUMN can_accept boolean NOT NULL DEFAULT true;
