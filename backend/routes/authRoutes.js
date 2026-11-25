
const express = require('express');
const controller = require('../controllers/authController');

const router = express.Router();

// 新規登録
router.post('/register', controller.register);

// ログイン
router.post('/login', controller.login);

// ログアウト
router.post('/logout', controller.logout);

// OTP認証
router.post('/request-otp', controller.requestOtp);
router.post('/verify-otp', controller.verifyOtp);

module.exports = router;

// メールアドレス変更
router.patch('/change-email', controller.changeEmail);


// パスワード変更
router.patch('/change-password', controller.changePassword);
