# Attendance Learning

React、NestJS、Prisma、PostgreSQL、Supabase、Jest、GitHub Actionsを段階的に学ぶための勤怠管理システムです。ブラウザは認証だけをSupabaseへ依頼し、業務データは必ずNestJS APIを経由します。

## Current implementation

- pnpm workspace + Turborepo、共有 TypeScript/ESLint/Prettier 設定
- React/Vite: Router、MUI、React Hook Form、TanStack Query、認証付きダッシュボード/勤怠/申請/承認/組織/レポート画面
- NestJS: health API、ValidationPipe、Swagger、統一エラー形式、リクエスト ID
- Prisma: PostgreSQL data model、初期 migration、idempotent development seed
- Supabase JWT Guard: JWKS または API-only HS256 secret を利用する設計
- 勤怠 API: 出勤・退勤・休憩開始/終了、当日照会、月別 cursor pagination
- 申請 API: 打刻修正・残業・休暇申請、個人の申請履歴、管理者/システム管理者による承認・却下
- 社員・部署 API: 検索・ページング、soft delete、所属履歴、部署削除保護
- 集計 API: 月次実働/休憩/残業と状態別集計
- 認証: `GET /api/v1/me`、Supabase セッションと API Bearer token の同期
- Storage: API 専用 Supabase adapter による検証済み upload と signed download URL
- GitHub Actions: PostgreSQL service container、Prisma、lint、型検査、test、build

## Quick start

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres
pnpm prisma:migrate:deploy
pnpm prisma:seed
pnpm dev
```

## Quality commands

```bash
pnpm prisma:validate
pnpm prisma:generate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
```

## Important limits

- The initial migration, development seed, and Prisma integration suite have been successfully run against the disposable Docker Compose PostgreSQL database.
- No Supabase project or secrets are configured. Login and storage external integration tests are therefore intentionally opt-in and pending until a human supplies a dedicated environment.
- Supabase プロジェクトまたは秘密情報は未設定のため、実ログインと Storage 外部連携は手動設定後に検証します。
- Storage の実環境検証は、専用 Supabase project と秘密情報を設定した後に実施します。

Read [architecture overview](docs/architecture/overview.md), [local setup](docs/operations/local-setup.md), [Prisma map](docs/learning/prisma.md), and [AI collaboration rules](AGENTS.md) before extending the application.
