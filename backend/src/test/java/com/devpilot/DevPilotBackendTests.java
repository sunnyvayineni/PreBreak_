package com.devpilot;

import com.devpilot.auth.dto.AuthDTOs.*;
import com.devpilot.auth.model.User;
import com.devpilot.auth.repository.UserRepository;
import com.devpilot.auth.security.TooManyAttemptsException;
import com.devpilot.auth.service.AuthService;
import com.devpilot.auth.service.GoogleSignInService;
import com.devpilot.auth.service.PasswordResetService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.AuthenticationException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class DevPilotBackendTests {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordResetService passwordResetService;

    @Autowired
    private GoogleSignInService googleSignInService;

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
    void testChangePasswordAndDeleteAccount() {
        authService.register(RegisterRequest.builder()
                .fullName("Ravi").email("ravi@devpilot.io").password("Password123!").build());

        ChangePasswordRequest change = new ChangePasswordRequest();
        change.setCurrentPassword("wrong");
        change.setNewPassword("NewPassword456!");
        assertThrows(IllegalArgumentException.class, () -> authService.changePassword("ravi@devpilot.io", change));

        change.setCurrentPassword("Password123!");
        authService.changePassword("ravi@devpilot.io", change);
        assertNotNull(authService.login(LoginRequest.builder()
                .email("ravi@devpilot.io").password("NewPassword456!").build()).getAccessToken());

        authService.deleteAccount("ravi@devpilot.io", "NewPassword456!");
        assertTrue(userRepository.findByEmail("ravi@devpilot.io").isEmpty());
    }

    @Test
    void testSignInPausesAfterFiveWrongPasswords() {
        authService.register(RegisterRequest.builder()
                .fullName("Meera").email("meera@devpilot.io").phoneNumber("+91 90000 11111").password("Password123!").build());

        // Email, mobile number and Settings share one count
        for (String identifier : new String[]{"meera@devpilot.io", "MEERA@devpilot.io", "+919000011111", "+91 90000-11111"}) {
            assertThrows(AuthenticationException.class, () -> authService.login(new LoginRequest(identifier, "wrong")));
        }
        assertThrows(IllegalArgumentException.class, () -> authService.deleteAccount("meera@devpilot.io", "wrong"));

        // Now even the right password has to wait
        TooManyAttemptsException e = assertThrows(TooManyAttemptsException.class,
                () -> authService.login(new LoginRequest("meera@devpilot.io", "Password123!")));
        assertEquals("Too many wrong passwords. Try again in 15 minutes.", e.getMessage());
    }

    @Test
    void testUnknownAccountsPauseLikeRealOnes() {
        for (int i = 0; i < 5; i++) {
            assertThrows(IllegalArgumentException.class, () -> authService.login(new LoginRequest("nobody@devpilot.io", "x")));
        }
        assertThrows(TooManyAttemptsException.class, () -> authService.login(new LoginRequest("nobody@devpilot.io", "x")));
    }

    @Test
    void testResetLinkWorksOnceAndEndsThePause() {
        authService.register(RegisterRequest.builder()
                .fullName("Kiran").email("kiran@devpilot.io").password("Password123!").build());
        User user = userRepository.findByEmail("kiran@devpilot.io").orElseThrow();
        for (int i = 0; i < 5; i++) {
            assertThrows(AuthenticationException.class, () -> authService.login(new LoginRequest("kiran@devpilot.io", "wrong")));
        }

        String token = passwordResetService.createToken(user, Instant.now().plusSeconds(60));
        passwordResetService.reset(token, "NewPassword456!");
        assertNotNull(authService.login(new LoginRequest("kiran@devpilot.io", "NewPassword456!")).getAccessToken());

        assertThrows(IllegalArgumentException.class, () -> passwordResetService.reset(token, "Another789!"));
    }

    @Test
    void testForgedAndExpiredResetLinksAreRefused() {
        for (String email : new String[]{"one@reset.io", "two@reset.io"}) {
            authService.register(RegisterRequest.builder().fullName("R").email(email).password("Password123!").build());
        }
        User one = userRepository.findByEmail("one@reset.io").orElseThrow();
        User two = userRepository.findByEmail("two@reset.io").orElseThrow();
        String valid = passwordResetService.createToken(one, Instant.now().plusSeconds(60));
        String forTwo = passwordResetService.createToken(two, Instant.now().plusSeconds(60));
        String[] parts = valid.split("\\.");

        for (String bad : new String[]{
                passwordResetService.createToken(one, Instant.now().minusSeconds(1)),
                forTwo.split("\\.")[0] + "." + parts[1] + "." + parts[2],       // someone else's account
                parts[0] + "." + (Long.parseLong(parts[1]) + 9999) + "." + parts[2], // a longer life
                parts[0] + "." + parts[1] + ".", "a.b.c", "..", "x"}) {
            assertThrows(IllegalArgumentException.class, () -> passwordResetService.reset(bad, "Another789!"), bad);
        }
        assertNotNull(authService.login(new LoginRequest("one@reset.io", "Password123!")).getAccessToken());
    }

    @Test
    void testGoogleCreatesOneAccountEvenIfTheEmailChanges() {
        AuthResponse first = authService.signInWithGoogle("g-1", "meera@gmail.test", "Meera").orElseThrow();
        AuthResponse again = authService.signInWithGoogle("g-1", "meera.new@gmail.test", "Meera").orElseThrow();
        assertEquals(first.getUserId(), again.getUserId());

        authService.deleteAccount("meera@gmail.test", null); // has no password to ask for
        assertTrue(userRepository.findByGoogleId("g-1").isEmpty());
    }

    @Test
    void testGoogleNeedsThePasswordOfAnExistingAccount() {
        authService.register(RegisterRequest.builder()
                .fullName("Dev").email("dev@gmail.test").password("Password123!").build());
        assertTrue(authService.signInWithGoogle("g-2", "dev@gmail.test", "Dev").isEmpty());

        String ticket = googleSignInService.createTicket(new GoogleSignInService.GoogleUser("g-2", "dev@gmail.test", "Dev"));
        assertThrows(IllegalArgumentException.class, () -> googleSignInService.connect(ticket, "wrong"));
        assertThrows(IllegalArgumentException.class, () -> googleSignInService.connect("x" + ticket, "Password123!"));
        assertThrows(IllegalArgumentException.class, () -> authService.deleteAccount("dev@gmail.test", null));
        assertTrue(authService.signInWithGoogle("g-2", "dev@gmail.test", "Dev").isEmpty());

        googleSignInService.connect(ticket, "Password123!");
        assertTrue(authService.signInWithGoogle("g-2", "dev@gmail.test", "Dev").isPresent());
        assertNotNull(authService.login(new LoginRequest("dev@gmail.test", "Password123!")).getAccessToken());
    }
}
