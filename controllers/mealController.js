const db = require('../config/db');
const { calculateEntries } = require('../services/nutritionService');
const { isDate, today } = require('../services/dateService');

const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];

function list(req, res) {
  const date = req.query.date || today();
  if (!isDate(date)) return res.status(422).json({ error: 'Choose a valid date.' });
  db.query(
    'SELECT m.id, m.meal_date, m.meal_type, m.notes, e.id AS entry_id, e.food_id, f.name AS food_name, f.serving_quantity, f.serving_unit, e.quantity, e.calories, e.protein_g, e.carbohydrates_g, e.fat_g, e.fibre_g FROM meals m LEFT JOIN meal_entries e ON e.meal_id = m.id LEFT JOIN foods f ON f.id = e.food_id WHERE m.user_id = ? AND m.meal_date = ? ORDER BY FIELD(m.meal_type, "breakfast", "lunch", "dinner", "snack"), m.id, e.id',
    [req.session.user.id, date],
    (error, rows) => {
      if (error) {
        console.error('Meal list query error:', error.message);
        return res.status(500).json({ error: 'Could not load meals.' });
      }
      const meals = [];
      const byId = new Map();
      rows.forEach((row) => {
        let meal = byId.get(Number(row.id));
        if (!meal) {
          meal = { id: row.id, meal_date: row.meal_date, meal_type: row.meal_type, notes: row.notes, entries: [] };
          byId.set(Number(row.id), meal);
          meals.push(meal);
        }
        if (row.entry_id) {
          meal.entries.push({
            id: row.entry_id, food_id: row.food_id, food_name: row.food_name,
            serving_quantity: row.serving_quantity, serving_unit: row.serving_unit,
            quantity: Number(row.quantity), calories: Number(row.calories),
            protein_g: Number(row.protein_g), carbohydrates_g: Number(row.carbohydrates_g),
            fat_g: Number(row.fat_g), fibre_g: Number(row.fibre_g)
          });
        }
      });
      res.json(meals);
    }
  );
}

function insertEntries(connection, mealId, entries, index, callback) {
  if (index >= entries.length) return callback(null);
  const entry = entries[index];
  connection.query(
    'INSERT INTO meal_entries (meal_id, food_id, quantity, calories, protein_g, carbohydrates_g, fat_g, fibre_g) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [mealId, entry.food_id, entry.quantity, entry.calories, entry.protein_g, entry.carbohydrates_g, entry.fat_g, entry.fibre_g],
    (error) => {
      if (error) return callback(error);
      insertEntries(connection, mealId, entries, index + 1, callback);
    }
  );
}

function save(req, res) {
  const meal = req.body;
  if (!isDate(meal.meal_date) || !mealTypes.includes(meal.meal_type)) {
    return res.status(422).json({ error: 'Choose a valid meal date and meal type.' });
  }

  db.transaction((connection, done) => {
    calculateEntries(connection, req.session.user.id, meal.entries, (calcError, calculated) => {
      if (calcError) {
        calcError.statusCode = 422;
        return done(calcError);
      }
      const finish = (mealId) => {
        connection.query('DELETE FROM meal_entries WHERE meal_id = ?', [mealId], (deleteError) => {
          if (deleteError) return done(deleteError);
          insertEntries(connection, mealId, calculated, 0, (entryError) => {
            done(entryError, { id: mealId });
          });
        });
      };

      if (req.params.id) {
        connection.query('SELECT id FROM meals WHERE id = ? AND user_id = ? FOR UPDATE', [req.params.id, req.session.user.id], (lookupError, rows) => {
          if (lookupError) return done(lookupError);
          if (!rows.length) {
              const notFound = new Error('Meal not found.');
              notFound.statusCode = 404;
              return done(notFound);
          }
          connection.query(
            'UPDATE meals SET meal_date = ?, meal_type = ?, notes = ? WHERE id = ? AND user_id = ?',
            [meal.meal_date, meal.meal_type, meal.notes || null, req.params.id, req.session.user.id],
            (updateError) => {
              if (updateError) return done(updateError);
              finish(req.params.id);
            }
          );
        });
      } else {
        connection.query(
          'INSERT INTO meals (user_id, meal_date, meal_type, notes) VALUES (?, ?, ?, ?)',
          [req.session.user.id, meal.meal_date, meal.meal_type, meal.notes || null],
          (insertError, result) => {
            if (insertError) return done(insertError);
            insertEntries(connection, result.insertId, calculated, 0, (entryError) => {
              done(entryError, { id: result.insertId });
            });
          }
        );
      }
    });
  }, (error, result) => {
    if (error) {
      if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
      console.error('Meal save database error:', error.message);
      return res.status(500).json({ error: 'Could not save this meal.' });
    }
    res.status(req.params.id ? 200 : 201).json({ id: result.id, message: 'Meal saved.' });
  });
}

function remove(req, res) {
  db.query('DELETE FROM meals WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id], (error, result) => {
    if (error) {
      console.error('Meal deletion error:', error.message);
      return res.status(500).json({ error: 'Could not delete this meal.' });
    }
    if (!result.affectedRows) return res.status(404).json({ error: 'Meal not found.' });
    res.json({ message: 'Meal deleted.' });
  });
}

module.exports = { list, save, remove };
