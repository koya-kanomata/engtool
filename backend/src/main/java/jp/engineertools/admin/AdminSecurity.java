package jp.engineertools.admin;

import java.io.IOException;
import java.util.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.context.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
class AdminSecurity {
    static final String ROOT="/api/v1/admin";

    @Bean BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(12); }

    @Bean UserDetailsService users(JdbcTemplate db) {
        return name -> db.query("select username,password_hash,is_enabled from admin_users where username=?",
            (rs,i)->User.withUsername(rs.getString(1)).password(rs.getString(2))
                .disabled(!rs.getBoolean(3)).roles("ADMIN").build(),name).stream().findFirst()
                .orElseThrow(()->new UsernameNotFoundException("Login failed"));
    }

    // Bound the attempts across all accounts, including nonexistent names.
    static class LoginLimit extends OncePerRequestFilter {
        private final ArrayDeque<Long> recent=new ArrayDeque<>();
        synchronized boolean accept(long now) {
            while (!recent.isEmpty() && now-recent.peekFirst()>=60000) recent.removeFirst();
            if (recent.size()>=10) return false;
            recent.addLast(now);
            return true;
        }
        protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
                throws IOException,ServletException {
            if ("POST".equals(req.getMethod()) && req.getRequestURI().equals(ROOT+"/login")
                    && !accept(System.currentTimeMillis())) {
                res.setStatus(429);
                return;
            }
            chain.doFilter(req,res);
        }
    }

    @Bean @Order(1)
    SecurityFilterChain admin(HttpSecurity http,JdbcTemplate db) throws Exception {
        return http.securityMatcher(ROOT+"/**")
            .authorizeHttpRequests(a->a.requestMatchers(HttpMethod.GET,ROOT+"/csrf").permitAll()
                .requestMatchers(HttpMethod.POST,ROOT+"/login").permitAll()
                .anyRequest().hasRole("ADMIN"))
            .requestCache(c->c.disable())
            .exceptionHandling(e->e.authenticationEntryPoint((r,s,x)->s.setStatus(401)))
            .addFilterBefore(new LoginLimit(),UsernamePasswordAuthenticationFilter.class)
            .formLogin(f->f.loginPage("/admin").loginProcessingUrl(ROOT+"/login")
                .successHandler((r,s,a)->{
                    db.update("UPDATE admin_users SET last_login_at=now() WHERE username=?",a.getName());
                    s.setStatus(204);
                }).failureHandler((r,s,x)->s.setStatus(401)))
            .logout(l->l.logoutUrl(ROOT+"/logout").logoutSuccessHandler((r,s,a)->s.setStatus(204)))
            .build();
    }
}
