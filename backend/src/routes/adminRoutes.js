const express = require('express');
const controller = require('../controllers/paymentController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { validatePaymentId, validatePaymentStatus, validateRejectPayment } = require('../validations/paymentValidation');
const adminController = require('../controllers/adminController');
const { validateListQuery, validateBuildingList, validateResourceId, validateBuildingStatusChange } = require('../validations/adminValidation');

const router = express.Router();
router.use(authenticateToken, authorizeRoles('ADMIN'));
router.get('/dashboard', controller.dashboard);
router.get('/owners', validateListQuery, adminController.listOwners);
router.get('/owners/:id', validateResourceId, adminController.getOwner);
router.get('/buildings', validateBuildingList, adminController.listBuildings);
router.get('/buildings/:id', validateResourceId, adminController.getBuilding);
router.post('/buildings/:id/disable', validateResourceId, validateBuildingStatusChange, adminController.disableBuilding);
router.post('/buildings/:id/reenable', validateResourceId, validateBuildingStatusChange, adminController.reenableBuilding);
router.get('/payments', validatePaymentStatus, controller.listAdmin);
router.get('/payments/:id', validatePaymentId, controller.getAdmin);
router.get('/payments/:id/proof', validatePaymentId, controller.adminProof);
router.post('/payments/:id/approve', validatePaymentId, controller.approve);
router.post('/payments/:id/reject', validatePaymentId, validateRejectPayment, controller.reject);

module.exports = router;
