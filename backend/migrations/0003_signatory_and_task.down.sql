ALTER TABLE disbursements
    DROP COLUMN signed_by,
    DROP COLUMN handed_off_at,
    DROP COLUMN handed_off_by,
    DROP COLUMN handed_off_to;

ALTER TABLE companies DROP COLUMN task;

ALTER TABLE users DROP COLUMN can_sign;
