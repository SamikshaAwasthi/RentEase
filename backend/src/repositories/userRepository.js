const { pool } = require('../config/database');

const SAFE_USER_COLUMNS = `
  id, full_name, email, mobile_number, role, is_active, created_at, updated_at
`;

async function createOwner({ fullName, email, mobileNumber, passwordHash }) {
  const { rows } = await pool.query(
    `INSERT INTO public.users (full_name, email, mobile_number, password_hash, role)
     VALUES ($1, $2, $3, $4, $5::public.user_role)
     RETURNING ${SAFE_USER_COLUMNS}`,
    [fullName, email, mobileNumber, passwordHash, 'OWNER'],
  );
  return rows[0];
}

async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id
     FROM public.users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [email],
  );
  return rows[0] || null;
}

async function emailExistsForAnotherUser(email, userId) {
  const { rows } = await pool.query(
    `SELECT id
     FROM public.users
     WHERE LOWER(email) = LOWER($1) AND id <> $2
     LIMIT 1`,
    [email, userId],
  );
  return rows.length > 0;
}

async function mobileNumberExistsForAnotherUser(mobileNumber, userId) {
  const { rows } = await pool.query(
    `SELECT id
     FROM public.users
     WHERE mobile_number = $1 AND id <> $2
     LIMIT 1`,
    [mobileNumber, userId],
  );
  return rows.length > 0;
}

async function updateOwnerProfile(userId, { fullName, email, mobileNumber }) {
  const { rows } = await pool.query(
    `UPDATE public.users
     SET full_name = $2,
         email = $3,
         mobile_number = $4,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND role = 'OWNER'::public.user_role
     RETURNING ${SAFE_USER_COLUMNS}`,
    [userId, fullName, email, mobileNumber],
  );
  return rows[0] || null;
}

async function findByMobileNumber(mobileNumber) {
  const { rows } = await pool.query(
    `SELECT ${SAFE_USER_COLUMNS}, password_hash
     FROM public.users
     WHERE mobile_number = $1
     LIMIT 1`,
    [mobileNumber],
  );
  return rows[0] || null;
}

async function findByEmailForLogin(email) {
  const { rows } = await pool.query(
    `SELECT ${SAFE_USER_COLUMNS}, password_hash FROM public.users WHERE LOWER(email) = LOWER($1) LIMIT 1`, [email],
  );
  return rows[0] || null;
}

async function findById(id) {
  const { rows } = await pool.query(
    `SELECT ${SAFE_USER_COLUMNS}
     FROM public.users
     WHERE id = $1
     LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

module.exports = {
  createOwner,
  findByEmail,
  emailExistsForAnotherUser,
  mobileNumberExistsForAnotherUser,
  updateOwnerProfile,
  findByMobileNumber,
  findByEmailForLogin,
  findById,
};
