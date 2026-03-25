const router = require('express').Router();
const { body } = require('express-validator');
const { register, login, refreshToken, logout, getMe, verifyToken } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validateRequest } = require('../middleware/validate.middleware');

router.post('/register', [
  body('username').trim().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  validateRequest,
], register);

router.post('/login', [
  body('identifier').notEmpty().withMessage('Email or username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validateRequest,
], login);

router.post('/refresh', refreshToken);

router.post('/logout', authenticate, logout);

router.get('/me', authenticate, getMe);

router.get('/verify', authenticate, verifyToken);

module.exports = router;
