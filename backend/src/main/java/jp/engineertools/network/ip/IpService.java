package jp.engineertools.network.ip;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
record IpService(PtrClient client, @Value("${ptr.enabled:false}") boolean enabled,
                 @Value("${proxy.trusted:172.30.247.2}") String trustedProxy) {
    record Info(String address, String version, boolean global, String hostname, String userAgent) {}

    Info inspect(String peer, String forwarded, String agent) {
        // Docker の application ネットワークで固定された Nginx のみを信頼する。
        boolean trusted = trustedProxy.equals(peer);
        InetAddress address = trusted ? literal(forwarded) : null;
        boolean verified = address != null;
        if (!verified) address = literal(peer);
        if (address == null) throw new IllegalArgumentException("Invalid socket address");
        boolean global = verified && isPublic(address);
        String host = global && enabled ? client.reverse(address) : null;
        return new Info(address.getHostAddress(), address instanceof Inet4Address ? "IPv4" : "IPv6",
                global, host, agent);
    }

    static InetAddress literal(String value) {
        if (value == null || value.length() > 45 ||
                !(value.matches("(?:[0-9]{1,3}\\.){3}[0-9]{1,3}") ||
                  (value.contains(":") && value.matches("[0-9a-fA-F:.]+")))) return null;
        try {
            return InetAddress.getByName(value);
        } catch (UnknownHostException invalid) {
            return null;
        }
    }

    static boolean isPublic(InetAddress ip) {
        if (ip.isAnyLocalAddress() || ip.isLoopbackAddress() || ip.isSiteLocalAddress()
                || ip.isLinkLocalAddress() || ip.isMulticastAddress()) return false;
        if (ip instanceof Inet4Address) {
            return !ip.getHostAddress().matches(
                    "^(0|100\\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])|192\\.(0\\.(0|2)|88\\.99)"
                    + "|198\\.(1[89]|51\\.100)|203\\.0\\.113|24[0-9]|25[0-5])\\..*");
        }
        byte[] bytes = ip.getAddress();
        return (bytes[0] & 0xe0) == 0x20 && !ip.getHostAddress().startsWith("2001:db8:")
                && !ip.getHostAddress().startsWith("3fff:");
    }
}
