const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UTR_PATTERN = /^[A-Za-z0-9/-]{6,30}$/;

function fail(res, message) {
  return res.status(400).json({ status: 'error', message });
}

function validateSubmitPayment(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(res, 'Request body must be a JSON object.');
  if (Object.keys(body).some((key) => !['utr_number', 'transaction_id', 'transaction_date', 'proof_base64', 'proof_mime_type'].includes(key))) return fail(res, 'The request contains unsupported payment fields.');
  if (typeof body.utr_number !== 'string' || !UTR_PATTERN.test(body.utr_number.trim())) {
    return fail(res, 'utr_number must be 6 to 30 letters, digits, slashes, or hyphens.');
  }
  if (typeof body.transaction_id !== 'string' || !/^[A-Za-z0-9/-]{6,100}$/.test(body.transaction_id.trim())) {
    return fail(res, 'transaction_id must be 6 to 100 letters, digits, slashes, or hyphens.');
  }
  const transactionDate = typeof body.transaction_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.transaction_date)
    ? new Date(`${body.transaction_date}T00:00:00.000Z`)
    : null;
  if (!transactionDate || Number.isNaN(transactionDate.getTime()) ||
      transactionDate.toISOString().slice(0, 10) !== body.transaction_date ||
      body.transaction_date > new Date().toISOString().slice(0, 10)) {
    return fail(res, 'transaction_date must be a valid date in YYYY-MM-DD format and cannot be in the future.');
  }
  if (typeof body.proof_base64 !== 'string' || body.proof_base64.length < 8 || body.proof_base64.length > 6990508) {
    return fail(res, 'A payment screenshot up to 5 MB is required.');
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(body.proof_mime_type)) {
    return fail(res, 'Payment proof must be a JPEG, PNG, or WebP image.');
  }
  req.body.utr_number = body.utr_number.trim().toUpperCase();
  req.body.transaction_id = body.transaction_id.trim();
  return next();
}

function validatePaymentId(req, res, next) {
  if (!UUID_PATTERN.test(req.params.id || '')) return fail(res, 'A valid payment ID is required.');
  return next();
}

function validateOwnerProofId(req, res, next) {
  if (!UUID_PATTERN.test(req.params.paymentId || '')) return fail(res, 'A valid payment ID is required.');
  return next();
}

function validatePaymentStatus(req, res, next) {
  const status = req.query.status || 'PENDING';
  if (!['PENDING', 'PAID', 'REJECTED', 'ALL'].includes(status)) return fail(res, 'status must be PENDING, PAID, REJECTED, or ALL.');
  req.paymentStatus = status;
  const limit = Number(req.query.limit || 50);
  const offset = Number(req.query.offset || 0);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) {
    return fail(res, 'limit must be 1 to 100 and offset must be a non-negative integer.');
  }
  req.page = { limit, offset };
  if (typeof req.query.search !== 'undefined' && (typeof req.query.search !== 'string' || req.query.search.length > 120)) {
    return fail(res, 'search must be at most 120 characters.');
  }
  req.search = (req.query.search || '').trim();
  return next();
}

function validateRejectPayment(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some((key) => key !== 'rejection_reason')) {
    return fail(res, 'Only rejection_reason can be submitted.');
  }
  if (typeof body.rejection_reason !== 'string' || !body.rejection_reason.trim() || body.rejection_reason.trim().length > 500) {
    return fail(res, 'rejection_reason is required and must be at most 500 characters.');
  }
  req.body.rejection_reason = body.rejection_reason.trim();
  return next();
}

module.exports = { validateSubmitPayment, validatePaymentId, validateOwnerProofId, validatePaymentStatus, validateRejectPayment };
