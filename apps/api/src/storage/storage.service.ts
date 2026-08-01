import { BadRequestException, Injectable } from '@nestjs/common';

export interface UploadMetadata {
  employeeId: string;
  targetType: string;
  targetId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface StorageAdapter {
  upload(storageKey: string, body: Buffer, contentType: string): Promise<void>;
  remove(storageKey: string): Promise<void>;
  createSignedDownloadUrl(storageKey: string, expiresInSeconds: number): Promise<string>;
}

/**
 * Storage boundary for Supabase Storage.
 *
 * The API owns object-key generation and validation; actual upload/download
 * adapters can be supplied later without exposing a service-role key to Web.
 */
@Injectable()
export class StorageService {
  private readonly maxBytes = Number(process.env.ATTACHMENT_MAX_BYTES ?? 10 * 1024 * 1024);
  private readonly allowedContentTypes = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'text/plain',
  ]);

  createStorageKey(metadata: UploadMetadata): string {
    this.validate(metadata);
    const safeName = metadata.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `${metadata.employeeId}/${metadata.targetType}/${metadata.targetId}/${crypto.randomUUID()}-${safeName}`;
  }

  validate(metadata: UploadMetadata): void {
    if (!metadata.fileName.trim() || metadata.fileName.length > 180) {
      throw new BadRequestException('File name must be between 1 and 180 characters.');
    }
    if (!this.allowedContentTypes.has(metadata.contentType)) {
      throw new BadRequestException('This file type is not allowed.');
    }
    if (
      !Number.isInteger(metadata.sizeBytes) ||
      metadata.sizeBytes <= 0 ||
      metadata.sizeBytes > this.maxBytes
    ) {
      throw new BadRequestException(`File size must be between 1 and ${this.maxBytes} bytes.`);
    }
  }
}
