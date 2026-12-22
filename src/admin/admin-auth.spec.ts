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

  const mockAdmins = [
    {
      id: 'super-1',
      email: 'super@yubokits.com',
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
      createdAt: new Date('2026-09-27T12:31:23.232Z'),
    },
    {
      id: 'admin-1',
      email: 'admin@yubokits.com',
      name: 'Regular Admin',
      role: 'ADMIN',
      createdAt: new Date('2026-09-27T13:43:49.189Z'),
    },
  ];

  let passwordHash = '';

  const prismaMock = {
    user: {
      findUnique: vi.fn(async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email === 'super@yubokits.com') {
          return { ...mockAdmins[0], password: passwordHash };
        }
        if (where.email === 'admin@yubokits.com') {
          return { ...mockAdmins[1], password: passwordHash };
        }
        if (where.id === 'super-1') {
          return mockAdmins[0];
        }
        return null;
      }),
      findMany: vi.fn(async () => mockAdmins),
      create: vi.fn(async ({ data }: { data: { email: string; name: string; role: string } }) => ({
        id: 'admin-new',
        email: data.email,
        name: data.name,
        role: data.role,
        createdAt: new Date('2026-09-28T00:00:00.000Z'),
      })),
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
});
