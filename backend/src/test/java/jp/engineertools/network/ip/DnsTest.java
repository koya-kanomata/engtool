package jp.engineertools.network.ip;

import jp.engineertools.network.ip.PtrClient.Type;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DnsTest {
    final PtrClient client = mock(PtrClient.class);
    final DnsController api = new DnsController(client);

    @Test void blocked() {
        for (String name : new String[]{"localhost","db.local","a..com","example.com&x=y","127.0.0.1"})
            assertEquals(400, api.search(name,"A").getStatusCode().value());
        for (String ip : new String[]{"::1","10.0.0.1","169.254.169.254","fd00::1","example.com"})
            assertEquals(400, api.search(ip,"PTR").getStatusCode().value());
        assertEquals(400, api.search("example.com","ANY").getStatusCode().value());
        verifyNoInteractions(client);
    }

    @Test void records() {
        when(client.lookup("example.com", Type.A)).thenReturn("""
            {"Status":0,"Answer":[{"type":1,"TTL":120,"data":"192.0.2.1"}]}
            """.getBytes());
        assertEquals(new DnsController.Answer("example.com",Type.A,120,"192.0.2.1"),
                api.search("Example.COM.","A").getBody().getFirst());
        assertEquals("_sip._tcp.example.com", DnsController.normalize("_sip._tcp.example.com",Type.SRV));
    }

    @Test void reverseAndErrors() {
        when(client.lookup("4.3.2.1.in-addr.arpa",Type.PTR)).thenReturn("{\"Status\":3}".getBytes(), "bad".getBytes());
        assertTrue(api.search("1.2.3.4","PTR").getBody().isEmpty());
        assertEquals(502,api.search("1.2.3.4","PTR").getStatusCode().value());
        assertEquals(503,api.search("example.com","TXT").getStatusCode().value());
    }
}
