package jp.engineertools.catalog;

import jakarta.persistence.*;

@Entity
@Table(name = "categories")
class Category {
    @Id Long id;
    String name;
    String slug;
    int displayOrder;
}
