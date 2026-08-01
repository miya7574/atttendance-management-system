# API design

All endpoints are rooted at `/api/v1`. JSON requests and responses use camelCase. Nest's global validation pipe rejects unknown and invalid fields. Swagger documents the final endpoint shapes at `/api/docs` in non-production environments.

## Authentication and errors

`Authorization: Bearer <Supabase access token>` is required outside health and local-development auth endpoints. The API returns RFC 7807-style problem fields (`statusCode`, `message`, `error`, `traceId`) and never exposes Prisma internals.

| Status | Meaning                                                       |
| -----: | ------------------------------------------------------------- |
|    400 | malformed request or invalid state-transition input           |
|    401 | absent, expired, or unverifiable token                        |
|    403 | authenticated user lacks the required role or resource access |
|    404 | resource is not visible to the caller                         |
|    409 | duplicate or conflicting attendance/request state             |

## Endpoint groups

| Group       | Examples                                                                                                         | Roles                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| health      | `GET /health`                                                                                                    | public                                                                        |
| session     | `GET /me`                                                                                                        | authenticated                                                                 |
| attendance  | `POST /attendance/check-in`, `POST /attendance/breaks/start`, `POST /attendance/check-out`, `GET /attendance/me` | employee and above                                                            |
| employees   | CRUD and department assignment                                                                                   | manager/system admin, scoped by operation                                     |
| departments | CRUD and membership lists                                                                                        | system admin                                                                  |
| requests    | create/list/approve/reject                                                                                       | employee creates own; manager/system admin decides; self-approval is rejected |
| reports     | `GET /reports/me/monthly`, `GET /reports/attendance/status`, `GET /reports/department/monthly`                   | manager/system admin for shared summaries                                     |
| attachments | storage key validation boundary (signed upload/read adapter is planned)                                          | owning employee or authorized approver                                        |

Controllers translate HTTP to DTOs and delegate to services. Services decide visibility and business rules; repositories only compose Prisma operations.
