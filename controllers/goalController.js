const db = require('../config/db');
const { isDate, today } = require('../services/dateService');

function getGoals(req, res) {
  db.query('SELECT calories, protein_g, carbohydrates_g, fat_g, fibre_g, target_weight_kg FROM nutrition_goals WHERE user_id = ?', [req.session.user.id], (error, rows) => {
    if (error) {
      console.error('Goals query error:', error.message);
      return res.status(500).json({ error: 'Could not load your goals.' });
    }
    if (!rows.length) return res.status(404).json({ error: 'Goals not found.' });
    res.json(rows[0]);
  });
}

function updateGoals(req, res) {
  const goals = req.body;
  db.query(
    'UPDATE nutrition_goals SET calories = ?, protein_g = ?, carbohydrates_g = ?, fat_g = ?, fibre_g = ?, target_weight_kg = ? WHERE user_id = ?',
    [goals.calories, goals.protein_g, goals.carbohydrates_g, goals.fat_g, goals.fibre_g, goals.target_weight_kg || null, req.session.user.id],
    (error) => {
      if (error) {
        console.error('Goals update error:', error.message);
        return res.status(500).json({ error: 'Could not save your goals.' });
      }
      res.json({ message: 'Nutrition goals saved.' });
    }
  );
}

function listPlans(req, res) {
  const from = req.query.from || today();
  const to = req.query.to || from;
  if (!isDate(from) || !isDate(to) || from > to) {
    return res.status(422).json({ error: 'Choose a valid meal-plan date range.' });
  }
  db.query(
    `SELECT p.id, p.plan_date, p.meal_type, p.food_id, f.name AS food_name, f.serving_quantity, f.serving_unit,
      p.quantity, p.notes, f.calories * p.quantity AS planned_calories,
      COALESCE((SELECT SUM(e.calories) FROM meals m JOIN meal_entries e ON e.meal_id = m.id
        WHERE m.user_id = p.user_id AND m.meal_date = p.plan_date AND m.meal_type = p.meal_type), 0) AS actual_calories
      FROM meal_plans p JOIN foods f ON f.id = p.food_id
      WHERE p.user_id = ? AND p.plan_date BETWEEN ? AND ?
      ORDER BY p.plan_date, FIELD(p.meal_type, 'breakfast', 'lunch', 'dinner', 'snack'), p.id`,
    [req.session.user.id, from, to],
    (error, plans) => {
      if (error) {
        console.error('Meal plan query error:', error.message);
        return res.status(500).json({ error: 'Could not load meal plans.' });
      }
      res.json(plans);
    }
  );
}

function createPlan(req, res) {
  const plan = req.body;
  db.query(
    'INSERT INTO meal_plans (user_id, plan_date, meal_type, food_id, quantity, notes) SELECT ?, ?, ?, f.id, ?, ? FROM foods f WHERE f.id = ? AND (f.owner_id IS NULL OR f.owner_id = ?)',
    [req.session.user.id, plan.plan_date, plan.meal_type, plan.quantity, plan.notes || null, plan.food_id, req.session.user.id],
    (error, result) => {
      if (error) {
        console.error('Meal plan creation error:', error.message);
        return res.status(500).json({ error: 'Could not save this planned meal.' });
      }
      if (!result.affectedRows) return res.status(422).json({ error: 'Choose a food available in your collection.' });
      res.status(201).json({ id: result.insertId, message: 'Planned meal added.' });
    }
  );
}

function updatePlan(req, res) {
  const plan = req.body;
  db.query(
    'UPDATE meal_plans p JOIN foods f ON f.id = ? AND (f.owner_id IS NULL OR f.owner_id = ?) SET p.plan_date = ?, p.meal_type = ?, p.food_id = f.id, p.quantity = ?, p.notes = ? WHERE p.id = ? AND p.user_id = ?',
    [plan.food_id, req.session.user.id, plan.plan_date, plan.meal_type, plan.quantity, plan.notes || null, req.params.id, req.session.user.id],
    (error, result) => {
      if (error) {
        console.error('Meal plan update error:', error.message);
        return res.status(500).json({ error: 'Could not update this planned meal.' });
      }
      if (result.affectedRows) return res.json({ message: 'Planned meal updated.' });
      db.query('SELECT p.id FROM meal_plans p JOIN foods f ON f.id = ? AND (f.owner_id IS NULL OR f.owner_id = ?) WHERE p.id = ? AND p.user_id = ?', [plan.food_id, req.session.user.id, req.params.id, req.session.user.id], (lookupError, rows) => {
        if (lookupError) {
          console.error('Meal plan ownership check error:', lookupError.message);
          return res.status(500).json({ error: 'Could not verify this planned meal.' });
        }
        if (!rows.length) return res.status(404).json({ error: 'Planned meal or selected food not found.' });
        res.json({ message: 'Planned meal is unchanged.' });
      });
    }
  );
}

function deletePlan(req, res) {
  db.query('DELETE FROM meal_plans WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id], (error, result) => {
    if (error) {
      console.error('Meal plan deletion error:', error.message);
      return res.status(500).json({ error: 'Could not delete this planned meal.' });
    }
    if (!result.affectedRows) return res.status(404).json({ error: 'Planned meal not found.' });
    res.json({ message: 'Planned meal deleted.' });
  });
}

module.exports = { getGoals, updateGoals, listPlans, createPlan, updatePlan, deletePlan };
