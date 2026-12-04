const express = require('express');
const { body, param } = require('express-validator');
const water = require('../controllers/waterController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validation');

const router = express.Router();

router.get('/api/water', requireAuth, water.list);
router.post('/api/water', requireAuth, [
  body('amount_ml').isInt({ min: 1, max: 5000 }).withMessage('Water amount must be from 1 to 5,000 ml.'),
  body('recorded_at').optional().isISO8601().withMessage('Choose a valid date and time.')
], validate, water.create);
router.delete('/api/water/:id', requireAuth, param('id').isInt({ min: 1 }), validate, water.remove);

module.exports = router;
