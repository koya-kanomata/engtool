package jp.engineertools.catalog;

import java.util.List;
import org.springframework.data.repository.Repository;
import org.springframework.data.jpa.repository.EntityGraph;

interface ToolRepository extends Repository<Tool, Long> {
    boolean existsBySlugAndPublishedTrue(String slug);

    @EntityGraph(attributePaths = "category")
    List<Tool> findByPublishedTrueOrderByCategoryDisplayOrderAscDisplayOrderAscIdAsc();
}
