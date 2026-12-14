const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/stats', adminController.getDashboardStats);
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetails);
router.post('/users', adminController.createUser);
router.get('/store-owners', adminController.listStoreOwners);
router.get('/stores', adminController.listStores);
router.post('/stores', adminController.createStore);

module.exports = router;
