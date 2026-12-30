CREATE TABLE categories (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name varchar(100) NOT NULL CHECK (btrim(name) <> ''),
    slug varchar(64) UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    display_order integer NOT NULL CHECK (display_order >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE tools (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    category_id bigint NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name varchar(120) NOT NULL CHECK (btrim(name) <> ''),
    slug varchar(80) UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    description text NOT NULL,
    display_order integer NOT NULL CHECK (display_order >= 0),
    is_published boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tools_category_order ON tools(category_id, display_order);
INSERT INTO categories(name, slug, display_order) VALUES
('ネットワーク','network',10),('データ変換','converter',20),
('セキュリティ','security',30),('Linux','linux',40),('開発支援','development',50);
GRANT SELECT ON categories, tools TO et_app;
