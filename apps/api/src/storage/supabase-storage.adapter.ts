import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { StorageAdapter } from './storage.service';

@Injectable()
export class SupabaseStorageAdapter implements StorageAdapter {
  private readonly client: SupabaseClient | null;
  private readonly bucket: string;

  constructor(configService: ConfigService) {
    const url = configService.get<string>('SUPABASE_URL');
    const serviceRoleKey = configService.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    this.bucket = configService.get<string>('SUPABASE_STORAGE_BUCKET') ?? 'attendance-attachments';
    this.client = url && serviceRoleKey ? createClient(url, serviceRoleKey) : null;
  }

  async upload(storageKey: string, body: Buffer, contentType: string): Promise<void> {
    const client = this.requireClient();
    const { error } = await client.storage.from(this.bucket).upload(storageKey, body, {
      contentType,
      upsert: false,
    });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
  }

  async remove(storageKey: string): Promise<void> {
    const client = this.requireClient();
    const { error } = await client.storage.from(this.bucket).remove([storageKey]);
    if (error) {
      throw new Error(`Supabase Storage cleanup failed: ${error.message}`);
    }
  }

  async createSignedDownloadUrl(storageKey: string, expiresInSeconds: number): Promise<string> {
    const client = this.requireClient();
    const { data, error } = await client.storage
      .from(this.bucket)
      .createSignedUrl(storageKey, expiresInSeconds);
    if (error) {
      throw new Error(`Supabase signed URL creation failed: ${error.message}`);
    }
    return data.signedUrl;
  }

  private requireClient(): SupabaseClient {
    if (!this.client) {
      throw new ServiceUnavailableException('Supabase Storage is not configured.');
    }
    return this.client;
  }
}
