const buildingService = require('../services/buildingService');

async function create(req, res, next) {
  try {
    const building = await buildingService.create(req.user.id, req.idempotencyKey, req.body);
    res.status(201).json({ status: 'success', building });
  } catch (error) { next(error); }
}

async function list(req, res, next) {
  try { res.status(200).json({ status: 'success', buildings: await buildingService.list(req.user.id) }); }
  catch (error) { next(error); }
}

async function get(req, res, next) {
  try { res.status(200).json({ status: 'success', building: await buildingService.get(req.user.id, req.params.id) }); }
  catch (error) { next(error); }
}

module.exports = { create, list, get };
