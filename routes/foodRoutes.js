const express = require('express');
const { body, param } = require('express-validator');
const food = require('../controllers/foodController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validation');

const router = express.Router();
const foodValidation = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Food name must be between 2 and 120 characters.'),
  body('category').trim().isLength({ min: 2, max: 60 }).withMessage('Enter a food category.'),
  body('serving_quantity').isFloat({ min: 0.01, max: 10000 }).withMessage('Enter a valid serving quantity.'),
  body('serving_unit').trim().isLength({ min: 1, max: 30 }).withMessage('Enter a serving unit.'),
  ...['calories', 'protein_g', 'carbohydrates_g', 'fat_g', 'fibre_g'].map((field) =>
    body(field).isFloat({ min: 0, max: 10000 }).withMessage(`Enter a valid ${field.replace('_g', '').replace('_', ' ')} value.`)
  )
];

router.get('/api/foods', requireAuth, food.list);
router.post('/api/foods', requireAuth, foodValidation, validate, food.create);
router.put('/api/foods/:id', requireAuth, param('id').isInt({ min: 1 }), foodValidation, validate, food.update);
router.delete('/api/foods/:id', requireAuth, param('id').isInt({ min: 1 }), validate, food.remove);

module.exports = router;
