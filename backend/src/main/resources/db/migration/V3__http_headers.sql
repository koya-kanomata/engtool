INSERT INTO tools (category_id, name, slug, description, display_order, is_published)
SELECT id, 'HTTPリクエストヘッダー確認', 'http-headers',
       'User-AgentやAccept-Languageを確認・コピー', 40, true
FROM categories WHERE slug = 'network';
