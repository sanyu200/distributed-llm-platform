-- db/003_auth_and_logs.sql
-- Run ONCE in pgAdmin: right-click the "agricol" database > Query Tool > paste all > F5.
-- Safe to run again: every statement uses IF NOT EXISTS, so nothing is lost or duplicated.
-- Needs PostgreSQL 13+ (gen_random_uuid). On an older version, first run:
--   CREATE EXTENSION IF NOT EXISTS pgcrypto;

BEGIN;

-- =========================================================== users (new)
CREATE TABLE IF NOT EXISTS users (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    username       TEXT        NOT NULL,
    email          TEXT        NOT NULL UNIQUE,
    password_hash  TEXT        NOT NULL,
    role           TEXT        NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_active      BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at  TIMESTAMPTZ,
    -- emails are stored in lowercase, so "A@x.com" and "a@x.com" are the same account
    CONSTRAINT users_email_lowercase CHECK (email = lower(email))
);

-- usernames are unique too, ignoring case
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username));

-- =========================================================== request_logs
-- One row per call to POST /generate (written by the middleware in main.py).
CREATE TABLE IF NOT EXISTS request_logs (
    id              BIGINT           GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id      UUID             NOT NULL UNIQUE,
    user_id         UUID             REFERENCES users(id) ON DELETE SET NULL,
    session_id      TEXT,
    endpoint        TEXT             NOT NULL,
    status_code     INTEGER          NOT NULL,
    latency_ms      DOUBLE PRECISION NOT NULL,
    error_type      TEXT,
    max_tokens      INTEGER,
    temperature     DOUBLE PRECISION,
    model           TEXT,
    llm_latency_ms  DOUBLE PRECISION,
    prompt_chars    INTEGER,
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT now()
);

-- If request_logs already existed from an older version, make sure every column is there.
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS user_id        UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS session_id     TEXT;
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS error_type     TEXT;
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS max_tokens     INTEGER;
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS temperature    DOUBLE PRECISION;
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS model          TEXT;
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS llm_latency_ms DOUBLE PRECISION;
ALTER TABLE request_logs ADD COLUMN IF NOT EXISTS prompt_chars   INTEGER;

-- =========================================================== questions
-- One row per question the user asked (written in the background after the answer is sent).
CREATE TABLE IF NOT EXISTS questions (
    id            BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    request_id    UUID        NOT NULL UNIQUE,
    user_id       UUID        REFERENCES users(id) ON DELETE SET NULL,
    session_id    TEXT,
    question      TEXT        NOT NULL,
    topic         TEXT        NOT NULL DEFAULT 'other',
    question_len  INTEGER,
    answer_len    INTEGER,
    used_rag      BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE questions ADD COLUMN IF NOT EXISTS user_id    UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS session_id TEXT;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS topic      TEXT;
ALTER TABLE questions ADD COLUMN IF NOT EXISTS used_rag   BOOLEAN DEFAULT FALSE;

-- The code does INSERT ... ON CONFLICT (request_id), which needs a unique index on it.
CREATE UNIQUE INDEX IF NOT EXISTS questions_request_id_uidx ON questions (request_id);

-- =========================================================== indexes for the dashboard
CREATE INDEX IF NOT EXISTS request_logs_created_at_idx ON request_logs (created_at);
CREATE INDEX IF NOT EXISTS request_logs_user_id_idx    ON request_logs (user_id);
CREATE INDEX IF NOT EXISTS questions_user_id_idx       ON questions (user_id);
CREATE INDEX IF NOT EXISTS questions_topic_idx         ON questions (topic);

COMMIT;

-- Check that everything exists (run separately if you want):
--   SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1;