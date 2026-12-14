const express = require('express');
const userController = require('../controllers/userController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('USER'));

router.get('/stores', userController.listStores);
router.post('/stores/:storeId/rating', userController.submitRating);
router.put('/stores/:storeId/rating', userController.updateRating);

module.exports = router;
