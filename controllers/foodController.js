const db = require('../config/db');

const foodFields = 'id, name, category, serving_quantity, serving_unit, calories, protein_g, carbohydrates_g, fat_g, fibre_g, owner_id';

function list(req, res) {
  const search = (req.query.search || '').trim();
  const category = (req.query.category || '').trim();
  const terms = [];
  const values = [req.session.user.id];
  if (search) {
    terms.push('name LIKE ?');
    values.push(`%${search}%`);
  }
  if (category) {
    terms.push('category = ?');
    values.push(category);
  }
  const where = terms.length ? `AND ${terms.join(' AND ')}` : '';
  db.query(
    `SELECT ${foodFields} FROM foods WHERE (owner_id IS NULL OR owner_id = ?) ${where} ORDER BY owner_id IS NOT NULL DESC, name ASC`,
    values,
    (error, foods) => {
      if (error) {
        console.error('Food list query error:', error.message);
        return res.status(500).json({ error: 'Could not load foods.' });
      }
      res.json(foods);
    }
  );
}

function create(req, res) {
  const food = req.body;
  db.query(
    'INSERT INTO foods (owner_id, name, category, serving_quantity, serving_unit, calories, protein_g, carbohydrates_g, fat_g, fibre_g) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      req.session.user.id, food.name.trim(), food.category.trim(), food.serving_quantity,
      food.serving_unit.trim(), food.calories, food.protein_g, food.carbohydrates_g,
      food.fat_g, food.fibre_g
    ],
    (error, result) => {
      if (error) {
        console.error('Food creation error:', error.message);
        return res.status(500).json({ error: 'Could not save this food.' });
      }
      res.status(201).json({ id: result.insertId, message: 'Food added to your collection.' });
    }
  );
}

function update(req, res) {
  const food = req.body;
  db.query(
    'UPDATE foods SET name = ?, category = ?, serving_quantity = ?, serving_unit = ?, calories = ?, protein_g = ?, carbohydrates_g = ?, fat_g = ?, fibre_g = ? WHERE id = ? AND owner_id = ?',
    [
      food.name.trim(), food.category.trim(), food.serving_quantity, food.serving_unit.trim(),
      food.calories, food.protein_g, food.carbohydrates_g, food.fat_g, food.fibre_g,
      req.params.id, req.session.user.id
    ],
    (error, result) => {
      if (error) {
        console.error('Food update error:', error.message);
        return res.status(500).json({ error: 'Could not update this food.' });
      }
      if (result.affectedRows) return res.json({ message: 'Food updated.' });
      db.query('SELECT id FROM foods WHERE id = ? AND owner_id = ?', [req.params.id, req.session.user.id], (lookupError, rows) => {
        if (lookupError) {
          console.error('Food ownership check error:', lookupError.message);
          return res.status(500).json({ error: 'Could not verify this custom food.' });
        }
        if (!rows.length) return res.status(404).json({ error: 'Custom food not found.' });
        res.json({ message: 'Food is unchanged.' });
      });
    }
  );
}

function remove(req, res) {
  db.query('DELETE FROM foods WHERE id = ? AND owner_id = ?', [req.params.id, req.session.user.id], (error, result) => {
    if (error) {
      if (error.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ error: 'This food is part of saved meals or plans and cannot be deleted.' });
      }
      console.error('Food deletion error:', error.message);
      return res.status(500).json({ error: 'Could not delete this food.' });
    }
    if (!result.affectedRows) return res.status(404).json({ error: 'Custom food not found.' });
    res.json({ message: 'Food deleted.' });
  });
}

module.exports = { list, create, update, remove };
