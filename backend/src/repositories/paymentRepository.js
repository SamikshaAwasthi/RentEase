const { pool } = require('../config/database');

const OWNER_PAYMENT_COLUMNS = `p.id, p.building_id, p.amount, p.currency, p.payment_method,
  p.utr_number, p.transaction_id, p.transaction_date, p.payment_status, p.submitted_at, p.verified_at, p.rejection_reason,
  (p.payment_proof_data IS NOT NULL) AS has_payment_proof, p.created_at, p.updated_at`;
const ADMIN_PAYMENT_COLUMNS = `p.id, p.building_id, p.owner_id, p.amount, p.currency, p.payment_method,
  p.utr_number, p.transaction_id, p.transaction_date, p.payment_status, p.submitted_at, p.verified_at, p.verified_by, p.rejection_reason,
  (p.payment_proof_data IS NOT NULL) AS has_payment_proof,
  p.created_at, p.updated_at, u.full_name AS owner_name, u.email AS owner_email,
  u.mobile_number AS owner_mobile_number, b.building_name, b.address AS building_address,
  b.city AS building_city, b.state AS building_state, b.pincode AS building_pincode,
  b.building_status`;

async function findBuildingForOwner(client, buildingId, ownerId, lock = false) {
  const { rows } = await client.query(
    `SELECT id, registration_charge, payment_status, building_status, building_name
     FROM public.buildings WHERE id = $1 AND owner_id = $2${lock ? ' FOR UPDATE' : ''}`,
    [buildingId, ownerId],
  );
  return rows[0] || null;
}

async function createOwnerPayment(buildingId, ownerId, utrNumber, transactionId, transactionDate, proofBytes, proofMimeType) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const building = await findBuildingForOwner(client, buildingId, ownerId, true);
    if (!building) {
      const error = new Error('Building was not found.'); error.statusCode = 404; throw error;
    }
    if (building.building_status === 'ACTIVE' || building.payment_status === 'PAID') {
      const error = new Error('This building registration has already been paid.'); error.statusCode = 409; throw error;
    }
    const { rows: pendingRows } = await client.query(
      `SELECT id, utr_number FROM public.building_payments
       WHERE building_id = $1 AND payment_status = 'PENDING'
       ORDER BY created_at DESC LIMIT 1 FOR UPDATE`, [buildingId],
    );
    let rows;
    if (pendingRows[0]?.utr_number) {
      const error = new Error('This building already has a payment submission awaiting review.'); error.statusCode = 409; throw error;
    }
    if (pendingRows[0]) {
      ({ rows } = await client.query(
        `UPDATE public.building_payments
         SET utr_number = $2, transaction_id = $3, transaction_date = $4,
             payment_proof_data = $5, payment_proof_mime_type = $6, payment_proof_size = $7,
             submitted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND payment_status = 'PENDING' AND utr_number IS NULL
         RETURNING id, building_id, amount, currency, payment_method, utr_number, transaction_id, transaction_date,
           payment_status, submitted_at, verified_at, rejection_reason,
           (payment_proof_data IS NOT NULL) AS has_payment_proof, created_at, updated_at`,
        [pendingRows[0].id, utrNumber, transactionId, transactionDate, proofBytes, proofMimeType, proofBytes.length],
      ));
    } else {
      ({ rows } = await client.query(
        `INSERT INTO public.building_payments
          (building_id, owner_id, amount, utr_number, transaction_id, transaction_date,
           payment_proof_data, payment_proof_mime_type, payment_proof_size, submitted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
         RETURNING id, building_id, amount, currency, payment_method, utr_number, transaction_id, transaction_date,
           payment_status, submitted_at, verified_at, rejection_reason,
           (payment_proof_data IS NOT NULL) AS has_payment_proof, created_at, updated_at`,
        [buildingId, ownerId, building.registration_charge, utrNumber, transactionId, transactionDate,
          proofBytes, proofMimeType, proofBytes.length],
      ));
    }
    await client.query('COMMIT');
    return rows[0];
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { client.release(); }
}

async function getOwnerPaymentConfigTarget(buildingId, ownerId) {
  const client = await pool.connect();
  try { return await findBuildingForOwner(client, buildingId, ownerId); }
  finally { client.release(); }
}

async function listOwnerPayments(buildingId, ownerId) {
  const { rows } = await pool.query(
    `SELECT ${OWNER_PAYMENT_COLUMNS} FROM public.building_payments p
     JOIN public.buildings b ON b.id = p.building_id
     WHERE p.building_id = $1 AND p.owner_id = $2 AND b.owner_id = $2
     ORDER BY p.created_at DESC, p.submitted_at DESC NULLS LAST`, [buildingId, ownerId],
  );
  return rows;
}

