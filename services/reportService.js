const db = require('../config/db');

function getRangeData(userId, from, to, callback) {
  const result = {};
  const queries = [
    {
      key: 'nutrition',
      sql: `SELECT COALESCE(SUM(e.calories), 0) AS calories, COALESCE(SUM(e.protein_g), 0) AS protein_g,
        COALESCE(SUM(e.carbohydrates_g), 0) AS carbohydrates_g, COALESCE(SUM(e.fat_g), 0) AS fat_g,
        COALESCE(SUM(e.fibre_g), 0) AS fibre_g, COUNT(DISTINCT m.meal_date) AS tracked_days
        FROM meals m LEFT JOIN meal_entries e ON e.meal_id = m.id
        WHERE m.user_id = ? AND m.meal_date BETWEEN ? AND ?`,
      values: [userId, from, to]
    },
    {
      key: 'water',
      sql: 'SELECT COALESCE(SUM(amount_ml), 0) AS amount_ml, COUNT(DISTINCT DATE(recorded_at)) AS tracked_days FROM water_records WHERE user_id = ? AND DATE(recorded_at) BETWEEN ? AND ?',
      values: [userId, from, to]
    },
    {
      key: 'weight',
      sql: `SELECT
        (SELECT weight_kg FROM weight_records WHERE user_id = ? AND recorded_on <= ? ORDER BY recorded_on DESC, id DESC LIMIT 1) AS start_weight_kg,
        (SELECT weight_kg FROM weight_records WHERE user_id = ? AND recorded_on <= ? ORDER BY recorded_on DESC, id DESC LIMIT 1) AS end_weight_kg`,
      values: [userId, from, userId, to]
    },
    {
      key: 'targets',
      sql: `SELECT g.calories, g.protein_g, g.carbohydrates_g, g.fat_g, g.fibre_g, g.target_weight_kg,
        p.water_target_ml FROM nutrition_goals g JOIN user_profiles p ON p.user_id = g.user_id WHERE g.user_id = ?`,
      values: [userId]
    }
  ];

  let remaining = queries.length;
  let completed = false;
  queries.forEach((item) => {
    db.query(item.sql, item.values, (error, rows) => {
      if (completed) return;
      if (error) {
        completed = true;
        return callback(error);
      }
      result[item.key] = rows[0] || {};
      remaining -= 1;
      if (remaining === 0) {
        ['calories', 'protein_g', 'carbohydrates_g', 'fat_g', 'fibre_g'].forEach((key) => {
          result.nutrition[key] = Number(result.nutrition[key] || 0);
          result.targets[key] = Number(result.targets[key] || 0);
        });
        result.water.amount_ml = Number(result.water.amount_ml || 0);
        result.targets.water_target_ml = Number(result.targets.water_target_ml || 0);
        result.days = {
          nutrition: Number(result.nutrition.tracked_days || 0),
          water: Number(result.water.tracked_days || 0)
        };
        callback(null, result);
      }
    });
  });
}

module.exports = { getRangeData };
