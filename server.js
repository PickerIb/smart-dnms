require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const sessionConfig = require('./config/session');
const db = require('./config/db');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '100kb' }));
app.use(session(sessionConfig));
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  next();
});

app.use('/', require('./routes/authRoutes'));
app.use('/', require('./routes/dashboardRoutes'));
app.use('/', require('./routes/foodRoutes'));
app.use('/', require('./routes/mealRoutes'));
app.use('/', require('./routes/goalRoutes'));
app.use('/', require('./routes/waterRoutes'));
app.use('/', require('./routes/weightRoutes'));
app.use('/', require('./routes/reportRoutes'));

app.use((req, res) => {
  if (req.path.indexOf('/api/') === 0) {
    return res.status(404).json({ error: 'The requested resource was not found.' });
  }
  res.status(404).render('errors/404', { title: 'Page not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (req.path.indexOf('/api/') === 0) {
    return res.status(500).json({ error: 'An unexpected error occurred. Please try again.' });
  }
  res.status(500).send('An unexpected error occurred. Please try again.');
});

db.pool.getConnection((error, connection) => {
  if (error) {
    console.error('MySQL connection failed:', error.code || error.message || error);
    console.error('Start XAMPP MySQL, import database/schema.sql, and check your .env settings.');
  } else {
    connection.release();
    console.log('MySQL connection pool is ready.');
  }
});

app.listen(port, () => {
  console.log(`SNDMS is running at http://localhost:${port}`);
});
