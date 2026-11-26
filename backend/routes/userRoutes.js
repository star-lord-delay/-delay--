
const express = require('express');
const controller = require('../controllers/userController');

const router = express.Router();

// 管理者：学生一覧取得
// 必ず /:userId より先に書く
router.get('/admin/students', controller.getStudents);

// ログイン中のユーザー情報取得
router.get('/me', controller.getMe);

// ログイン中のユーザー情報更新
router.patch('/me', controller.updateMe);

// ログイン中のユーザーの定期券情報
router.get('/me/commuter-passes', controller.getMyCommuterPass);
router.put('/me/commuter-passes', controller.saveMyCommuterPass);
router.delete('/me/commuter-passes', controller.deleteMyCommuterPass);

// ユーザー情報取得
router.get('/:userId', controller.getUser);

// ユーザーの通学駅取得
router.get('/:userId/stations', controller.getStations);

// ユーザーの通学駅追加
router.post('/:userId/stations', controller.addStation);

module.exports = router;

// ログイン中のユーザーの通知設定
router.get('/me/notification-settings', controller.getMyNotificationSettings);
router.put('/me/notification-settings', controller.saveMyNotificationSettings);