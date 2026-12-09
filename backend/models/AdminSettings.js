
const pool = require('../config/database');

const AdminSettings = {

    // ==============================
    // 管理者アカウント一覧を取得
    // ==============================
    async findAllAdmins() {
        const [rows] = await pool.query(
            `SELECT
                u.user_id,
                u.user_name,
                u.email,
                u.role_id,
                r.role_name
            FROM user_tbl AS u
            LEFT JOIN role_tbl AS r
                ON u.role_id = r.role_id
            WHERE r.administrator = 1
            ORDER BY u.user_id ASC`
        );

        return rows;
    },

    // ==============================
    // ロール一覧を取得
    // ==============================
    async findAllRoles() {
        const [rows] = await pool.query(
            `SELECT
                role_id,
                role_name,
                administrator
            FROM role_tbl
            ORDER BY role_id ASC`
        );

        return rows;
    },

    // ==============================
    // ロールごとの権限を取得
    // ==============================
    async findRolePermissions(roleId) {
        const [rows] = await pool.query(
            `SELECT
                permission_name,
                is_allowed
            FROM role_permissions_tbl
            WHERE role_id = ?
            ORDER BY permission_id ASC`,
            [roleId]
        );

        return rows;
    },

    // ==============================
    // ロールごとの権限を保存
    // ==============================
    async saveRolePermissions(roleId, permissions) {

        const permissionNames = [
            'users',
            'notifications',
            'bus',
            'settings'
        ];

        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            for (const permissionName of permissionNames) {

                const isAllowed =
                    permissions[permissionName] === true ? 1 : 0;

                await connection.query(
                    `INSERT INTO role_permissions_tbl
                        (role_id, permission_name, is_allowed)
                     VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE
                        is_allowed = VALUES(is_allowed)`,
                    [roleId, permissionName, isAllowed]
                );
            }

            await connection.commit();

        } catch (error) {
            await connection.rollback();
            throw error;

        } finally {
            connection.release();
        }
    }

};

module.exports = AdminSettings;
