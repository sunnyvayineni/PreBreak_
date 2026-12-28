package com.devpilot.auth.service;

import com.devpilot.auth.dto.AuthDTOs.AuthResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;

/** "Continue with Google" (OAuth 2 authorization code flow). Without keys it is switched off. */
@Service
public class GoogleSignInService {

    /** Someone Google has identified. The id stays the same even if they change their email address. */
    public record GoogleUser(String id, String email, String name) {}

    private static final Duration TICKET_VALID_FOR = Duration.ofMinutes(10);

    private final AuthService authService;
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final String signingSecret;
    private final String authorizeUrl;
    private final String tokenUrl;
    private final String profileUrl;
    private final RestTemplate http;

    public GoogleSignInService(AuthService authService,
                               @Value("${app.url}") String appUrl,
                               @Value("${app.jwt.secret}") String signingSecret,
                               @Value("${app.google.client-id:}") String clientId,
                               @Value("${app.google.client-secret:}") String clientSecret,
                               @Value("${app.google.authorize-url:https://accounts.google.com/o/oauth2/v2/auth}") String authorizeUrl,
                               @Value("${app.google.token-url:https://oauth2.googleapis.com/token}") String tokenUrl,
                               @Value("${app.google.profile-url:https://openidconnect.googleapis.com/v1/userinfo}") String profileUrl) {
        this.authService = authService;
        this.redirectUri = appUrl.replaceAll("/+$", "") + "/auth/google";
        this.signingSecret = signingSecret;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.authorizeUrl = authorizeUrl;
        this.tokenUrl = tokenUrl;
        this.profileUrl = profileUrl;
        SimpleClientHttpRequestFactory timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(10_000);
        timeouts.setReadTimeout(20_000);
        this.http = new RestTemplate(timeouts);
    }

    public boolean isAvailable() {
        return !clientId.isBlank() && !clientSecret.isBlank();
    }

    public String authorizeUrl(String state) {
        return UriComponentsBuilder.fromHttpUrl(authorizeUrl)
                .queryParam("client_id", "{id}")
                .queryParam("redirect_uri", "{redirect}")
                .queryParam("response_type", "code")
                .queryParam("scope", "{scope}")
                .queryParam("state", "{state}")
                .queryParam("prompt", "select_account")
                .encode()
                .buildAndExpand(clientId, redirectUri, "openid email profile", state)
                .toUriString();
    }

    /** Asks Google who the one-time code belongs to. */
    public GoogleUser identify(String code) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("code", code);
        form.add("redirect_uri", redirectUri);
        form.add("grant_type", "authorization_code");
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        Map<?, ?> token = http.postForObject(tokenUrl, new HttpEntity<>(form, headers), Map.class);
        if (token == null || !(token.get("access_token") instanceof String accessToken)) {
            throw new IllegalStateException("Google sent no access token");
        }

        HttpHeaders bearer = new HttpHeaders();
        bearer.setBearerAuth(accessToken);
        Map<?, ?> profile = http.exchange(profileUrl, HttpMethod.GET, new HttpEntity<>(bearer), Map.class).getBody();
        if (profile == null || !(profile.get("sub") instanceof String id) || id.isBlank()) {
            throw new IllegalStateException("Google sent no user id");
        }
        if (!(profile.get("email") instanceof String email) || !"true".equals(String.valueOf(profile.get("email_verified")))) {
            throw new IllegalArgumentException("Google has not confirmed the email address of this account yet.");
        }
        return new GoogleUser(id, email.trim().toLowerCase(), profile.get("name") instanceof String name && !name.isBlank() ? name : email);
    }

    /** Proves for ten minutes that Google identified this person, while they enter their BugBefore password. */
    public String createTicket(GoogleUser person) {
        String body = base64(person.email()) + "." + base64(person.id()) + "." + Instant.now().plus(TICKET_VALID_FOR).getEpochSecond();
        return body + "." + sign(body);
    }

    /** Connects Google to an existing account, after its password proves whose it is. */
    public AuthResponse connect(String ticket, String password) {
        IllegalArgumentException invalid = new IllegalArgumentException("This took too long. Please continue with Google again.");
        String[] parts = ticket.split("\\.", -1);
        if (parts.length != 4) throw invalid;
        boolean genuine = MessageDigest.isEqual(sign(parts[0] + "." + parts[1] + "." + parts[2]).getBytes(StandardCharsets.UTF_8),
                parts[3].getBytes(StandardCharsets.UTF_8));
        if (!genuine || Instant.now().getEpochSecond() > Long.parseLong(parts[2])) throw invalid;
        return authService.connectGoogle(unbase64(parts[0]), unbase64(parts[1]), password);
    }

    private String sign(String body) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(("google-connect|" + body).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String base64(String text) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String unbase64(String text) {
        return new String(Base64.getUrlDecoder().decode(text), StandardCharsets.UTF_8);
    }
}
