import { ConflictException, NotFoundException } from '@nestjs/common';
import { type Department } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { OrganizationRepository } from './organization.repository';
import { OrganizationService } from './organization.service';

function department(id: string, parentId: string | null = null): Department {
  const timestamp = new Date('2030-01-01T00:00:00.000Z');
  return {
    id,
    code: id.toUpperCase(),
    name: id,
    parentId,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function makeService(repository: object) {
  const transaction = {};
  const prisma = {
    $transaction: jest.fn(async (callback: (client: unknown) => unknown) => callback(transaction)),
  } as unknown as PrismaService;
  const auditService = {
    record: jest.fn().mockResolvedValue(undefined),
  } as unknown as AuditService;
  return {
    service: new OrganizationService(prisma, repository as OrganizationRepository, auditService),
    auditService,
  };
}

describe('OrganizationService department hierarchy', () => {
  it('rejects a department whose parent does not exist', async () => {
    const { service } = makeService({ findDepartment: jest.fn().mockResolvedValue(null) });

    await expect(
      service.createDepartment({ code: 'CHILD', name: 'Child', parentId: 'missing' }, 'profile-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects self-parenting on update', async () => {
    const { service } = makeService({
      findDepartment: jest.fn().mockResolvedValue(department('dept-1')),
    });

    await expect(
      service.updateDepartment('dept-1', { parentId: 'dept-1' }, 'profile-1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects an indirect cycle in the parent chain', async () => {
    const departments = new Map([
      ['dept-1', department('dept-1', 'dept-3')],
      ['dept-2', department('dept-2', 'dept-1')],
      ['dept-3', department('dept-3', 'dept-2')],
    ]);
    const { service } = makeService({
      findDepartment: jest.fn((id: string) => Promise.resolve(departments.get(id) ?? null)),
    });

    await expect(
      service.updateDepartment('dept-1', { parentId: 'dept-2' }, 'profile-1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('allows clearing a parent and records the update', async () => {
    const { service, auditService } = makeService({
      findDepartment: jest.fn().mockResolvedValue(department('dept-1', 'dept-2')),
      updateDepartment: jest.fn().mockResolvedValue(department('dept-1')),
    });

    await service.updateDepartment('dept-1', { parentId: null }, 'profile-1');

    expect(auditService.record).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ targetType: 'DEPARTMENT', targetId: 'dept-1' }),
    );
  });
});
