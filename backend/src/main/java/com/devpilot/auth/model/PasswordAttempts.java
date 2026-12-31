package com.devpilot.auth.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Creates the table that PasswordAttemptLimiter works with. */
@Entity
@Table(name = "password_attempts")
public class PasswordAttempts {

    /** A hash, so the table does not list the addresses that someone tried. */
    @Id
    @Column(length = 64)
    private String account;

    @Column(nullable = false)
    private int attempts;

    /** Milliseconds since 1970 */
    @Column(nullable = false)
    private long expires;
}
