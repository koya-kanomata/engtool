package jp.engineertools.catalog;

import jakarta.persistence.*;

@Entity
@Table(name = "tools")
class Tool {
    @Id Long id;
    @ManyToOne(fetch = FetchType.LAZY) Category category;
    String name;
    String slug;
    String description;
    int displayOrder;
    @Column(name = "is_published") boolean published;
}
