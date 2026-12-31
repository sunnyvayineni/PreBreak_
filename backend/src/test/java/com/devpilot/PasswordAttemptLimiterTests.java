package com.devpilot;

import com.devpilot.auth.security.PasswordAttemptLimiter;
import com.devpilot.auth.security.TooManyAttemptsException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class PasswordAttemptLimiterTests {

    private Instant now = Instant.parse("2026-01-01T00:00:00Z");

    private final Clock clock = new Clock() {
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    };

    private final JdbcTemplate database = new JdbcTemplate(new DriverManagerDataSource(
            "jdbc:h2:mem:" + UUID.randomUUID() + ";MODE=PostgreSQL;DB_CLOSE_DELAY=-1"));

    private PasswordAttemptLimiter limiter;

    @BeforeEach
    void start() {
        database.execute("CREATE TABLE password_attempts (account VARCHAR(64) PRIMARY KEY, attempts INT NOT NULL, expires BIGINT NOT NULL)");
        limiter = new PasswordAttemptLimiter(database, 3, Duration.ofMinutes(15), clock);
    }

    private void fail(String account, int times) {
        for (int i = 0; i < times; i++) limiter.check(account);
    }

    @Test
    void endsAfterThePauseEvenIfSomeoneKeepsTrying() {
        fail("a", 3);
        now = now.plus(Duration.ofMinutes(14));
        TooManyAttemptsException e = assertThrows(TooManyAttemptsException.class, () -> limiter.check("a"));
        assertEquals(60, e.getRetryAfterSeconds());
        now = now.plus(Duration.ofMinutes(1));
        assertDoesNotThrow(() -> fail("a", 3));
        assertThrows(TooManyAttemptsException.class, () -> limiter.check("a"));
    }

    @Test
    void rightPasswordResetsTheCount() {
        fail("a", 2);
        limiter.check("a");
        limiter.succeeded("a");
        assertDoesNotThrow(() -> fail("a", 3));
    }

    @Test
    void aRestartDoesNotClearTheCount() {
        fail("a", 3);
        limiter = new PasswordAttemptLimiter(database, 3, Duration.ofMinutes(15), clock);
        assertThrows(TooManyAttemptsException.class, () -> limiter.check("a"));
    }

    @Test
    void forgetsOldAttempts() {
        fail("a", 2);
        now = now.plus(Duration.ofMinutes(15));
        limiter.check("b");
        assertEquals(1, database.queryForObject("SELECT count(*) FROM password_attempts", Integer.class));
    }

    @Test
    void accountsAreIndependent() {
        fail("a", 3);
        assertDoesNotThrow(() -> limiter.check("b"));
    }
}
