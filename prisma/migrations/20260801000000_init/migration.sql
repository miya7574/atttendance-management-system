-- This migration is intentionally append-only. Apply it only to an empty development or CI database.
CREATE TYPE "UserRole" AS ENUM ('EMPLOYEE', 'MANAGER', 'SYSTEM_ADMIN');
CREATE TYPE "AttendanceStatus" AS ENUM ('WORKING', 'ON_BREAK', 'FINISHED');
CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "LeaveType" AS ENUM ('PAID', 'UNPAID', 'SPECIAL');
CREATE TYPE "ApprovalTargetType" AS ENUM ('ATTENDANCE_CORRECTION', 'OVERTIME', 'LEAVE');
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'CHECK_IN', 'CHECK_OUT', 'START_BREAK', 'END_BREAK', 'APPROVE', 'REJECT');

CREATE TABLE "user_profiles" (
  "id" TEXT PRIMARY KEY,
  "supabase_user_id" TEXT NOT NULL UNIQUE,
  "email" TEXT NOT NULL UNIQUE,
  "role" "UserRole" NOT NULL DEFAULT 'EMPLOYEE',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL
);

CREATE TABLE "employees" (
  "id" TEXT PRIMARY KEY,
  "employee_number" TEXT NOT NULL UNIQUE,
  "family_name" TEXT NOT NULL,
  "given_name" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT TRUE,
  "deleted_at" TIMESTAMPTZ,
  "user_profile_id" TEXT UNIQUE,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "employees_user_profile_id_fkey" FOREIGN KEY ("user_profile_id") REFERENCES "user_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "departments" (
  "id" TEXT PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "parent_id" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "departments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "employee_departments" (
  "id" TEXT PRIMARY KEY,
  "employee_id" TEXT NOT NULL,
  "department_id" TEXT NOT NULL,
  "valid_from" DATE NOT NULL,
  "valid_to" DATE,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "employee_departments_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "employee_departments_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "employee_departments_employee_id_department_id_valid_from_key" UNIQUE ("employee_id", "department_id", "valid_from")
);

CREATE TABLE "attendances" (
  "id" TEXT PRIMARY KEY,
  "employee_id" TEXT NOT NULL,
  "work_date" DATE NOT NULL,
  "status" "AttendanceStatus" NOT NULL DEFAULT 'WORKING',
  "checked_in_at" TIMESTAMPTZ NOT NULL,
  "checked_out_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "attendances_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "attendances_employee_id_work_date_key" UNIQUE ("employee_id", "work_date")
);

CREATE TABLE "breaks" (
  "id" TEXT PRIMARY KEY,
  "attendance_id" TEXT NOT NULL,
  "started_at" TIMESTAMPTZ NOT NULL,
  "ended_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "breaks_attendance_id_fkey" FOREIGN KEY ("attendance_id") REFERENCES "attendances"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "attendance_correction_requests" (
  "id" TEXT PRIMARY KEY,
  "employee_id" TEXT NOT NULL,
  "attendance_id" TEXT NOT NULL,
  "requested_check_in" TIMESTAMPTZ,
  "requested_check_out" TIMESTAMPTZ,
  "reason" TEXT NOT NULL,
  "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "attendance_correction_requests_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "attendance_correction_requests_attendance_id_fkey" FOREIGN KEY ("attendance_id") REFERENCES "attendances"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "overtime_requests" (
  "id" TEXT PRIMARY KEY,
  "employee_id" TEXT NOT NULL,
  "work_date" DATE NOT NULL,
  "requested_minutes" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "overtime_requests_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "leave_requests" (
  "id" TEXT PRIMARY KEY,
  "employee_id" TEXT NOT NULL,
  "leave_type" "LeaveType" NOT NULL,
  "starts_on" DATE NOT NULL,
  "ends_on" DATE NOT NULL,
  "days" INTEGER NOT NULL,
  "reason" TEXT,
  "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL,
  CONSTRAINT "leave_requests_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "approvals" (
  "id" TEXT PRIMARY KEY,
  "target_type" "ApprovalTargetType" NOT NULL,
  "target_id" TEXT NOT NULL,
  "approver_employee_id" TEXT NOT NULL,
  "status" "RequestStatus" NOT NULL,
  "comment" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "approvals_approver_employee_id_fkey" FOREIGN KEY ("approver_employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "approvals_target_type_target_id_key" UNIQUE ("target_type", "target_id")
);

CREATE TABLE "attachments" (
  "id" TEXT PRIMARY KEY,
  "employee_id" TEXT NOT NULL,
  "target_type" TEXT NOT NULL,
  "target_id" TEXT NOT NULL,
  "storage_key" TEXT NOT NULL UNIQUE,
  "file_name" TEXT NOT NULL,
  "content_type" TEXT NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "deleted_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "attachments_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "audit_logs" (
  "id" TEXT PRIMARY KEY,
  "actor_id" TEXT,
  "action" "AuditAction" NOT NULL,
  "target_type" TEXT NOT NULL,
  "target_id" TEXT NOT NULL,
  "metadata" JSONB,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "user_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "employees_family_name_given_name_idx" ON "employees"("family_name", "given_name");
CREATE INDEX "employees_is_active_deleted_at_idx" ON "employees"("is_active", "deleted_at");
CREATE INDEX "departments_parent_id_idx" ON "departments"("parent_id");
CREATE INDEX "employee_departments_department_id_valid_from_idx" ON "employee_departments"("department_id", "valid_from");
CREATE INDEX "employee_departments_employee_id_valid_from_idx" ON "employee_departments"("employee_id", "valid_from");
CREATE INDEX "attendances_work_date_status_idx" ON "attendances"("work_date", "status");
CREATE INDEX "attendances_employee_id_checked_in_at_idx" ON "attendances"("employee_id", "checked_in_at");
CREATE INDEX "breaks_attendance_id_ended_at_idx" ON "breaks"("attendance_id", "ended_at");
CREATE INDEX "attendance_correction_requests_employee_id_status_created_at_idx" ON "attendance_correction_requests"("employee_id", "status", "created_at");
CREATE INDEX "attendance_correction_requests_attendance_id_status_idx" ON "attendance_correction_requests"("attendance_id", "status");
CREATE INDEX "overtime_requests_employee_id_status_work_date_idx" ON "overtime_requests"("employee_id", "status", "work_date");
CREATE INDEX "leave_requests_employee_id_status_starts_on_idx" ON "leave_requests"("employee_id", "status", "starts_on");
CREATE INDEX "leave_requests_starts_on_ends_on_idx" ON "leave_requests"("starts_on", "ends_on");
CREATE INDEX "approvals_approver_employee_id_created_at_idx" ON "approvals"("approver_employee_id", "created_at");
CREATE INDEX "attachments_target_type_target_id_deleted_at_idx" ON "attachments"("target_type", "target_id", "deleted_at");
CREATE INDEX "audit_logs_target_type_target_id_created_at_idx" ON "audit_logs"("target_type", "target_id", "created_at");
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");
