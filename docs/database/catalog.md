# カタログ

```mermaid
erDiagram
  categories ||--o{ tools : contains
```

[正確なテーブル定義と初期データ](../../backend/src/main/resources/db/migration/V1__catalog.sql) をFlywayで管理する。

両テーブルは bigint identity の主キー、空白のみを許さない name、英小文字・数字・ハイフンに制限した一意の slug、非負の display_order、作成・更新時刻 timestamptz を持つ。時刻はUTC基準。更新処理を追加する際は updated_at も変更する。

tools は必須の category_id 外部キー、description、既定で false の is_published を持つ。参照中のカテゴリは削除できない。カテゴリ内の一覧表示用に category_id と display_order の複合インデックスを設置した。

初回のみ init.sh がロールと app スキーマを作る。et_migrator はスキーマ所有者、et_app はスキーマ利用と2テーブルのSELECTのみ。初期値は5カテゴリ、ツール0件。匿名利用と管理用のテーブルは Phase 5・6 で追加する。

Phase 2 で [V2](../../backend/src/main/resources/db/migration/V2__basic_tools.sql) を適用し、network に3件、converter に2件を公開状態で追加した。カテゴリの数値IDに依存せずslugで関連付ける。ツール入力やIPを記録するテーブルの追加はない。
