-- Run once in pgAdmin (Query Tool on the agricol database).
-- Extra columns so the dashboard can keep its "latency by max tokens" and model charts.
ALTER TABLE request_logs
    ADD COLUMN IF NOT EXISTS max_tokens      INT,
    ADD COLUMN IF NOT EXISTS temperature     DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS model           TEXT,
    ADD COLUMN IF NOT EXISTS llm_latency_ms  DOUBLE PRECISION,   -- time spent waiting for the LLM only
    ADD COLUMN IF NOT EXISTS prompt_chars    INT;

-- error_type now stores the same codes the frontend already knows:
-- TIMEOUT, LLM_UNAVAILABLE, OVERLOADED, INVALID_PROMPT, INVALID_REQUEST, INTERNAL_ERROR
