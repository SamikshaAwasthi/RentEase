const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config();

const { pool } = require('../config/database');

function redactSecrets(message) {
  let safeMessage = String(message || 'No descriptive error message was provided by the database driver.');
  const secrets = [process.env.DATABASE_URL];
  for (const [key, value] of Object.entries(process.env)) {
    if (/(password|secret|token|credential|api[_-]?key)/i.test(key) && value && value.length >= 4) secrets.push(value);
  }
  if (process.env.DATABASE_URL) {
    try {
      const url = new URL(process.env.DATABASE_URL);
      if (url.password) secrets.push(url.password, decodeURIComponent(url.password));
      if (url.username) secrets.push(url.username);
      if (url.hostname) secrets.push(url.hostname);
    } catch {}
  }
  for (const secret of new Set(secrets.filter((value) => typeof value === 'string' && value.length >= 4))) {
    safeMessage = safeMessage.split(secret).join('[redacted]');
  }
  safeMessage = safeMessage.replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, '[redacted connection string]');
  safeMessage = safeMessage.replace(/\b(password|token|secret|api[_-]?key)\s*([=:])\s*[^\s,;]+/gi, '$1$2[redacted]');
  return safeMessage;
}

function safeErrorMessage(error) {
  if (error.message) return redactSecrets(error.message);
  const knownErrors = {
    EACCES: 'The operating system denied access to the PostgreSQL network socket.',
    ECONNREFUSED: 'The PostgreSQL connection was refused by the destination.',
    ETIMEDOUT: 'The PostgreSQL connection timed out.',
    ENOTFOUND: 'The PostgreSQL hostname could not be resolved.',
  };
  return knownErrors[error.code] || 'No descriptive error message was provided by the database driver.';
}

async function runMigrations() {
  let client;
  let stage = 'connecting to PostgreSQL';

  try {
    client = await pool.connect();
    stage = 'starting the migration transaction';
    await client.query('BEGIN');
    stage = 'checking the migration tracking table';
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const migrationsDirectory = path.join(__dirname, '..', '..', 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDirectory)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of migrationFiles) {
      stage = `checking whether ${file} was already applied`;
      const alreadyApplied = await client.query(
        'SELECT 1 FROM public.schema_migrations WHERE version = $1',
        [file],
      );
      if (alreadyApplied.rowCount > 0) {
        console.log(`Migration already applied: ${file}`);
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDirectory, file), 'utf8');
      stage = `executing ${file}`;
      await client.query(sql);
      stage = `recording ${file} in the migration tracking table`;
      await client.query(
        'INSERT INTO public.schema_migrations (version) VALUES ($1)',
        [file],
      );
      console.log(`Applied migration: ${file}`);
    }

    stage = 'committing the migration transaction';
    await client.query('COMMIT');
    console.log('Database migrations completed.');
  } catch (error) {
    if (client) {
      await client.query('ROLLBACK').catch(() => {});
    }
    console.error(`Database migration failed while ${stage}.`);
    console.error(`Database error: ${safeErrorMessage(error)}`);
    if (error.code) console.error(`Database error code: ${error.code}`);
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

runMigrations();
