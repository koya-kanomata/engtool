package jp.engineertools.network.ip;

import java.net.InetAddress;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class IpTest {
    @Test
    void trustedProxyOnly() throws Exception {
        var client = mock(PtrClient.class);
        var service = new IpService(client, true, "172.30.247.2");
        for (String input : new String[]{"localhost", "10.0.0.1", "169.254.169.254",
                "::1", "fd00::1", "192.0.2.1", "100.64.0.1", "127.1", "8.8.8.8,1.1.1.1"}) {
            assertFalse(service.inspect("172.30.247.2", input, "test").global());
        }
        assertEquals("127.0.0.1", service.inspect("127.0.0.1","8.8.8.8","test").address());
        verifyNoInteractions(client);
        when(client.reverse(InetAddress.getByName("8.8.8.8"))).thenReturn("example.org");
        assertEquals("example.org", service.inspect("172.30.247.2","8.8.8.8","test").hostname());
        assertEquals("IPv6", service.inspect("172.30.247.2","2606:4700:4700::1111","test").version());
    }

    @Test
    void ptr() throws Exception {
        assertEquals("4.3.2.1.in-addr.arpa",PtrClient.reverseName(InetAddress.getByName("1.2.3.4")));
        assertEquals("1."+"0.".repeat(31)+"ip6.arpa", PtrClient.reverseName(InetAddress.getByName("::1")));
        var client = new PtrClient();
        assertNull(client.parse(new byte[16385]));
        assertEquals("example.org",client.parse("""
                {"Answer":[{"type":12,"data":"example.org."}]}
                """.getBytes()));
    }
}
