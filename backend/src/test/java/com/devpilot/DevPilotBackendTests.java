package com.devpilot;

import com.devpilot.auth.dto.AuthDTOs.*;
import com.devpilot.auth.model.User;
import com.devpilot.auth.repository.UserRepository;
import com.devpilot.auth.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class DevPilotBackendTests {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Test
    void testUserRegistrationAndLogin() {
        RegisterRequest registerReq = RegisterRequest.builder()
                .fullName("Alex Turing")
                .email("alex@devpilot.io")
                .password("Password123!")
                .build();

        AuthResponse regResp = authService.register(registerReq);
        assertNotNull(regResp.getAccessToken());
        assertNotNull(regResp.getRefreshToken());
        assertEquals("alex@devpilot.io", regResp.getEmail());

        // Test Login
        LoginRequest loginReq = LoginRequest.builder()
                .email("alex@devpilot.io")
                .password("Password123!")
                .build();

        AuthResponse loginResp = authService.login(loginReq);
        assertNotNull(loginResp.getAccessToken());
        assertEquals("alex@devpilot.io", loginResp.getEmail());
    }

    @Test
    void testDuplicateRegistrationFails() {
        RegisterRequest req1 = RegisterRequest.builder()
                .fullName("Sarah Connor")
                .email("sarah@devpilot.io")
                .password("Password123!")
                .build();

        authService.register(req1);

        RegisterRequest req2 = RegisterRequest.builder()
                .fullName("Sarah Duplicate")
                .email("sarah@devpilot.io")
                .password("DifferentPass123!")
                .build();

        assertThrows(IllegalArgumentException.class, () -> authService.register(req2));
    }

    @Test
    void testBlankPhoneNumbersDoNotCollide() {
        for (String email : new String[]{"one@devpilot.io", "two@devpilot.io"}) {
            AuthResponse resp = authService.register(RegisterRequest.builder()
                    .fullName("No Phone").email(email).phoneNumber("").password("Password123!").build());
            assertNull(resp.getPhoneNumber());
        }
    }

    @Test
    void testPhoneLoginIgnoresFormatting() {
        authService.register(RegisterRequest.builder()
                .fullName("Asha").phoneNumber("+91 98765 43210").password("Password123!").build());

        AuthResponse resp = authService.login(LoginRequest.builder()
                .identifier("+919876543210").password("Password123!").build());
        assertNotNull(resp.getAccessToken());
    }

    @Test
    void testUnverifiedOAuthIsRefused() {
        authService.register(RegisterRequest.builder()
                .fullName("Victim").email("victim@devpilot.io").password("Password123!").build());

        assertThrows(IllegalStateException.class, () -> authService.oauthLogin(
                new OAuthLoginRequest("google", "victim@devpilot.io", "Attacker", "x", "")));
    }
}
