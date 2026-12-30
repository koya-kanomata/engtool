package jp.engineertools.network;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class HeadersController {
    private static final List<String> VISIBLE = List.of(
            "User-Agent", "Accept-Language", "Accept", "Accept-Encoding", "Sec-Fetch-Mode", "Sec-Fetch-Dest");

    @GetMapping("/api/v1/network/http-headers")
    ResponseEntity<Map<String, String>> headers(HttpServletRequest request) {
        var result = new LinkedHashMap<String, String>();
        for (String name : VISIBLE) {
            var values = Collections.list(request.getHeaders(name));
            if (!values.isEmpty()) result.put(name, String.join(", ", values));
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
    }
}
