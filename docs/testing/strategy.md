# Testing strategy

## Test layers

| Layer                  | Tool                         | Scope                                                    |
| ---------------------- | ---------------------------- | -------------------------------------------------------- |
| Web component          | Jest + React Testing Library | form validation, API state display, role-based rendering |
| API unit               | Jest                         | service rules, guards, error conversion                  |
| API E2E                | Jest + Supertest             | request validation, response contract, guard wiring      |
| Repository integration | Jest + PostgreSQL            | constraints, relations, transaction rollback, pagination |
| External integration   | opt-in environment suite     | real Supabase Auth/Storage only with explicit variables  |

## Rules

- Unit and ordinary E2E tests never call Supabase.
- CI always uses the disposable PostgreSQL service container, never a hosted Supabase database.
- A test asserting a state transition must cover the invalid predecessor state too.
- Protected API tests use `NODE_ENV=test` and the `x-test-supabase-user-id` fixture header; they never call Supabase.
- Approval pagination tests create more than one page for every request type and walk the cursor until `nextCursor` is null, asserting stable ordering and no duplicates.
- Storage unit tests use a mock adapter and verify object cleanup when Attachment metadata persistence fails. Real Supabase tests remain opt-in.
- `pnpm test:integration` requires the local Compose database and verifies migration/seed output, DB uniqueness, transaction rollback, cursor pagination, and the request/approval data relationship.
- Real Supabase tests remain opt-in and must use a dedicated project, credentials, and cleanup process supplied by a human.
