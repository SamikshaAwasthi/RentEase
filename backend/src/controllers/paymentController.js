const paymentService = require('../services/paymentService');

async function getConfig(req, res, next) {
  try { res.status(200).json({ status: 'success', payment: await paymentService.getConfig(req.user.id, req.params.id) }); }
  catch (error) { next(error); }
}
async function submit(req, res, next) {
  try {
    const payment = await paymentService.submit(req.user.id, req.params.id, req.body.utr_number, req.body.transaction_id,
      req.body.transaction_date, req.body.proof_base64, req.body.proof_mime_type);
    res.status(201).json({ status: 'success', message: 'Payment submitted. Awaiting admin verification.', payment });
  } catch (error) { next(error); }
}
async function listOwner(req, res, next) {
  try { res.status(200).json({ status: 'success', payments: await paymentService.listOwner(req.user.id, req.params.id) }); }
  catch (error) { next(error); }
}
async function ownerProof(req, res, next) {
  try {
    const proof = await paymentService.ownerProof(req.params.paymentId, req.user.id);
    res.set({ 'Content-Type': proof.payment_proof_mime_type, 'Content-Length': proof.payment_proof_size, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.status(200).send(proof.payment_proof_data);
  } catch (error) { next(error); }
}
async function dashboard(_req, res, next) {
  try { res.status(200).json({ status: 'success', dashboard: await paymentService.dashboard() }); }
  catch (error) { next(error); }
}
async function listAdmin(req, res, next) {
  try {
    const result = await paymentService.listAdmin(req.paymentStatus, req.page.limit, req.page.offset, req.search);
    res.status(200).json({ status: 'success', ...result, limit: req.page.limit, offset: req.page.offset });
  } catch (error) { next(error); }
}
async function getAdmin(req, res, next) {
  try { res.status(200).json({ status: 'success', payment: await paymentService.getAdmin(req.params.id) }); }
  catch (error) { next(error); }
}
async function adminProof(req, res, next) {
  try {
    const proof = await paymentService.adminProof(req.params.id);
    res.set({ 'Content-Type': proof.payment_proof_mime_type, 'Content-Length': proof.payment_proof_size, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.status(200).send(proof.payment_proof_data);
  } catch (error) { next(error); }
}
async function approve(req, res, next) {
  try {
    const payment = await paymentService.approve(req.params.id, req.user.id);
    res.status(200).json({ status: 'success', message: 'Payment approved and building activated.', payment, building_status: 'ACTIVE' });
  } catch (error) { next(error); }
}
async function reject(req, res, next) {
  try {
    const payment = await paymentService.reject(req.params.id, req.user.id, req.body.rejection_reason);
    res.status(200).json({ status: 'success', message: 'Payment rejected. The owner may submit a new payment attempt.', payment, building_status: 'PENDING_ACTIVATION' });
  } catch (error) { next(error); }
}

module.exports = { getConfig, submit, listOwner, ownerProof, dashboard, listAdmin, getAdmin, adminProof, approve, reject };
