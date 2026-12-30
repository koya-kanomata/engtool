package jp.engineertools;

import org.flywaydb.core.Flyway;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class EngineerToolsApplication {
    public static void main(String[] args) throws Exception {
        if (args.length == 1 && "migrate".equals(args[0])) {
            var file = java.nio.file.Path.of("/run/secrets/migration_password");
            String password = java.nio.file.Files.exists(file)
                    ? java.nio.file.Files.readString(file).stripTrailing() : "";
            Flyway.configure().dataSource("jdbc:postgresql://postgres:5432/engineer_tools",
                    "et_migrator", password).schemas("app").createSchemas(false).load().migrate();
            return;
        }
        SpringApplication.run(EngineerToolsApplication.class, args);
    }
}
