package jp.engineertools.network.ip;

import java.net.URI;
import java.io.IOException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class WhoisTest {
    RegistryClient client = mock(RegistryClient.class);
    WhoisController api = new WhoisController(client);

    @Test void input() {
        for (String s : new String[]{"localhost","::1","192.168.1.1","169.254.169.254","db.local",
                "example.com/path","example.com?x","example.com\r\n","AS4294967296"})
            assertEquals(400,api.search(s,false).getStatusCode().value());
        verifyNoInteractions(client);
        assertEquals(1,WhoisController.Query.parse("AS123").match("100-150"));
        assertEquals(32,WhoisController.Query.parse("2606:4700::1").match("2606:4700::/32"));
    }

    @Test void longestPrefix() throws Exception {
        when(client.get(URI.create("https://data.iana.org/rdap/ipv4.json"))).thenReturn("""
            {"services":[[["8.0.0.0/8"],["https://rdap.apnic.net/"]],
                         [["8.8.0.0/16"],["https://rdap.arin.net/registry/"]]]}
            """);
        when(client.get(URI.create("https://rdap.arin.net/registry/ip/8.8.8.8"))).thenReturn("{}");
        assertEquals("RDAP · rdap.arin.net",api.search("8.8.8.8",false).getBody().source());
    }

    @Test void restricted() throws Exception {
        when(client.get(URI.create("https://data.iana.org/rdap/dns.json"))).thenReturn("""
            {"services":[[["com"],["https://untrusted.example/","http://rdap.verisign.com/"]]]}
            """);
        assertEquals(422,api.search("example.com",false).getStatusCode().value());
        assertEquals(422,api.search("example.jp",false).getStatusCode().value());
        when(client.jp("example.jp")).thenReturn("test");
        assertEquals("test",api.search("example.jp",true).getBody().raw());
        verify(client).get(any());
        verify(client).jp("example.jp");
        verifyNoMoreInteractions(client);
        assertThrows(IOException.class,()->new RegistryClient().get(URI.create("https://127.0.0.1/")));
    }
}
