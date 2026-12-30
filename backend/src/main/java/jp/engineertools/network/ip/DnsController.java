package jp.engineertools.network.ip;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import jp.engineertools.network.ip.PtrClient.Type;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.json.JsonMapper;

@RestController
class DnsController {
    record Answer(String name, Type type, int ttl, String value) {}
    private final PtrClient client;
    private final JsonMapper mapper = new JsonMapper();

    DnsController(PtrClient client) { this.client = client; }

    static String normalize(String input, Type type) {
        if (input.length() > 254) return null;
        if (type == Type.PTR) {
            var address = IpService.literal(input);
            return address != null && IpService.isPublic(address) ? PtrClient.reverseName(address) : null;
        }
        String name = input.toLowerCase(Locale.ROOT).replaceFirst("[.]$", "");
        if (name.length() > 253 || !name.matches(".*[.][a-z][a-z0-9-]*")
                || name.matches(".*[.](localhost|local|internal|lan|home|arpa|onion)")) return null;
        for (String label : name.split("[.]", -1)) {
            if (!label.matches("[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?")) return null;
        }
        return name;
    }

    @GetMapping("/api/v1/network/dns-lookup")
    ResponseEntity<List<Answer>> search(@RequestHeader("X-DNS-Name") String input,
                                        @RequestHeader("X-DNS-Type") String kind) {
        Type type;
        try {
            type = Type.valueOf(kind);
        } catch (IllegalArgumentException invalid) {
            return ResponseEntity.badRequest().build();
        }
        String name = normalize(input, type);
        if (name == null) return ResponseEntity.badRequest().build();
        byte[] body = client.lookup(name, type);
        if (body == null) return ResponseEntity.status(503).build();
        var results = new ArrayList<Answer>();
        try {
            var root = mapper.readTree(body);
            int status = root.path("Status").asInt(-1);
            if (status != 0 && status != 3) return ResponseEntity.status(502).build();
            for (var row : root.path("Answer")) {
                for (Type record : Type.values()) {
                    if (record.code == row.path("type").asInt(-1)) {
                        results.add(new Answer(row.path("name").asString(name), record,
                                row.path("TTL").asInt(-1), row.path("data").asString("")));
                    }
                }
            }
        } catch (RuntimeException malformed) {
            return ResponseEntity.status(502).build();
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(results);
    }
}
