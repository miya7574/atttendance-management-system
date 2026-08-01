import { Global, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AttachmentController } from './attachment.controller';
import { AttachmentService } from './attachment.service';
import { StorageService } from './storage.service';
import { SupabaseStorageAdapter } from './supabase-storage.adapter';

export const STORAGE_ADAPTER = Symbol('STORAGE_ADAPTER');

@Global()
@Module({
  controllers: [AttachmentController],
  providers: [
    StorageService,
    SupabaseStorageAdapter,
    { provide: STORAGE_ADAPTER, useExisting: SupabaseStorageAdapter },
    {
      provide: AttachmentService,
      useFactory: (
        prisma: PrismaService,
        storageService: StorageService,
        storageAdapter: SupabaseStorageAdapter,
      ) => new AttachmentService(prisma, storageService, storageAdapter),
      inject: [PrismaService, StorageService, STORAGE_ADAPTER],
    },
  ],
  exports: [StorageService, STORAGE_ADAPTER],
})
export class StorageModule {}
