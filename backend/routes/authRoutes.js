const express = require('express');
const controller = require('../controllers/authController');

const router = express.Router();

// 新規登録
router.post('/register', controller.register);

// ログイン
router.post('/login', controller.login);

// ログアウト
router.post('/logout', controller.logout);

// ログイン中のユーザー情報取得
router.get('/me', controller.me);

// OTP認証
router.post('/request-otp', controller.requestOtp);
router.post('/verify-otp', controller.verifyOtp);

// ユーザー自身によるパスワードリセット
router.post('/password-reset/request', controller.requestPasswordReset);
router.get('/password-reset/verify', controller.verifyPasswordResetToken);
router.post('/password-reset/confirm', controller.resetPasswordWithToken);

// メールアドレス変更
router.patch('/change-email', controller.changeEmail);

// パスワード変更
router.patch('/change-password', controller.changePassword);

module.exports = router;