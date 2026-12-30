package jp.engineertools.network;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class HeadersTest {
    @Test
    void onlyVisibleHeaders() throws Exception {
        MockMvcBuilders.standaloneSetup(new HeadersController()).build()
                .perform(get("/api/v1/network/http-headers")
                        .header("user-agent", "test").header("Accept-Language", "ja", "en")
                        .header("Authorization", "hidden").header("Cookie", "hidden")
                        .header("X-Forwarded-For", "hidden").header("X-Custom", "hidden"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$['User-Agent']").value("test"))
                .andExpect(jsonPath("$['Accept-Language']").value("ja, en"));
    }
}
