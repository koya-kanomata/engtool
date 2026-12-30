package jp.engineertools.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class SecurityConfig {
    @Bean
    SecurityFilterChain publicApi(HttpSecurity http) throws Exception {
        var stats = org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher
                .withDefaults().matcher(HttpMethod.POST, "/api/v1/statistics");
        org.springframework.security.web.util.matcher.RequestMatcher local = request -> stats.matches(request)
                && "same-origin".equals(request.getHeader("Sec-Fetch-Site"))
                && "1".equals(request.getHeader("X-ET-Event"));
        return http.csrf(csrf -> csrf.ignoringRequestMatchers(local))
                .authorizeHttpRequests(auth -> auth
                .requestMatchers(local).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/announcements", "/api/v1/health", "/api/v1/categories",
                        "/api/v1/tools", "/api/v1/tools/{slug}", "/api/v1/network/my-ip",
                        "/api/v1/network/dns-lookup", "/api/v1/network/whois",
                        "/api/v1/network/http-headers", "/actuator/health").permitAll()
                .anyRequest().denyAll()).build();
    }
}
