CREATE TABLE IF NOT EXISTS `members` (
	`email` text PRIMARY KEY NOT NULL,
	`workspace` text NOT NULL,
	`role` text NOT NULL,
	`id` text NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `workspaces` (
	`id` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL
);

-- MS6
CREATE TABLE IF NOT EXISTS ll_users (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_courses (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_assignments (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_submissions (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_attempts (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_practice (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_sessions (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_files (workspace TEXT NOT NULL, record_id TEXT NOT NULL, ordinal INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(workspace,record_id));
CREATE TABLE IF NOT EXISTS ll_audit (workspace TEXT NOT NULL,version INTEGER NOT NULL,actor TEXT NOT NULL,action TEXT NOT NULL,at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(workspace,version));
CREATE TABLE IF NOT EXISTS ll_cleanup (workspace TEXT NOT NULL,file_id TEXT NOT NULL,PRIMARY KEY(workspace,file_id));

CREATE TABLE IF NOT EXISTS ll_logins (token TEXT PRIMARY KEY, owner TEXT NOT NULL, role TEXT NOT NULL, mode TEXT NOT NULL, expires INTEGER NOT NULL, member TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS ll_logins_expiry ON ll_logins(expires);
CREATE TABLE IF NOT EXISTS ll_sample_credentials (workspace TEXT NOT NULL, member TEXT NOT NULL, email TEXT NOT NULL, role TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY(workspace,email));
