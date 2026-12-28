package com.devpilot.auth.controller;

import com.devpilot.auth.dto.AuthDTOs.*;
import com.devpilot.auth.security.TooManyAttemptsException;
import com.devpilot.auth.service.AuthService;
import com.devpilot.auth.service.GoogleSignInService;
import com.devpilot.auth.service.GoogleSignInService.GoogleUser;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth/google")
public class GoogleSignInController {

    private static final Logger log = LoggerFactory.getLogger(GoogleSignInController.class);
    private static final String COOKIE = "prebreak_google";

    private final GoogleSignInService google;
    private final AuthService authService;
    private final boolean https;
    private final SecureRandom random = new SecureRandom();

    public GoogleSignInController(GoogleSignInService google, AuthService authService, @Value("${app.url}") String appUrl) {
        this.google = google;
        this.authService = authService;
        this.https = appUrl.startsWith("https://");
    }

    @GetMapping("/start")
    public ResponseEntity<?> start() {
        if (!google.isAvailable()) return error("Google sign-in is not set up on this server.");
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String state = HexFormat.of().formatHex(bytes);
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(google.authorizeUrl(state)))
                .header(HttpHeaders.SET_COOKIE, cookie(state, Duration.ofMinutes(10)))
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .build();
    }

    /** Google sends the browser to the page /auth/google, which passes the code on to here. */
    @PostMapping("/finish")
    public ResponseEntity<?> finish(@Valid @RequestBody GoogleFinishRequest request,
                                    @CookieValue(name = COOKIE, required = false) String expected) {
        // Only the browser that started may finish. Otherwise a link could sign people in to someone else's account.
        if (expected == null || expected.isBlank() || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), request.getState().getBytes(StandardCharsets.UTF_8))) {
            return error("This took too long or was started in another browser. Please try again.");
        }
        try {
            GoogleUser person = google.identify(request.getCode());
            Optional<AuthResponse> session = authService.signInWithGoogle(person.id(), person.email(), person.name());
            Object body = session.isPresent() ? session.get() : Map.of("ticket", google.createTicket(person), "email", person.email());
            return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO)).body(body);
        } catch (IllegalArgumentException e) {
            return error(e.getMessage());
        } catch (RuntimeException e) {
            log.error("Google sign-in failed: {}", e.getMessage());
            return error("Google sign-in did not work. Please try again.");
        }
    }

    @PostMapping("/connect")
    public ResponseEntity<?> connect(@Valid @RequestBody GoogleConnectRequest request) {
        try {
            return ResponseEntity.ok(google.connect(request.getTicket(), request.getPassword()));
        } catch (TooManyAttemptsException e) {
            throw e;
        } catch (IllegalArgumentException e) {
            return error(e.getMessage());
        }
    }

    private static ResponseEntity<?> error(String message) {
        return ResponseEntity.badRequest().body(Map.of("error", message));
    }

    private String cookie(String value, Duration age) {
        return ResponseCookie.from(COOKIE, value).httpOnly(true).secure(https).sameSite("Lax").path("/").maxAge(age).build().toString();
    }
}
