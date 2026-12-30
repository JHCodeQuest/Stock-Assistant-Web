import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import pool, { cleanupOldHistory, sslSetting } from '../src/config/database';
import { checkOrigin } from '../src/app';
import { login } from '../src/controllers/auth.controllers';
import { authenticate, requireRole, AuthRequest } from '../src/middleware/auth';
import {
  validateBody,
  validateParams,
  validateQuery,
  inventoryBody,
  productIdParams,
  searchQuery,
} from '../src/middleware/validation';

// Tests authenticate and requireRole on a small app of their own, independent of how routes mount them.
const app = express();
app.use(express.json());
app.get('/protected', authenticate, (req: AuthRequest, res) => {
  res.json({ userId: req.userId, userEmail: req.userEmail, user: req.user });
});
app.get('/admin-only', authenticate, requireRole('admin'), (req: AuthRequest, res) => {
  res.json({ ok: true, role: req.user?.role });
});
app.get('/staff-or-admin', authenticate, requireRole('admin', 'staff'), (req: AuthRequest, res) => {
  res.json({ ok: true, role: req.user?.role });
});
app.get('/role-without-auth', requireRole('admin'), (_req, res) => {
  res.json({ ok: true });
});
app.get('/history/:productId', validateParams(productIdParams), (req, res) => {
  res.json({ productId: req.params.productId });
});
app.get('/search', validateQuery(searchQuery), (req, res) => {
  res.json({ query: req.query.query ?? null });
});
app.post('/inventory-validate', validateBody(inventoryBody), (req, res) => {
  res.json(req.body);
});
app.post('/login-timing', login);

const corsApp = express();
corsApp.use(cors({ origin: checkOrigin, credentials: true }));
corsApp.get('/ping', (_req, res) => {
  res.json({ ok: true });
});

const sign = (payload: object, secret = process.env.JWT_SECRET!) => jwt.sign(payload, secret);

beforeEach(() => {
  vi.spyOn(pool, 'query').mockResolvedValue({
    rows: [{ id: 42, email: 'ada.tester@example.com', role: 'staff' }],
  } as never);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('authenticate middleware', () => {
  it('rejects a request with no token', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'No token provided' });
  });

  it('rejects an Authorization header that is not a Bearer token', async () => {
    const res = await request(app).get('/protected').set('Authorization', 'Basic dXNlcjpwYXNz');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'No token provided' });
  });

  it('rejects a malformed token', async () => {
    const res = await request(app).get('/protected').set('Authorization', 'Bearer not-a-jwt');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid token' });
  });

  it('rejects a token signed with a different secret', async () => {
    const token = sign({ id: 1, email: 'ada.tester@example.com' }, 'some-other-secret');

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid token' });
  });

  it('rejects an expired token', async () => {
    const token = sign({ id: 1, email: 'ada.tester@example.com', exp: Math.floor(Date.now() / 1000) - 60 });

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid token' });
  });

  it('rejects a validly signed token when the user no longer exists in the database', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [] } as never);
    const token = sign({ id: 42, email: 'ada.tester@example.com' });

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid token' });
  });

  it('accepts a valid token and loads userId, userEmail, and current role from the database', async () => {
    const token = sign({ id: 42, email: 'stale@example.com' });

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      userId: 42,
      userEmail: 'ada.tester@example.com',
      user: { id: 42, email: 'ada.tester@example.com', role: 'staff' },
    });
  });
});

describe('requireRole middleware', () => {
  it('allows a user with a permitted role', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ id: 42, email: 'ada.tester@example.com', role: 'admin' }],
    } as never);
    const token = sign({ id: 42, email: 'ada.tester@example.com' });

    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, role: 'admin' });
  });

  it('matches roles case-insensitively across multiple allowed roles', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({
      rows: [{ id: 42, email: 'ada.tester@example.com', role: 'STAFF' }],
    } as never);
    const token = sign({ id: 42, email: 'ada.tester@example.com' });

    const res = await request(app).get('/staff-or-admin').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, role: 'STAFF' });
  });

  it('rejects a user whose role is not permitted with 403', async () => {
    const token = sign({ id: 42, email: 'ada.tester@example.com' });

    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Forbidden' });
  });

  it('rejects when req.user is absent', async () => {
    const res = await request(app).get('/role-without-auth');

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'Forbidden' });
  });
});

