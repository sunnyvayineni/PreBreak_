package com.devpilot.auth.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Pauses password checks for an account after several wrong ones in a row.
 *
 * Attempts are counted per account and not per network address, because the address arrives
 * in a header that a visitor can set to anything. Counts are kept in memory: a restart clears
 * them, and running several backends would need a shared store.
 */
@Component
public class PasswordAttemptLimiter {

    private static final int CLEANUP_SIZE = 10_000;

    private record Attempts(int count, Instant expires) {}

    private final Map<String, Attempts> attempts = new ConcurrentHashMap<>();
    private final int maxAttempts;
    private final Duration pause;
    private final Clock clock;

    @Autowired
    public PasswordAttemptLimiter(@Value("${app.auth.max-password-attempts:5}") int maxAttempts,
                                  @Value("${app.auth.password-pause:15m}") Duration pause) {
        this(maxAttempts, pause, Clock.systemUTC());
    }

    public PasswordAttemptLimiter(int maxAttempts, Duration pause, Clock clock) {
        this.maxAttempts = maxAttempts;
        this.pause = pause;
        this.clock = clock;
    }

    /**
     * Call before checking a password. The attempt counts as wrong until {@link #succeeded},
     * so many guesses sent at the same moment cannot slip past the limit.
     */
    public void check(String account) {
        Instant now = clock.instant();
        if (attempts.size() >= CLEANUP_SIZE) {
            attempts.values().removeIf(a -> !a.expires().isAfter(now));
        }
        attempts.compute(account, (key, current) -> {
            if (current == null || !current.expires().isAfter(now)) {
                return new Attempts(1, now.plus(pause));
            }
            if (current.count() >= maxAttempts) {
                // Leaves the entry as it is: trying during the pause does not extend it
                throw new TooManyAttemptsException(Duration.between(now, current.expires()));
            }
            return new Attempts(current.count() + 1, now.plus(pause));
        });
    }

    public void succeeded(String account) {
        attempts.remove(account);
    }
}
