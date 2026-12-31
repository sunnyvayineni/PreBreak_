package com.devpilot.config;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/** Lets DATABASE_URL have the form that hosting companies show: postgresql://user:password@host/database */
public final class DatabaseUrl {

    private DatabaseUrl() {}

    /** Spring settings for such an address. Empty for a jdbc: address, which application.yml reads itself. */
    public static Map<String, String> settings(String url) {
        if (url == null || !url.trim().matches("postgres(ql)?://.*")) {
            return Map.of();
        }
        URI uri = URI.create(url.trim());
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
