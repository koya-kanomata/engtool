package jp.engineertools.catalog;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;

@RestController
@RequestMapping("/api/v1")
record CatalogController(CatalogService catalog, JdbcTemplate jdbc) {
    @GetMapping("/health")
    public Map<String, String> health() {
        jdbc.queryForObject("select count(*) from app.categories", Long.class);
        return Map.of("status", "UP");
    }

    @GetMapping("/categories")
    public List<CatalogService.Section> categories() { return catalog.sections(); }

    @GetMapping("/tools")
    public List<CatalogService.Item> tools() { return catalog.items(); }

    @GetMapping("/tools/{slug}")
    public ResponseEntity<?> tool(@PathVariable String slug) {
        var found = tools().stream().filter(item -> item.slug().equals(slug)).findFirst();
        if (found.isEmpty()) return ResponseEntity.status(404).body(Map.of(
                "code", "NOT_FOUND", "message", "ツールが見つかりません。"));
        return ResponseEntity.ok(found.get());
    }

    @ExceptionHandler(org.springframework.dao.DataAccessException.class)
    public ResponseEntity<?> unavailable() {
        return ResponseEntity.status(503).body(Map.of(
                "code", "UNAVAILABLE", "message", "データベースに接続できません。"));
    }
}
