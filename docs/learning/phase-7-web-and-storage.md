# Phase 7: Web screens and Storage boundary

## 学習ポイント

- `SessionProvider` は Supabase のセッション変更を API クライアントの Bearer トークンへ同期する。
- `AppShell` はルートとロールを一か所で管理し、画面側で権限判定を重複させない。
- 勤怠操作は React Query の mutation 後に関連 query を invalidate し、サーバーを唯一の状態源にする。
- Storage は `StorageService` がキーの名前空間、許可 MIME、サイズ上限を検証する。Service Role key は Web に渡さない。

## 未接続の境界

このフェーズでは Storage の upload adapter や signed URL 発行を実装していない。Supabase プロジェクトと秘密情報を用意する際は、サーバー専用の実装として別フェーズで追加し、添付ファイルのメタデータを `Attachment` と同一トランザクションで保存する。
