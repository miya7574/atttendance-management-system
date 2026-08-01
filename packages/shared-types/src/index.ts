export const userRoles = ['EMPLOYEE', 'MANAGER', 'SYSTEM_ADMIN'] as const;
export type UserRole = (typeof userRoles)[number];

export const attendanceStatuses = ['WORKING', 'ON_BREAK', 'FINISHED'] as const;
export type AttendanceStatus = (typeof attendanceStatuses)[number];

export interface CurrentUser {
  id: string;
  employeeId: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface AttendanceSummary {
  id: string;
  workDate: string;
  status: AttendanceStatus;
  checkedInAt: string;
  checkedOutAt: string | null;
  breakMinutes: number;
  workingMinutes: number | null;
}

export type PendingRequestType = 'ATTENDANCE_CORRECTION' | 'OVERTIME' | 'LEAVE';

export interface PendingRequestsPage<TRequest> {
  items: Array<{ type: PendingRequestType; request: TRequest }>;
  nextCursor: string | null;
}
