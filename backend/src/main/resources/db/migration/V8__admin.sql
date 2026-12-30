CREATE TABLE admin_users (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 username varchar(64) UNIQUE NOT NULL CHECK (username ~ '^[a-zA-Z0-9_.-]{1,64}$'),
 password_hash varchar(60) NOT NULL CHECK(length(password_hash)=60),
 is_enabled boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 last_login_at timestamptz
);
CREATE TABLE announcements (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 title varchar(120) NOT NULL CHECK (btrim(title)<>''),
 content varchar(5000) NOT NULL CHECK (btrim(content)<>''),
 published_at timestamptz,
 is_published boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (NOT is_published OR published_at IS NOT NULL)
);
CREATE INDEX announcements_public ON announcements(published_at DESC) WHERE is_published;
CREATE TABLE retention_settings (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 days integer CHECK(days BETWEEN 1 AND 3650),
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO retention_settings DEFAULT VALUES;
GRANT SELECT, UPDATE(last_login_at) ON admin_users TO et_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON announcements TO et_app;
GRANT SELECT, UPDATE(days,updated_at) ON retention_settings TO et_app;
GRANT UPDATE(is_published,updated_at) ON tools TO et_app;
GRANT UPDATE(name,display_order,updated_at) ON categories TO et_app;
