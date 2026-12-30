package jp.engineertools.config;

import jp.engineertools.catalog.CatalogService;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.*;
import org.springframework.web.servlet.HandlerInterceptor;
import jakarta.servlet.http.*;

@Configuration
class Publication implements WebMvcConfigurer {
    private final CatalogService catalog;
    Publication(CatalogService catalog){this.catalog=catalog;}

    @Override public void addInterceptors(InterceptorRegistry registry){
        registry.addInterceptor(new HandlerInterceptor(){
            @Override public boolean preHandle(HttpServletRequest request,HttpServletResponse response,Object handler){
                String path=request.getRequestURI();
                if(catalog.published(path.substring(path.lastIndexOf('/')+1))) return true;
                response.setStatus(404);
                return false;
            }
        }).addPathPatterns("/api/v1/network/*");
    }
}
