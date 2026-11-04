const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// 水戸線の遅延情報を取得するルート
router.get('/', dashboardController.getMitoStatus);

module.exports = router;