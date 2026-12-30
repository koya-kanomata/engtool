package jp.engineertools.admin;

import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class Dashboard {
    final JdbcTemplate db;
    final int fallback;
    Dashboard(JdbcTemplate db,@Value("${stats.days:90}") int days) {this.db=db;fallback=days;}

    static final String ACTIVITY="""
        WITH activity AS (
          SELECT anonymous_user_id AS uid, viewed_at AT TIME ZONE 'Asia/Tokyo' AS ts, 1 AS views, 0 AS runs FROM page_views
          UNION ALL
          SELECT anonymous_user_id, executed_at AT TIME ZONE 'Asia/Tokyo',0,1 FROM tool_usage_events
        )
        """;

    @Transactional(readOnly=true)
    public Map<String,Object> load() {
        Map<String,Object> data=new LinkedHashMap<>();
        data.put("days", db.queryForObject("select coalesce(days,?) from retention_settings",Integer.class,fallback));
        data.put("tools",db.queryForList("select id,name,is_published from tools order by id"));
        data.put("categories",db.queryForList("select id,name,display_order from categories order by display_order,id"));
        data.put("news",db.queryForList("select id,title,content,is_published from announcements order by id desc"));
        data.put("totals",db.queryForMap(ACTIVITY+"""
            SELECT coalesce(sum(views),0) views,coalesce(sum(runs),0) runs,
              count(distinct uid) filter(where ts::date=today) dau,
              count(distinct uid) filter(where ts::date>=today-6) wau,
              count(distinct uid) filter(where ts::date>=today-29) mau
            FROM activity CROSS JOIN (select (now() at time zone 'Asia/Tokyo')::date today) t
            """));
        data.put("users",db.queryForMap(ACTIVITY+"""
            , active AS (
              SELECT uid,count(distinct ts::date) days FROM activity
              WHERE ts::date >= (now() at time zone 'Asia/Tokyo')::date-29 GROUP BY uid
            )
            SELECT count(*) total,
              count(*) filter(where (created_at at time zone 'Asia/Tokyo')::date >= (now() at time zone 'Asia/Tokyo')::date-29) fresh,
              count(*) filter(where days>1) repeaters
            FROM active JOIN anonymous_users ON id=uid
            """));
        data.put("usage",db.queryForList("""
            SELECT name,count(*) runs,count(distinct anonymous_user_id) users,
              round(100*avg((not success)::int),1) errors,round(avg(duration_ms)) average,
              percentile_disc(0.95) within group(order by duration_ms) p95,
              percentile_disc(0.99) within group(order by duration_ms) p99
            FROM tool_usage_events JOIN tools ON tools.id=tool_id GROUP BY tools.id ORDER BY runs DESC
            """));
        for(String unit:List.of("day","week","month","hour")) {
            String key=unit.equals("hour")?"to_char(ts,'HH24')":"date_trunc('"+unit+"',ts)::date::text";
            data.put(unit,db.queryForList(ACTIVITY+"SELECT "+key+" AS period,sum(views) views,sum(runs) runs FROM activity GROUP BY 1 ORDER BY 1 DESC"));
        }
        return data;
    }
}
