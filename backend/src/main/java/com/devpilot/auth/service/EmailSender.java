package com.devpilot.auth.service;

import jakarta.annotation.PreDestroy;
import jakarta.mail.AuthenticationFailedException;
import jakarta.mail.Message;
import jakarta.mail.MessagingException;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Properties;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/** Sends plain-text email over SMTP, which Gmail, Resend and most other providers offer. */
@Service
public class EmailSender {

    private static final Logger log = LoggerFactory.getLogger(EmailSender.class);

    private final String host;
    private final int port;
    private final String username;
    private final String password;
    private final String from;
    private final boolean encrypted;

    /** A full queue drops messages instead of filling the memory. */
    private final ThreadPoolExecutor worker = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(200));

    public EmailSender(@Value("${app.mail.host:}") String host,
                       @Value("${app.mail.port:587}") int port,
                       @Value("${app.mail.username:}") String username,
                       @Value("${app.mail.password:}") String password,
                       @Value("${app.mail.from:}") String from,
                       @Value("${app.mail.encrypted:true}") boolean encrypted) {
        this.host = host;
        this.port = port;
        this.username = username;
        this.password = password;
        this.from = from.isBlank() && username.contains("@") ? username : from;
        this.encrypted = encrypted;
        log.info(isAvailable() ? "Email is on, sending through {}" : "Email is off. Run ./start.sh email to set it up.", host);
    }

    public boolean isAvailable() {
        return !host.isBlank() && !from.isBlank();
    }

    /** Returns at once, so response times never reveal whether an account exists. */
    public void send(String to, String subject, String text) {
        try {
            worker.execute(() -> {
                try {
                    deliver(to, subject, text);
                    log.info("Sent \"{}\"", subject);
                } catch (AuthenticationFailedException e) {
                    log.error("Could not send \"{}\": {} refused the mail password. Run ./start.sh email to enter it again.", subject, host);
                } catch (MessagingException | RuntimeException e) {
                    log.error("Could not send \"{}\" through {}: {}", subject, host, e.getMessage());
                }
            });
        } catch (RejectedExecutionException e) {
            log.error("Could not send \"{}\": too many emails are waiting", subject);
        }
    }

    private void deliver(String to, String subject, String text) throws MessagingException {
        Properties p = new Properties();
        p.put("mail.smtp.host", host);
        p.put("mail.smtp.port", String.valueOf(port));
        p.put("mail.smtp.auth", String.valueOf(!username.isBlank()));
        if (encrypted) {
            // Port 465 is encrypted from the start; the others switch to encryption before signing in
            p.put(port == 465 ? "mail.smtp.ssl.enable" : "mail.smtp.starttls.enable", "true");
            p.put("mail.smtp.starttls.required", String.valueOf(port != 465));
            p.put("mail.smtp.ssl.checkserveridentity", "true");
        }
        for (String limit : new String[]{"connectiontimeout", "timeout", "writetimeout"}) {
            p.put("mail.smtp." + limit, "15000");
        }
        MimeMessage message = new MimeMessage(Session.getInstance(p));
        message.setFrom(new InternetAddress(from, true));
        message.setRecipient(Message.RecipientType.TO, new InternetAddress(to, true));
        message.setSubject(subject, "UTF-8");
        message.setText(text, "UTF-8");
        if (username.isBlank()) {
            Transport.send(message);
        } else {
            Transport.send(message, username, password);
        }
    }

    @PreDestroy
    void stop() throws InterruptedException {
        worker.shutdown();
        worker.awaitTermination(10, TimeUnit.SECONDS);
    }
}
