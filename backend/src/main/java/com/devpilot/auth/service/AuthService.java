package com.devpilot.auth.service;

import com.devpilot.auth.dto.AuthDTOs.*;
import com.devpilot.auth.model.Role;
import com.devpilot.auth.model.User;
import com.devpilot.auth.repository.UserRepository;
import com.devpilot.auth.security.CustomUserDetails;
import com.devpilot.auth.security.JwtTokenProvider;
import com.devpilot.auth.security.PasswordAttemptLimiter;
import com.devpilot.project.repository.ProjectRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final PasswordAttemptLimiter attemptLimiter;

    public AuthService(UserRepository userRepository,
                       ProjectRepository projectRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider tokenProvider,
                       PasswordAttemptLimiter attemptLimiter) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
        this.attemptLimiter = attemptLimiter;
    }

    /** "+91 98765-43210" and "+919876543210" are the same number; blank means no number. */
    static String normalizePhone(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.isEmpty()) return null;
        return raw.trim().startsWith("+") ? "+" + digits : digits;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null;
        String phone = normalizePhone(request.getPhoneNumber());

        if ((email == null || email.isBlank()) && (phone == null || phone.isBlank())) {
            throw new IllegalArgumentException("Either email address or mobile number is required to create an account.");
        }

        if (email != null && !email.isBlank() && userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("An account with this email address already exists. Please sign in or use another email.");
        }

        if (phone != null && !phone.isBlank() && userRepository.existsByPhoneNumber(phone)) {
            throw new IllegalArgumentException("An account with this mobile number already exists. Please sign in or use another number.");
        }

        // If email was empty but phone provided, create a synthetic notification email
        if (email == null || email.isBlank()) {
            email = "user_" + phone.replaceAll("[^0-9]", "") + "@devpilot.local";
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(email)
                .phoneNumber(phone)
                .password(passwordEncoder.encode(request.getPassword()))
                .authProvider("LOCAL")
                .subscriptionPlan("FREE")
                .roles(Set.of(Role.ROLE_USER))
                .build();

        userRepository.save(user);

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.getPassword())
        );

        return session(user, authentication);
    }

    public AuthResponse login(LoginRequest request) {
        String identifier = request.getIdentifier() != null ? request.getIdentifier().trim() : "";
        if (identifier.isBlank()) {
            throw new IllegalArgumentException("Email or mobile number is required.");
        }

        // Find user by either email or mobile number
        Optional<User> found = userRepository.findByEmail(identifier.toLowerCase())
                .or(() -> userRepository.findByPhoneNumber(identifier))
                .or(() -> Optional.ofNullable(normalizePhone(identifier)).flatMap(userRepository::findByPhoneNumber));

        // Unknown names are limited too, so the pause does not reveal which accounts exist
        String account = found.map(AuthService::attemptKey)
                .orElseGet(() -> "unknown:" + identifier.toLowerCase().substring(0, Math.min(identifier.length(), 100)));
        attemptLimiter.check(account);

        User user = found.orElseThrow(() -> new IllegalArgumentException("The email, mobile number or password is not correct."));

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), request.getPassword())
        );
        attemptLimiter.succeeded(account);

        return session(user, authentication);
    }

    /**
     * Signs in someone Google has identified, creating the account the first time. Empty if the email address
     * already has an account that is not connected to Google: anyone could have signed up with that address, so
     * its password has to prove first that both belong to the same person.
     */
    @Transactional
    public Optional<AuthResponse> signInWithGoogle(String googleId, String email, String fullName) {
        Optional<User> known = userRepository.findByGoogleId(googleId);
        if (known.isEmpty()) {
            if (userRepository.existsByEmail(email)) return Optional.empty();
            User user = User.builder()
                    .fullName(fullName.length() > 100 ? fullName.substring(0, 100) : fullName)
                    .email(email)
                    .password(passwordEncoder.encode(UUID.randomUUID().toString())) // nobody knows it
                    .authProvider("GOOGLE")
                    .subscriptionPlan("FREE")
                    .roles(Set.of(Role.ROLE_USER))
                    .build();
            user.setGoogleId(googleId);
            known = Optional.of(userRepository.save(user));
        }
        return known.map(this::session);
    }

    @Transactional(noRollbackFor = IllegalArgumentException.class) // a wrong password has to be counted
    public AuthResponse connectGoogle(String email, String googleId, String password) {
        User user = verified(email, password);
        user.setGoogleId(googleId);
        return session(userRepository.save(user));
    }

    private AuthResponse session(User user) {
        CustomUserDetails details = CustomUserDetails.build(user);
        return session(user, new UsernamePasswordAuthenticationToken(details, null, details.getAuthorities()));
    }

    private AuthResponse session(User user, Authentication authentication) {
        return AuthResponse.builder()
                .accessToken(tokenProvider.generateAccessToken(authentication))
                .refreshToken(tokenProvider.generateRefreshToken(user.getEmail()))
                .tokenType("Bearer")
                .userId(user.getId())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .authProvider(user.getAuthProvider())
                .subscriptionPlan(user.getSubscriptionPlan() != null ? user.getSubscriptionPlan() : "FREE")
                .roles(user.getRoles().stream().map(Enum::name).collect(Collectors.toSet()))
                .build();
    }

    @Transactional(noRollbackFor = IllegalArgumentException.class) // a wrong password has to be counted
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = verified(email, request.getCurrentPassword());
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    @Transactional(noRollbackFor = IllegalArgumentException.class) // a wrong password has to be counted
    public void deleteAccount(String email, String password) {
        User user = userRepository.findByEmail(email)
                .filter(u -> "GOOGLE".equals(u.getAuthProvider())) // has no password to ask for
                .orElseGet(() -> verified(email, password));
        projectRepository.deleteAll(projectRepository.findAllByOwnerOrderByUpdatedAtDesc(user));
        userRepository.delete(user);
    }

    private User verified(String email, String password) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Account not found. Please sign in again."));
        attemptLimiter.check(attemptKey(user));
        if (password == null || !passwordEncoder.matches(password, user.getPassword())) {
            throw new IllegalArgumentException("Your current password is not correct.");
        }
        attemptLimiter.succeeded(attemptKey(user));
        return user;
    }

    /** The same for email, mobile number and Settings, so switching between them gives no extra guesses. */
    static String attemptKey(User user) {
        return "user:" + user.getId();
    }
}
