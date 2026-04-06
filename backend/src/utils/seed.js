import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, query } from '../config/db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSeed() {
  const schemaPath = path.join(__dirname, '../../sql/schema.sql');
  const schema = await fs.readFile(schemaPath, 'utf8');
  await query(schema);

  const adminPass = await bcrypt.hash('Admin@123', 10);
  const userPass = await bcrypt.hash('User@123', 10);

  await query(
    `INSERT INTO users (name, email, password, role, balance)
     VALUES
       ('Event Admin', 'admin@mockstock.com', $1, 'admin', 1000000),
       ('Demo Participant', 'participant@mockstock.com', $2, 'participant', 1000000)
     ON CONFLICT (email) DO NOTHING`,
    [adminPass, userPass]
  );

  await query(
    `INSERT INTO stocks (name, current_price, price_change)
     VALUES
       ('Apex Motors', 120.00, 0),
       ('Nimbus Foods', 85.00, 0),
       ('Quantum Textiles', 210.00, 0),
       ('Pixel Telecom', 150.00, 0)
     ON CONFLICT (name) DO NOTHING`
  );

  console.log('Database seeded successfully.');
  console.log('Admin Login: admin@mockstock.com / Admin@123');
  console.log('Participant Login: participant@mockstock.com / User@123');
}

runSeed()
  .catch((e) => {
    console.error('Seeding failed', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
