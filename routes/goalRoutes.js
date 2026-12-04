const express = require('express');
const { body, param } = require('express-validator');
const goals = require('../controllers/goalController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validation');

const router = express.Router();
const goalValidation = ['calories', 'protein_g', 'carbohydrates_g', 'fat_g', 'fibre_g'].map((field) =>
  body(field).isFloat({ min: 0, max: 100000 }).withMessage(`Enter a valid ${field.replace('_g', '').replace('_', ' ')} target.`)
);
goalValidation.push(body('target_weight_kg').optional({ nullable: true, checkFalsy: true }).isFloat({ min: 20, max: 500 }).withMessage('Target weight must be between 20 and 500 kg.'));

const planValidation = [
  body('plan_date').isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('Choose a valid date.'),
  body('meal_type').isIn(['breakfast', 'lunch', 'dinner', 'snack']).withMessage('Choose a valid meal type.'),
  body('food_id').isInt({ min: 1 }).withMessage('Choose a valid food.'),
  body('quantity').isFloat({ min: 0.01, max: 1000 }).withMessage('Enter a valid portion quantity.'),
  body('notes').optional({ checkFalsy: true }).isLength({ max: 300 }).withMessage('Notes must be 300 characters or fewer.')
];

router.get('/api/goals', requireAuth, goals.getGoals);
router.put('/api/goals', requireAuth, goalValidation, validate, goals.updateGoals);
router.get('/api/plans', requireAuth, goals.listPlans);
router.post('/api/plans', requireAuth, planValidation, validate, goals.createPlan);
router.put('/api/plans/:id', requireAuth, param('id').isInt({ min: 1 }), planValidation, validate, goals.updatePlan);
router.delete('/api/plans/:id', requireAuth, param('id').isInt({ min: 1 }), validate, goals.deletePlan);

module.exports = router;
