CREATE TABLE IF NOT EXISTS tool_usage (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tool_id text NOT NULL,
    ip_address inet,
    country text,
    region text,
    used_at timestamptz NOT NULL DEFAULT now()
);
