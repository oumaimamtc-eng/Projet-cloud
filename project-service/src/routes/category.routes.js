const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { getCategories, createCategory, updateCategory, deleteCategory } = require('../controllers/category.controller');

router.use(authenticate);
router.get('/', getCategories);
router.post('/', authorize('admin', 'member'), createCategory);
router.put('/:id', authorize('admin'), updateCategory);
router.delete('/:id', authorize('admin'), deleteCategory);

module.exports = router;
