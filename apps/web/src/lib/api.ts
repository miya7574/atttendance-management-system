import type {
  AttendanceSummary,
  PendingRequestsPage,
  PendingRequestType,
} from '@attendance/shared-types';
import { apiClient } from './api-client';

export interface MonthlyReport {
  month: string;
  attendanceDays: number;
  completedDays: number;
  breakMinutes: number;
  workingMinutes: number;
  overtimeMinutes: number;
}

export interface StatusReport {
  from: string;
  to: string;
  total: number;
  byStatus: Array<{ status: string; count: number }>;
}

export interface RequestRecord {
  id: string;
  status: string;
  createdAt: string;
  reason?: string | null;
  employee?: { employeeNumber: string; familyName: string; givenName: string };
  workDate?: string;
  requestedMinutes?: number;
  startsOn?: string;
  endsOn?: string;
  days?: number;
  leaveType?: string;
  attendanceId?: string;
  requestedCheckIn?: string | null;
  requestedCheckOut?: string | null;
}

export interface PendingRequest {
  type: PendingRequestType;
  request: RequestRecord;
}

export type PendingRequestsResponse = PendingRequestsPage<RequestRecord>;

export interface EmployeeRecord {
  id: string;
  employeeNumber: string;
  familyName: string;
  givenName: string;
  isActive: boolean;
  departmentMemberships: Array<{
    department: { id: string; code: string; name: string };
    validFrom: string;
    validTo: string | null;
  }>;
}

export interface DepartmentRecord {
  id: string;
  code: string;
  name: string;
  _count: { memberships: number; children: number };
}

export async function getTodayAttendance(): Promise<AttendanceSummary | null> {
  const { data } = await apiClient.get<AttendanceSummary | null>('/attendance/me/today');
  return data;
}

export async function listAttendance(month: string): Promise<{
  items: AttendanceSummary[];
  nextCursor: string | null;
}> {
  const { data } = await apiClient.get('/attendance/me', { params: { month, limit: 31 } });
  return data as { items: AttendanceSummary[]; nextCursor: string | null };
}

export async function attendanceAction(
  action: 'check-in' | 'check-out' | 'breaks/start' | 'breaks/end',
) {
  const { data } = await apiClient.post<AttendanceSummary>(`/attendance/${action}`);
  return data;
}

export async function getMonthlyReport(month: string): Promise<MonthlyReport> {
  const { data } = await apiClient.get<MonthlyReport>('/reports/me/monthly', { params: { month } });
  return data;
}

export async function getStatusReport(from: string, to: string): Promise<StatusReport> {
  const { data } = await apiClient.get<StatusReport>('/reports/attendance/status', {
    params: { from, to },
  });
  return data;
}

export async function getDepartmentMonthlyReport(
  departmentId: string,
  month: string,
): Promise<MonthlyReport> {
  const { data } = await apiClient.get<MonthlyReport>('/reports/department/monthly', {
    params: { departmentId, month },
  });
  return data;
}

export async function listMyRequests(): Promise<
  [RequestRecord[], RequestRecord[], RequestRecord[]]
> {
  const { data } = await apiClient.get('/requests/me');
  return data as [RequestRecord[], RequestRecord[], RequestRecord[]];
}

export async function listPendingRequests(
  cursor?: string | null,
): Promise<PendingRequestsResponse> {
  const { data } = await apiClient.get<PendingRequestsResponse>('/requests/pending', {
    params: { limit: 50, ...(cursor ? { cursor } : {}) },
  });
  return data;
}

export async function createOvertimeRequest(input: {
  workDate: string;
  requestedMinutes: number;
  reason: string;
}) {
  const { data } = await apiClient.post<RequestRecord>('/requests/overtime', input);
  return data;
}

export async function createLeaveRequest(input: {
  leaveType: string;
  startsOn: string;
  endsOn: string;
  reason?: string;
}) {
  const { data } = await apiClient.post<RequestRecord>('/requests/leave', input);
  return data;
}

export async function createCorrectionRequest(input: {
  attendanceId: string;
  requestedCheckIn?: string;
  requestedCheckOut?: string;
  reason: string;
}) {
  const { data } = await apiClient.post<RequestRecord>('/requests/attendance-corrections', input);
  return data;
}

export async function decideRequest(
  type: PendingRequest['type'],
  id: string,
  decision: 'APPROVED' | 'REJECTED',
  comment?: string,
) {
  const { data } = await apiClient.post(`/requests/${type}/${id}/decision`, { decision, comment });
  return data;
}

export async function listEmployees(
  search?: string,
): Promise<{ items: EmployeeRecord[]; nextOffset: number | null }> {
  const { data } = await apiClient.get('/employees', { params: { search, limit: 50, offset: 0 } });
  return data as { items: EmployeeRecord[]; nextOffset: number | null };
}

export async function listDepartments(): Promise<DepartmentRecord[]> {
  const { data } = await apiClient.get<DepartmentRecord[]>('/departments');
  return data;
}

export async function createDepartment(input: { code: string; name: string }) {
  const { data } = await apiClient.post<DepartmentRecord>('/departments', input);
  return data;
}
