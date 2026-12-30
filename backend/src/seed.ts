import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool, { initDatabase } from './config/database';

dotenv.config();

const seed = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run seed script in production.');
    process.exit(1);
  }

  const email = process.env.SEED_USER_EMAIL || 'test@example.com';
  const password = process.env.SEED_USER_PASSWORD;
  const name = process.env.SEED_USER_NAME || 'Test User';

  if (!password) {
    console.error('SEED_USER_PASSWORD environment variable is required to seed a dev user.');
    process.exit(1);
  }

  try {
    console.log('Seeding database...');
    await initDatabase();

    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    
    if (existingUser.rows.length === 0) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      
      await pool.query(
        'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)',
        [email, hashedPassword, name, 'staff']
      );
      
      console.log(`Seeded dev user: ${email}`);
    }

    const sampleInventory = [
      { name: 'Hex Bolt M8', sku: 'BLT-HX-001', quantity: 500, min_stock_level: 100, category: 'Fasteners', location: 'A-1-1' },
      { name: 'Flat Head Screw', sku: 'SCW-FH-002', quantity: 1000, min_stock_level: 200, category: 'Fasteners', location: 'A-1-2' },
      { name: 'Rubber Gasket', sku: 'GAS-RB-001', quantity: 50, min_stock_level: 25, category: 'Seals', location: 'B-2-1' },
      { name: 'Steel Pipe 2"', sku: 'PIP-ST-001', quantity: 25, min_stock_level: 10, category: 'Plumbing', location: 'C-1-3' },
      { name: 'Copper Wire 12AWG', sku: 'WIR-CU-012', quantity: 100, min_stock_level: 50, category: 'Electrical', location: 'D-1-1' },
    ];

    for (const item of sampleInventory) {
      const existing = await pool.query('SELECT id FROM inventory WHERE sku = $1', [item.sku]);
      if (existing.rows.length === 0) {
        await pool.query(
          'INSERT INTO inventory (name, sku, quantity, min_stock_level, category, location) VALUES ($1, $2, $3, $4, $5, $6)',
          [item.name, item.sku, item.quantity, item.min_stock_level, item.category, item.location]
        );
      }
    }

    console.log('Seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seed();
