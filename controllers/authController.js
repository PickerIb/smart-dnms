const bcrypt = require('bcrypt');
const db = require('../config/db');

function loginPage(req, res) {
  res.render('auth/login', { title: 'Welcome back', error: null });
}

function registerPage(req, res) {
  res.render('auth/register', { title: 'Create your account', error: null });
}

function login(req, res) {
  const email = req.body.email.trim().toLowerCase();
  db.query('SELECT id, name, email, password_hash FROM users WHERE email = ?', [email], (error, rows) => {
    if (error) {
      console.error('Login database error:', error.message);
      return res.status(500).render('auth/login', { title: 'Welcome back', error: 'We could not sign you in right now.' });
    }
    if (!rows.length) {
      return res.status(401).render('auth/login', { title: 'Welcome back', error: 'Email or password is incorrect.' });
    }
    bcrypt.compare(req.body.password, rows[0].password_hash, (compareError, matches) => {
      if (compareError) {
        console.error('Password verification error:', compareError.message);
        return res.status(500).render('auth/login', { title: 'Welcome back', error: 'We could not sign you in right now.' });
      }
      if (!matches) {
        return res.status(401).render('auth/login', { title: 'Welcome back', error: 'Email or password is incorrect.' });
      }
      req.session.regenerate((sessionError) => {
        if (sessionError) {
          console.error('Session creation error:', sessionError.message);
          return res.status(500).render('auth/login', { title: 'Welcome back', error: 'We could not start your session.' });
        }
        req.session.user = { id: rows[0].id, name: rows[0].name, email: rows[0].email };
        res.redirect('/dashboard');
      });
    });
  });
}

function register(req, res) {
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  bcrypt.hash(req.body.password, 12, (hashError, passwordHash) => {
    if (hashError) {
      console.error('Password hashing error:', hashError.message);
      return res.status(500).render('auth/register', { title: 'Create your account', error: 'We could not create your account.' });
    }
    db.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash],
      (insertError, result) => {
        if (insertError) {
          if (insertError.code === 'ER_DUP_ENTRY') {
            return res.status(409).render('auth/register', { title: 'Create your account', error: 'An account already uses that email.' });
          }
          console.error('Registration database error:', insertError.message);
          return res.status(500).render('auth/register', { title: 'Create your account', error: 'We could not create your account.' });
        }
        db.query(
          'INSERT INTO user_profiles (user_id, date_of_birth) VALUES (?, ?)',
          [result.insertId, req.body.date_of_birth || null],
          (profileError) => {
            if (profileError) {
              console.error('Profile creation error:', profileError.message);
              db.query('DELETE FROM users WHERE id = ?', [result.insertId], (rollbackError) => {
                if (rollbackError) console.error('Registration cleanup error:', rollbackError.message);
                res.status(500).render('auth/register', { title: 'Create your account', error: 'We could not finish setting up your account.' });
              });
              return;
            }
            db.query('INSERT INTO nutrition_goals (user_id) VALUES (?)', [result.insertId], (goalError) => {
              if (goalError) {
                console.error('Default goal creation error:', goalError.message);
                db.query('DELETE FROM users WHERE id = ?', [result.insertId], (rollbackError) => {
                  if (rollbackError) console.error('Registration cleanup error:', rollbackError.message);
                  res.status(500).render('auth/register', { title: 'Create your account', error: 'We could not finish setting up your account.' });
                });
                return;
              }
              req.session.regenerate((sessionError) => {
                if (sessionError) {
                  console.error('Session creation error:', sessionError.message);
                  return res.status(500).render('auth/register', { title: 'Create your account', error: 'Your account was created, but we could not sign you in.' });
                }
                req.session.user = { id: result.insertId, name, email };
                res.redirect('/dashboard');
              });
            });
          }
        );
      }
    );
  });
}

function logout(req, res, next) {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('connect.sid');
    res.redirect('/login');
  });
}

function getProfile(req, res) {
  db.query(
    'SELECT u.name, u.email, p.date_of_birth, p.height_cm, p.current_weight_kg, p.activity_level, p.dietary_preferences, p.water_target_ml FROM users u JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?',
    [req.session.user.id],
    (error, rows) => {
      if (error) {
        console.error('Profile query error:', error.message);
        return res.status(500).json({ error: 'Could not load your profile.' });
      }
      if (!rows.length) return res.status(404).json({ error: 'Profile not found.' });
      res.json(rows[0]);
    }
  );
}

function updateProfile(req, res) {
  const profile = req.body;
  db.transaction((connection, done) => {
    connection.query(
      'UPDATE users SET name = ? WHERE id = ?',
      [profile.name.trim(), req.session.user.id],
      (userError) => {
        if (userError) return done(userError);
        connection.query(
          'UPDATE user_profiles SET date_of_birth = ?, height_cm = ?, current_weight_kg = ?, activity_level = ?, dietary_preferences = ?, water_target_ml = ? WHERE user_id = ?',
          [
            profile.date_of_birth || null,
            profile.height_cm || null,
            profile.current_weight_kg || null,
            profile.activity_level,
            profile.dietary_preferences || null,
            profile.water_target_ml,
            req.session.user.id
          ],
          (profileError) => done(profileError)
        );
      }
    );
  }, (error) => {
    if (error) {
      console.error('Profile update error:', error.message);
      return res.status(500).json({ error: 'Could not update your profile.' });
    }
    req.session.user.name = profile.name.trim();
    res.json({ message: 'Profile updated.' });
  });
}

function changePassword(req, res) {
  db.query('SELECT password_hash FROM users WHERE id = ?', [req.session.user.id], (error, rows) => {
    if (error) {
      console.error('Password lookup error:', error.message);
      return res.status(500).json({ error: 'Could not change your password.' });
    }
    if (!rows.length) return res.status(404).json({ error: 'Account not found.' });
    bcrypt.compare(req.body.current_password, rows[0].password_hash, (compareError, matches) => {
      if (compareError) {
        console.error('Password verification error:', compareError.message);
        return res.status(500).json({ error: 'Could not change your password.' });
      }
      if (!matches) return res.status(400).json({ error: 'Current password is incorrect.' });
      bcrypt.hash(req.body.new_password, 12, (hashError, hash) => {
        if (hashError) {
          console.error('Password hashing error:', hashError.message);
          return res.status(500).json({ error: 'Could not change your password.' });
        }
        db.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, req.session.user.id], (updateError) => {
          if (updateError) {
            console.error('Password update error:', updateError.message);
            return res.status(500).json({ error: 'Could not change your password.' });
          }
          res.json({ message: 'Password changed successfully.' });
        });
      });
    });
  });
}

module.exports = { loginPage, registerPage, login, register, logout, getProfile, updateProfile, changePassword };
