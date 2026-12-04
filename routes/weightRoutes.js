const express = require('express');
const { body, param } = require('express-validator');
const weight = require('../controllers/weightController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validation');

const router = express.Router();

router.get('/api/weight', requireAuth, weight.list);
router.post('/api/weight', requireAuth, [
  body('recorded_on').isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('Choose a valid date.'),
  body('weight_kg').isFloat({ min: 20, max: 500 }).withMessage('Weight must be between 20 and 500 kg.'),
  body('notes').optional({ checkFalsy: true }).isLength({ max: 300 }).withMessage('Notes must be 300 characters or fewer.')
], validate, weight.create);
router.delete('/api/weight/:id', requireAuth, param('id').isInt({ min: 1 }), validate, weight.remove);

module.exports = router;
