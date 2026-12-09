
const pool = require('../config/database');

// ==============================
// ロールごとの権限を確認する
// ==============================
function requirePermission(permissionName) {

    return async (req, res, next) => {

        try {
            // ログイン確認
            if (!req.session.user) {
                return res.status(401).json({
                    success: false,
                    message: 'ログインしてください。'
                });
            }

            // ログインユーザーのロールID
            const roleId = Number(req.session.user.role_id);

            // MySQLから権限を取得
            const [rows] = await pool.query(
                `SELECT is_allowed
                 FROM role_permissions_tbl
                 WHERE role_id = ?
                 AND permission_name = ?
                 LIMIT 1`,
                [roleId, permissionName]
            );

            // 権限が登録されていない場合
            if (rows.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'この機能を利用する権限がありません。'
                });
            }

            // 利用が許可されていない場合
            if (Number(rows[0].is_allowed) !== 1) {
                return res.status(403).json({
                    success: false,
                    message: 'この機能を利用する権限がありません。'
                });
            }

            // 権限があれば次の処理へ
            next();

        } catch (error) {
            console.error('権限確認エラー:', error);

            return res.status(500).json({
                success: false,
                message: '権限の確認に失敗しました。'
            });
        }
    };
}

module.exports = requirePermission;
