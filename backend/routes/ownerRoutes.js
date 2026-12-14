const express = require('express');
const ownerController = require('../controllers/ownerController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('STORE_OWNER'));

router.get('/dashboard', ownerController.getDashboard);

module.exports = router;
