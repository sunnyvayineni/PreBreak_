package com.devpilot;

import com.devpilot.config.DatabaseUrl;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DatabaseUrlTests {

    @Test
    void readsTheAddressOfAHostedDatabase() {
        Map<String, String> settings = DatabaseUrl.settings(
                "postgresql://me:p%40ss+1@db-pooler.example.com/main?sslmode=require&channel_binding=require\n");
        assertEquals("jdbc:postgresql://db-pooler.example.com/main?prepareThreshold=0&sslmode=require",
                settings.get("spring.datasource.url"));
        assertEquals("me", settings.get("spring.datasource.username"));
        assertEquals("p@ss+1", settings.get("spring.datasource.password"));
    }

    @Test
    void leavesOtherAddressesAlone() {
        assertTrue(DatabaseUrl.settings(null).isEmpty());
        assertTrue(DatabaseUrl.settings("jdbc:postgresql://localhost:5432/devpilot_db").isEmpty());
    }
}
