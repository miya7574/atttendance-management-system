# Phase 1: モノレポ基盤

## このPhaseで学ぶこと

- pnpm workspace と Turborepo による複数アプリ管理
- React/Vite と NestJS を独立したアプリとして起動する方法
- 共有 TypeScript 設定・Lint・Formatter を一箇所で維持する方法

## なぜ必要か

フロントエンドとAPIを一つのリポジトリで扱いつつ、依存関係と実行責務はアプリ単位で分けるためです。ルートのコマンドは各ワークスペースへ同じ品質検査を伝播させます。

## 実装した機能

- `apps/web` の React Router、MUI、TanStack Query、React Hook Form 初期構成
- `apps/api` の `/api/v1/health`、ValidationPipe、Swagger、例外応答、trace ID
- `packages/shared-types` と共通 ESLint / TypeScript 設定
- `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`

## 主なファイル

| ファイル                  | 役割                              |
| ------------------------- | --------------------------------- |
| `pnpm-workspace.yaml`     | workspace の所属範囲              |
| `turbo.json`              | タスク依存とキャッシュ対象        |
| `apps/web/src/router.tsx` | 画面ルーティングと Error Boundary |
| `apps/api/src/main.ts`    | API の横断設定                    |

## テストで確認していること

- Web: ログインフォームの必須入力
- API: health controller と公開 endpoint の E2E 応答

## よくある誤り

- `packageManager` を固定せず、開発者ごとに異なる pnpm lockfile を作る。
- UI に API 呼び出しを散在させる。
- CORS、入力検証、エラー形式を各 Controller で重複実装する。

## 確認問題

1. `turbo run build` の `dependsOn: ["^build"]` は何を保証しますか。
2. public health endpoint にも認証 Guard を通す設計と、除外する設計の違いは何ですか。

## 発展課題

- `apps/web` を feature 単位の lazy route にし、最初の bundle を小さくしてください。
