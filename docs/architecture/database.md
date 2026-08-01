# Database design

## Model map

| Model                              | Purpose                                    | Key constraints                                   |
| ---------------------------------- | ------------------------------------------ | ------------------------------------------------- |
| `UserProfile`                      | Supabase subject and application role      | unique `supabaseUserId`, unique employee relation |
| `Employee`                         | employee number and profile                | unique `employeeNumber`                           |
| `Department`                       | organisation hierarchy                     | unique code                                       |
| `EmployeeDepartment`               | dated department membership                | unique employee/department/start date             |
| `Attendance`                       | one employee's work day                    | unique employee/work date; indexed list queries   |
| `Break`                            | one interval within an attendance          | belongs to exactly one attendance                 |
| correction/overtime/leave requests | employee requests and approval state       | request-specific indexes and foreign keys         |
| `Approval`                         | immutable approval decision                | target/type relationship validated in service     |
| `Attachment`                       | protected Supabase Storage object metadata | storage key unique                                |
| `AuditLog`                         | trace of sensitive state changes           | actor/time indexes                                |

## Integrity strategy

- Database uniqueness guarantees employee numbers and one daily attendance per employee.
- Foreign keys prevent orphaned ownership rows. Soft deletion uses `deletedAt` rather than removing referenced business data.
- An open break is represented by `endedAt = null`; the service allows at most one open break per attendance and changes it in the same transaction as the attendance state.
- A service-level validation prevents approvals across unrelated request types while retaining referential constraints for each request.
- Business mutations and their `AuditLog` append are performed in the same transaction. Audit metadata contains only action-safe fields such as status changes and changed field names; request reasons, file contents, and credentials are excluded.

## Query strategy

List endpoints use explicit `select` projections, sorting allow-lists, `skip`/`take` pagination for simple pages, and cursor pagination for stable chronological attendance feeds. Monthly and departmental summaries use Prisma `aggregate` and `groupBy`, avoiding N+1 per-employee queries.

## Migration policy

Migrations are append-only. Seed data is idempotent and reserved for development or isolated CI databases. Remote Supabase credentials are supplied only through environment variables; migrations in CI target the service-container database.
