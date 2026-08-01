# Attendance Learning Repository

## Purpose

This repository is a runnable learning project for React, NestJS, Prisma, PostgreSQL, Supabase, testing, and GitHub Actions. Keep the implementation understandable: code and documentation should explain why each technical choice exists.

## Technology

- Node.js 22 and pnpm workspaces with Turborepo
- React, TypeScript, Vite, MUI, TanStack Query, React Hook Form, and Zod
- NestJS, Prisma, PostgreSQL, Supabase Auth/Storage
- Jest, React Testing Library, Supertest, ESLint, and Prettier

## Directory responsibilities

- `apps/web`: browser UI and Supabase Auth client only
- `apps/api`: REST API, authorization, application services, repositories
- `packages/shared-types`: contracts shared by API and web
- `packages/eslint-config`, `packages/tsconfig`: shared tooling configuration
- `prisma`: schema, migrations, and repeatable seed data
- `docs`: architecture, learning material, test and operational guidance
- `.github/workflows`: CI definitions

## Commands

Use `pnpm install`, then `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` from the repository root. Database operations must use the scripts declared in the root `package.json` and must never target a production database.

## Code and test rules

- Use strict TypeScript. Do not introduce `any` to silence errors.
- Keep controllers thin. Put business rules in services and data access in repositories.
- Validate all external input with DTOs/Zod and test both happy and failure paths.
- Store timestamps in UTC; use the configured business timezone for date boundaries.
- Update the relevant learning document when adding a notable Prisma, auth, or testing pattern.

## Database rules

- Add migrations; never rewrite or remove migration history without explicit approval.
- Preserve foreign keys, unique constraints, and indexes unless an approved migration changes the model.
- Destructive resets, drops, or modifications to existing data require human approval.

## Prohibited actions

- Do not commit `.env`, access tokens, service-role keys, or credentials.
- Do not expose Supabase Service Role credentials to the browser.
- Do not push, force-push, create pull requests, alter cloud services, or run destructive database commands without explicit approval.

## Done criteria

The project is done only when its documented setup works, migrations and seed data run, lint/typecheck/tests/build pass, CI mirrors the checks, and known limitations are documented.

## Ask before proceeding when

- a requirement needs an employment-law or work-rule decision;
- installing or configuring external software/services, using secrets, or connecting to an external environment is necessary;
- a destructive database/Git operation is needed; or
- three focused attempts do not resolve the same defect.
