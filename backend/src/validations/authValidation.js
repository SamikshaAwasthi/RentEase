const { Buffer } = require('node:buffer');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_PATTERN = /^\+?[1-9]\d{7,14}$/;

function bodyObject(body) {
  return body && typeof body === 'object' && !Array.isArray(body);
}

function sendValidationError(res, message) {
  return res.status(400).json({ status: 'error', message });
}

function validateOwnerRegistration(req, res, next) {
  if (!bodyObject(req.body)) {
    return sendValidationError(res, 'Request body must be a JSON object.');
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'role')) {
    return sendValidationError(res, 'Role is assigned by the server.');
  }

  const { full_name: fullName, email, mobile_number: mobileNumber, password } = req.body;
  if ([fullName, email, mobileNumber, password].some((value) => value === undefined || value === null || value === '')) {
    return sendValidationError(res, 'full_name, email, mobile_number, and password are required.');
  }
  if (typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 100) {
    return sendValidationError(res, 'full_name must be between 1 and 100 characters.');
  }
  if (typeof email !== 'string' || email.trim().length > 150 || !EMAIL_PATTERN.test(email.trim())) {
    return sendValidationError(res, 'A valid email address of at most 150 characters is required.');
  }
  if (typeof mobileNumber !== 'string' || !MOBILE_PATTERN.test(mobileNumber.trim()) || mobileNumber.trim().length > 15) {
    return sendValidationError(res, 'mobile_number must be a valid international phone number.');
  }
  if (typeof password !== 'string' || password.length < 8) {
    return sendValidationError(res, 'password must contain at least 8 characters.');
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return sendValidationError(res, 'password must not exceed 72 UTF-8 bytes.');
  }

  req.body.full_name = fullName.trim();
  req.body.email = email.trim().toLowerCase();
  req.body.mobile_number = mobileNumber.trim();
  return next();
}

function validateLogin(req, res, next) {
  if (!bodyObject(req.body)) {
    return sendValidationError(res, 'Request body must be a JSON object.');
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'role')) {
    return sendValidationError(res, 'Role is determined by the account and cannot be supplied.');
  }

  const { mobile_number: mobileNumber, email, password } = req.body;
  const validMobile = typeof mobileNumber === 'string' && MOBILE_PATTERN.test(mobileNumber.trim()) && mobileNumber.trim().length <= 15;
  const validEmail = typeof email === 'string' && email.trim().length <= 150 && EMAIL_PATTERN.test(email.trim());
  if (Boolean(mobileNumber) === Boolean(email) || (mobileNumber && !validMobile) || (email && !validEmail)) {
    return sendValidationError(res, 'Provide a valid mobile_number or email.');
  }
  if (typeof password !== 'string' || password.length < 1 || Buffer.byteLength(password, 'utf8') > 72) {
    return sendValidationError(res, 'A valid password is required.');
  }

  if (validMobile) req.body.mobile_number = mobileNumber.trim();
  if (validEmail) req.body.email = email.trim().toLowerCase();
  return next();
}

function validateProfileUpdate(req, res, next) {
  if (!bodyObject(req.body)) {
    return sendValidationError(res, 'Request body must be a JSON object.');
  }
  const allowedFields = new Set(['full_name', 'email', 'mobile_number']);
  if (Object.keys(req.body).some((key) => !allowedFields.has(key))) {
    return sendValidationError(res, 'Only full_name, email, and mobile_number can be updated.');
  }

  const { full_name: fullName, email, mobile_number: mobileNumber } = req.body;
  if ([fullName, email, mobileNumber].some((value) => value === undefined || value === null || value === '')) {
    return sendValidationError(res, 'full_name, email, and mobile_number are required.');
  }
  if (typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 100) {
    return sendValidationError(res, 'full_name must be between 1 and 100 characters.');
  }
  if (typeof email !== 'string' || email.trim().length > 150 || !EMAIL_PATTERN.test(email.trim())) {
    return sendValidationError(res, 'A valid email address of at most 150 characters is required.');
  }
  if (typeof mobileNumber !== 'string' || !MOBILE_PATTERN.test(mobileNumber.trim()) || mobileNumber.trim().length > 15) {
    return sendValidationError(res, 'mobile_number must be a valid international phone number.');
  }

  req.body.full_name = fullName.trim();
  req.body.email = email.trim().toLowerCase();
  req.body.mobile_number = mobileNumber.trim();
  return next();
}

module.exports = { validateLogin, validateOwnerRegistration, validateProfileUpdate };
