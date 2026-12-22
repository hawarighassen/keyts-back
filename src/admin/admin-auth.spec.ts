import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminModule } from './admin.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtConfigModule } from '../jwt-config.module.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('Auth & Admin API authorization flow', () => {
  const testSecret = 'test-jwt-secret-value-for-vitest';
  let app: INestApplication;
  let jwtService: JwtService;
  let previousSecret: string | undefined;
  let previousExpiresIn: string | undefined;

  let users: Array<{
    id: string;
    email: string;
    name: string;
    role: 'ADMIN' | 'SUPER_ADMIN';
    password: string;
    createdAt: Date;
  }> = [];

  let passwordHash = '';

  const prismaMock = {
    user: {
      findUnique: vi.fn(async ({ where }: { where: { email?: string; id?: string } }) => {
        const found = users.find((u) =>
          where.email ? u.email === where.email : where.id ? u.id === where.id : false,
        );
        return found ? { ...found } : null;
      }),
      findMany: vi.fn(async () =>
        users.map(({ id, email, name, role, createdAt }) => ({
          id,
          email,
          name,
          role,
          createdAt,
        })),
      ),
      create: vi.fn(async ({ data }: { data: { email: string; password: string; name: string; role: 'ADMIN' | 'SUPER_ADMIN' } }) => {
        const created = {
          id: 'admin-new',
          email: data.email,
          password: data.password,
          name: data.name,
          role: data.role,
          createdAt: new Date('2026-09-28T00:00:00.000Z'),
        };
        users.push(created);
        return {
          id: created.id,
          email: created.email,
          name: created.name,
          role: created.role,
          createdAt: created.createdAt,
        };
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<{ email: string; name: string; password: string }> }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        users[idx] = { ...users[idx], ...data };
        const updated = users[idx];
        return {
          id: updated.id,
          email: updated.email,
          name: updated.name,
          role: updated.role,
          createdAt: updated.createdAt,
        };
      }),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        const [removed] = users.splice(idx, 1);
        return removed;
      }),
    },
  };

  beforeAll(async () => {
    previousSecret = process.env.JWT_SECRET;
    previousExpiresIn = process.env.JWT_EXPIRES_IN;
    process.env.JWT_SECRET = testSecret;
    process.env.JWT_EXPIRES_IN = '1h';

    passwordHash = await bcrypt.hash('Admin123!', 10);

    const moduleRef = await Test.createTestingModule({
      imports: [AuthModule, AdminModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    jwtService = moduleRef.get(JwtService);
  });

  beforeEach(() => {
    vi.clearAllMocks();
    users = [
      {
        id: 'super-1',
        email: 'super@yubokits.com',
        name: 'Super Admin',
        role: 'SUPER_ADMIN',
        password: passwordHash,
        createdAt: new Date('2026-09-27T12:31:23.232Z'),
      },
      {
        id: 'admin-1',
        email: 'admin@yubokits.com',
        name: 'Regular Admin',
        role: 'ADMIN',
        password: passwordHash,
        createdAt: new Date('2026-09-27T13:43:49.189Z'),
      },
    ];
  });

  afterAll(async () => {
    await app.close();
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
    if (previousExpiresIn === undefined) {
      delete process.env.JWT_EXPIRES_IN;
    } else {
      process.env.JWT_EXPIRES_IN = previousExpiresIn;
    }
  });

  it('requires JWT_SECRET to be configured without hardcoded fallback', async () => {
    const saved = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    try {
      await expect(
        Test.createTestingModule({
          imports: [JwtConfigModule],
        }).compile(),
      ).rejects.toThrow('Missing required JWT_SECRET environment variable');
    } finally {
      process.env.JWT_SECRET = saved;
    }
  });

  it('1 & 2. logs in as admin, signs with env secret, and accesses GET /admin', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'super@yubokits.com', password: 'Admin123!' })
      .expect(200);

    expect(loginRes.body.user).toEqual({
      id: 'super-1',
      email: 'super@yubokits.com',
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
    });
    expect(loginRes.body.user.password).toBeUndefined();
    expect(typeof loginRes.body.token).toBe('string');

    const decoded = jwtService.verify(loginRes.body.token, { secret: testSecret });
    expect(decoded.sub).toBe('super-1');
    expect(decoded.role).toBe('SUPER_ADMIN');

    const adminRes = await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
      .expect(200);

    expect(adminRes.body).toHaveLength(2);
    expect(adminRes.body[0].password).toBeUndefined();
  });

  it('2b. allows regular ADMIN account to read GET /admin', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@yubokits.com', password: 'Admin123!' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
      .expect(200);
  });

  it('3. rejects GET /admin without JWT or with invalid header/secret with 401', async () => {
    await request(app.getHttpServer()).get('/admin').expect(401);

    await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', 'Bearer ')
      .expect(401);

    const wrongSecretToken = jwtService.sign(
      { sub: 'super-1', email: 'super@yubokits.com', role: 'SUPER_ADMIN' },
      { secret: 'change-me-in-production' },
    );

    await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${wrongSecretToken}`)
      .expect(401);
  });

  it('4. rejects GET /admin with an expired JWT with 401', async () => {
    const expiredToken = jwtService.sign(
      { sub: 'super-1', email: 'super@yubokits.com', role: 'SUPER_ADMIN' },
      { secret: testSecret, expiresIn: -10 },
    );

    const res = await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);

    expect(res.body.message).toBe('Token has expired');
  });

  it('5. rejects GET /admin for a non-admin account with 403 and enforces SuperAdmin on POST /admin/add', async () => {
    const userToken = jwtService.sign({
      sub: 'user-1',
      email: 'user@yubokits.com',
      role: 'USER',
    });

    await request(app.getHttpServer())
      .get('/admin')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);

    const adminToken = jwtService.sign({
      sub: 'admin-1',
      email: 'admin@yubokits.com',
      role: 'ADMIN',
    });

    await request(app.getHttpServer())
      .post('/admin/add')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'new@yubokits.com', password: 'Password123!', role: 'ADMIN' })
      .expect(403);

    const superToken = jwtService.sign({
      sub: 'super-1',
      email: 'super@yubokits.com',
      role: 'SUPER_ADMIN',
    });

    await request(app.getHttpServer())
      .post('/admin/add')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ email: 'new@yubokits.com', password: 'Password123!', role: 'ADMIN' })
      .expect(201);
  });

  it('6. allows updating own profile (name, email, password) and returns refreshed token', async () => {
    const superToken = jwtService.sign({
      sub: 'super-1',
      email: 'super@yubokits.com',
      role: 'SUPER_ADMIN',
    });

    const res = await request(app.getHttpServer())
      .patch('/admin/profile')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        name: 'Updated Super',
        email: 'updated-super@yubokits.com',
        password: 'NewCode123!',
      })
      .expect(200);

    expect(res.body.user).toMatchObject({
      id: 'super-1',
      name: 'Updated Super',
      email: 'updated-super@yubokits.com',
      role: 'SUPER_ADMIN',
    });
    expect(res.body.user.password).toBeUndefined();

    const verified = jwtService.verify(res.body.token, { secret: testSecret });
    expect(verified.email).toBe('updated-super@yubokits.com');

    // Login works with the new email and new password
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'updated-super@yubokits.com', password: 'NewCode123!' })
      .expect(200);

    // Reject duplicate email belonging to another admin
    await request(app.getHttpServer())
      .patch('/admin/profile')
      .set('Authorization', `Bearer ${res.body.token}`)
      .send({ email: 'admin@yubokits.com' })
      .expect(400);
  });

  it('7. allows SUPER_ADMIN to delete other accounts, prevents self-deletion, and blocks ADMIN from deleting', async () => {
    const adminToken = jwtService.sign({
      sub: 'admin-1',
      email: 'admin@yubokits.com',
      role: 'ADMIN',
    });

    await request(app.getHttpServer())
      .delete('/admin/super-1')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(403);

    const superToken = jwtService.sign({
      sub: 'super-1',
      email: 'super@yubokits.com',
      role: 'SUPER_ADMIN',
    });

    // Self deletion blocked
    await request(app.getHttpServer())
      .delete('/admin/super-1')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(400);

    // Deleting another admin succeeds
    const delRes = await request(app.getHttpServer())
      .delete('/admin/admin-1')
      .set('Authorization', `Bearer ${superToken}`)
      .expect(200);

    expect(delRes.body).toEqual({
      deleted: true,
      id: 'admin-1',
      email: 'admin@yubokits.com',
    });
    expect(users).toHaveLength(1);
  });
});
