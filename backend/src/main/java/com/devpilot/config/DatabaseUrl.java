package com.devpilot.config;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.HexFormat;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lets DATABASE_URL have the form that hosting companies show: postgresql://user:password@host/database
 *
 * <p>Without a JWT_SECRET, the key that signs logins is made from the database password. The engine does the
 * same (login_key in main.py), so the two services agree and nobody has to copy a second secret.
 */
public final class DatabaseUrl {

    private static final Pattern ADDRESS = Pattern.compile("(?<!jdbc:)postgres(ql)?://[^\\s\"']+");

    private DatabaseUrl() {}

    /** The address inside a pasted text, which can also be a whole command: psql "postgresql://..." */
    private static String find(String text) {
        Matcher matcher = ADDRESS.matcher(text == null ? "" : text);
        return matcher.find() ? matcher.group() : "";
    }

    /** The key for logins, or null when this address has no password to make it from. */
    public static String loginKey(String text) {
        String url = find(text);
        if (!url.matches("postgres(ql)?://[^:/@]+:[^@]+@.*")) {
            return null;
        }
        String password = decode(URI.create(url).getRawUserInfo().split(":", 2)[1]);
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(password.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal("prebreak-logins".getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Spring settings for such an address. Empty for a jdbc: address, which application.yml reads itself. */
    public static Map<String, String> settings(String text) {
        String url = find(text);
        if (url.isEmpty()) {
            return Map.of();
        }
        URI uri = URI.create(url);
        String[] login = uri.getRawUserInfo().split(":", 2);
        String host = uri.getHost() + (uri.getPort() == -1 ? "" : ":" + uri.getPort());
        String ssl = uri.getQuery() != null && uri.getQuery().contains("sslmode=require") ? "&sslmode=require" : "";
        return Map.of(
                // Pooled databases do not support prepared statements
                "spring.datasource.url", "jdbc:postgresql://" + host + uri.getPath() + "?prepareThreshold=0" + ssl,
                "spring.datasource.username", decode(login[0]),
                "spring.datasource.password", login.length > 1 ? decode(login[1]) : "",
                // A small free database: few connections, and none while nobody uses the app
                "spring.datasource.hikari.maximum-pool-size", "3",
                "spring.datasource.hikari.minimum-idle", "0");
    }

    private static String decode(String text) {
        return URLDecoder.decode(text.replace("+", "%2B"), StandardCharsets.UTF_8);
    }
}
