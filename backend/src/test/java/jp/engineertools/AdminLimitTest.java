package jp.engineertools.admin;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AdminLimitTest {
    @Test void loginWindow() {
        var limit=new AdminSecurity.LoginLimit();
        for(int i=0;i<10;i++) assertTrue(limit.accept(0));
        assertFalse(limit.accept(59999));
        assertTrue(limit.accept(60000));
    }
}