describe('validateParams (productIdParams)', () => {
  it.each(['1', '42', '2147483647'])('accepts valid positive 32-bit integer productId %s', async (id) => {
    const res = await request(app).get(`/history/${id}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ productId: id });
  });

  it.each(['abc', '-1', '0', '01', '1.5', '2147483648', '99999999999'])(
    'rejects invalid productId %s with 400',
    async (id) => {
      const res = await request(app).get(`/history/${id}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Invalid request parameters', fields: ['productId'] });
    }
  );
});

describe('validateQuery (searchQuery)', () => {
  it('accepts a missing or empty query', async () => {
    const missing = await request(app).get('/search');
    expect(missing.status).toBe(200);
    expect(missing.body).toEqual({ query: null });

    const empty = await request(app).get('/search').query({ query: '' });
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual({ query: '' });
  });

  it('accepts a string up to 100 characters', async () => {
    const maxLen = 'a'.repeat(100);
    const res = await request(app).get('/search').query({ query: maxLen });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ query: maxLen });
  });

  it('rejects a query longer than 100 characters with 400', async () => {
    const res = await request(app).get('/search').query({ query: 'a'.repeat(101) });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid query parameters', fields: ['query'] });
  });

  it('rejects repeated query parameters (array) with 400', async () => {
    const res = await request(app).get('/search?query=bolt&query=nut');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid query parameters', fields: ['query'] });
  });

  it('rejects nested object query parameters with 400', async () => {
    const res = await request(app).get('/search?query[foo]=bar');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid query parameters', fields: ['query'] });
  });
});

describe('cleanupOldHistory', () => {
  it.each([0, -1, -30, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '30' as unknown as number])(
    'throws for invalid daysToKeep (%s) without querying the database',
    async (invalid) => {
      vi.mocked(pool.query).mockClear();

      await expect(cleanupOldHistory(invalid)).rejects.toThrow('daysToKeep must be a positive integer');
      expect(pool.query).not.toHaveBeenCalled();
    }
  );

  it('runs a parameterized DELETE query for valid daysToKeep', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({ rowCount: 0 } as never);

    await cleanupOldHistory(14);

    expect(pool.query).toHaveBeenCalledWith(
      `DELETE FROM inventory_history WHERE created_at < NOW() - ($1 * INTERVAL '1 day')`,
      [14]
    );
  });
});

describe('sslSetting', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('enables certificate verification when DATABASE_SSL=true', () => {
    process.env.DATABASE_SSL = 'true';
    delete process.env.DATABASE_SSL_CA;

    expect(sslSetting()).toEqual({ rejectUnauthorized: true });
  });

  it('disables TLS when DATABASE_SSL=false even for cloud hosts', () => {
    process.env.DATABASE_SSL = 'false';
    process.env.DATABASE_URL = 'postgres://user:pass@dpg-123.oregon-postgres.render.com/db';

    expect(sslSetting()).toBe(false);
  });

  it.each([
    'postgres://user:pass@dpg-123.render.com/db',
    'postgres://user:pass@ep-123.neon.tech/db',
    'postgres://user:pass@db.project.supabase.co/db',
    'postgres://user:pass@localhost/db?sslmode=require',
  ])('enables strict TLS for cloud/require URL %s', (url) => {
    delete process.env.DATABASE_SSL;
    delete process.env.DATABASE_SSL_CA;
    process.env.DATABASE_URL = url;

    expect(sslSetting()).toEqual({ rejectUnauthorized: true });
  });

  it('includes unescaped PEM CA when DATABASE_SSL_CA is provided', () => {
    process.env.DATABASE_SSL = 'true';
    process.env.DATABASE_SSL_CA = '-----BEGIN CERTIFICATE-----\\nABC123\\n-----END CERTIFICATE-----';

    expect(sslSetting()).toEqual({
      rejectUnauthorized: true,
      ca: '-----BEGIN CERTIFICATE-----\nABC123\n-----END CERTIFICATE-----',
    });
  });

  it('disables TLS for local URLs when DATABASE_SSL is unset', () => {
    delete process.env.DATABASE_SSL;
    delete process.env.DATABASE_SSL_CA;
    process.env.DATABASE_URL = 'postgres://postgres:postgres@localhost:5432/stock_assistant';

    expect(sslSetting()).toBe(false);
  });
});

