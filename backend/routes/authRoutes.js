const router = require('express').Router();
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateRequest');
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many attempts. Try again later.' } });
const email = body('email').isEmail().withMessage('Enter a valid email').normalizeEmail();
const password = body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  .matches(/[A-Za-z]/).withMessage('Password needs a letter').matches(/\d/).withMessage('Password needs a number');

router.post('/register', limiter, body('name').trim().notEmpty().withMessage('Name is required'), email,
  body('phone').optional({ checkFalsy: true }).trim().isLength({ min: 7, max: 20 }).withMessage('Enter a valid phone number'), password, validate, c.register);
router.post('/login', limiter, email, body('password').notEmpty().withMessage('Password is required'), validate, c.login);
router.post('/logout', c.logout);
router.get('/me', protect, c.me);
router.put('/me', protect, body('name').optional().trim().notEmpty(), validate, c.updateProfile);
router.post('/forgot-password', limiter, email, validate, c.forgotPassword);
router.post('/reset-password', limiter, body('token').notEmpty(), password, validate, c.resetPassword);
module.exports = router;
