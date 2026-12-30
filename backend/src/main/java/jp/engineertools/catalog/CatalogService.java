package jp.engineertools.catalog;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CatalogService {
    record Section(String slug, String name) {}
    record Item(String slug, String name, String category, String description) {}

    private final CategoryRepository categories;
    private final ToolRepository tools;

    CatalogService(CategoryRepository categories, ToolRepository tools) {
        this.categories = categories;
        this.tools = tools;
    }

    public boolean published(String slug) {
        return tools.existsBySlugAndPublishedTrue(slug);
    }

    List<Section> sections() {
        return categories.findAllByOrderByDisplayOrderAscIdAsc().stream()
                .map(c -> new Section(c.slug, c.name)).toList();
    }

    List<Item> items() {
        return tools.findByPublishedTrueOrderByCategoryDisplayOrderAscDisplayOrderAscIdAsc()
                .stream().map(t -> new Item(t.slug, t.name, t.category.slug, t.description)).toList();
    }
}
