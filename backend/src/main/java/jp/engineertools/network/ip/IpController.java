package jp.engineertools.network.ip;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import jp.engineertools.catalog.CatalogService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
record IpController(CatalogService catalog, IpService service) {
    @GetMapping("/api/v1/network/my-ip")
    public ResponseEntity<?> current(HttpServletRequest request) {
        if (!catalog.published("my-ip")) {
            return ResponseEntity.status(404).body(Map.of("code", "NOT_FOUND", "message", "非公開です。"));
        }
        var info = service.inspect(request.getRemoteAddr(), request.getHeader("X-Real-IP"),
                request.getHeader("User-Agent"));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate()).body(info);
    }
}