async function findOwnerProof(paymentId, ownerId) {
  const { rows } = await pool.query(
    `SELECT p.payment_proof_data, p.payment_proof_mime_type, p.payment_proof_size
     FROM public.building_payments p JOIN public.buildings b ON b.id = p.building_id
     WHERE p.id = $1 AND p.owner_id = $2 AND b.owner_id = $2`, [paymentId, ownerId],
  );
  return rows[0] || null;
}

async function findAdminProof(paymentId) {
  const { rows } = await pool.query(
    `SELECT payment_proof_data, payment_proof_mime_type, payment_proof_size
     FROM public.building_payments WHERE id = $1`, [paymentId],
  );
  return rows[0] || null;
}

async function getDashboard() {
  const { rows } = await pool.query(`
    SELECT
      (SELECT COUNT(*)::INTEGER FROM public.users WHERE role = 'OWNER'::public.user_role) AS total_registered_owners,
      (SELECT COUNT(*)::INTEGER FROM public.buildings) AS total_buildings,
      (SELECT COUNT(*)::INTEGER FROM public.buildings WHERE building_status = 'ACTIVE') AS total_active_buildings,
      (SELECT COUNT(*)::INTEGER FROM public.buildings WHERE building_status = 'INACTIVE') AS total_disabled_buildings,
      (SELECT COUNT(*)::INTEGER FROM public.buildings WHERE building_status = 'PENDING_ACTIVATION') AS total_pending_activation_buildings,
      (SELECT COUNT(*)::INTEGER FROM public.building_payments WHERE payment_status = 'PENDING' AND utr_number IS NOT NULL) AS pending_payment_submissions,
      (SELECT COUNT(*)::INTEGER FROM public.building_payments WHERE payment_status = 'PAID') AS approved_payments,
      (SELECT COUNT(*)::INTEGER FROM public.building_payments WHERE payment_status = 'REJECTED') AS rejected_payments,
      (SELECT COALESCE(SUM(amount), 0)::INTEGER FROM public.building_payments WHERE payment_status = 'PAID') AS verified_registration_collections,
      (SELECT COALESCE(SUM(amount), 0)::INTEGER FROM public.building_payments
       WHERE payment_status = 'PENDING' AND utr_number IS NOT NULL) AS pending_payment_amount
  `);
  return rows[0];
}

async function listAdminPayments(status, limit, offset, search = '') {
  const searchValue = `%${search}%`;
  const filter = status === 'ALL'
    ? `WHERE p.utr_number IS NOT NULL AND ($1 = '' OR p.utr_number ILIKE $2 OR p.transaction_id ILIKE $2 OR u.full_name ILIKE $2 OR u.email ILIKE $2 OR b.building_name ILIKE $2)`
    : `WHERE p.utr_number IS NOT NULL AND p.payment_status = $1 AND ($2 = '' OR p.utr_number ILIKE $3 OR p.transaction_id ILIKE $3 OR u.full_name ILIKE $3 OR u.email ILIKE $3 OR b.building_name ILIKE $3)`;
  const filterValues = status === 'ALL' ? ['', searchValue] : [status, search, searchValue];
  const limitParam = status === 'ALL' ? '$3' : '$4';
  const offsetParam = status === 'ALL' ? '$4' : '$5';
  const countResult = await pool.query(
    `SELECT COUNT(*)::INTEGER AS total FROM public.building_payments p
     JOIN public.users u ON u.id = p.owner_id JOIN public.buildings b ON b.id = p.building_id ${filter}`,
    filterValues,
  );
  const { rows } = await pool.query(
    `SELECT ${ADMIN_PAYMENT_COLUMNS}, reviewer.full_name AS verified_by_name
     FROM public.building_payments p
     JOIN public.users u ON u.id = p.owner_id
     JOIN public.buildings b ON b.id = p.building_id
     LEFT JOIN public.users reviewer ON reviewer.id = p.verified_by
     ${filter} ORDER BY p.submitted_at DESC LIMIT ${limitParam} OFFSET ${offsetParam}`,
    [...filterValues, limit, offset],
  );
  return { payments: rows, total: countResult.rows[0].total };
}

