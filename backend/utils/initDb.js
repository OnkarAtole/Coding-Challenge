const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Client } = require('pg');
const { pool, query } = require('../config/db');

async function ensureDatabaseExists() {
  if (process.env.DATABASE_URL) {
    return;
  }

  const dbName = process.env.DB_NAME || 'store_rating_db';
  const adminClient = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: 'postgres',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  });

  await adminClient.connect();
  try {
    const check = await adminClient.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (check.rows.length === 0) {
      if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        throw new Error(`Invalid database name: ${dbName}`);
      }
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Created PostgreSQL database: ${dbName}`);
    }
  } finally {
    await adminClient.end();
  }
}

async function initializeDatabase() {
  await ensureDatabaseExists();

  const schemaPath = path.join(__dirname, '..', 'config', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  await query(schemaSql);

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@storerating.com').trim().toLowerCase();
  const adminName = (process.env.ADMIN_NAME || 'System Administrator User').trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';
  const adminAddress = (process.env.ADMIN_ADDRESS || '100 Corporate Plaza, Admin Block, Tech City').trim();

  const existing = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [adminEmail]);

  if (existing.rows.length === 0) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, 'ADMIN')`,
      [adminName, adminEmail, passwordHash, adminAddress]
    );
    console.log(`Default administrator created: ${adminEmail}`);
  } else {
    console.log(`Default administrator already exists: ${adminEmail}`);
  }
}

if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('Database initialized successfully.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Database initialization failed:', err);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { initializeDatabase };
