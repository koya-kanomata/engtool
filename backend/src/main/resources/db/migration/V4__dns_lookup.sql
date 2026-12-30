INSERT INTO tools (category_id, name, slug, description, display_order, is_published)
SELECT id, 'DNS正引き・逆引き', 'dns-lookup', 'ドメインやIPからDNSレコードとTTLを確認', 50, true
FROM categories WHERE slug = 'network';
