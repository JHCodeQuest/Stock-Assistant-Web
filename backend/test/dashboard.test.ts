import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { pool, useTestDatabase } from './helpers/db';
import { addItem, addSampleItems, inventoryAuthorization } from './helpers/fixtures';

useTestDatabase();

beforeEach(async () => {
  await pool.query(
    'INSERT INTO users (id, email, password_hash, name, role) VALUES ($1, $2, $3, $4, $5)',
    [42, 'ada.tester@example.com', 'unused-test-only-hash', 'Ada Tester', 'admin']
  );
});

describe('GET /api/dashboard/metrics', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/dashboard/metrics');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'No token provided' });
  });

  it('reports zeros when there is no stock', async () => {
    const res = await request(app)
      .get('/api/dashboard/metrics')
      .set('Authorization', inventoryAuthorization());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ totalProducts: 0, lowStockItems: 0, outOfStockItems: 0, totalValue: 0, recentTransactions: 0 });
  });

  it('counts products, low-stock items and out-of-stock items', async () => {
    await addSampleItems();

    const res = await request(app)
      .get('/api/dashboard/metrics')
      .set('Authorization', inventoryAuthorization());

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ totalProducts: 3, lowStockItems: 2, outOfStockItems: 1 });
  });

  it('computes totalValue and recentTransactions within the last 7 days', async () => {
    const bolt = await addItem({
      name: 'Hex Bolt M8',
      sku: 'TST-VAL-001',
      quantity: 10,
      min_stock_level: 5,
      unit_price: 2.5,
      category: 'Fasteners',
      location: 'A-1-1',
    });
    const gasket = await addItem({
      name: 'Rubber Gasket',
      sku: 'TST-VAL-002',
      quantity: 4,
      min_stock_level: 5,
      unit_price: 12.25,
      category: 'Seals',
      location: 'B-2-1',
    });

    await pool.query(
      `INSERT INTO inventory_history (product_id, user_id, adjustment_type, quantity, previous_quantity, reason, created_at)
       VALUES
         ($1, 42, 'add', 5, 5, 'Recent restock', NOW() - INTERVAL '2 days'),
         ($2, 42, 'remove', 1, 5, 'Recent pick', NOW() - INTERVAL '1 hour'),
         ($1, 42, 'add', 2, 3, 'Old restock', NOW() - INTERVAL '10 days')`,
      [bolt.id, gasket.id]
    );

    const res = await request(app)
      .get('/api/dashboard/metrics')
      .set('Authorization', inventoryAuthorization());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalProducts: 2,
      lowStockItems: 1,
      outOfStockItems: 0,
      totalValue: 74,
      recentTransactions: 2,
    });
  });
});
