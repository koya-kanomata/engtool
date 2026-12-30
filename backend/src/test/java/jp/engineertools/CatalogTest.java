package jp.engineertools;

import java.sql.DriverManager;
import java.sql.SQLException;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class CatalogTest {
    static final PostgreSQLContainer db = new PostgreSQLContainer("postgres:18-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) throws SQLException {
        db.start();
        try (var connection = DriverManager.getConnection(db.getJdbcUrl(), db.getUsername(), db.getPassword())) {
            connection.createStatement().execute("CREATE ROLE et_app");
        }
        var migration = Flyway.configure().dataSource(db.getJdbcUrl(), db.getUsername(), db.getPassword())
                .schemas("app").load();
        assertEquals(8, migration.migrate().migrationsExecuted);
        assertEquals(0, migration.migrate().migrationsExecuted);
        registry.add("spring.datasource.url", db::getJdbcUrl);
        registry.add("spring.datasource.hikari.schema", () -> "app");
        registry.add("spring.datasource.username", db::getUsername);
        registry.add("spring.datasource.password", db::getPassword);
    }

    @Autowired MockMvc mvc;

    @Test
    void catalog() throws Exception {
        mvc.perform(get("/api/v1/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
        mvc.perform(get("/api/v1/categories")).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5)).andExpect(jsonPath("$[0].slug").value("network"));
    }

    @Test
    void access() throws Exception {
        mvc.perform(get("/api/v1/network/http-headers").header("Cookie","private").header("User-Agent","test"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/v1/network/dns-lookup").header("X-DNS-Name","localhost").header("X-DNS-Type","A"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/network/whois").header("X-Registry-Query","127.0.0.1"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/network/whois")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/network/my-ip").header("CF-Connecting-IP", "8.8.8.8").header("X-Real-IP","8.8.8.8"))
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andExpect(jsonPath("$.address").value("127.0.0.1"));
        mvc.perform(post("/api/v1/tools")).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/tools/missing")).andExpect(status().isNotFound());
    }

    @Test
    void publicationAndConstraints() throws Exception {
        try (var c = DriverManager.getConnection(db.getJdbcUrl(), db.getUsername(), db.getPassword())) {
            var sql = c.createStatement();
            String insert = "insert into app.tools(category_id,name,slug,description,display_order) values(1,'Test','test','abc',1)";
            sql.execute(insert);
            try {
                assertThrows(SQLException.class, () -> sql.execute(insert));
                assertThrows(SQLException.class, () -> sql.execute("update app.tools set display_order=-1"));
                mvc.perform(get("/api/v1/tools")).andExpect(jsonPath("$.length()").value(17));
                mvc.perform(get("/api/v1/tools/test")).andExpect(status().isNotFound());
                c.setAutoCommit(false);
                sql.execute("update app.tools set is_published=true where slug='test'");
                c.rollback();
                mvc.perform(get("/api/v1/tools")).andExpect(jsonPath("$.length()").value(17));
                sql.execute("update app.tools set is_published=true where slug='test'");
                c.commit();
                mvc.perform(get("/api/v1/tools/test")).andExpect(jsonPath("$.category").value("network"));
            } finally {
                c.setAutoCommit(true);
                sql.execute("delete from app.tools where slug='test'");
            }
        }
    }

    @Autowired Statistics statistics;

    @Test
    void statistics() throws Exception {
        var path="/api/v1/statistics";
        mvc.perform(post(path).contentType("application/json").content("{}")).andExpect(status().isForbidden());
        mvc.perform(post(path).header("Sec-Fetch-Site","cross-site").header("X-ET-Event","1")
                .contentType("application/json").content("{}")).andExpect(status().isForbidden());
        var response=mvc.perform(post(path).header("Sec-Fetch-Site","same-origin").header("X-ET-Event","1")
                .contentType("application/json").content("""
                {"page":"home"}
                """)).andExpect(status().isNoContent()).andReturn().getResponse();
        var cookie=response.getCookie("__Host-et-anon");
        assertNotNull(cookie);
        assertTrue(cookie.isHttpOnly() && cookie.getSecure());
        assertTrue(response.getHeader("Set-Cookie").contains("SameSite=Strict"));
        mvc.perform(post(path).header("Sec-Fetch-Site","same-origin").header("X-ET-Event","1")
                .cookie(cookie).contentType("application/json").content("""
                {"page":"run","tool":"cron","duration":5,"success":true}
                """)).andExpect(status().isNoContent());
        mvc.perform(post(path).header("Sec-Fetch-Site","same-origin").header("X-ET-Event","1")
                .cookie(cookie).contentType("application/json").content("""
                {"page":"unknown"}
                """)).andExpect(status().isBadRequest());
        try(var c=DriverManager.getConnection(db.getJdbcUrl(), db.getUsername(), db.getPassword())){
            var sql=c.createStatement();
            var rs=sql.executeQuery("select count(*) from app.page_views join app.tool_usage_events using(anonymous_user_id)");
            rs.next();
            assertEquals(1,rs.getInt(1));
            sql.execute("update app.page_views set viewed_at=now()-interval '91 days'");
            statistics.expire();
            rs=sql.executeQuery("select count(*) from app.page_views");
            rs.next();
            assertEquals(0,rs.getInt(1));
        }
    }

    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;

    @Test
    @org.springframework.transaction.annotation.Transactional
    void adminFlow() throws Exception {
        String root="/api/v1/admin/";
        String password=java.util.UUID.randomUUID().toString();
        jdbc.update("insert into admin_users(username,password_hash) values(?,?)","testadmin",
                new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode(password));
        mvc.perform(get(root+"dashboard")).andExpect(status().isUnauthorized());
        mvc.perform(post(root+"login")).andExpect(status().isForbidden());
        var result=mvc.perform(get(root+"csrf")).andExpect(status().isOk()).andReturn();
        var session=(org.springframework.mock.web.MockHttpSession)result.getRequest().getSession();
        var mapper=new tools.jackson.databind.json.JsonMapper();
        var token=mapper.readTree(result.getResponse().getContentAsString()).path("token").asString();
        mvc.perform(post(root+"login").session(session).header("X-CSRF-TOKEN",token)
                .param("username","testadmin").param("password",password)).andExpect(status().isNoContent());
        mvc.perform(get(root+"dashboard").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.tools.length()").value(17));
        mvc.perform(post(root+"news").session(session)).andExpect(status().isForbidden());
        token=mapper.readTree(mvc.perform(get(root+"csrf").session(session)).andReturn()
                .getResponse().getContentAsString()).path("token").asString();
        mvc.perform(post(root+"news").session(session).header("X-CSRF-TOKEN",token)
                .contentType("application/json").content("""
                {"title":"test","content":"notice","published":true}
                """)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/announcements")).andExpect(jsonPath("$[0].title").value("test"));
        mvc.perform(post(root+"retention").session(session).header("X-CSRF-TOKEN",token)
                .contentType("application/json").content("""
                {"number":0}
                """)).andExpect(status().isBadRequest());
        jdbc.update("update tools set is_published=false where slug='dns-lookup'");
        mvc.perform(get("/api/v1/network/dns-lookup")).andExpect(status().isNotFound());
        mvc.perform(post(root+"logout").session(session).header("X-CSRF-TOKEN",token))
                .andExpect(status().isNoContent());
        assertTrue(session.isInvalid());
    }
}