describe('CORS origin checks', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['http://localhost:3000', 'http://localhost:5173'])(
    'allows %s outside production',
    async (origin) => {
      vi.stubEnv('NODE_ENV', 'development');
      const res = await request(corsApp).get('/ping').set('Origin', origin);

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
    }
  );

  it.each(['http://localhost:3000', 'http://localhost:5173'])(
    'rejects %s in production without returning 500',
    async (origin) => {
      vi.stubEnv('NODE_ENV', 'production');
      const res = await request(corsApp).get('/ping').set('Origin', origin);

      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    }
  );

  it('allows configured production origins', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('FRONTEND_URL', 'https://app.example.com');

    const ghRes = await request(corsApp).get('/ping').set('Origin', 'https://jhcodequest.github.io');
    expect(ghRes.status).toBe(200);
    expect(ghRes.headers['access-control-allow-origin']).toBe('https://jhcodequest.github.io');

    const customRes = await request(corsApp).get('/ping').set('Origin', 'https://app.example.com');
    expect(customRes.status).toBe(200);
    expect(customRes.headers['access-control-allow-origin']).toBe('https://app.example.com');
  });

  it('omits CORS headers for unknown origins instead of throwing 500', async () => {
    const res = await request(corsApp).get('/ping').set('Origin', 'https://evil.example');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('inventoryBody image_url allowlist', () => {
  const validBase = { name: 'Hex Bolt M8', sku: 'BLT-001', quantity: 10 };

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    '',
    '/uploads/images/550e8400-e29b-41d4-a716-446655440000.png',
    '/uploads/images/test-bolt.jpg',
    '/uploads/images/item_01.jpeg',
    '/uploads/images/item-02.webp',
    'https://res.cloudinary.com/demo-cloud/image/upload/v1/stock-assistant/bolt.png',
  ])('accepts trusted image_url %s', async (image_url) => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', '');
    const res = await request(app).post('/inventory-validate').send({ ...validBase, image_url });

    expect(res.status).toBe(200);
    expect(res.body.image_url).toBe(image_url);
  });

  it('enforces CLOUDINARY_CLOUD_NAME when configured', async () => {
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'my-cloud');

    const allowed = await request(app)
      .post('/inventory-validate')
      .send({ ...validBase, image_url: 'https://res.cloudinary.com/my-cloud/image/upload/v1/a.png' });
    expect(allowed.status).toBe(200);

    const wrongCloud = await request(app)
      .post('/inventory-validate')
      .send({ ...validBase, image_url: 'https://res.cloudinary.com/other-cloud/image/upload/v1/a.png' });
    expect(wrongCloud.status).toBe(400);
    expect(wrongCloud.body).toEqual({ error: 'Invalid request body', fields: ['image_url'] });
  });

  it.each([
    'http://evil.example/x.png',
    'https://evil.example/x.png',
    'http://res.cloudinary.com/demo-cloud/image/upload/v1/bolt.png',
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    '/uploads/images/../secret.png',
    '/uploads/images/evil.svg',
    '/uploads/images/evil.html',
  ])('rejects untrusted image_url %s with 400', async (image_url) => {
    const res = await request(app).post('/inventory-validate').send({ ...validBase, image_url });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Invalid request body', fields: ['image_url'] });
  });
});

describe('login timing equalization', () => {
  it('runs bcrypt.compare even when the user does not exist', async () => {
    vi.mocked(pool.query).mockResolvedValueOnce({ rows: [] } as never);
    const compareSpy = vi.spyOn(bcrypt, 'compare');

    const res = await request(app)
      .post('/login-timing')
      .send({ email: 'missing@example.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Invalid credentials' });
    expect(compareSpy).toHaveBeenCalledTimes(1);
  });
});
