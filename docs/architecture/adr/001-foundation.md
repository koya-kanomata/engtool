# ADR 001 共通基盤

## 開発時の構成

```mermaid
flowchart LR
  Browser -->|5173 開発時| Vite
  Browser -->|8081| Nginx
  Vite -->|API| Nginx
  Nginx -->|静的ファイル| React
  Nginx -->|/api/| Spring
  Spring -->|et_app| PostgreSQL
  Flyway -->|et_migrator| PostgreSQL
```

## 判断と影響

1. React 19、TypeScript 5.9、Vite 8 を静的配信し、Java 21・Spring Boot 4.2.1 のAPIと同一オリジンにした。開発時もNginx経由でAPIを呼び、CORS例外を追加しない。将来は静的配信だけを独立移行できる。SPAのため未定義ページのHTTP応答は200で、画面内で404を表示する。SEO対応時に再検討する。
2. Javaは機能単位でまとめ、読み取りはJPA、疎通確認はJdbcTemplateとした。小規模なカタログでは一覧を再利用して詳細を取得する。件数が増えたらslugを指定した取得に変更する。
3. 同一JARの migrate 起動時はWebサーバーを起動しない。DDL権限のある接続をAPIから分離し、マイグレーション失敗時にはAPIを起動しない。Hibernateはvalidateのみ。
4. DB公開フラグとReact画面登録の両方を確認する。古い静的ファイルを利用しているブラウザでは未実装リンクを隠せる。権限判定が必要なAPIには別途サーバー側認可が必要。
5. 開発時もDBをホストに公開せず、専用ネットワークの固定送信元とロールを照合する。代償としてサブネットの衝突確認が必要になる。管理画面や外部接続はこの段階では有効にしない。
