INSERT INTO tools (category_id, name, slug, description, display_order, is_published)
SELECT id, 'WHOIS・RDAP検索', 'whois', 'IP・ドメイン・ASNの登録情報と所属組織を確認', 60, true
FROM categories WHERE slug = 'network';
