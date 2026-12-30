# 開発環境と公開前の注意

- 開発用は Docker 内の 172.30.249.0/28 を使う。衝突時は compose.dev.yaml と infrastructure/postgres/dev_hba.conf を合わせて変更する。開発用の trust は送信元とロールを限定しているがパスワード検証がない。信頼できる単独開発環境でのみ使用する。
- PostgreSQL 18 の永続化先は /var/lib/postgresql。初期化スクリプトの変更は既存ボリュームには適用されない。データを削除して対処せず、ログとマイグレーション履歴を調査する。
- 起動障害は scripts/dev ps -a、scripts/dev logs --tail 80 postgres migrate backend nginx の順で確認する。APIが503ならDB接続と権限、502ならbackendの稼働、画面だけ古い場合は再ビルドを確認する。
- 本番候補は compose.yaml と compose.prod.yaml の組み合わせ。開発とボリュームを分ける。secrets/ の postgres_password、migration_password、app_password は利用者が別途安全に用意し、各コンテナから必要なファイルだけを読める権限にする。初期化後のローテーションにはDB側の更新も必要。
- 公開環境の起動・Tunnel設定は未実施。外部公開前に本番の権限とログ、バックアップ復元、アクセス制限、信頼プロキシ、送信制御、実クライアントごとのレート制限を検証する。現状のNginx制限は直接接続元単位であり、Tunnel経由では全体にかかる。
