package jp.engineertools.network.ip;

import java.net.InetAddress;
import java.net.URI;
import java.util.HexFormat;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

@Component
class PtrClient {
    private final Semaphore slots = new Semaphore(4);
    private final JsonMapper mapper = new JsonMapper();

    String reverse(InetAddress address) {
        byte[] body = lookup(reverseName(address), Type.PTR);
        try {
            return body == null ? null : parse(body);
        } catch (RuntimeException invalid) {
            return null;
        }
    }

    enum Type {
        A(1), AAAA(28), CNAME(5), MX(15), NS(2), TXT(16), SOA(6), PTR(12), CAA(257), SRV(33);
        final int code;
        Type(int code) { this.code = code; }
    }

    byte[] lookup(String name, Type type) {
        if (!slots.tryAcquire()) return null;
        var task = new FutureTask<>(() -> {
            try {
                return query(name, type);
            } finally {
                slots.release();
            }
        });
        Thread.startVirtualThread(task);
        try {
            return task.get(3, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (ExecutionException | TimeoutException ignored) {
            // 逆引き失敗時もアドレス自体は表示する。
        }
        return null;
    }

    static String reverseName(InetAddress address) {
        byte[] bytes = address.getAddress();
        if (bytes.length == 4) {
            return (bytes[3] & 255) + "." + (bytes[2] & 255) + "." + (bytes[1] & 255)
                    + "." + (bytes[0] & 255) + ".in-addr.arpa";
        }
        String hex = HexFormat.of().formatHex(bytes);
        var name = new StringBuilder();
        for (int i = hex.length() - 1; i >= 0; i--) name.append(hex.charAt(i)).append('.');
        return name.append("ip6.arpa").toString();
    }

    private byte[] query(String name, Type type) throws Exception {
        var uri = URI.create("https://1.1.1.1/dns-query?type=" + type + "&name=" + name);
        var connection = (HttpsURLConnection) uri.toURL().openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setUseCaches(false);
        connection.setConnectTimeout(1200);
        connection.setReadTimeout(1500);
        connection.setRequestProperty("Accept", "application/dns-json");
        try {
            if (connection.getResponseCode() != 200) return null;
            try (var stream = connection.getInputStream()) {
                byte[] body = stream.readNBytes(16385);
                return body.length > 16384 ? null : body;
            }
        } finally {
            connection.disconnect();
        }
    }

    String parse(byte[] body) {
        if (body.length > 16384) return null;
        for (var answer : mapper.readTree(body).path("Answer")) {
            String host = answer.path("data").asString("");
            if (answer.path("type").asInt(0) == 12 && host.matches("[a-zA-Z0-9_.-]{1,254}"))
                return host.replaceFirst("\\.$", "");
        }
        return null;
    }
}
