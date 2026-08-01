import { ForbiddenException } from '@nestjs/common';
import { ApprovalTargetType } from '@prisma/client';
import type { AuthUser } from '../auth/auth-user';
import { PrismaService } from '../prisma/prisma.service';
import { AttachmentService } from './attachment.service';
import { StorageService, type StorageAdapter } from './storage.service';

const employeeUser: AuthUser = {
  userProfileId: 'profile-1',
  supabaseUserId: 'subject-1',
  employeeId: 'employee-1',
  email: 'employee@example.test',
  role: 'EMPLOYEE',
};

const file = {
  originalname: 'proof.pdf',
  mimetype: 'application/pdf',
  size: 3,
  buffer: Buffer.from('pdf'),
} as Express.Multer.File;

function makeService(overrides: Record<string, unknown>, adapter: StorageAdapter) {
  const prisma = {
    attachment: {
      create: jest.fn().mockResolvedValue({ id: 'attachment-1' }),
      findUnique: jest.fn(),
    },
    attendanceCorrectionRequest: { findUnique: jest.fn() },
    overtimeRequest: { findUnique: jest.fn() },
    leaveRequest: { findUnique: jest.fn() },
    ...overrides,
  } as unknown as PrismaService;
  return new AttachmentService(prisma, new StorageService(), adapter);
}

describe('AttachmentService', () => {
  it('rejects an employee who does not own the request', async () => {
    const service = makeService(
      {
        attendanceCorrectionRequest: {
          findUnique: jest.fn().mockResolvedValue({ employeeId: 'employee-2' }),
        },
      },
      { upload: jest.fn(), remove: jest.fn(), createSignedDownloadUrl: jest.fn() },
    );

    await expect(
      service.upload(
        employeeUser,
        { targetType: ApprovalTargetType.ATTENDANCE_CORRECTION, targetId: 'request-1' },
        file,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('removes the object if metadata persistence fails', async () => {
    const adapter: StorageAdapter = {
      upload: jest.fn().mockResolvedValue(undefined),
      remove: jest.fn().mockResolvedValue(undefined),
      createSignedDownloadUrl: jest.fn(),
    };
    const service = makeService(
      {
        attendanceCorrectionRequest: {
          findUnique: jest.fn().mockResolvedValue({ employeeId: 'employee-1' }),
        },
        attachment: {
          create: jest.fn().mockRejectedValue(new Error('database failure')),
          findUnique: jest.fn(),
        },
      },
      adapter,
    );

    await expect(
      service.upload(
        employeeUser,
        { targetType: ApprovalTargetType.ATTENDANCE_CORRECTION, targetId: 'request-1' },
        file,
      ),
    ).rejects.toThrow('database failure');
    expect(adapter.remove).toHaveBeenCalledTimes(1);
  });
});
