# Architecture overview

## Goals

The application is a learning-focused attendance system. It uses a browser client for the user experience, a NestJS API for business rules, and PostgreSQL for durable data. Supabase is restricted to identity and file storage.

## Context

```text
React web ── Supabase Auth ──> access token
    │                              │
    └──────── Bearer token ────────┼──> NestJS API ──> PostgreSQL (Prisma)
                                   │          │
                                   └──> Supabase Storage
```

The browser never calls the Supabase Data API for attendance data. The API validates access tokens against the Supabase JWKS endpoint, maps the `sub` claim to `UserProfile`, and then applies application roles.

## Main components

| Component    | Responsibility                                                                  | Excludes                                          |
| ------------ | ------------------------------------------------------------------------------- | ------------------------------------------------- |
| `apps/web`   | presentation, form validation, session initiation, API requests                 | business authorization and direct database access |
| `apps/api`   | REST endpoints, DTO validation, authorization, state transitions, audit logging | UI state and direct browser storage access        |
| repositories | focused Prisma query and persistence operations                                 | HTTP and authorization decisions                  |
| services     | use cases and transactional business logic                                      | Express/Nest request parsing                      |
| `prisma`     | relational model, migrations, deterministic seed data                           | web/API implementation                            |

## Time and business dates

All instants are stored as PostgreSQL `timestamptz` values in UTC. An attendance record owns an explicit `workDate`, calculated in the configurable business timezone (`Asia/Tokyo` by default). This avoids deriving a date with the database server timezone.

## State transitions

An attendance can be `WORKING`, `ON_BREAK`, or `FINISHED`. Check-in creates the daily record; starting and ending a break changes the state; check-out is allowed only from `WORKING`. A transaction reads and changes the record together, while a `(employeeId, workDate)` unique constraint prevents duplicate daily records.

## Initial boundary

The first runnable vertical slice covers employee identity, a dashboard, personal check-in/check-out/break operations, and test-friendly local authentication. Employee management, approvals, reporting, and storage then expand from this foundation without changing the ownership boundaries above.
