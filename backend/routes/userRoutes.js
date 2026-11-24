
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

// ユーザー情報取得
router.get('/:userId', controller.getUser);

// ユーザーの通学駅取得
router.get('/:userId/stations', controller.getStations);

// ユーザーの通学駅追加
router.post('/:userId/stations', controller.addStation);

// ユーザーの定期券取得
router.get('/:userId/commuter-passes', controller.getCommuterPasses);

module.exports = router;
