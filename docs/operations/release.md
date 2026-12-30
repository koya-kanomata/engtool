# 公開準備と切り戻し

## 構成

Compose v2.24.4以降で compose.yaml に compose.prod.yaml を重ねる。開発用との併用はしない。プロジェクト名は engineer-tools-prod。開発用のDBボリュームとAPIイメージを共用しない。公開用内部ネットワークは 172.30.246.0/28、入口は 172.30.248.0/28。ホストにポートを公開しない。Nginxは専用コネクタの .3、バックエンドは内部Nginxの .2 だけを転送元として扱う。ホストのLAN・VPN経路との競合も起動前に確認する。

## 隔離試験

リポジトリ直下で Docker を利用できるアカウントから実施する。実環境のDBとTunnelには接続しない。

- sh scripts/check-release でCompose構文、Nginx構文、トップページ、管理用4経路の404を検証。
- sh scripts/rehearse-db でネットワークなしの一時PostgreSQL 18へV1〜V8を適用し、模擬データを別DBに復元。17ツール、統計の参照関係、お知らせ、保持日数を確認。実データの復旧可能性は別途確認する。
- backend で Java 21 の ./mvnw verify を実行。TestcontainersのPostgreSQL 18で通常15件成功。性能試験は単独で ./mvnw -Drelease.performance=true -Dtest=ReleasePerformanceTest test を実行。カタログAPI、ウォームアップ10件、同時4件、200件のローカル測定で中央値91.70ms、P95 103.11ms、P99 176.39ms、毎秒54.5件。NginxやTunnelの転送・制限を含まない。
- frontend で npm audit を実施し報告0件。バックエンド依存関係とイメージの脆弱性スキャンは未実施。

## 承認後の非公開反映

1. 新規DBか既存DBかを確認する。既存環境は書き込みを停止してアプリとマイグレーションを止める。稼働中のPostgreSQLに対して pg_dump -Fc で対象DBを退避し、必要なロール情報とともに暗号化して別媒体に保管する。ログやGitには含めない。同じロールを持つ別クラスタの空DBへ pg_restore --exit-on-error で復元し、件数、制約、Flyway履歴、アプリ権限を照合する。
2. secrets 以下の postgres_password、migration_password、app_password を管理経路で用意し、各コンテナからの読み取り可否を確認する。管理者を自動作成しない。
3. 本番反映の明示確認後に docker compose -f compose.yaml -f compose.prod.yaml build migrate nginx でビルドし、同じ指定で up -d を実行。migrate の正常終了と残り3サービスのhealthy、V8、公開対象一覧、統計の初期無効、管理パス遮断を確認する。外部通信の出口を制限し、LANやメタデータサービスへの通信が遮断されることも確認する。
4. 問題時は専用コネクタを停止し、書き込みを停止する。旧イメージと互換性がない場合は退避データを別ボリュームに復元して旧版を接続する。元ボリュームを削除しない。

## 外部公開は別承認

既存Tunnelは流用しない。新規専用Tunnelの公開ホスト名、HTTPS強制、APIキャッシュ除外、アクセス方針を確認する。転送先は http://nginx:8080 のみ。公開入口では /admin と /api/v1/admin を拒否する。管理用の独立した保護経路は未構築。公開側の拒否設定は解除しない。

専用トークンは secrets/tunnel_token に置き、コマンドラインに値を直接記載しない。承認後に上記Compose指定に -f compose.tunnel.yaml --profile tunnel を追加して cloudflared を起動する。イメージは検証時の2026.5.0のダイジェストに固定。公開前に更新と脆弱性を確認する。トークンファイル指定の資料は [Cloudflare公式](https://developers.cloudflare.com/tunnel/reference/run-parameters/) を参照。外部からHTTPS、管理パス遮断、キャッシュ、転送元IPを確認する。停止時はこの専用コネクタだけを止める。
