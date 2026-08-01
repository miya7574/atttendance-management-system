import { IsEnum, IsString } from 'class-validator';
import { ApprovalTargetType } from '@prisma/client';

export class UploadAttachmentDto {
  @IsEnum(ApprovalTargetType)
  targetType!: ApprovalTargetType;

  @IsString()
  targetId!: string;
}
