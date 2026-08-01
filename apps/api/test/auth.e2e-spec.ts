import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { PrismaClient, UserRole } from '@prisma/client';
import request from 'supertest';
import { createTestApp } from './test-app';

describe('Authentication and validation boundaries (e2e)', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  const suffix = randomUUID();
  const profileId = `e2e-profile-${suffix}`;
  const employeeId = `e2e-employee-${suffix}`;
  const subject = `e2e-subject-${suffix}`;

  beforeAll(async () => {
    await prisma.userProfile.create({
      data: {
        id: profileId,
        supabaseUserId: subject,
        email: `${suffix}@example.test`,
        role: UserRole.EMPLOYEE,
      },
    });
    await prisma.employee.create({
      data: {
        id: employeeId,
        employeeNumber: `E2E-${suffix.slice(0, 8)}`,
        familyName: 'E2E',
        givenName: 'Employee',
        userProfileId: profileId,
      },
    });
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await prisma.employee.delete({ where: { id: employeeId } });
    await prisma.userProfile.delete({ where: { id: profileId } });
    await prisma.$disconnect();
  });

  it('rejects protected endpoints without a bearer token', async () => {
    await request(app.getHttpServer()).get('/api/v1/me').expect(401);
  });

  it('rejects an employee from a manager-only endpoint with 403', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/employees')
      .set('x-test-supabase-user-id', subject)
      .expect(403);
  });

  it('returns 400 for an invalid authenticated request body', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/requests/overtime')
      .set('x-test-supabase-user-id', subject)
      .send({ workDate: 'not-a-date', requestedMinutes: 0, unexpected: true })
      .expect(400);
  });

  it('sets security headers on the public health endpoint', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
  });

  it('rejects a department hierarchy cycle', async () => {
    const fragment = suffix.slice(0, 8).toUpperCase();
    const code = `E2E-${fragment}`;
    const childCode = `E2C-${fragment}`;
    const parentResponse = await request(app.getHttpServer())
      .post('/api/v1/departments')
      .set('x-test-supabase-user-id', 'local-system-admin')
      .send({ code, name: 'E2E Parent' })
      .expect(201);
    const parentId = parentResponse.body.id as string;
    const childResponse = await request(app.getHttpServer())
      .post('/api/v1/departments')
      .set('x-test-supabase-user-id', 'local-system-admin')
      .send({ code: childCode, name: 'E2E Child', parentId })
      .expect(201);
    const childId = childResponse.body.id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/departments/${parentId}`)
      .set('x-test-supabase-user-id', 'local-system-admin')
      .send({ parentId: childId })
      .expect(409);

    await prisma.department.deleteMany({ where: { id: { in: [childId, parentId] } } });
  });

  it('enforces the stricter write throttle', async () => {
    const responses = await Promise.all(
      Array.from({ length: 21 }, () =>
        request(app.getHttpServer())
          .post('/api/v1/requests/overtime')
          .set('x-test-supabase-user-id', subject)
          .send({ workDate: 'not-a-date', requestedMinutes: 0 }),
      ),
    );

    expect(responses.some((response) => response.status === 429)).toBe(true);
  });
});
