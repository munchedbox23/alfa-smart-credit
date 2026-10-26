DROP TABLE IF EXISTS audit_log;
DROP FUNCTION IF EXISTS audit_log_append_only();
DROP TABLE IF EXISTS company_invitations;
DROP TABLE IF EXISTS message_reads;
DROP TABLE IF EXISTS application_messages;
DROP TABLE IF EXISTS notification_settings;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS product_versions;
ALTER TABLE policy_versions DROP COLUMN created_by, DROP COLUMN note;
ALTER TABLE decisions DROP COLUMN override;
ALTER TABLE sessions DROP COLUMN credentials_version;
ALTER TABLE users
    DROP COLUMN disabled_at,
    DROP COLUMN credentials_version,
    DROP COLUMN can_manage_policy,
    DROP COLUMN can_decide;
