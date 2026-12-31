package com.devpilot;

import com.devpilot.config.DatabaseUrl;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication
@EntityScan("com.devpilot")
@EnableJpaRepositories("com.devpilot")
public class DevPilotApplication {

    public static void main(String[] args) {
        DatabaseUrl.settings(System.getenv("DATABASE_URL")).forEach(System::setProperty);
        SpringApplication.run(DevPilotApplication.class, args);
    }
}
