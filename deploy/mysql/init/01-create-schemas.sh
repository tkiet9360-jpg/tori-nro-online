#!/bin/sh
# Create the TORI schemas and application account using the same credentials
# supplied to the Java game container through DB_USER and DB_PASSWORD.
# Use an alphanumeric DB_PASSWORD in .env to keep SQL quoting unambiguous.
: "${DB_USER:=tori_app}"
: "${DB_PASSWORD:?Set DB_PASSWORD in .env}"
: "${MYSQL_ROOT_PASSWORD:?Set MYSQL_ROOT_PASSWORD in .env}"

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