async function getAdminPayment(paymentId) {
  const { rows } = await pool.query(
    `SELECT ${ADMIN_PAYMENT_COLUMNS}, reviewer.full_name AS verified_by_name
     FROM public.building_payments p
     JOIN public.users u ON u.id = p.owner_id
     JOIN public.buildings b ON b.id = p.building_id
     LEFT JOIN public.users reviewer ON reviewer.id = p.verified_by
     WHERE p.id = $1`, [paymentId],
  );
  if (!rows[0]) return null;
  const { rows: auditRows } = await pool.query(
    `SELECT a.id, a.decision, a.rejection_reason, a.created_at, a.admin_id,
            admin.full_name AS admin_name
     FROM public.building_payment_audits a
     JOIN public.users admin ON admin.id = a.admin_id
     WHERE a.payment_id = $1 ORDER BY a.created_at DESC`, [paymentId],
  );
  return { ...rows[0], audit_history: auditRows };
}

async function decidePayment(paymentId, adminId, decision, rejectionReason = null) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: identityRows } = await client.query(
      `SELECT building_id FROM public.building_payments WHERE id = $1`, [paymentId],
    );
    if (!identityRows[0]) { const error = new Error('Payment submission was not found.'); error.statusCode = 404; throw error; }
    const { rows: buildingRows } = await client.query(
      `SELECT owner_id, building_name, building_status FROM public.buildings WHERE id = $1 FOR UPDATE`,
      [identityRows[0].building_id],
    );
    if (!buildingRows[0]) { const error = new Error('Building was not found.'); error.statusCode = 404; throw error; }
    const { rows: paymentRows } = await client.query(
      `SELECT id, building_id, owner_id, payment_status, utr_number
       FROM public.building_payments WHERE id = $1 FOR UPDATE`, [paymentId],
    );
    const payment = paymentRows[0];
    if (!payment || payment.payment_status !== 'PENDING' || !payment.utr_number || payment.owner_id !== buildingRows[0].owner_id) {
      const error = new Error('This payment submission has already been reviewed.'); error.statusCode = 409; throw error;
    }
    if (buildingRows[0].building_status !== 'PENDING_ACTIVATION') {
      const error = new Error('Only a pending activation building can be reviewed for registration payment.'); error.statusCode = 409; throw error;
    }
    const nextStatus = decision === 'APPROVED' ? 'PAID' : 'REJECTED';
    const { rows: updatedRows } = await client.query(
      `UPDATE public.building_payments
       SET payment_status = $2, verified_by = $3, verified_at = CURRENT_TIMESTAMP,
           rejection_reason = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND payment_status = 'PENDING'
       RETURNING id, building_id, amount, currency, utr_number, payment_status, submitted_at,
         verified_at, verified_by, rejection_reason, created_at, updated_at`,
      [paymentId, nextStatus, adminId, rejectionReason],
    );
    if (!updatedRows[0]) { const error = new Error('This payment submission has already been reviewed.'); error.statusCode = 409; throw error; }
    const buildingUpdate = await client.query(
      `UPDATE public.buildings
       SET payment_status = $2, building_status = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND building_status = 'PENDING_ACTIVATION'`,
      [payment.building_id, decision === 'APPROVED' ? 'PAID' : 'PENDING', decision === 'APPROVED' ? 'ACTIVE' : 'PENDING_ACTIVATION'],
    );
    if (buildingUpdate.rowCount !== 1) { const error = new Error('Building status changed while reviewing payment.'); error.statusCode = 409; throw error; }
    await client.query(
      `INSERT INTO public.building_payment_audits (payment_id, admin_id, decision, rejection_reason)
       VALUES ($1, $2, $3, $4)`, [paymentId, adminId, decision, rejectionReason],
    );
    await client.query(
      `INSERT INTO public.owner_notifications (owner_id, building_id, payment_id, notification_type, title, message)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [payment.owner_id, payment.building_id, paymentId,
        decision === 'APPROVED' ? 'PAYMENT_APPROVED' : 'PAYMENT_REJECTED',
        decision === 'APPROVED' ? 'Building payment approved' : 'Building payment rejected',
        decision === 'APPROVED'
          ? `${buildingRows[0].building_name}: payment verified and building is now Active.`
          : `${buildingRows[0].building_name}: payment rejected. Reason: ${rejectionReason}`],
    );
    await client.query('COMMIT');
    return updatedRows[0];
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { client.release(); }
}

module.exports = {
  createOwnerPayment,
  getOwnerPaymentConfigTarget,
  listOwnerPayments,
  findOwnerProof,
  findAdminProof,
  getDashboard,
  listAdminPayments,
  getAdminPayment,
  decidePayment,
};
