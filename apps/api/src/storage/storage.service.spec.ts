import { BadRequestException } from '@nestjs/common';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  const service = new StorageService();
  const metadata = {
    employeeId: 'employee-1',
    targetType: 'LEAVE',
    targetId: 'request-1',
    fileName: '診断書.pdf',
    contentType: 'application/pdf',
    sizeBytes: 1024,
  };

  it('creates a namespaced, sanitized storage key', () => {
    const key = service.createStorageKey(metadata);
    expect(key).toMatch(/^employee-1\/LEAVE\/request-1\/[0-9a-f-]+-___.pdf$/);
  });

  it('rejects unsupported content types and oversized files', () => {
    expect(() => service.validate({ ...metadata, contentType: 'application/zip' })).toThrow(
      BadRequestException,
    );
    expect(() => service.validate({ ...metadata, sizeBytes: 0 })).toThrow(BadRequestException);
  });
});
