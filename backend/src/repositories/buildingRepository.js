const { pool } = require('../config/database');

const BUILDING_COLUMNS = `id, owner_id, building_name, property_type, address, city, state, pincode,
  total_floors, total_units, registration_charge, payment_status, building_status, created_at, updated_at`;

async function findByRequestKey(ownerId, requestKey) {
  const { rows } = await pool.query(
    `SELECT ${BUILDING_COLUMNS} FROM public.buildings WHERE owner_id = $1 AND request_key = $2 LIMIT 1`,
    [ownerId, requestKey],
  );
  return rows[0] || null;
}

async function create(ownerId, requestKey, input) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO public.buildings
        (owner_id, building_name, property_type, address, city, state, pincode, total_floors, total_units, request_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING ${BUILDING_COLUMNS}`,
      [ownerId, input.building_name, input.property_type, input.address, input.city, input.state,
        input.pincode, input.total_floors, input.total_units, requestKey],
    );
    const building = rows[0];
    await client.query(
      `INSERT INTO public.building_payments (building_id, owner_id, amount)
       VALUES ($1, $2, $3)`,
      [building.id, ownerId, building.registration_charge],
    );
    await client.query('COMMIT');
    return building;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function listByOwner(ownerId) {
  const { rows } = await pool.query(
    `SELECT ${BUILDING_COLUMNS} FROM public.buildings WHERE owner_id = $1 ORDER BY created_at DESC`, [ownerId],
  );
  return rows;
}

async function findByIdForOwner(id, ownerId) {
  const { rows } = await pool.query(
    `SELECT ${BUILDING_COLUMNS} FROM public.buildings WHERE id = $1 AND owner_id = $2 LIMIT 1`, [id, ownerId],
  );
  return rows[0] || null;
}

module.exports = { findByRequestKey, create, listByOwner, findByIdForOwner };
