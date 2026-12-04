const db = require('../config/db');
const reportService = require('../services/reportService');
const { today, isDate } = require('../services/dateService');

function page(req, res) {
  res.render('app', { title: 'Your daily overview' });
}

function dashboard(req, res) {
  const date = req.query.date || today();
  if (!isDate(date)) return res.status(422).json({ error: 'Choose a valid date.' });
  reportService.getRangeData(req.session.user.id, date, date, (summaryError, summary) => {
    if (summaryError) {
      console.error('Dashboard summary error:', summaryError.message);
      return res.status(500).json({ error: 'Could not load your daily summary.' });
    }
    const queries = [
      {
        key: 'meals',
        sql: `SELECT m.id, m.meal_type, m.notes, e.id AS entry_id, f.name AS food_name, e.quantity, e.calories
          FROM meals m LEFT JOIN meal_entries e ON e.meal_id = m.id LEFT JOIN foods f ON f.id = e.food_id
          WHERE m.user_id = ? AND m.meal_date = ?
          ORDER BY FIELD(m.meal_type, 'breakfast', 'lunch', 'dinner', 'snack'), m.id, e.id`,
        values: [req.session.user.id, date]
      },
      {
        key: 'weight',
        sql: `SELECT p.current_weight_kg,
          (SELECT w.weight_kg FROM weight_records w WHERE w.user_id = p.user_id ORDER BY w.recorded_on DESC, w.id DESC LIMIT 1) AS recorded_weight_kg
          FROM user_profiles p WHERE p.user_id = ?`,
        values: [req.session.user.id]
      },
      {
        key: 'activities',
        sql: `SELECT activity, occurred_at FROM (
          SELECT CONCAT('Logged ', m.meal_type) AS activity, CONCAT(m.meal_date, ' ', TIME(m.created_at)) AS occurred_at
            FROM meals m WHERE m.user_id = ?
          UNION ALL
          SELECT 'Recorded water intake' AS activity, recorded_at AS occurred_at FROM water_records WHERE user_id = ?
          UNION ALL
          SELECT 'Recorded weight' AS activity, CONCAT(recorded_on, ' 00:00:00') AS occurred_at FROM weight_records WHERE user_id = ?
        ) recent ORDER BY occurred_at DESC LIMIT 5`,
        values: [req.session.user.id, req.session.user.id, req.session.user.id]
      }
    ];
    const data = {};
    let remaining = queries.length;
    let done = false;
    queries.forEach((item) => {
      db.query(item.sql, item.values, (error, rows) => {
        if (done) return;
        if (error) {
          done = true;
          console.error('Dashboard detail query error:', error.message);
          return res.status(500).json({ error: 'Could not load your daily overview.' });
        }
        data[item.key] = rows;
        remaining -= 1;
        if (remaining === 0) {
          const groupedMeals = new Map();
          data.meals.forEach((row) => {
            let meal = groupedMeals.get(Number(row.id));
            if (!meal) {
              meal = { id: row.id, meal_type: row.meal_type, notes: row.notes, foods: [] };
              groupedMeals.set(Number(row.id), meal);
            }
            if (row.entry_id) meal.foods.push({ name: row.food_name, quantity: Number(row.quantity), calories: Number(row.calories) });
          });
          const nutrition = summary.nutrition;
          const goals = summary.targets;
          const waterTarget = goals.water_target_ml;
          res.json({
            date,
            nutrition,
            goals,
            water: {
              consumed_ml: summary.water.amount_ml,
              target_ml: waterTarget,
              remaining_ml: Math.max(waterTarget - summary.water.amount_ml, 0)
            },
            weight: {
              current_kg: data.weight.length
                ? (data.weight[0].recorded_weight_kg === null ? (data.weight[0].current_weight_kg === null ? null : Number(data.weight[0].current_weight_kg)) : Number(data.weight[0].recorded_weight_kg))
                : null,
              target_kg: goals.target_weight_kg
            },
            meals: Array.from(groupedMeals.values()),
            activities: data.activities
          });
        }
      });
    });
  });
}

module.exports = { page, dashboard };
