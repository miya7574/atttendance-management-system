import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalTargetType, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth-user';
import { StorageService } from './storage.service';
import type { StorageAdapter } from './storage.service';
import type { UploadAttachmentDto } from './dto/upload-attachment.dto';

@Injectable()
export class AttachmentService {
  private readonly logger = new Logger(AttachmentService.name);
  private readonly signedUrlTtlSeconds = Number(
    process.env.ATTACHMENT_SIGNED_URL_TTL_SECONDS ?? 300,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly storageAdapter: StorageAdapter,
  ) {}

  async upload(user: AuthUser, dto: UploadAttachmentDto, file: Express.Multer.File) {
    if (!file?.buffer) {
      throw new BadRequestException('A file is required.');
    }
    const ownerEmployeeId = await this.findTargetOwner(dto.targetType, dto.targetId);
    if (!ownerEmployeeId) {
      throw new NotFoundException('The attachment target was not found.');
    }
    this.assertCanAccess(user, ownerEmployeeId);

    const metadata = {
      employeeId: ownerEmployeeId,
      targetType: dto.targetType,
      targetId: dto.targetId,
      fileName: file.originalname,
      contentType: file.mimetype,
      sizeBytes: file.size,
    };
    const storageKey = this.storageService.createStorageKey(metadata);
    await this.storageAdapter.upload(storageKey, file.buffer, file.mimetype);

    try {
      return await this.prisma.attachment.create({
        data: {
          employeeId: ownerEmployeeId,
          targetType: dto.targetType,
          targetId: dto.targetId,
          storageKey,
          fileName: file.originalname,
          contentType: file.mimetype,
          sizeBytes: file.size,
        },
      });
    } catch (error) {
      try {
        await this.storageAdapter.remove(storageKey);
      } catch (cleanupError) {
        this.logger.error('Failed to clean up an object after metadata failure.', cleanupError);
      }
      throw error;
    }
  }

  async createDownloadUrl(user: AuthUser, attachmentId: string) {
    const attachment = await this.prisma.attachment.findUnique({ where: { id: attachmentId } });
    if (!attachment || attachment.deletedAt) {
      throw new NotFoundException('The attachment was not found.');
    }
    this.assertCanAccess(user, attachment.employeeId);
    const url = await this.storageAdapter.createSignedDownloadUrl(
      attachment.storageKey,
      this.signedUrlTtlSeconds,
    );
    return {
      url,
      expiresAt: new Date(Date.now() + this.signedUrlTtlSeconds * 1000).toISOString(),
    };
  }

  private async findTargetOwner(
    targetType: ApprovalTargetType,
    targetId: string,
  ): Promise<string | null> {
    switch (targetType) {
      case ApprovalTargetType.ATTENDANCE_CORRECTION:
        return (
          (
            await this.prisma.attendanceCorrectionRequest.findUnique({
              where: { id: targetId },
              select: { employeeId: true },
            })
          )?.employeeId ?? null
        );
      case ApprovalTargetType.OVERTIME:
        return (
          (
            await this.prisma.overtimeRequest.findUnique({
              where: { id: targetId },
              select: { employeeId: true },
            })
          )?.employeeId ?? null
        );
      case ApprovalTargetType.LEAVE:
        return (
          (
            await this.prisma.leaveRequest.findUnique({
              where: { id: targetId },
              select: { employeeId: true },
            })
          )?.employeeId ?? null
        );
    }
  }

  private assertCanAccess(user: AuthUser, ownerEmployeeId: string): void {
    const isApprover = user.role === UserRole.MANAGER || user.role === UserRole.SYSTEM_ADMIN;
    if (user.employeeId !== ownerEmployeeId && !isApprover) {
      throw new ForbiddenException('You do not have permission to access this attachment.');
    }
  }
}
