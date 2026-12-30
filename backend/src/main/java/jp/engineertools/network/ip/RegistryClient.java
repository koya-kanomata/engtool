package jp.engineertools.network.ip;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.apache.hc.client5.http.SystemDefaultDnsResolver;
import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.apache.hc.client5.http.config.*;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.core5.util.Timeout;
import org.springframework.stereotype.Component;

@Component
class RegistryClient {
    static final Set<String> HOSTS = Set.of("data.iana.org", "rdap.arin.net", "rdap.db.ripe.net",
            "rdap.apnic.net", "rdap.lacnic.net", "rdap.afrinic.net", "rdap.verisign.com",
            "rdap.publicinterestregistry.org", "rdap.org.tw", "rdap.nic.google", "rdap.nic.uk",
            "rdap.nic.ad.jp", "rdap.jprs.jp", "rdap.identitydigital.services", "rdap.nic.io");

    static InetAddress[] addresses(String host) throws UnknownHostException {
        if (!HOSTS.contains(host) && !"whois.jprs.jp".equals(host)) throw new UnknownHostException();
        var ips = InetAddress.getAllByName(host);
        for (var ip : ips) if (!IpService.isPublic(ip)) throw new UnknownHostException();
        return ips;
    }

    static String read(InputStream in) throws IOException {
        byte[] bytes = in.readNBytes(524289);
        if (bytes.length > 524288 || bytes.length == 0) throw new IOException();
        return new String(bytes, StandardCharsets.UTF_8);
    }

    String get(URI uri) throws IOException {
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null || !HOSTS.contains(uri.getHost())
                || uri.getRawUserInfo() != null || uri.getPort() != -1) throw new IOException();
        var manager = PoolingHttpClientConnectionManagerBuilder.create()
                .setDnsResolver(new SystemDefaultDnsResolver() {
                    @Override public InetAddress[] resolve(String host) throws UnknownHostException {
                        return addresses(host);
                    }
                }).setDefaultConnectionConfig(ConnectionConfig.custom()
                        .setConnectTimeout(Timeout.ofSeconds(2)).setSocketTimeout(Timeout.ofSeconds(3)).build()).build();
        try (var http = HttpClients.custom().setConnectionManager(manager).disableRedirectHandling()
                .disableAutomaticRetries().disableCookieManagement().disableContentCompression().build()) {
            var request = new HttpGet(uri);
            request.setHeader("Accept", "application/rdap+json, application/json");
            return http.execute(request, response -> {
                if (response.getCode() == 404) throw new FileNotFoundException();
                if (response.getCode() != 200 || response.getEntity() == null) throw new IOException();
                return read(response.getEntity().getContent());
            });
        }
    }

    String jp(String domain) throws IOException {
        try (var socket = new Socket()) {
            socket.connect(new InetSocketAddress(addresses("whois.jprs.jp")[0], 43), 2000);
            socket.setSoTimeout(3000);
            socket.getOutputStream().write((domain + "/e\r\n").getBytes(StandardCharsets.US_ASCII));
            return read(socket.getInputStream());
        }
    }
}
