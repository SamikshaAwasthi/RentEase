const { Buffer } = require('node:buffer');
const repository = require('../repositories/paymentRepository');
const { getOwnerPaymentConfig } = require('../config/paymentConfig');

function httpError(statusCode, message) {
  const error = new Error(message); error.statusCode = statusCode; return error;
}

async function getConfig(ownerId, buildingId) {
  const building = await repository.getOwnerPaymentConfigTarget(buildingId, ownerId);
  if (!building) throw httpError(404, 'Building was not found.');
  return { building_id: building.id, building_name: building.building_name, amount: building.registration_charge, currency: 'INR', ...getOwnerPaymentConfig(building.registration_charge, building.building_name) };
}

async function submit(ownerId, buildingId, utrNumber, transactionId, transactionDate, proofBase64, proofMimeType) {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(proofBase64 || '')) {
    throw httpError(400, 'Payment screenshot data is invalid.');
  }
  const proofBytes = Buffer.from(proofBase64, 'base64');
  if (!proofBytes.length || proofBytes.length > 5 * 1024 * 1024 || proofBytes.toString('base64') !== proofBase64) {
    throw httpError(400, 'Payment screenshot must be a valid image up to 5 MB.');
  }
  const imageValid = proofMimeType === 'image/jpeg'
    ? proofBytes[0] === 0xff && proofBytes[1] === 0xd8 && proofBytes[2] === 0xff
    : proofMimeType === 'image/png'
      ? proofBytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      : proofMimeType === 'image/webp'
        ? proofBytes.toString('ascii', 0, 4) === 'RIFF' && proofBytes.toString('ascii', 8, 12) === 'WEBP'
        : false;
  if (!imageValid) throw httpError(400, 'Payment screenshot content does not match its image type.');
  try { return await repository.createOwnerPayment(buildingId, ownerId, utrNumber, transactionId, transactionDate, proofBytes, proofMimeType); }
  catch (error) {
    if (error.code === '23505' && error.constraint === 'building_payments_utr_number_key') {
      throw httpError(409, 'This UTR has already been submitted.');
    }
    if (error.code === '23505' && error.constraint === 'building_payments_one_pending_per_building_idx') {
      throw httpError(409, 'A payment submission for this building is already awaiting review.');
    }
    if (error.code === '23505' && error.constraint === 'building_payments_transaction_id_unique_idx') {
      throw httpError(409, 'This transaction ID has already been submitted.');
    }
    throw error;
  }
}

async function listOwner(ownerId, buildingId) {
  const result = await repository.listOwnerPayments(buildingId, ownerId);
  if (result.length === 0) {
    const configTarget = await repository.getOwnerPaymentConfigTarget(buildingId, ownerId);
    if (!configTarget) throw httpError(404, 'Building was not found.');
  }
  return result;
}

async function dashboard() { return repository.getDashboard(); }
async function listAdmin(status, limit, offset, search) { return repository.listAdminPayments(status, limit, offset, search); }
async function getAdmin(paymentId) {
  const payment = await repository.getAdminPayment(paymentId);
  if (!payment) throw httpError(404, 'Payment submission was not found.');
  return payment;
}
async function approve(paymentId, adminId) { return repository.decidePayment(paymentId, adminId, 'APPROVED'); }
async function reject(paymentId, adminId, reason) { return repository.decidePayment(paymentId, adminId, 'REJECTED', reason); }
async function ownerProof(paymentId, ownerId) {
  const proof = await repository.findOwnerProof(paymentId, ownerId);
  if (!proof) throw httpError(404, 'Payment proof was not found.');
  return proof;
}
async function adminProof(paymentId) {
  const proof = await repository.findAdminProof(paymentId);
  if (!proof) throw httpError(404, 'Payment proof was not found.');
  return proof;
}

module.exports = { getConfig, submit, listOwner, dashboard, listAdmin, getAdmin, approve, reject, ownerProof, adminProof };
