const express = require('express');
const controller = require('../controllers/notificationController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { validateResourceId } = require('../validations/adminValidation');

const router = express.Router();
router.use(authenticateToken, authorizeRoles('OWNER'));
router.get('/', controller.list);
router.patch('/:id/read', validateResourceId, controller.markRead);

module.exports = router;
