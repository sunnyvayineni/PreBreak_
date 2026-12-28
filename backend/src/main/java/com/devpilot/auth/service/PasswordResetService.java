package com.devpilot.auth.service;

import com.devpilot.auth.model.User;
import com.devpilot.auth.repository.UserRepository;
import com.devpilot.auth.security.PasswordAttemptLimiter;
import com.devpilot.auth.security.TooManyAttemptsException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

/**
 * Emails a link that sets a new password. The link is signed together with the current password
 * hash, so it needs no storage and stops working as soon as the password changes.
 */
@Service
public class PasswordResetService {

    private static final Duration VALID_FOR = Duration.ofMinutes(30);

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final EmailSender email;
    private final PasswordAttemptLimiter limiter;
    private final String secret;
    private final String appUrl;

    public PasswordResetService(UserRepository users, PasswordEncoder encoder, EmailSender email, PasswordAttemptLimiter limiter,
                                @Value("${app.jwt.secret}") String secret,
                                @Value("${app.url}") String appUrl) {
        this.users = users;
        this.encoder = encoder;
        this.email = email;
        this.limiter = limiter;
        this.secret = secret;
        this.appUrl = appUrl.replaceAll("/+$", "");
    }

    public boolean isAvailable() {
        return email.isAvailable();
    }

    /** Answers the same for unknown addresses and after too many requests, so it reveals nothing about accounts. */
    public void request(String address) {
        if (!isAvailable()) {
            throw new IllegalArgumentException("Password reset by email is not set up on this server.");
        }
        String to = address.trim().toLowerCase();
        try {
            limiter.check("reset:" + to);
        } catch (TooManyAttemptsException e) {
            return;
        }
        // Leaves out the account's name: whoever signed up chose it, and could use it to put their own text in the email
        users.findByEmail(to).ifPresent(user -> email.send(to, "Set a new FixBefore password", """
                Someone asked to set a new password for your FixBefore account.

                Open this link to choose one. It works once, for 30 minutes:

                %s/reset#%s

                If it was not you, ignore this email. Your password stays the same.
                """.formatted(appUrl, createToken(user, Instant.now().plus(VALID_FOR)))));
    }

    @Transactional
    public void reset(String token, String newPassword) {
        User user = verify(token);
        user.setPassword(encoder.encode(newPassword));
        user.setAuthProvider("LOCAL"); // an account made with Google has a password from now on
        users.save(user);
        limiter.succeeded(AuthService.attemptKey(user));
    }

    public String createToken(User user, Instant expires) {
        String body = base64(user.getEmail().getBytes(StandardCharsets.UTF_8)) + "." + expires.getEpochSecond();
        return body + "." + sign(body, user);
    }

    private User verify(String token) {
        IllegalArgumentException invalid = new IllegalArgumentException("This link has expired or was already used. Ask for a new one.");
        String[] parts = token.split("\\.", -1);
        if (parts.length != 3) throw invalid;
        try {
            String address = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            User user = users.findByEmail(address).orElseThrow(() -> invalid);
            boolean genuine = MessageDigest.isEqual(
                    sign(parts[0] + "." + parts[1], user).getBytes(StandardCharsets.UTF_8), parts[2].getBytes(StandardCharsets.UTF_8));
            if (!genuine || Instant.now().getEpochSecond() > Long.parseLong(parts[1])) throw invalid;
            return user;
        } catch (IllegalArgumentException e) { // also malformed base64 or numbers
            throw invalid;
        }
    }

    private String sign(String body, User user) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return base64(mac.doFinal(("password-reset|" + body + "|" + user.getPassword()).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String base64(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
