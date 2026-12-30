#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 -U postgres -d engineer_tools <<'SQL'
REVOKE ALL ON DATABASE engineer_tools FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE ROLE et_migrator LOGIN;
CREATE ROLE et_app LOGIN;
GRANT CONNECT ON DATABASE engineer_tools TO et_migrator, et_app;
CREATE SCHEMA app AUTHORIZATION et_migrator;
GRANT USAGE ON SCHEMA app TO et_app;
ALTER DATABASE engineer_tools SET timezone = 'UTC';
SQL
if [ "${DEV_ISOLATED:-}" != yes ]; then
  export APP_PASS="$(cat /run/secrets/app_password)"
  export MIG_PASS="$(cat /run/secrets/migration_password)"
  psql -v ON_ERROR_STOP=1 -U postgres -d engineer_tools <<'SQL'
\getenv app_pass APP_PASS
\getenv mig_pass MIG_PASS
ALTER ROLE et_app PASSWORD :'app_pass';
ALTER ROLE et_migrator PASSWORD :'mig_pass';
SQL
fi
