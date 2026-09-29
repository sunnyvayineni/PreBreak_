package com.devpilot.auth.service;

import com.devpilot.auth.dto.AuthDTOs.*;
import com.devpilot.auth.model.Role;
import com.devpilot.auth.model.User;
import com.devpilot.auth.repository.UserRepository;
import com.devpilot.auth.security.CustomUserDetails;
import com.devpilot.auth.security.JwtTokenProvider;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider tokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null;
        String phone = request.getPhoneNumber() != null ? request.getPhoneNumber().trim() : null;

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
                .authProvider(request.getAuthProvider() != null ? request.getAuthProvider() : "LOCAL")
                .subscriptionPlan("FREE")
                .roles(Set.of(Role.ROLE_USER))
                .build();

        userRepository.save(user);

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(user.getEmail());

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .userId(user.getId())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .authProvider(user.getAuthProvider())
                .subscriptionPlan(user.getSubscriptionPlan())
                .roles(user.getRoles().stream().map(Enum::name).collect(Collectors.toSet()))
                .build();
    }

    public AuthResponse login(LoginRequest request) {
        String identifier = request.getIdentifier() != null ? request.getIdentifier().trim() : "";
        if (identifier.isBlank()) {
            throw new IllegalArgumentException("Email or mobile number is required.");
        }

        // Find user by either email or mobile number
        User user = userRepository.findByEmail(identifier.toLowerCase())
                .or(() -> userRepository.findByPhoneNumber(identifier))
                .orElseThrow(() -> new IllegalArgumentException("No account found matching this email or mobile number."));

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(user.getEmail());

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        Set<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet());

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .userId(user.getId())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .authProvider(user.getAuthProvider())
                .subscriptionPlan(user.getSubscriptionPlan() != null ? user.getSubscriptionPlan() : "FREE")
                .roles(roles)
                .build();
    }

    @Transactional
    public AuthResponse oauthLogin(OAuthLoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String provider = request.getProvider().toUpperCase();

        User user = userRepository.findByEmail(email).orElseGet(() -> {
            String tempPassword = UUID.randomUUID().toString();
            String name = request.getFullName() != null && !request.getFullName().isBlank() 
                    ? request.getFullName() 
                    : (provider + " Developer");

            User newUser = User.builder()
                    .fullName(name)
                    .email(email)
                    .password(passwordEncoder.encode(tempPassword))
                    .authProvider(provider)
                    .subscriptionPlan("FREE")
                    .roles(Set.of(Role.ROLE_USER))
                    .build();

            return userRepository.save(newUser);
        });

        CustomUserDetails userDetails = CustomUserDetails.build(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities()
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(user.getEmail());

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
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

    @Transactional
    public AuthResponse subscribePlan(SubscriptionRequest request) {
        User user = userRepository.findByEmail(request.getEmail().trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("User not found with email: " + request.getEmail()));

        String plan = request.getPlanName() != null ? request.getPlanName().toUpperCase() : "PRO";
        int months = request.getMonths() != null ? request.getMonths() : 1;

        user.setSubscriptionPlan(plan);
        user.setSubscriptionExpiresAt(LocalDateTime.now().plusMonths(months));
        userRepository.save(user);

        CustomUserDetails userDetails = CustomUserDetails.build(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities()
        );
        String accessToken = tokenProvider.generateAccessToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(user.getEmail());

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .userId(user.getId())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .authProvider(user.getAuthProvider())
                .subscriptionPlan(user.getSubscriptionPlan())
                .roles(user.getRoles().stream().map(Enum::name).collect(Collectors.toSet()))
                .build();
    }
}
