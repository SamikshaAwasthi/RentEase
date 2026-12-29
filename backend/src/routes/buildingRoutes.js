const express = require('express');
const controller = require('../controllers/buildingController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { validateCreateBuilding, validateBuildingId } = require('../validations/buildingValidation');
const paymentController = require('../controllers/paymentController');
const { validateSubmitPayment, validateOwnerProofId } = require('../validations/paymentValidation');

const router = express.Router();
router.use(authenticateToken, authorizeRoles('OWNER'));
router.post('/', validateCreateBuilding, controller.create);
router.get('/', controller.list);
router.get('/:id/payment-config', validateBuildingId, paymentController.getConfig);
router.get('/:id/payments', validateBuildingId, paymentController.listOwner);
router.post('/:id/payments', validateBuildingId, validateSubmitPayment, paymentController.submit);
router.get('/:id/payments/:paymentId/proof', validateBuildingId, validateOwnerProofId, paymentController.ownerProof);
router.get('/:id/status', validateBuildingId, controller.get);
router.get('/:id', validateBuildingId, controller.get);

module.exports = router;
