import type { UserRole } from '@prisma/client';
import type { Request } from 'express';

export interface AuthUser {
  userProfileId: string;
  supabaseUserId: string;
  employeeId: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}
