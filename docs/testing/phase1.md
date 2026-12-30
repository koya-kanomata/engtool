# Phase 1 検証記録

2026-12-27、Ubuntu 24.04.4 LTS。実行コマンドは README を参照。

|確認|結果|
|---|---|
|ESLint、TypeScript、Vite build|成功|
|Vitest + Testing Library|2件成功。準備中表示、検索|
|Chrome + Playwright|1280px と375px で各2環境（Nginx、Vite）成功。横幅、検索、再読み込み、サイト情報、プライバシー、404画面|
|Maven clean verify|3件成功。MockMvc、認可、非公開、制約、ロールバック、PostgreSQL 18、Flyway再実行|
|権限|et_app の SELECT 可、INSERT とスキーマ内 CREATE 不可を実DBで確認|
|永続化|postgres 再起動前後に5行と作成時刻が一致|
|コンテナ|開発用3サービス healthy、migrate 終了。独立した一時コンテナで初期スキーマ作成も確認|
|本番Compose|設定の構文確認のみ|

初回の統合テストではTestcontainersのJDBC URLに既存のクエリがありスキーマ指定に失敗。HikariCPにスキーマを設定して再実行した。実機スマートフォン、Chrome以外のブラウザ、本番起動、外部公開、負荷・復旧試験は未実施。
