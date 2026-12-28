package com.devpilot.auth.controller;

import com.devpilot.auth.dto.AuthDTOs.*;
import com.devpilot.auth.security.TooManyAttemptsException;
import com.devpilot.auth.service.AuthService;
import com.devpilot.auth.service.GoogleSignInService;
import com.devpilot.auth.service.PasswordResetService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final GoogleSignInService googleSignInService;

    public AuthController(AuthService authService, PasswordResetService passwordResetService, GoogleSignInService googleSignInService) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.googleSignInService = googleSignInService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        try {
            AuthResponse response = authService.register(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Registration error: " + e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            AuthResponse response = authService.login(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        } catch (TooManyAttemptsException e) {
            throw e; // answered with 429 by ApiExceptionHandler
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "The email, mobile number or password is not correct."));
        }
    }

    /** What the sign-in page can offer on this server. */
    @GetMapping("/options")
    public Map<String, Boolean> options() {
        return Map.of("passwordReset", passwordResetService.isAvailable(), "google", googleSignInService.isAvailable());
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        try {
            passwordResetService.request(request.getEmail());
            return ResponseEntity.ok(Map.of("status", "SENT_IF_REGISTERED"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        try {
            passwordResetService.reset(request.getToken(), request.getNewPassword());
            return ResponseEntity.ok(Map.of("status", "CHANGED"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/password")
    public ResponseEntity<?> changePassword(@Valid @RequestBody ChangePasswordRequest request, Authentication authentication) {
        try {
            authService.changePassword(authentication.getName(), request);
            return ResponseEntity.ok(Map.of("status", "CHANGED"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/delete-account")
    public ResponseEntity<?> deleteAccount(@Valid @RequestBody DeleteAccountRequest request, Authentication authentication) {
        try {
            authService.deleteAccount(authentication.getName(), request.getPassword());
            return ResponseEntity.ok(Map.of("status", "DELETED"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
