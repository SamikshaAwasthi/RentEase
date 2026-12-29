const repository = require('../repositories/adminRepository');

function httpError(statusCode, message) {
  const error = new Error(message); error.statusCode = statusCode; return error;
}

async function listOwners(search, limit, offset) { return repository.listOwners(search, limit, offset); }
async function getOwner(ownerId) {
  const owner = await repository.getOwner(ownerId);
  if (!owner) throw httpError(404, 'Owner was not found.');
  return owner;
}
async function listBuildings(search, status, limit, offset) { return repository.listBuildings(search, status, limit, offset); }
async function getBuilding(buildingId) {
  const building = await repository.getBuilding(buildingId);
  if (!building) throw httpError(404, 'Building was not found.');
  return building;
}

async function changeBuildingStatus(buildingId, adminId, action, reason) {
  return repository.changeBuildingStatus(buildingId, adminId, action, reason);
}

module.exports = { listOwners, getOwner, listBuildings, getBuilding, changeBuildingStatus };
