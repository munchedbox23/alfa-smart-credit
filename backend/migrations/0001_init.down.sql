DROP TABLE IF EXISTS operation_keys, disbursements, events, decisions, information_requests,
    ml_assessments, checks, jobs, stage_runs CASCADE;
ALTER TABLE IF EXISTS applications DROP CONSTRAINT IF EXISTS applications_snapshot_fk;
DROP TABLE IF EXISTS input_snapshots, applications, policy_versions, client_offers, products, sessions, users, companies CASCADE;
