const adminService = require('../services/adminService');

async function listOwners(req, res, next) {
  try { res.status(200).json({ status: 'success', ...await adminService.listOwners(req.search, req.page.limit, req.page.offset), ...req.page }); }
  catch (error) { next(error); }
}
async function getOwner(req, res, next) {
  try { res.status(200).json({ status: 'success', owner: await adminService.getOwner(req.params.id) }); }
  catch (error) { next(error); }
}
async function listBuildings(req, res, next) {
  try { res.status(200).json({ status: 'success', ...await adminService.listBuildings(req.search, req.buildingStatus, req.page.limit, req.page.offset), ...req.page }); }
  catch (error) { next(error); }
}
async function getBuilding(req, res, next) {
  try { res.status(200).json({ status: 'success', building: await adminService.getBuilding(req.params.id) }); }
  catch (error) { next(error); }
}

async function disableBuilding(req, res, next) {
  try {
    const building = await adminService.changeBuildingStatus(req.params.id, req.user.id, 'DISABLED', req.body.reason);
    res.status(200).json({ status: 'success', message: 'Building disabled.', building });
  } catch (error) { next(error); }
}

async function reenableBuilding(req, res, next) {
  try {
    const building = await adminService.changeBuildingStatus(req.params.id, req.user.id, 'REENABLED', req.body.reason);
    res.status(200).json({ status: 'success', message: 'Building re-enabled.', building });
  } catch (error) { next(error); }
}

module.exports = { listOwners, getOwner, listBuildings, getBuilding, disableBuilding, reenableBuilding };
