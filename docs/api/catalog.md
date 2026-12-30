# 公開REST API

すべて GET、JSON、認証不要。Nginx の /api/ を通して利用する。

|パス|成功時|
|---|---|
|/api/v1/health|カテゴリテーブルの読み取り成功時に {"status":"UP"}|
|/api/v1/categories|slug、name の配列。空カテゴリも含む|
|/api/v1/tools|公開済みの slug、name、category、description の配列|
|/api/v1/tools/{slug}|該当する公開ツール1件|

非公開と存在しないツールはともに 404 NOT_FOUND。DBアクセス例外は 503 UNAVAILABLE。いずれも code と message を返す。未許可パスやPOSTはSpring Securityが拒否する。プロキシ・認可エラーの共通JSON化と requestId は今後の課題。Actuator health は内部専用。

## GET /api/v1/network/my-ip

公開中の my-ip に対してのみ接続情報を返す。入力パラメータなし。レスポンスは Cache-Control: no-store, private。開発環境での例を示す。

```json
{"address":"172.21.0.1","version":"IPv4","global":false,"hostname":null,"userAgent":"curl/8.5.0"}
```

global は信頼済み経路で受けた公開アドレス候補かを表す。hostname は逆引き無効時・対象外・失敗時に null。User-Agent が未送信なら userAgent も null。ユーザーが指定したIPを検索する機能は提供しない。
