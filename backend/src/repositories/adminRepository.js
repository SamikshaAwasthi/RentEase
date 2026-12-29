const { pool } = require('../config/database');

const OWNER_STATS = `
  u.id, u.full_name, u.email, u.mobile_number, u.is_active, u.created_at, u.updated_at,
  (SELECT COUNT(*)::INTEGER FROM public.buildings b WHERE b.owner_id = u.id) AS total_buildings,
  (SELECT COUNT(*)::INTEGER FROM public.buildings b WHERE b.owner_id = u.id AND b.building_status = 'ACTIVE') AS active_buildings,
  (SELECT COUNT(*)::INTEGER FROM public.buildings b WHERE b.owner_id = u.id AND b.building_status = 'INACTIVE') AS disabled_buildings,
  (SELECT COUNT(*)::INTEGER FROM public.buildings b WHERE b.owner_id = u.id AND b.building_status = 'PENDING_ACTIVATION') AS pending_activation_buildings,
  (SELECT COALESCE(SUM(p.amount), 0)::INTEGER FROM public.building_payments p WHERE p.owner_id = u.id AND p.payment_status = 'PAID') AS total_verified_amount_paid`;

const BUILDING_FIELDS = `b.id, b.owner_id, b.building_name, b.property_type, b.address, b.city,
  b.state, b.pincode, b.total_floors, b.total_units, b.registration_charge, b.payment_status AS building_payment_status,
  b.building_status, b.created_at, u.full_name AS owner_name, u.email AS owner_email, u.mobile_number AS owner_mobile_number,
  latest.payment_status AS latest_payment_status, latest.utr_number AS latest_utr_number,
  latest.transaction_id AS latest_transaction_id, latest.transaction_date AS latest_transaction_date,
  latest.submitted_at AS latest_payment_submitted_at, latest.verified_at AS latest_payment_verified_at,
  COALESCE((SELECT SUM(p.amount)::INTEGER FROM public.building_payments p WHERE p.building_id = b.id AND p.payment_status = 'PAID'), 0) AS verified_amount_paid`;
const LATEST_PAYMENT_JOIN = `LEFT JOIN LATERAL (
  SELECT p.payment_status, p.utr_number, p.transaction_id, p.transaction_date, p.submitted_at, p.verified_at
  FROM public.building_payments p WHERE p.building_id = b.id
  ORDER BY p.submitted_at DESC NULLS LAST, p.created_at DESC LIMIT 1
) latest ON TRUE`;

async function listOwners(search, limit, offset) {
  const query = `%${search}%`;
  const where = `WHERE u.role = 'OWNER'::public.user_role
    AND ($1 = '' OR u.full_name ILIKE $2 OR u.email ILIKE $2 OR u.mobile_number ILIKE $2)`;
  const count = await pool.query(`SELECT COUNT(*)::INTEGER AS total FROM public.users u ${where}`, [search, query]);
  const { rows } = await pool.query(
    `SELECT ${OWNER_STATS} FROM public.users u ${where}
     ORDER BY u.created_at DESC LIMIT $3 OFFSET $4`, [search, query, limit, offset],
  );
  return { owners: rows, total: count.rows[0].total };
}

async function getOwner(ownerId) {
  const { rows } = await pool.query(
    `SELECT ${OWNER_STATS} FROM public.users u WHERE u.id = $1 AND u.role = 'OWNER'::public.user_role`, [ownerId],
  );
  if (!rows[0]) return null;
  const { rows: buildings } = await pool.query(
    `SELECT b.id, b.building_name, b.address, b.city, b.state, b.pincode, b.registration_charge,
            b.payment_status AS building_payment_status, b.building_status, b.created_at,
            latest.payment_status AS latest_payment_status, latest.utr_number AS latest_utr_number,
            latest.transaction_id AS latest_transaction_id, latest.transaction_date AS latest_transaction_date,
            latest.submitted_at AS latest_payment_submitted_at, latest.verified_at AS latest_payment_verified_at,
            COALESCE((SELECT SUM(p.amount)::INTEGER FROM public.building_payments p
              WHERE p.building_id = b.id AND p.payment_status = 'PAID'), 0) AS verified_amount_paid
     FROM public.buildings b ${LATEST_PAYMENT_JOIN}
     WHERE b.owner_id = $1 ORDER BY b.created_at DESC`, [ownerId],
  );
  const { rows: paymentRows } = await pool.query(
    `SELECT p.id, p.building_id, p.amount, p.currency, p.payment_method, p.utr_number,
            p.transaction_id, p.transaction_date, p.payment_status, p.submitted_at,
            p.verified_at, p.rejection_reason, p.verified_by,
            (p.payment_proof_data IS NOT NULL) AS has_payment_proof,
            reviewer.full_name AS verified_by_name
     FROM public.building_payments p
     JOIN public.buildings b ON b.id = p.building_id
     LEFT JOIN public.users reviewer ON reviewer.id = p.verified_by
     WHERE b.owner_id = $1 ORDER BY p.created_at DESC, p.submitted_at DESC NULLS LAST`, [ownerId],
  );
  const paymentsByBuilding = new Map();
  for (const payment of paymentRows) {
    const payments = paymentsByBuilding.get(payment.building_id) || [];
    payments.push(payment);
    paymentsByBuilding.set(payment.building_id, payments);
  }
  return { ...rows[0], buildings: buildings.map((building) => ({
    ...building,
    payments: paymentsByBuilding.get(building.id) || [],
  })) };
}

