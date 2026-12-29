const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(res, message) {
  return res.status(400).json({ status: 'error', message });
}

function validateCreateBuilding(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(res, 'Request body must be a JSON object.');
  const allowed = new Set(['building_name', 'property_type', 'address', 'city', 'state', 'pincode', 'total_floors', 'total_units']);
  if (Object.keys(body).some((key) => !allowed.has(key))) return fail(res, 'The request contains unsupported building fields.');
  for (const [key, max] of [['building_name', 120], ['address', 250], ['city', 100], ['state', 100]]) {
    if (typeof body[key] !== 'string' || !body[key].trim() || body[key].trim().length > max) return fail(res, `${key} is required and must be at most ${max} characters.`);
    body[key] = body[key].trim();
  }
  if (!['RESIDENTIAL', 'COMMERCIAL'].includes(body.property_type)) return fail(res, 'property_type must be RESIDENTIAL or COMMERCIAL.');
  if (typeof body.pincode !== 'string' || !/^\d{6}$/.test(body.pincode.trim())) return fail(res, 'pincode must contain exactly 6 digits.');
  body.pincode = body.pincode.trim();
  for (const key of ['total_floors', 'total_units']) {
    if (!Number.isSafeInteger(body[key]) || body[key] <= 0 || body[key] > 10000) return fail(res, `${key} must be a positive whole number.`);
  }
  const requestKey = req.get('idempotency-key');
  if (!requestKey || !UUID_PATTERN.test(requestKey)) return fail(res, 'A valid Idempotency-Key header is required.');
  req.idempotencyKey = requestKey.toLowerCase();
  return next();
}

function validateBuildingId(req, res, next) {
  if (!UUID_PATTERN.test(req.params.id || '')) return fail(res, 'A valid building ID is required.');
  return next();
}

module.exports = { validateCreateBuilding, validateBuildingId };
