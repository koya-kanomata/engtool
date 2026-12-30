package jp.engineertools;

import java.net.URI;
import java.net.http.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import static org.junit.jupiter.api.Assertions.*;

@EnabledIfSystemProperty(named="release.performance", matches="true")
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties={"server.address=127.0.0.1","ptr.enabled=false"})
class ReleasePerformanceTest {
    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) throws Exception {
        CatalogTest.database(registry);
    }

    @LocalServerPort int port;

    @Test void catalog() throws Exception {
        try (var client=HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();
             var pool=Executors.newFixedThreadPool(4)) {
            var request=HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/api/v1/tools"))
                .timeout(java.time.Duration.ofSeconds(10)).GET().build();
            Callable<Long> sample=()->{
                long start=System.nanoTime();
                var response=client.send(request,HttpResponse.BodyHandlers.ofString());
                assertEquals(200,response.statusCode());
                assertTrue(response.body().contains("dns-lookup"));
                return System.nanoTime()-start;
            };
            for(int i=0;i<10;i++) sample.call();
            long start=System.nanoTime();
            var durations=new ArrayList<Long>();
            for(var future:pool.invokeAll(Collections.nCopies(200,sample))) durations.add(future.get());
            long elapsed=System.nanoTime()-start;
            Collections.sort(durations);
            System.out.printf(Locale.ROOT,"Catalog benchmark requests=200 concurrency=4 p50=%.2fms p95=%.2fms p99=%.2fms rps=%.1f%n",
                durations.get(99)/1e6,durations.get(189)/1e6,durations.get(197)/1e6,200e9/elapsed);
        }
    }
}
