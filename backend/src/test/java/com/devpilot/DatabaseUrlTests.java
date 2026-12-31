package com.devpilot;

import com.devpilot.config.DatabaseUrl;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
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
    void makesTheSameLoginKeyAsTheEngine() {
        // test_engine.py expects this value too
        String key = "b63c9ab463b8d4e5a07f8b30d46ad46089882343fdbbbd431df3be8fc19f67d9";
        assertEquals(key, DatabaseUrl.loginKey("postgresql://me:p%40ss+1@db-pooler.example.com/main?sslmode=require"));
        assertEquals(key, DatabaseUrl.loginKey("postgres://me:p%40ss+1@db.example.com/main"));
        assertNull(DatabaseUrl.loginKey("jdbc:postgresql://localhost:5432/devpilot_db"));
        assertNull(DatabaseUrl.loginKey(null));
    }

    @Test
    void findsTheAddressInACopiedCommand() {
        String address = "postgresql://me:p%40ss+1@db-pooler.example.com/main?sslmode=require";
        for (String pasted : new String[] {"psql \"" + address + "\"", "psql '" + address + "'\n", "DATABASE_URL=" + address}) {
            assertEquals(DatabaseUrl.settings(address), DatabaseUrl.settings(pasted));
            assertEquals(DatabaseUrl.loginKey(address), DatabaseUrl.loginKey(pasted));
        }
        assertNull(DatabaseUrl.loginKey("jdbc:postgresql://me:secret@db.example.com/main"));
    }

    @Test
    void leavesOtherAddressesAlone() {
        assertTrue(DatabaseUrl.settings(null).isEmpty());
        assertTrue(DatabaseUrl.settings("jdbc:postgresql://localhost:5432/devpilot_db").isEmpty());
    }
}
