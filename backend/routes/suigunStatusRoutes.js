const express = require('express');
const router = express.Router();
// dashboardController を読み込む（パスは実際の構成に合わせてください）
const dashboardController = require('../controllers/dashboardController'); 

// ルート('/')へのGETリクエストが来たら、getSuigunStatus を実行する
router.get('/', dashboardController.getSuigunStatus);

module.exports = router;