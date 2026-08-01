import { Injectable } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type AuditDatabaseClient = PrismaService | Prisma.TransactionClient;

export interface AuditRecord {
  actorId: string | null;
  action: AuditAction;
  targetType: string;
  targetId: string;
  metadata?: Prisma.InputJsonValue;
}

/**
 * The application only exposes append-only audit writes. Callers must pass
 * the transaction client that owns the business mutation so a failed audit
 * write rolls back the mutation as well.
 */
@Injectable()
export class AuditService {
  record(client: AuditDatabaseClient, record: AuditRecord) {
    return client.auditLog.create({
      data: {
        actorId: record.actorId,
        action: record.action,
        targetType: record.targetType,
        targetId: record.targetId,
        ...(record.metadata === undefined ? {} : { metadata: record.metadata }),
      },
    });
  }
}
