
const AdminSettings = require('../models/AdminSettings');

// ==============================
// 管理者アカウント一覧を取得
// ==============================
exports.getAdmins = async (req, res) => {
    try {
        if (!req.session.user || Number(req.session.user.role_id) !== 2) {
            return res.status(403).json({
                success: false,
                message: '管理者権限がありません'
            });
        }

        const admins = await AdminSettings.findAllAdmins();

        res.json({
            success: true,
            admins: admins
        });

    } catch (error) {
        console.error('管理者一覧取得エラー:', error);

        res.status(500).json({
            success: false,
            message: '管理者一覧の取得に失敗しました'
        });
    }
};

// ==============================
// ロール一覧を取得
// ==============================
exports.getRoles = async (req, res) => {
    try {
        if (!req.session.user || Number(req.session.user.role_id) !== 2) {
            return res.status(403).json({
                success: false,
                message: '管理者権限がありません'
            });
        }

        const roles = await AdminSettings.findAllRoles();

        res.json({
            success: true,
            roles: roles
        });

    } catch (error) {
        console.error('ロール一覧取得エラー:', error);

        res.status(500).json({
            success: false,
            message: 'ロール一覧の取得に失敗しました'
        });
    }
};

// ==============================
// ロールごとの権限を取得
// ==============================
exports.getRolePermissions = async (req, res) => {
    try {
        if (!req.session.user || Number(req.session.user.role_id) !== 2) {
            return res.status(403).json({
                success: false,
                message: '管理者権限がありません'
            });
        }

        const roleId = Number(req.params.roleId);

        if (!Number.isInteger(roleId) || roleId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'ロールIDが正しくありません'
            });
        }

        const permissions =
            await AdminSettings.findRolePermissions(roleId);

        res.json({
            success: true,
            permissions: permissions
        });

    } catch (error) {
        console.error('権限取得エラー:', error);

        res.status(500).json({
            success: false,
            message: '権限の取得に失敗しました'
        });
    }
};

// ==============================
// ロールごとの権限を保存
// ==============================
exports.saveRolePermissions = async (req, res) => {
    try {
        if (!req.session.user || Number(req.session.user.role_id) !== 2) {
            return res.status(403).json({
                success: false,
                message: '管理者権限がありません'
            });
        }

        const roleId = Number(req.params.roleId);
        const permissions = req.body.permissions;

        if (!Number.isInteger(roleId) || roleId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'ロールIDが正しくありません'
            });
        }

        if (!permissions || typeof permissions !== 'object' || Array.isArray(permissions)) {
            return res.status(400).json({
                success: false,
                message: '権限情報が正しくありません'
            });
        }

        const roles = await AdminSettings.findAllRoles();

        if (!roles.some(role => Number(role.role_id) === roleId)) {
            return res.status(404).json({
                success: false,
                message: '指定されたロールが存在しません'
            });
        }

        await AdminSettings.saveRolePermissions(roleId, permissions);

        res.json({
            success: true,
            message: '権限を保存しました'
        });

    } catch (error) {
        console.error('権限保存エラー:', error);

        res.status(500).json({
            success: false,
            message: '権限の保存に失敗しました'
        });
    }
};
