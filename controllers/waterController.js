const db = require('../config/db');
const { isDate, today } = require('../services/dateService');

function list(req, res) {
  const date = req.query.date || today();
  if (!isDate(date)) return res.status(422).json({ error: 'Choose a valid date.' });
  db.query(
    'SELECT id, recorded_at, amount_ml FROM water_records WHERE user_id = ? AND DATE(recorded_at) = ? ORDER BY recorded_at DESC',
    [req.session.user.id, date],
    (error, records) => {
      if (error) {
        console.error('Water records query error:', error.message);
        return res.status(500).json({ error: 'Could not load water records.' });
      }
      db.query('SELECT water_target_ml FROM user_profiles WHERE user_id = ?', [req.session.user.id], (targetError, rows) => {
        if (targetError) {
          console.error('Water target query error:', targetError.message);
          return res.status(500).json({ error: 'Could not load your water target.' });
        }
        res.json({
          records,
          target_ml: rows.length ? Number(rows[0].water_target_ml) : 2000,
          consumed_ml: records.reduce((sum, record) => sum + Number(record.amount_ml), 0)
        });
      });
    }
  );
}

function create(req, res) {
  const recordedAt = req.body.recorded_at
    ? `${req.body.recorded_at.replace('T', ' ')}${req.body.recorded_at.length === 16 ? ':00' : ''}`
    : new Date();
  db.query(
    'INSERT INTO water_records (user_id, recorded_at, amount_ml) VALUES (?, ?, ?)',
    [req.session.user.id, recordedAt, req.body.amount_ml],
    (error, result) => {
      if (error) {
        console.error('Water record creation error:', error.message);
        return res.status(500).json({ error: 'Could not record water intake.' });
      }
      res.status(201).json({ id: result.insertId, message: 'Water intake recorded.' });
    }
  );
}

function remove(req, res) {
  db.query('DELETE FROM water_records WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id], (error, result) => {
    if (error) {
      console.error('Water record deletion error:', error.message);
      return res.status(500).json({ error: 'Could not delete this water record.' });
    }
    if (!result.affectedRows) return res.status(404).json({ error: 'Water record not found.' });
    res.json({ message: 'Water record deleted.' });
  });
}

module.exports = { list, create, remove };
