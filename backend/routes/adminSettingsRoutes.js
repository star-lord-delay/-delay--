
const express = require('express');
const controller = require('../controllers/AdminSettingsController');

const router = express.Router();

// 管理者一覧を取得
router.get('/admins', controller.getAdmins);

// ロール一覧を取得
router.get('/roles', controller.getRoles);

// ロールごとの権限を取得
router.get('/roles/:roleId/permissions', controller.getRolePermissions);

// ロールごとの権限を保存
router.put('/roles/:roleId/permissions', controller.saveRolePermissions);

module.exports = router;
