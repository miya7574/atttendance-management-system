# Prisma 学習対応表

この表は実装済みの利用箇所と、以降のPhaseで追加する利用箇所を区別します。未実装を実装済みとして扱わないことが学習リポジトリの原則です。

| Prisma機能                           | 利用箇所                    | ファイル                                           | 状態・学習内容                                      |
| ------------------------------------ | --------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| `create`                             | 出勤打刻                    | `apps/api/src/attendance/attendance.repository.ts` | 実装済み。1勤務日レコードを作る                     |
| `findUnique`                         | 当日勤怠、認証プロファイル  | `attendance.repository.ts`, `auth.repository.ts`   | 実装済み。複合ユニークと Supabase subject を使う    |
| `findFirst`                          | 未終了休憩                  | `attendance.repository.ts`                         | 実装済み。終了日時が null の休憩を検出              |
| `findMany`                           | 個人勤怠一覧                | `attendance.repository.ts`                         | 実装済み。期間・ソート・cursorを使う                |
| `update`                             | 休憩終了、勤怠状態更新      | `attendance.repository.ts`                         | 実装済み。状態遷移を限定する                        |
| `where`                              | 月別一覧                    | `attendance.repository.ts`                         | 実装済み。workDate 範囲を指定                       |
| `include`                            | 勤怠と休憩                  | `attendance.repository.ts`                         | 実装済み。N+1を避ける                               |
| `orderBy`                            | 勤怠・休憩一覧              | `attendance.repository.ts`                         | 実装済み。安定した表示順                            |
| `skip` / `take`                      | cursor後の勤怠一覧          | `attendance.repository.ts`                         | 実装済み。cursor利用時は先頭を1件skip               |
| Cursor Pagination                    | 個人勤怠一覧                | `attendance.service.ts`                            | 実装済み。次ページcursorを返す                      |
| Relation                             | 全データモデル              | `prisma/schema.prisma`                             | 実装済み。外部キーと関連を宣言                      |
| Nested Write                         | seed のプロフィール関連付け | `prisma/seed.ts`                                   | 実装済み。connect を使う                            |
| `$transaction`                       | 打刻、休憩、退勤            | `attendance.service.ts`                            | 実装済み。状態確認と更新を一つにする                |
| Interactive Transaction              | 打刻、休憩、退勤            | `attendance.service.ts`                            | 実装済み。読み取り後の分岐を同一 transaction で行う |
| Unique / FK / Index                  | 初期DB設計                  | `schema.prisma`, `migration.sql`                   | 実装済み。DB側でも重複と参照切れを防ぐ              |
| `createMany`, `updateMany`, `delete` | 社員一括処理                | 未作成                                             | 今後の社員管理Phaseで追加                           |
| `select`                             | 軽量一覧・権限検証          | `auth.repository.ts`                               | 実装済み。不要な個人情報を取得しない                |
| `count`, `aggregate`, `groupBy`      | 月次・状態別集計            | `apps/api/src/reports/report.repository.ts`        | 実装済み。状態別件数と期間合計                      |
| Prisma既知エラー変換                 | HTTP例外                    | 未作成                                             | `P2002` 等を409へ変換するPhaseで追加                |

## よくある誤り

- APIの重複チェックだけに依存し、DBの複合ユニーク制約を置かない。
- 時刻から勤務日をDBサーバのタイムゾーンで導出する。
- 一つの状態遷移の途中で transaction 外の読み取りを行う。
