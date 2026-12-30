import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import pool from '../config/database';

export const getDashboardMetrics = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const [inventoryStats, recentTransactionsResult] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)::int AS total_products,
          COUNT(*) FILTER (WHERE quantity <= min_stock_level)::int AS low_stock_items,
          COUNT(*) FILTER (WHERE quantity = 0)::int AS out_of_stock_items,
          COALESCE(SUM(quantity * COALESCE(unit_price, 0)), 0) AS total_value
        FROM inventory
      `),
      pool.query(`
        SELECT COUNT(*)::int AS count
        FROM inventory_history
        WHERE created_at >= NOW() - INTERVAL '7 days'
      `),
    ]);

    const stats = inventoryStats.rows[0];
    res.json({
      totalProducts: Number(stats.total_products) || 0,
      lowStockItems: Number(stats.low_stock_items) || 0,
      outOfStockItems: Number(stats.out_of_stock_items) || 0,
      totalValue: Number(stats.total_value) || 0,
      recentTransactions: Number(recentTransactionsResult.rows[0].count) || 0,
    });
  } catch (error) {
    console.error('Error fetching dashboard metrics:', error);
    res.status(500).json({ error: 'Failed to fetch inventory metrics' });
  }
};