async function listBuildings(search, status, limit, offset) {
  const query = `%${search}%`;
  const where = `WHERE ($1 = '' OR b.building_name ILIKE $2 OR b.address ILIKE $2 OR b.city ILIKE $2
      OR u.full_name ILIKE $2 OR u.mobile_number ILIKE $2)
    AND ($3 = 'ALL' OR b.building_status = $3)`;
  const count = await pool.query(
    `SELECT COUNT(*)::INTEGER AS total FROM public.buildings b JOIN public.users u ON u.id = b.owner_id ${where}`,
    [search, query, status],
  );
  const { rows } = await pool.query(
    `SELECT ${BUILDING_FIELDS} FROM public.buildings b JOIN public.users u ON u.id = b.owner_id
     ${LATEST_PAYMENT_JOIN} ${where} ORDER BY b.created_at DESC LIMIT $4 OFFSET $5`,
    [search, query, status, limit, offset],
  );
  return { buildings: rows, total: count.rows[0].total };
}

async function getBuilding(buildingId) {
  const { rows } = await pool.query(
    `SELECT ${BUILDING_FIELDS} FROM public.buildings b JOIN public.users u ON u.id = b.owner_id
     ${LATEST_PAYMENT_JOIN} WHERE b.id = $1`, [buildingId],
  );
  if (!rows[0]) return null;
  const { rows: payments } = await pool.query(
    `SELECT p.id, p.building_id, p.amount, p.currency, p.payment_method, p.utr_number, p.payment_status,
            p.transaction_id, p.transaction_date, p.submitted_at, p.verified_at, p.verified_by, p.rejection_reason,
            (p.payment_proof_data IS NOT NULL) AS has_payment_proof, reviewer.full_name AS verified_by_name
     FROM public.building_payments p LEFT JOIN public.users reviewer ON reviewer.id = p.verified_by
     WHERE p.building_id = $1 ORDER BY p.created_at DESC, p.submitted_at DESC NULLS LAST`, [buildingId],
  );
  const { rows: statusAudits } = await pool.query(
    `SELECT a.id, a.action, a.reason, a.created_at, a.admin_id, admin.full_name AS admin_name
     FROM public.building_status_audits a JOIN public.users admin ON admin.id = a.admin_id
     WHERE a.building_id = $1 ORDER BY a.created_at DESC`, [buildingId],
  );
  return { ...rows[0], payments, status_audits: statusAudits };
}

async function changeBuildingStatus(buildingId, adminId, action, reason) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT id, owner_id, building_name, payment_status, building_status
       FROM public.buildings WHERE id = $1 FOR UPDATE`, [buildingId],
    );
    const building = rows[0];
    if (!building) { const error = new Error('Building was not found.'); error.statusCode = 404; throw error; }
    const expected = action === 'DISABLED' ? 'ACTIVE' : 'INACTIVE';
    if (building.building_status !== expected || building.payment_status !== 'PAID') {
      const error = new Error(action === 'DISABLED'
        ? 'Only a paid active building can be disabled.'
        : 'Only a paid disabled building can be re-enabled.');
      error.statusCode = 409;
      throw error;
    }
    const nextStatus = action === 'DISABLED' ? 'INACTIVE' : 'ACTIVE';
    const { rows: updatedRows } = await client.query(
      `UPDATE public.buildings SET building_status = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND building_status = $3 AND payment_status = 'PAID' RETURNING id, owner_id, building_name, payment_status, building_status, updated_at`,
      [buildingId, nextStatus, expected],
    );
    if (!updatedRows[0]) { const error = new Error('Building status changed during this request.'); error.statusCode = 409; throw error; }
    await client.query(
      `INSERT INTO public.building_status_audits (building_id, admin_id, action, reason)
       VALUES ($1, $2, $3, $4)`, [buildingId, adminId, action, reason],
    );
    await client.query(
      `INSERT INTO public.owner_notifications (owner_id, building_id, notification_type, title, message)
       VALUES ($1, $2, $3, $4, $5)`,
      [building.owner_id, buildingId, action === 'DISABLED' ? 'BUILDING_DISABLED' : 'BUILDING_REENABLED',
        action === 'DISABLED' ? 'Building disabled' : 'Building re-enabled',
        `${building.building_name}: building ${action === 'DISABLED' ? 'disabled' : 're-enabled'}. Reason: ${reason}`],
    );
    await client.query('COMMIT');
    return updatedRows[0];
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { client.release(); }
}

module.exports = { listOwners, getOwner, listBuildings, getBuilding, changeBuildingStatus };
