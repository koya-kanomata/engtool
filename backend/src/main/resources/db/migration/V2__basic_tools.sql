INSERT INTO tools (category_id, name, slug, description, display_order, is_published)
SELECT c.id, t.name, t.slug, t.description, t.ord, true
FROM (VALUES
  ('network','グローバルIPアドレス確認','my-ip','接続元IP、ホスト名、User-Agentを確認',10),
  ('network','CIDR・サブネット計算','cidr','IPv4のネットワーク範囲、マスク、ホスト数を計算',20),
  ('network','IPアドレス・CIDR重複チェック','ip-overlap','複数の範囲を正規化して重複・包含関係を確認',30),
  ('converter','JSON整形・検証','json','構文チェック、インデント調整、圧縮とファイル保存',10),
  ('converter','Base64変換','base64','UTF-8テキストのエンコード・デコードとBase64URL変換',20)
) AS t(category, name, slug, description, ord)
JOIN categories c ON c.slug = t.category;
