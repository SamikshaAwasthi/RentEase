const { pool } = require('../config/database');

async function getHealth(_req, res) {
  let databaseStatus = 'connected';

  try {
    await pool.query('SELECT 1');
  } catch (_error) {
    // Keep connection details out of the public health response.
    databaseStatus = 'disconnected';
  }

  res.json({
    status: 'ok',
    message: 'RentEase backend is running',
    database: { status: databaseStatus },
  });
}

module.exports = { getHealth };
