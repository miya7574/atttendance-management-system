import { Body, Controller, Get, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/current-user.decorator';
import { WriteThrottle } from '../common/throttle.decorator';
import { UploadAttachmentDto } from './dto/upload-attachment.dto';
import { AttachmentService } from './attachment.service';

@ApiTags('attachments')
@ApiBearerAuth()
@Controller('attachments')
export class AttachmentController {
  constructor(private readonly attachmentService: AttachmentService) {}

  @Post()
  @WriteThrottle
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: Number(process.env.ATTACHMENT_MAX_BYTES ?? 10 * 1024 * 1024) },
    }),
  )
  upload(
    @CurrentUser() user: AuthUser,
    @Body() dto: UploadAttachmentDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.attachmentService.upload(user, dto, file);
  }

  @Get(':id/download')
  createDownloadUrl(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.attachmentService.createDownloadUrl(user, id);
  }
}
