const db = require('../config/db');
const { isDate } = require('../services/dateService');

function list(req, res) {
  db.query(
    'SELECT id, recorded_on, weight_kg, notes FROM weight_records WHERE user_id = ? ORDER BY recorded_on DESC, id DESC LIMIT 180',
    [req.session.user.id],
    (error, records) => {
      if (error) {
        console.error('Weight history query error:', error.message);
        return res.status(500).json({ error: 'Could not load weight history.' });
      }
      db.query(
        'SELECT g.target_weight_kg, p.current_weight_kg FROM nutrition_goals g JOIN user_profiles p ON p.user_id = g.user_id WHERE g.user_id = ?',
        [req.session.user.id],
        (goalError, rows) => {
          if (goalError) {
            console.error('Weight goal query error:', goalError.message);
            return res.status(500).json({ error: 'Could not load your weight goal.' });
          }
          const newest = records.length ? Number(records[0].weight_kg) : (rows.length && rows[0].current_weight_kg !== null ? Number(rows[0].current_weight_kg) : null);
          const oldest = records.length ? Number(records[records.length - 1].weight_kg) : null;
          res.json({
            records,
            target_weight_kg: rows.length ? rows[0].target_weight_kg : null,
            current_weight_kg: newest,
            change_kg: !records.length || newest === null || oldest === null ? null : Number((newest - oldest).toFixed(2))
          });
        }
      );
    }
  );
}

function create(req, res) {
  const recordedOn = req.body.recorded_on;
  if (!isDate(recordedOn)) return res.status(422).json({ error: 'Choose a valid measurement date.' });
  db.query(
    'INSERT INTO weight_records (user_id, recorded_on, weight_kg, notes) VALUES (?, ?, ?, ?)',
    [req.session.user.id, recordedOn, req.body.weight_kg, req.body.notes || null],
    (error, result) => {
      if (error) {
        console.error('Weight record creation error:', error.message);
        return res.status(500).json({ error: 'Could not save this measurement.' });
      }
      db.query(
        'UPDATE user_profiles SET current_weight_kg = (SELECT weight_kg FROM weight_records WHERE user_id = ? ORDER BY recorded_on DESC, id DESC LIMIT 1) WHERE user_id = ?',
        [req.session.user.id, req.session.user.id],
        (profileError) => {
          if (profileError) {
            console.error('Current weight refresh error:', profileError.message);
            return res.status(500).json({ error: 'Measurement was saved, but your profile weight could not be refreshed.' });
          }
          res.status(201).json({ id: result.insertId, message: 'Weight measurement saved.' });
        }
      );
    }
  );
}

function remove(req, res) {
  db.query('DELETE FROM weight_records WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id], (error, result) => {
    if (error) {
      console.error('Weight record deletion error:', error.message);
      return res.status(500).json({ error: 'Could not delete this measurement.' });
    }
    if (!result.affectedRows) return res.status(404).json({ error: 'Weight measurement not found.' });
    db.query(
      'UPDATE user_profiles SET current_weight_kg = (SELECT weight_kg FROM weight_records WHERE user_id = ? ORDER BY recorded_on DESC, id DESC LIMIT 1) WHERE user_id = ?',
      [req.session.user.id, req.session.user.id],
      (profileError) => {
        if (profileError) {
          console.error('Current weight refresh error:', profileError.message);
          return res.status(500).json({ error: 'Measurement was deleted, but your profile weight could not be refreshed.' });
        }
        res.json({ message: 'Weight measurement deleted.' });
      }
    );
  });
}

module.exports = { list, create, remove };
