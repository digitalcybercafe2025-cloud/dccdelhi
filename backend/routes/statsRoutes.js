const express = require('express');
const router = express.Router();
const { recordHeartbeat, getPublicTrustStats, getVisitorStats } = require('../controllers/statsController');
const { protect, isAdmin } = require('../middleware/authMiddleware');

router.post('/heartbeat', recordHeartbeat);
router.get('/public', getPublicTrustStats);
router.get('/visitors', protect, isAdmin, getVisitorStats);

module.exports = router;
