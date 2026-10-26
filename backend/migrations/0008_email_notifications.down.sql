DROP TABLE IF EXISTS mail_outbox;
ALTER TABLE notification_settings DROP COLUMN email_enabled;
ALTER TABLE users DROP COLUMN email;
