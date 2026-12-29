const service = require('../services/notificationService');

async function list(req, res, next) {
  try {
    const limit = Number(req.query.limit || 50);
    const offset = Number(req.query.offset || 0);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0) {
      return res.status(400).json({ status: 'error', message: 'limit must be 1 to 100 and offset must be a non-negative integer.' });
    }
    const result = await service.listForOwner(req.user.id, limit, offset);
    res.status(200).json({ status: 'success', ...result, limit, offset });
  } catch (error) { next(error); }
}

async function markRead(req, res, next) {
  try {
    res.status(200).json({ status: 'success', notification: await service.markRead(req.params.id, req.user.id) });
  } catch (error) { next(error); }
}

module.exports = { list, markRead };
