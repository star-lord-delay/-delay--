
const express = require('express');
const controller = require('../controllers/authController');

const router = express.Router();

// 新規登録
router.post('/register', controller.register);

// ログイン
router.post('/login', controller.login);

// OTP認証（既存機能）
router.post('/request-otp', controller.requestOtp);
router.post('/verify-otp', controller.verifyOtp);

module.exports = router;
