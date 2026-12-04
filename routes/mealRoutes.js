const express = require('express');
const { body, param } = require('express-validator');
const meal = require('../controllers/mealController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validation');

const router = express.Router();
const mealValidation = [
  body('meal_date').isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('Choose a valid meal date.'),
  body('meal_type').isIn(['breakfast', 'lunch', 'dinner', 'snack']).withMessage('Choose a valid meal type.'),
  body('notes').optional({ checkFalsy: true }).isLength({ max: 500 }).withMessage('Meal notes must be 500 characters or fewer.'),
  body('entries').isArray({ min: 1, max: 30 }).withMessage('Add at least one food to your meal.'),
  body('entries.*.food_id').isInt({ min: 1 }).withMessage('Choose a valid food.'),
  body('entries.*.quantity').isFloat({ min: 0.01, max: 1000 }).withMessage('Enter a valid portion quantity.')
];

router.get('/api/meals', requireAuth, meal.list);
router.post('/api/meals', requireAuth, mealValidation, validate, meal.save);
router.put('/api/meals/:id', requireAuth, param('id').isInt({ min: 1 }), mealValidation, validate, meal.save);
router.delete('/api/meals/:id', requireAuth, param('id').isInt({ min: 1 }), validate, meal.remove);

module.exports = router;
