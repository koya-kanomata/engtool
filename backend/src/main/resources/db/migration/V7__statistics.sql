CREATE TABLE anonymous_users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT now(), last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE page_views (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 anonymous_user_id uuid NOT NULL REFERENCES anonymous_users,
 tool_id bigint REFERENCES tools, page varchar(80) NOT NULL,
 viewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE tool_usage_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 anonymous_user_id uuid NOT NULL REFERENCES anonymous_users,
 tool_id bigint NOT NULL REFERENCES tools, executed_at timestamptz NOT NULL DEFAULT now(),
 duration_ms integer NOT NULL CHECK(duration_ms BETWEEN 0 AND 3600000),
 success boolean NOT NULL, error_code varchar(24)
);
CREATE INDEX views_time ON page_views(viewed_at);
CREATE INDEX events_time ON tool_usage_events(executed_at);
CREATE INDEX seen_time ON anonymous_users(last_seen_at);
CREATE INDEX views_user ON page_views(anonymous_user_id);
CREATE INDEX events_user ON tool_usage_events(anonymous_user_id);
GRANT SELECT,INSERT,DELETE ON anonymous_users,page_views,tool_usage_events TO et_app;
GRANT UPDATE(last_seen_at) ON anonymous_users TO et_app;
