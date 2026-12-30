# Engineer Tools

インフラ運用・開発のための日本語Webツール集。Phase 1では共通画面とカタログAPI、DB、配信基盤を実装した。Phase 2では以下の5ツールを追加した。外部公開はしていない。

- [グローバルIPアドレス確認](http://127.0.0.1:8081/network/my-ip)
- [CIDR・サブネット計算](http://127.0.0.1:8081/network/cidr)
- [IPアドレス・CIDR重複チェック](http://127.0.0.1:8081/network/ip-overlap)
- [JSON整形・検証](http://127.0.0.1:8081/converter/json)
- [Base64変換](http://127.0.0.1:8081/converter/base64)

[Phase 2の確認手順とテスト結果](docs/testing/phase2.md) · [IP取得とブラウザ処理の設計](docs/architecture/adr/002-basic-tools.md)

Phase 3では[HTTPヘッダー確認](/network/http-headers)、[DNS検索](/network/dns-lookup)、[WHOIS・RDAP検索](/network/whois)を追加した。利用にはV3〜V5の適用とアプリ更新が必要。[試験結果と制約](docs/testing/phase3.md)を参照。

Phase 4で変換・セキュリティ・Linux・開発支援の9ツールを追加し、全17ツールに対応。Phase 5でお気に入り、履歴、匿名統計を追加。履歴と統計は初期無効。[保存項目と設定](docs/database/phase5.md)を参照。V6・V7の適用が必要。

Phase 6で管理画面（/admin）を追加。V8と管理者の別途登録が必要。[管理機能と運用前の確認](docs/database/phase6.md)を参照。

Phase 7の[公開準備・隔離試験・復元と切り戻し](docs/operations/release.md)。公開用Tunnelは任意構成で、通常起動では有効になりません。

## 開発環境の起動

Docker Engine と Compose V2 が必要。リポジトリ直下で実行する。

```sh
./scripts/dev up -d --build
./scripts/dev ps -a
curl -fsS http://127.0.0.1:8081/api/v1/health
```

[トップ](http://127.0.0.1:8081/) で「DNS」を検索し、ネットワークを開いて再読み込みする。サイト情報、プライバシー、未実装URLの404画面も確認できる。APIが UP、常駐3サービスが healthy、migrate が Exited (0) なら正常。初回ビルドにはインターネット接続が必要。

```sh
./scripts/dev logs --tail 60 backend migrate
./scripts/dev exec postgres psql -U postgres -d engineer_tools -c 'TABLE app.categories'
./scripts/dev down
```

down はDBボリュームを残す。-v を付けるとデータも削除される。scripts/dev は compose.yaml と compose.dev.yaml を合わせ、Dockerに直接接続できない場合のみ sudo で現在のユーザーの実行グループを docker にする。Docker操作はホストの管理者に相当するため信頼できる開発者に限定する。

## フロントエンドの変更

上の環境を起動したまま、Node.js 24 で以下を実行する。今回のホストでは Git 管理外の .local に展開済み。別環境で nvm を使う場合は frontend で nvm install を実行する。

```sh
source scripts/env.sh
cd frontend
npm ci
npm run dev
```

[開発画面](http://127.0.0.1:5173/) は /api/ を 8081 に転送する。開発時のサイト名は frontend/.env.local の VITE_SITE_NAME で指定できる。配信用の既定値は src/app/config.ts にある。VITE_ の値はブラウザに公開されるため機密情報を設定しない。

## テスト

各ブロックはリポジトリ直下から実行する。E2E は起動済みの開発環境と Google Chrome を使用する。

```sh
source scripts/env.sh
cd frontend
npm run lint && npm run test && npm run build
npm run test:e2e
# Vite 起動中のみ
BASE_URL=http://127.0.0.1:5173 npm run test:e2e
```

バックエンドは JDK 21、Maven Wrapper、Docker を使用する。Testcontainers は一時的な PostgreSQL 18 を起動する。

```sh
source scripts/env.sh
cd backend
./mvnw clean verify
# 当ホストで Docker ソケットの権限がない場合は上記の代わりに実行
sudo -u "$(id -un)" -g docker env JAVA_HOME="$JAVA_HOME" ./mvnw clean verify
```

Java変更後はルートで ./scripts/dev up -d --build を実行する。DBポートの開放を避けるため通常のJava実行はコンテナ内とした。ホストでの単独起動には別途アクセス可能な開発DBが必要。

## 構成と拡張

- frontend/src に共通レイアウト、画面、API呼び出し、ルート定義を置く。
- backend/src/main に Spring Boot、JPA、Flyway のSQLを置く。
- infrastructure に Nginx と PostgreSQL の初期設定を置く。
- scripts に開発環境の起動補助を置く。
- docs に [要件](docs/requirements.md)、[構成と設計判断](docs/architecture/adr/001-foundation.md)、[DB](docs/database/catalog.md)、[API](docs/api/catalog.md)、[検証記録](docs/testing/phase1.md)、[運用上の注意](docs/operations/development.md) を置く。

新規ツールは frontend/src/features/カテゴリ/slug に計算処理・画面・テストを分けて作成する。src/app/config.ts の screens に slug とコンポーネントを登録する。Flyway の次のバージョンで app.tools に登録し、公開フラグを有効にする前に単体テストと画面遷移を確認する。既存のマイグレーションは書き換えない。
