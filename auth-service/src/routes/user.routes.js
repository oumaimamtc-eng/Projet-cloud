const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { getAllUsers, getUserById, updateUser, deleteUser, blockUser, unblockUser, changePassword } = require('../controllers/user.controller');

router.use(authenticate);

router.get('/', authorize('admin'), getAllUsers);

router.get('/:id', getUserById);

router.put('/:id', updateUser);

router.delete('/:id', authorize('admin'), deleteUser);

router.patch('/:id/block',   authorize('admin'), blockUser);
router.patch('/:id/unblock', authorize('admin'), unblockUser);

router.put('/:id/change-password', changePassword);

module.exports = router;
