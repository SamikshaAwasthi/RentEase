const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_BUILDING_STATUSES = new Set(['ALL', 'ACTIVE', 'PENDING_ACTIVATION', 'INACTIVE']);

function fail(res, message) { return res.status(400).json({ status: 'error', message }); }

function validateListQuery(req, res, next) {
  const limit = Number(req.query.limit || 50);
  const offset = Number(req.query.offset || 0);
  const search = req.query.search || '';
  if (typeof search !== 'string' || search.length > 120) return fail(res, 'search must be at most 120 characters.');
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) {
    return fail(res, 'limit must be 1 to 100 and offset must be a non-negative integer.');
  }
  req.search = search.trim();
  req.page = { limit, offset };
  return next();
}

function validateBuildingList(req, res, next) {
  const status = req.query.status || 'ALL';
  if (typeof status !== 'string' || !ALLOWED_BUILDING_STATUSES.has(status)) return fail(res, 'status must be ALL, ACTIVE, PENDING_ACTIVATION, or INACTIVE.');
  req.buildingStatus = status;
  return validateListQuery(req, res, next);
}

function validateResourceId(req, res, next) {
  if (!UUID_PATTERN.test(req.params.id || '')) return fail(res, 'A valid resource ID is required.');
  return next();
}

function validateBuildingStatusChange(req, res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || Object.keys(req.body).some((key) => key !== 'reason')) {
    return fail(res, 'Only a reason can be submitted.');
  }
  if (typeof req.body.reason !== 'string' || !req.body.reason.trim() || req.body.reason.trim().length > 500) {
    return fail(res, 'A reason is required and must be at most 500 characters.');
  }
  req.body.reason = req.body.reason.trim();
  return next();
}

module.exports = { validateListQuery, validateBuildingList, validateResourceId, validateBuildingStatusChange };
