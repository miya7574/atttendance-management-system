# Phase 6: 勤怠一覧と集計

## 実装した機能

- `GET /api/v1/reports/me/monthly?month=YYYY-MM`
- `GET /api/v1/reports/attendance/status?from=YYYY-MM-DD&to=YYYY-MM-DD`
- 実働時間、休憩時間、残業時間、出勤日数、完了日数
- Prisma `aggregate` と `groupBy` による状態別集計
- 部門別月次集計は所属履歴の有効期間と勤怠日を照合して対象社員を決める

## 計算ルール

実働は退勤時刻から休憩時間を引きます。残業は1日480分を超えた分として扱います。この値は学習用の暫定ルールであり、法令・就業規則を表すものではありません。実運用では人間がルールを承認してから変更します。

## 発展課題

- cursor pagination と集計の組み合わせ
- 月跨ぎのタイムゾーン境界テスト
