const express = require('express');
const router = express.Router();
const { recordHeartbeat, getPublicTrustStats } = require('../controllers/statsController');

router.post('/heartbeat', recordHeartbeat);
router.get('/public', getPublicTrustStats);

module.exports = router;
