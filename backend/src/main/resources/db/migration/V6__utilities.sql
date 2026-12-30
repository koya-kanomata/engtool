INSERT INTO tools(category_id,name,slug,description,display_order,is_published)
SELECT c.id,t.name,t.slug,t.description,t.ord,true FROM (VALUES
('converter','URL変換','url','UTF-8のエンコード・デコード',30),
('converter','UNIXタイムスタンプ変換','timestamp','秒・ミリ秒とUTC・JSTの相互変換',40),
('converter','進数変換','number-base','2・8・10・16進数を整数のまま変換',50),
('security','ハッシュ計算','hash','テキスト・ファイルのMD5とSHA',10),
('security','パスワード生成','password-generator','文字種と長さを指定してランダム生成',20),
('linux','chmod権限計算','chmod','特殊ビットを含むアクセス権の変換',10),
('linux','cron式生成・解説','cron','実行条件と次回の実行日時を確認',20),
('development','テキスト差分比較','diff','行ごとの変更箇所を比較',10),
('development','正規表現テスト','regex','JavaScriptのマッチとキャプチャを確認',20)
) t(category,name,slug,description,ord) JOIN categories c ON c.slug=t.category;
