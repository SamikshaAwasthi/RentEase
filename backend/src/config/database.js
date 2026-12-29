const { Pool } = require('pg');

function getNeonConnectionString() {
  if (!process.env.DATABASE_URL) {
    return undefined;
  }

  // node-postgres lets SSL options in the URL override the Pool's `ssl` option.
  // Remove URL SSL switches so this pool always enforces verified TLS itself.
  const databaseUrl = new URL(process.env.DATABASE_URL);
  ['sslmode', 'ssl', 'sslcert', 'sslkey', 'sslrootcert'].forEach((key) => {
    databaseUrl.searchParams.delete(key);
  });

  return databaseUrl.toString();
}

// DATABASE_URL is kept in the local environment, never in source control.
// TLS certificate verification remains enabled for the Neon connection.
const pool = new Pool({
  connectionString: getNeonConnectionString(),
  ssl: { rejectUnauthorized: true },
  connectionTimeoutMillis: 5000,
});

pool.on('error', () => {
  // Do not log connection details or driver errors that could reveal secrets.
  console.error('PostgreSQL database connection error.');
});

async function checkDatabaseConnection() {
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL database connected.');
    return true;
  } catch (_error) {
    // Keep credentials and raw driver details out of application logs.
    console.error('Unable to connect to the PostgreSQL database.');
    return false;
  }
}

module.exports = { pool, checkDatabaseConnection };
