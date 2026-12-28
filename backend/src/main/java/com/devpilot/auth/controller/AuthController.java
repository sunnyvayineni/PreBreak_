package com.devpilot.auth.controller;

import com.devpilot.auth.dto.AuthDTOs.*;
import com.devpilot.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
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
        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid email/mobile or password credentials."));
        }
    }

    @PostMapping("/oauth/{provider}")
    public ResponseEntity<?> oauthLogin(
            @PathVariable String provider,
            @RequestBody OAuthLoginRequest request) {
        try {
            request.setProvider(provider);
            AuthResponse response = authService.oauthLogin(request);
            return ResponseEntity.ok(response);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(501).body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "OAuth authorization error: " + e.getMessage()));
        }
    }

    @PostMapping("/subscribe")
    public ResponseEntity<?> subscribePlan(@RequestBody SubscriptionRequest request, Authentication authentication) {
        try {
            AuthResponse response = authService.subscribePlan(authentication.getName(), request);
            return ResponseEntity.ok(Map.of(
                    "status", "SUCCESS",
                    "message", "Subscription successfully activated!",
                    "plan", response.getSubscriptionPlan(),
                    "email", response.getEmail(),
                    "user", response
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Subscription processing failed: " + e.getMessage()));
        }
    }
}
