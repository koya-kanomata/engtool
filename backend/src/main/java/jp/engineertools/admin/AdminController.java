package jp.engineertools.admin;

import java.util.*;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
class AdminController {
    final Dashboard dashboard;
    final JdbcTemplate db;
    AdminController(Dashboard dashboard,JdbcTemplate db){this.dashboard=dashboard;this.db=db;}

    @GetMapping("/api/v1/admin/csrf")
    Map<String,String> csrf(CsrfToken token){return Map.of("token",token.getToken());}

    @GetMapping("/api/v1/admin/dashboard")
    Map<String,Object> dashboard(){return dashboard.load();}

    @GetMapping("/api/v1/announcements")
    List<Map<String,Object>> news(){
        return db.queryForList("select id,title,content,published_at from announcements where is_published and published_at<=now() order by published_at desc limit 10");
    }

    record Change(Long id,Boolean published,String title,String content,Integer number) {}
    static boolean valid(String s,int max){return s!=null&&!s.isBlank()&&s.length()<=max&&s.indexOf(0)<0;}

    @PostMapping("/api/v1/admin/{action}")
    ResponseEntity<Void> change(@PathVariable String action,@RequestBody Change c){
        int count=switch(action){
            case "tool" -> c.published==null?0:db.update("update tools set is_published=?,updated_at=now() where id=?",c.published,c.id);
            case "category" -> !valid(c.title,100)||c.number==null||c.number<0?0:
                db.update("update categories set name=?,display_order=?,updated_at=now() where id=?",c.title.strip(),c.number,c.id);
            case "retention" -> c.number==null||c.number<1||c.number>3650?0:
                db.update("update retention_settings set days=?,updated_at=now()",c.number);
            case "remove" -> db.update("delete from announcements where id=?",c.id);
            case "news" -> {
                if (!valid(c.title,120)||!valid(c.content,5000)||c.published==null) yield 0;
                if(c.id==null) yield db.update("insert into announcements(title,content,is_published,published_at) values(?,?,?,case when ? then now() end)",c.title,c.content,c.published,c.published);
                yield db.update("update announcements set title=?,content=?,is_published=?,published_at=case when ? then coalesce(published_at,now()) end,updated_at=now() where id=?",c.title,c.content,c.published,c.published,c.id);
            }
            default -> 0;
        };
        return count==1?ResponseEntity.noContent().build():ResponseEntity.badRequest().build();
    }
}
