const repository = require('../repositories/buildingRepository');

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function safeBuilding(building) {
  const { owner_id: _ownerId, ...safe } = building;
  return safe;
}

async function create(ownerId, requestKey, input) {
  const existing = await repository.findByRequestKey(ownerId, requestKey);
  if (existing) return safeBuilding(existing);
  try {
    return safeBuilding(await repository.create(ownerId, requestKey, input));
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'buildings_owner_request_key_unique') {
      const duplicate = await repository.findByRequestKey(ownerId, requestKey);
      if (duplicate) return safeBuilding(duplicate);
    }
    throw error;
  }
}

async function list(ownerId) {
  return (await repository.listByOwner(ownerId)).map(safeBuilding);
}

async function get(ownerId, id) {
  const building = await repository.findByIdForOwner(id, ownerId);
  if (!building) throw httpError(404, 'Building was not found.');
  return safeBuilding(building);
}

module.exports = { create, list, get };
