const router = require('express').Router();
const c = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');

// Public (browsing)
router.get('/', c.getProducts);
router.get('/categories', c.getCategories); 
router.get('/:id/related', c.getRelated);
router.get('/:id', c.getProduct);

// Admin only: logged in (protect) AND role === 'admin' (adminOnly)
router.post('/', protect, adminOnly, c.createProduct);
router.put('/:id', protect, adminOnly, c.updateProduct);
router.delete('/:id', protect, adminOnly, c.deleteProduct);

module.exports = router;
