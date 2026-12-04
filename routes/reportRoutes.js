const express = require('express');
const report = require('../controllers/reportController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.get('/api/reports', requireAuth, report.report);
module.exports = router;
