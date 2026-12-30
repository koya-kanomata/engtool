package jp.engineertools.network.ip;

import java.io.*;
import java.net.*;
import java.math.BigInteger;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@RestController
class WhoisController {
    record Query(String file, String path, String value) {
        static Query parse(String raw) {
            if (raw.length() > 254) return null;
            String s = raw.toLowerCase(Locale.ROOT);
            if (s.matches("(as)?[0-9]{1,10}")) {
                long n = Long.parseLong(s.replaceFirst("^as",""));
                return n > 0 && n < 4294967295L ? new Query("asn","autnum",Long.toString(n)) : null;
            }
            var ip = IpService.literal(s);
            if (ip != null) return IpService.isPublic(ip)
                    ? new Query(ip instanceof Inet4Address ? "ipv4":"ipv6","ip",ip.getHostAddress()) : null;
            String name = DnsController.normalize(s, PtrClient.Type.A);
            return name == null || name.contains("_") ? null : new Query("dns","domain",name);
        }

        int match(String key) {
            if (file.equals("dns")) return value.endsWith("." + key) ? key.length() : -1;
            if (file.equals("asn")) {
                var range = key.split("-");
                long n = Long.parseLong(value);
                return Long.parseLong(range[0]) <= n && n <= Long.parseLong(range[range.length-1]) ? 1 : -1;
            }
            var parts = key.split("/");
            var network = IpService.literal(parts[0]);
            var ip = IpService.literal(value);
            if (network == null || network.getClass() != ip.getClass()) return -1;
            int bits = Integer.parseInt(parts[1]);
            int shift = ip.getAddress().length * 8 - bits;
            return shift >= 0 && bits >= 0 && new BigInteger(1,ip.getAddress()).shiftRight(shift)
                    .equals(new BigInteger(1,network.getAddress()).shiftRight(shift)) ? bits : -1;
        }
    }

    record Result(String source, String raw) {}
    record Cached(long until, JsonNode services) {}
    private final Map<String,Cached> cache = new ConcurrentHashMap<>();
    private final JsonMapper mapper = new JsonMapper();
    private final Semaphore slots = new Semaphore(4);
    private final RegistryClient client;

    WhoisController(RegistryClient client) { this.client = client; }

    JsonNode bootstrap(String file) throws IOException {
        var cached = cache.get(file);
        if (cached != null && cached.until > System.currentTimeMillis()) return cached.services;
        var services = mapper.readTree(client.get(URI.create("https://data.iana.org/rdap/" + file + ".json"))).path("services");
        if (!services.isArray() || services.isEmpty()) throw new IOException();
        cache.put(file,new Cached(System.currentTimeMillis()+3600000, services));
        return services;
    }

    Result lookup(Query query, boolean fallback) throws IOException {
        int best = -1;
        JsonNode urls = null;
        for (var service : bootstrap(query.file)) {
            for (var key : service.path(0)) {
                int score = query.match(key.asString());
                if (score > best) {
                    best = score;
                    urls = service.path(1);
                }
            }
        }
        if (urls == null && fallback && query.value.endsWith(".jp"))
            return new Result("WHOIS · whois.jprs.jp",client.jp(query.value));
        if (urls != null) for (var item : urls) {
            String base = item.asString();
            if (!base.matches("https://[a-z0-9.-]+/[a-zA-Z0-9_/-]*")) continue;
            URI uri = URI.create(base + (base.endsWith("/") ? "" : "/") + query.path + "/" + query.value);
            if (uri.getHost() == null || !RegistryClient.HOSTS.contains(uri.getHost())) continue;
            String raw = client.get(uri);
            if (!mapper.readTree(raw).isObject()) throw new IOException();
            return new Result("RDAP · " + uri.getHost(),raw);
        }
        return null;
    }

    @GetMapping("/api/v1/network/whois")
    ResponseEntity<Result> search(@RequestHeader("X-Registry-Query") String input,
                                  @RequestHeader(value="X-Allow-Whois", defaultValue="false") boolean fallback) {
        var query = Query.parse(input);
        if (query == null) return ResponseEntity.badRequest().build();
        if (!slots.tryAcquire()) return ResponseEntity.status(429).build();
        var task = new FutureTask<>(() -> {
            try { return lookup(query, fallback); }
            finally { slots.release(); }
        });
        var worker = Thread.startVirtualThread(task);
        try {
            var result = task.get(9, TimeUnit.SECONDS);
            if (result == null) return ResponseEntity.status(422).build();
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(result);
        } catch (ExecutionException e) {
            return ResponseEntity.status(e.getCause() instanceof FileNotFoundException ? 404 : 502).build();
        } catch (InterruptedException | TimeoutException e) {
            worker.interrupt();
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            return ResponseEntity.status(504).build();
        }
    }
}
