#!/bin/sh
# Create the TORI schemas and application account using the same credentials
# supplied to the Java game container through DB_USER and DB_PASSWORD.
# Restrict interpolated SQL identifiers/passwords to safe characters.
: "${DB_USER:=tori_app}"
: "${DB_PASSWORD:?Set DB_PASSWORD in .env}"
: "${MYSQL_ROOT_PASSWORD:?Set MYSQL_ROOT_PASSWORD in .env}"

case "$DB_USER" in
  ''|*[!A-Za-z0-9_]*)
    echo "DB_USER may contain only letters, numbers, and underscores." >&2
    exit 1
    ;;
esac
case "$DB_PASSWORD" in
  ''|*[!A-Za-z0-9]*)
    echo "DB_PASSWORD must contain only letters and numbers for safe SQL initialization." >&2
    exit 1
    ;;
esac

mysql --protocol=socket -uroot -p"${MYSQL_ROOT_PASSWORD}" <<SQL
CREATE DATABASE IF NOT EXISTS ae_data CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ae_game CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ae_player CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ae_rank CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ae_lucky CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ae_option CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ae_effect CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS ae_game2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS '${DB_USER}'@'%' IDENTIFIED BY '${DB_PASSWORD}';
ALTER USER '${DB_USER}'@'%' IDENTIFIED BY '${DB_PASSWORD}';
GRANT ALL PRIVILEGES ON ae_data.* TO '${DB_USER}'@'%';
GRANT ALL PRIVILEGES ON ae_game.* TO '${DB_USER}'@'%';
GRANT ALL PRIVILEGES ON ae_player.* TO '${DB_USER}'@'%';
GRANT ALL PRIVILEGES ON ae_rank.* TO '${DB_USER}'@'%';
GRANT ALL PRIVILEGES ON ae_lucky.* TO '${DB_USER}'@'%';
GRANT ALL PRIVILEGES ON ae_option.* TO '${DB_USER}'@'%';
GRANT ALL PRIVILEGES ON ae_effect.* TO '${DB_USER}'@'%';
GRANT ALL PRIVILEGES ON ae_game2.* TO '${DB_USER}'@'%';
FLUSH PRIVILEGES;
SQL
