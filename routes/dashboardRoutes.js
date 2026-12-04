const express = require('express');
const dashboard = require('../controllers/dashboardController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => res.redirect(req.session.user ? '/dashboard' : '/login'));
router.get('/dashboard', requireAuth, dashboard.page);
router.get('/api/dashboard', requireAuth, dashboard.dashboard);

module.exports = router;
