const router = require('express').Router();
const c = require('../controllers/orderController');
const { protect } = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');

router.use(protect);

router.get('/', c.getMyOrders);
router.post('/', c.createOrder);
router.get('/admin/all', adminOnly, c.getAllOrders);
router.get('/:id', c.getOrder);
router.put('/:id/status', adminOnly, c.updateOrderStatus);

module.exports = router;
