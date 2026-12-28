package com.devpilot.auth.security;

import java.time.Duration;

public class TooManyAttemptsException extends RuntimeException {

    private final long retryAfterSeconds;

    public TooManyAttemptsException(Duration wait) {
        super(message(wait));
        this.retryAfterSeconds = Math.max(1, wait.toSeconds());
    }

    private static String message(Duration wait) {
        long minutes = Math.max(1, (wait.toSeconds() + 59) / 60);
        return "Too many wrong passwords. Try again in " + minutes + (minutes == 1 ? " minute." : " minutes.");
    }

    public long getRetryAfterSeconds() { return retryAfterSeconds; }
}
