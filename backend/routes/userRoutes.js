const express = require('express');
const controller = require('../controllers/userController');
const requirePermission = require('../middleware/permissionMiddleware');
const router = express.Router();

// ==============================
// 管理者：ユーザー一覧・学生一覧取得
// ==============================
// 必ず /:userId より先に書く
router.get('/',requirePermission('users'),controller.getAllUsersForAdmin);//
router.get('/admin/students', requirePermission('users'), controller.getStudents);

// ==============================
// ログイン中のユーザー情報
// ==============================

// ユーザー情報取得
router.get('/me', controller.getMe);

// ユーザー情報更新
router.patch('/me', controller.updateMe);

// ==============================
// 定期券情報
// ==============================

router.get(
    '/me/commuter-passes',
    controller.getMyCommuterPass
);

router.put(
    '/me/commuter-passes',
    controller.saveMyCommuterPass
);

router.delete(
    '/me/commuter-passes',
    controller.deleteMyCommuterPass
);

// ==============================
// 通知設定
// ==============================

router.get(
    '/me/notification-settings',
    controller.getMyNotificationSettings
);

router.put(
    '/me/notification-settings',
    controller.saveMyNotificationSettings
);

// ==============================
// お問い合わせ
// ==============================

// お問い合わせ送信
router.post(
    '/me/inquiries',
    controller.submitInquiry
);

// ==============================
// ユーザー情報（個別ID指定）
// ==============================

router.get('/:userId', controller.getUser);
router.put('/:userId', controller.updateUserByAdmin);
router.patch('/:userId', controller.updateUserByAdmin);
router.delete('/:userId', controller.deleteUserByAdmin);

// ユーザーの通学駅取得
router.get('/:userId/stations', controller.getStations);

// ユーザーの通学駅追加
router.post('/:userId/stations', controller.addStation);

module.exports = router;