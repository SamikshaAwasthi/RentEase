const express = require('express');
const authController = require('../controllers/authController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { validateLogin, validateOwnerRegistration, validateProfileUpdate } = require('../validations/authValidation');

const router = express.Router();

router.post('/register-owner', validateOwnerRegistration, authController.registerOwner);
router.post('/login', validateLogin, authController.login);
router.get('/me', authenticateToken, authController.getMe);
router.patch('/me', authenticateToken, authorizeRoles('OWNER'), validateProfileUpdate, authController.updateMe);
router.post('/logout', authenticateToken, authController.logout);

module.exports = router;
