package jp.engineertools;

import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@EnableScheduling
class Statistics {
    private final JdbcTemplate db;
    private final int days;
    private final int cookieDays;

    Statistics(JdbcTemplate db, @Value("${stats.days:90}") int days,
               @Value("${stats.cookie-days:90}") int cookieDays) {
        if (days < 1 || cookieDays < 1) throw new IllegalArgumentException();
        this.db=db;
        this.days=days;
        this.cookieDays=cookieDays;
    }

    record Event(String page, String tool, Boolean success, Integer duration) {}

    private ResponseEntity<Void> response(String id) {
        var cookie = ResponseCookie.from("__Host-et-anon",id).secure(true).httpOnly(true)
                .sameSite("Strict").path("/").maxAge(Duration.ofDays(id.isEmpty()?0:cookieDays)).build();
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore())
                .header(HttpHeaders.SET_COOKIE,cookie.toString()).build();
    }

    @Transactional
    @PostMapping(value="/api/v1/statistics", consumes="application/json")
    public ResponseEntity<Void> recordEvent(@CookieValue(name="__Host-et-anon",required=false) String cookie,
                                            @RequestBody Event event) {
        if ("forget".equals(event.page)) return response("");
        boolean usage = "run".equals(event.page);
        if (event.page==null || !Set.of("home","about","privacy","category","tool","run").contains(event.page)
                || (usage && (event.success==null || event.duration==null || event.duration<0 || event.duration>3600000)))
            return ResponseEntity.badRequest().build();
        Long tool=null;
        if (usage || "tool".equals(event.page)) {
            if (event.tool==null || !event.tool.matches("[a-z0-9-]{1,80}")) return ResponseEntity.badRequest().build();
            var ids=db.queryForList("SELECT id FROM tools WHERE slug=? AND is_published",Long.class,event.tool);
            if (ids.isEmpty()) return ResponseEntity.badRequest().build();
            tool=ids.getFirst();
        }
        UUID id=null;
        if (cookie!=null && cookie.length()==36) {
            try {
                UUID known=UUID.fromString(cookie);
                if (db.update("UPDATE anonymous_users SET last_seen_at=now() WHERE id=?",known)==1) id=known;
            } catch (IllegalArgumentException ignored) { }
        }
        if (id==null) id=db.queryForObject("INSERT INTO anonymous_users DEFAULT VALUES RETURNING id",UUID.class);
        if (usage) db.update("INSERT INTO tool_usage_events(anonymous_user_id,tool_id,duration_ms,success,error_code) VALUES(?,?,?,?,?)",
                id,tool,event.duration,event.success,event.success?null:"failed");
        else db.update("INSERT INTO page_views(anonymous_user_id,tool_id,page) VALUES(?,?,?)",id,tool,event.page);
        return response(id.toString());
    }

    @Scheduled(cron="0 15 3 * * *", zone="Asia/Tokyo")
    @Transactional
    public void expire() {
        var before=OffsetDateTime.now(ZoneOffset.UTC).minusDays(db.queryForObject("select coalesce(days,?) from retention_settings",Integer.class,days));
        db.update("DELETE FROM page_views WHERE viewed_at < ?",before);
        db.update("DELETE FROM tool_usage_events WHERE executed_at < ?",before);
        db.update("DELETE FROM anonymous_users WHERE last_seen_at < ? AND NOT EXISTS (SELECT 1 FROM page_views WHERE anonymous_user_id=anonymous_users.id) AND NOT EXISTS (SELECT 1 FROM tool_usage_events WHERE anonymous_user_id=anonymous_users.id)",before);
    }
}
