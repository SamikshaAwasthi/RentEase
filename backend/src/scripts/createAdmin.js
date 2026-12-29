require('dotenv').config();

const readline = require('node:readline');
const bcrypt = require('bcrypt');
const { pool } = require('../config/database');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => { rl.close(); resolve(answer.trim()); }));
}

function askPassword(question) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.reject(new Error('Admin provisioning requires an interactive terminal so the password is not echoed.'));
  }
  return new Promise((resolve, reject) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let settled = false;
    // readline still handles editing and Enter in Windows terminals; silence its echo path.
    rl._writeToOutput = () => {};
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      rl.close();
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    rl.once('SIGINT', () => finish(new Error('Provisioning cancelled.')));
    rl.once('close', () => finish(new Error('Password input ended before Enter was pressed.')));
    process.stdout.write(question);
    rl.question('', (answer) => finish(null, answer));
  });
}

function validatePassword(password, confirmation) {
  const bytes = Buffer.byteLength(password, 'utf8');
  if (bytes === 0) throw new Error('Password cannot be empty.');
  if (Buffer.byteLength(confirmation, 'utf8') === 0) throw new Error('Password confirmation cannot be empty.');
  if (bytes < 12 || bytes > 72) throw new Error('Password must contain 12-72 UTF-8 bytes.');
  if (password !== confirmation) throw new Error('Passwords do not match.');
}

function validateFullName(fullName) {
  const normalized = typeof fullName === 'string' ? fullName.trim() : '';
  if (!normalized) throw new Error('Admin full name cannot be empty.');
  if (normalized.length > 100) throw new Error('Admin full name must be at most 100 characters.');
  return normalized;
}

function validateEmail(email) {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalized) throw new Error('Admin email cannot be empty.');
  if (normalized.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('Enter a valid admin email address (maximum 150 characters).');
  }
  return normalized;
}

function validateIndianMobileNumber(mobileNumber) {
  const normalized = typeof mobileNumber === 'string' ? mobileNumber.trim() : '';
  if (!normalized) throw new Error('Admin mobile number cannot be empty.');
  if (!/^[6-9]\d{9}$/.test(normalized)) {
    throw new Error('Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
  }
  return normalized;
}

async function main() {
  let client;
  try {
    const fullName = validateFullName(await ask('Admin full name: '));
    const email = validateEmail(await ask('Admin email: '));
    const mobileNumber = validateIndianMobileNumber(await ask('Admin mobile number: '));
    const password = await askPassword('Admin password (input hidden): ');
    validatePassword(password, password);
    const confirmation = await askPassword('Confirm password (input hidden): ');
    validatePassword(password, confirmation);

    const passwordHash = await bcrypt.hash(password, 12);
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('rentease:first-admin-provision'))");
    const existing = await client.query("SELECT 1 FROM public.users WHERE role = 'ADMIN'::public.user_role LIMIT 1");
    if (existing.rowCount > 0) throw new Error('An ADMIN account already exists; this first-admin command made no changes.');
    await client.query(
      `INSERT INTO public.users (full_name, email, mobile_number, password_hash, role)
       VALUES ($1, $2, $3, $4, 'ADMIN'::public.user_role)`,
      [fullName, email, mobileNumber, passwordHash],
    );
    await client.query('COMMIT');
    console.log('First ADMIN account provisioned. No password was displayed or stored in source.');
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(error.message || 'Admin provisioning failed.');
    if (error.code) console.error(`Database error code: ${error.code}`);
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

if (require.main === module) main();

module.exports = { askPassword, validateEmail, validateFullName, validateIndianMobileNumber, validatePassword };
