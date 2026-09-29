package com.devpilot.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Set;

public class AuthDTOs {

    public static class RegisterRequest {
        @NotBlank(message = "Full name is required")
        private String fullName;

        private String email;

        private String phoneNumber;

        @NotBlank(message = "Password is required")
        @Size(min = 6, message = "Password must be at least 6 characters")
        private String password;

        private String authProvider = "LOCAL";

        public RegisterRequest() {}

        public RegisterRequest(String fullName, String email, String phoneNumber, String password, String authProvider) {
            this.fullName = fullName;
            this.email = email;
            this.phoneNumber = phoneNumber;
            this.password = password;
            this.authProvider = authProvider != null ? authProvider : "LOCAL";
        }

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPhoneNumber() { return phoneNumber; }
        public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getAuthProvider() { return authProvider; }
        public void setAuthProvider(String authProvider) { this.authProvider = authProvider; }

        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private String fullName;
            private String email;
            private String phoneNumber;
            private String password;
            private String authProvider = "LOCAL";
            public Builder fullName(String f) { this.fullName = f; return this; }
            public Builder email(String e) { this.email = e; return this; }
            public Builder phoneNumber(String p) { this.phoneNumber = p; return this; }
            public Builder password(String p) { this.password = p; return this; }
            public Builder authProvider(String a) { this.authProvider = a; return this; }
            public RegisterRequest build() { return new RegisterRequest(fullName, email, phoneNumber, password, authProvider); }
        }
    }

    public static class LoginRequest {
        @NotBlank(message = "Email or mobile number is required")
        private String identifier; // Can be email OR phone number

        @NotBlank(message = "Password is required")
        private String password;

        public LoginRequest() {}
        public LoginRequest(String identifier, String password) {
            this.identifier = identifier;
            this.password = password;
        }

        public String getIdentifier() { return identifier; }
        public void setIdentifier(String identifier) { this.identifier = identifier; }
        public String getEmail() { return identifier; }
        public void setEmail(String email) { this.identifier = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }

        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private String identifier;
            private String password;
            public Builder identifier(String i) { this.identifier = i; return this; }
            public Builder email(String e) { this.identifier = e; return this; }
            public Builder password(String p) { this.password = p; return this; }
            public LoginRequest build() { return new LoginRequest(identifier, password); }
        }
    }

    public static class OAuthLoginRequest {
        @NotBlank(message = "Provider is required")
        private String provider; // "google", "github"

        @NotBlank(message = "Email is required")
        private String email;

        private String fullName;
        private String providerId;
        private String avatarUrl;

        public OAuthLoginRequest() {}
        public OAuthLoginRequest(String provider, String email, String fullName, String providerId, String avatarUrl) {
            this.provider = provider;
            this.email = email;
            this.fullName = fullName;
            this.providerId = providerId;
            this.avatarUrl = avatarUrl;
        }

        public String getProvider() { return provider; }
        public void setProvider(String provider) { this.provider = provider; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getProviderId() { return providerId; }
        public void setProviderId(String providerId) { this.providerId = providerId; }
        public String getAvatarUrl() { return avatarUrl; }
        public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    }

    public static class SubscriptionRequest {
        private String email;
        private String planName; // "PRO", "ENTERPRISE"
        private Integer months;
        private Double amount;
        private String paymentMethod; // "UPI", "CARD", "NETBANKING"
        private String transactionId;

        public SubscriptionRequest() {}
        public SubscriptionRequest(String email, String planName, Integer months, Double amount, String paymentMethod, String transactionId) {
            this.email = email;
            this.planName = planName;
            this.months = months;
            this.amount = amount;
            this.paymentMethod = paymentMethod;
            this.transactionId = transactionId;
        }

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPlanName() { return planName; }
        public void setPlanName(String planName) { this.planName = planName; }
        public Integer getMonths() { return months; }
        public void setMonths(Integer months) { this.months = months; }
        public Double getAmount() { return amount; }
        public void setAmount(Double amount) { this.amount = amount; }
        public String getPaymentMethod() { return paymentMethod; }
        public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
        public String getTransactionId() { return transactionId; }
        public void setTransactionId(String transactionId) { this.transactionId = transactionId; }
    }

    public static class AuthResponse {
        private String accessToken;
        private String refreshToken;
        private String tokenType;
        private Long userId;
        private String email;
        private String phoneNumber;
        private String fullName;
        private String authProvider;
        private String subscriptionPlan;
        private Set<String> roles;

        public AuthResponse() {}
        public AuthResponse(String accessToken, String refreshToken, String tokenType, Long userId, String email, String phoneNumber, String fullName, String authProvider, String subscriptionPlan, Set<String> roles) {
            this.accessToken = accessToken;
            this.refreshToken = refreshToken;
            this.tokenType = tokenType;
            this.userId = userId;
            this.email = email;
            this.phoneNumber = phoneNumber;
            this.fullName = fullName;
            this.authProvider = authProvider;
            this.subscriptionPlan = subscriptionPlan;
            this.roles = roles;
        }

        public String getAccessToken() { return accessToken; }
        public String getRefreshToken() { return refreshToken; }
        public String getTokenType() { return tokenType; }
        public Long getUserId() { return userId; }
        public String getEmail() { return email; }
        public String getPhoneNumber() { return phoneNumber; }
        public String getFullName() { return fullName; }
        public String getAuthProvider() { return authProvider; }
        public String getSubscriptionPlan() { return subscriptionPlan; }
        public Set<String> getRoles() { return roles; }

        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private String accessToken;
            private String refreshToken;
            private String tokenType;
            private Long userId;
            private String email;
            private String phoneNumber;
            private String fullName;
            private String authProvider = "LOCAL";
            private String subscriptionPlan = "FREE";
            private Set<String> roles;

            public Builder accessToken(String t) { this.accessToken = t; return this; }
            public Builder refreshToken(String r) { this.refreshToken = r; return this; }
            public Builder tokenType(String tt) { this.tokenType = tt; return this; }
            public Builder userId(Long id) { this.userId = id; return this; }
            public Builder email(String e) { this.email = e; return this; }
            public Builder phoneNumber(String p) { this.phoneNumber = p; return this; }
            public Builder fullName(String fn) { this.fullName = fn; return this; }
            public Builder authProvider(String a) { this.authProvider = a; return this; }
            public Builder subscriptionPlan(String sp) { this.subscriptionPlan = sp; return this; }
            public Builder roles(Set<String> rs) { this.roles = rs; return this; }
            public AuthResponse build() { return new AuthResponse(accessToken, refreshToken, tokenType, userId, email, phoneNumber, fullName, authProvider, subscriptionPlan, roles); }
        }
    }
}
