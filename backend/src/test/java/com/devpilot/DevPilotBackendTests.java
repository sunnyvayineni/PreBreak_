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
}
