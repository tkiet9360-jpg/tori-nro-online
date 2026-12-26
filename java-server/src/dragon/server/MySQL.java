package dragon.server;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Environment-based MySQL connections for the eight original TORI schemas.
 *
 * Required environment variables:
 *   DB_HOST, DB_USER, DB_PASSWORD
 * Optional:
 *   DB_PORT (defaults to 3306)
 *
 * Credentials must be configured by the hosting platform and must never be
 * committed to the repository.
 */
public class MySQL {

    private final Connection conn;
    private static final Object LOCK = new Object();

    private static final String DB_HOST = requiredEnv("DB_HOST");
    private static final String DB_USER = requiredEnv("DB_USER");
    private static final String DB_PASSWORD = requiredEnv("DB_PASSWORD");
    private static final String DB_PORT = optionalEnv("DB_PORT", "3306");

    public MySQL(String host, String database, String user, String pass) throws SQLException {
        synchronized (LOCK) {
            String url = String.format(
                "jdbc:mysql://%s:%s/%s?useUnicode=true&characterEncoding=UTF-8",
                host, DB_PORT, database
            );
            this.conn = DriverManager.getConnection(url, user, pass);
        }
    }

    private static String requiredEnv(String name) {
        String value = System.getenv(name);
        if (value == null || value.trim().isEmpty()) {
            throw new IllegalStateException("Missing required environment variable: " + name);
        }
        return value.trim();
    }

    private static String optionalEnv(String name, String fallback) {
        String value = System.getenv(name);
        return value == null || value.trim().isEmpty() ? fallback : value.trim();
    }

    private static MySQL connect(String schema) throws SQLException {
        return new MySQL(DB_HOST, schema, DB_USER, DB_PASSWORD);
    }

    public static MySQL createData1() throws SQLException { return connect("ae_data"); }
    public static MySQL createData2() throws SQLException { return connect("ae_game"); }
    public static MySQL createData3() throws SQLException { return connect("ae_player"); }
    public static MySQL createData4() throws SQLException { return connect("ae_rank"); }
    public static MySQL createData5() throws SQLException { return connect("ae_lucky"); }
    public static MySQL createData6() throws SQLException { return connect("ae_option"); }
    public static MySQL createData7() throws SQLException { return connect("ae_effect"); }
    public static MySQL createData8() throws SQLException { return connect("ae_game2"); }

    public void close() {
        try {
            this.conn.close();
        } catch (SQLException e) {
            e.printStackTrace();
        }
    }

    public Connection getConnection() {
        return conn;
    }
}
