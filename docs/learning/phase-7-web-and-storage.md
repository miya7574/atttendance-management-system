# Phase 7: Web screens and Storage boundary

## 学習ポイント

- `SessionProvider` は Supabase のセッション変更を API クライアントの Bearer トークンへ同期する。
- `AppShell` はルートとロールを一か所で管理し、画面側で権限判定を重複させない。
- 勤怠操作は React Query の mutation 後に関連 query を invalidate し、サーバーを唯一の状態源にする。
- Storage は `StorageService` がキーの名前空間、許可 MIME、サイズ上限を検証し、API 専用の Supabase adapter が upload と signed URL を実行する。Service Role key は Web に渡さない。

## 未接続の境界

Supabase の URL、Service Role key、bucket が設定されていない環境では adapter は起動できるが upload/download を実行せず、外部連携テストも実行しない。Storage upload 後に `Attachment` 保存が失敗した場合は、保存済みオブジェクトを削除して補償する。
