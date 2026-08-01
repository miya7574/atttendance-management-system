import { BadRequestException } from '@nestjs/common';
import { ApprovalTargetType } from '@prisma/client';

export interface PendingCursor {
  createdAt: string;
  id: string;
  type: ApprovalTargetType;
}

const pendingTypes = new Set(Object.values(ApprovalTargetType));

export function encodePendingCursor(cursor: PendingCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
}

export function decodePendingCursor(value: string): PendingCursor {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    if (!isPendingCursor(parsed)) {
      throw new Error('Invalid cursor shape');
    }
    const date = new Date(parsed.createdAt);
    if (Number.isNaN(date.getTime())) {
      throw new Error('Invalid cursor date');
    }
    return parsed;
  } catch {
    throw new BadRequestException('The pending request cursor is invalid.');
  }
}

function isPendingCursor(value: unknown): value is PendingCursor {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.createdAt === 'string' &&
    typeof candidate.id === 'string' &&
    typeof candidate.type === 'string' &&
    pendingTypes.has(candidate.type as ApprovalTargetType)
  );
}
