#!/bin/sh
# Import the eight private original TORI SQL dumps on first MySQL initialization.
# Keep the dumps outside Git; mount them read-only at /opt/tori-sql.
set -eu

: "${MYSQL_ROOT_PASSWORD:?Set MYSQL_ROOT_PASSWORD in .env}"

schemas="
ae_data
ae_effect
ae_game
ae_game2
ae_lucky
ae_option
ae_player
ae_rank
"

missing=0
for schema in $schemas; do
  file="/opt/tori-sql/${schema}.sql"
  if [ ! -s "$file" ]; then
    echo "Missing required SQL dump: $file" >&2
    missing=1
  fi
done

if [ "$missing" -ne 0 ]; then
  echo "TORI database import stopped. Put all eight original dumps in deploy/mysql/dumps/; do not use empty schemas for a game test." >&2
  exit 1
fi

for schema in $schemas; do
  echo "Importing $schema.sql into $schema..."
  mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" "$schema" < "/opt/tori-sql/${schema}.sql"
done

echo "All eight TORI SQL dumps imported successfully."
