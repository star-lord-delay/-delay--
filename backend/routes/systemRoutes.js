'use strict';

const express = require('express');
const controller = require('../controllers/systemController');
// const SystemLog = require('../models/SystemLog');

const router = express.Router();

router.get('/status', controller.getSystemStatus);
router.get('/operation-logs', controller.getOperationLogs);
router.get('/error-logs', controller.getErrorLogs);

// ★ 一時テスト用（確認後に削除）
// router.post('/error-logs/test', async (req, res) => {
//     try {
//         const id = await SystemLog.createErrorLog({
//             errorCategory: 'API取得',
//             sourceName: 'train-status',
//             errorMessage: 'テスト用エラーログ',
//             contextInfo: '手動確認'
//         });
//         res.json({ success: true, errorId: id });
//     } catch (error) {
//         console.error('テストエラーログ作成失敗:', error);
//         res.status(500).json({ success: false, message: error.message });
//     }
// });

module.exports = router;