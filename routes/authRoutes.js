const express = require('express');
const { body } = require('express-validator');
const auth = require('../controllers/authController');
const { requireAuth, requireGuest } = require('../middleware/auth');
const validate = require('../middleware/validation');

const router = express.Router();

router.get('/login', requireGuest, auth.loginPage);
router.post('/login', requireGuest, [
  body('email').trim().isEmail().withMessage('Enter a valid email address.'),
  body('password').isLength({ min: 1, max: 72 }).withMessage('Enter a valid password.')
], validate, auth.login);
router.get('/register', requireGuest, auth.registerPage);
router.post('/register', requireGuest, [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
  body('email').trim().isEmail().withMessage('Enter a valid email address.'),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters.')
    .bail().custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('Password must not exceed 72 bytes.'),
  body('date_of_birth').optional({ checkFalsy: true }).isDate().withMessage('Enter a valid date of birth.')
], validate, auth.register);
router.post('/logout', requireAuth, auth.logout);

router.get('/api/profile', requireAuth, auth.getProfile);
router.put('/api/profile', requireAuth, [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
  body('date_of_birth').optional({ checkFalsy: true }).isDate().withMessage('Enter a valid date of birth.'),
  body('height_cm').optional({ checkFalsy: true }).isFloat({ min: 50, max: 260 }).withMessage('Height must be between 50 and 260 cm.'),
  body('current_weight_kg').optional({ checkFalsy: true }).isFloat({ min: 20, max: 500 }).withMessage('Weight must be between 20 and 500 kg.'),
  body('activity_level').isIn(['sedentary', 'light', 'moderate', 'active', 'very_active']).withMessage('Select a valid activity level.'),
  body('dietary_preferences').optional({ checkFalsy: true }).isLength({ max: 255 }).withMessage('Dietary preferences must be 255 characters or fewer.'),
  body('water_target_ml').isInt({ min: 250, max: 10000 }).withMessage('Water target must be from 250 to 10,000 ml.')
], validate, auth.updateProfile);
router.put('/api/password', requireAuth, [
  body('current_password').notEmpty().withMessage('Enter your current password.'),
  body('new_password').isLength({ min: 8, max: 72 }).withMessage('New password must be at least 8 characters.')
    .bail().custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('New password must not exceed 72 bytes.')
], validate, auth.changePassword);

module.exports = router;
