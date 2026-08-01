# Human-on-the-Loop boundary

## AI may do autonomously

- Create new project files and non-destructive small edits.
- Add normal development dependencies, format code, and fix ordinary lint/type/test failures.
- Create local migrations, seed data, mocked integration tests, and documentation.
- Inspect local Git state and verify generated files.

## Human approval is required

| Operation                                                                                | Reason                                       |
| ---------------------------------------------------------------------------------------- | -------------------------------------------- |
| GitHub push or pull-request creation                                                     | external write and publication               |
| Supabase project, buckets, keys, or user changes                                         | external service and credentials             |
| secret registration or production-like environment access                                | security boundary                            |
| Docker Desktop installation, database reset, migration-history rewrite, or data deletion | environment/data impact                      |
| work-rule/legal interpretations                                                          | requirements must come from the organisation |

## Current environment facts

- The local Git repository has no commits and points to `miya7574/atttendance-management-system`.
- Node.js 22.20.0 and pnpm 10.32.1 are available.
- Docker Desktop is installed and Docker Engine is available. The Compose PostgreSQL container is the approved disposable database for migration, seed, and integration verification.
- No Supabase project URL, publishable key, or service credentials are supplied. The implementation must remain mockable until the human configures them.
