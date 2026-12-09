
const pool = require('../config/database');

const User = {

    // ========================================
    // ユーザーIDから1人のユーザーを取得
    // ========================================

    async findById(userId) {
        const [rows] = await pool.query(
            'SELECT * FROM user_tbl WHERE user_id = ?',
            [userId]
        );

        return rows[0];
    },


    // ========================================
    // プロフィール情報を取得
    // パスワード情報は取得しない
    // ========================================

    async findProfileById(userId) {
        const [rows] = await pool.query(
            `SELECT
                user_id,
                user_name,
                email,
                role_id
             FROM user_tbl
             WHERE user_id = ?`,
            [userId]
        );

        return rows[0];
    },


    // ========================================
    // 氏名を更新
    // ========================================

    async updateName(userId, userName) {
        const [result] = await pool.query(
            `UPDATE user_tbl
             SET user_name = ?
             WHERE user_id = ?`,
            [userName, userId]
        );

        if (result.affectedRows === 0) {
            throw new Error('更新対象のユーザーが見つかりません。');
        }

        return result.affectedRows;
    },


    // ========================================
    // メールアドレスからユーザーを取得
    // ========================================

    async findByEmail(email) {
        const [rows] = await pool.query(
            'SELECT * FROM user_tbl WHERE email = ?',
            [email]
        );

        return rows[0];
    },


    // ========================================
    // 新規ユーザー登録
    // ========================================

    async create({ name, email, password_hash, role_id }) {
        const [result] = await pool.query(
            `INSERT INTO user_tbl
            (user_name, email, password_hash, role_id)
            VALUES (?, ?, ?, ?)`,
            [name, email, password_hash, role_id || 1]
        );

        return result.insertId;
    },


    // ========================================
    // 管理者用：学生一覧を取得
    // ========================================

    async findAllStudents() {
        const [rows] = await pool.query(
            `SELECT
                user_id,
                user_name,
                email,
                role_id
            FROM user_tbl
            WHERE role_id = 1
            ORDER BY user_id ASC`
        );

        return rows;
    },

    // ========================================
    // 管理者用：全ユーザー一覧（利用駅・登録日時つき）を取得
    // ========================================
    async findAllWithStation() {
        const [rows] = await pool.query(
            `SELECT
                u.*,
                (
                    SELECT s.station_name
                    FROM user_stations_tbl us
                    JOIN station_tbl s ON us.station_id = s.station_id
                    WHERE us.user_id = u.user_id
                    ORDER BY us.station_id DESC
                    LIMIT 1
                ) AS station_name
            FROM user_tbl u
            ORDER BY u.user_id ASC`
        );
        return rows.map(({ password_hash, password, ...safeUser }) => safeUser);
    },

    // ========================================
    // 管理者用：ユーザーを削除
    // ========================================
    async deleteById(userId) {
        const relatedTables = [
            'user_stations_tbl',
            'commuter_pass_tbl',
            'commuter_passes_tbl',
            'notification_settings_tbl',
            'notification_reads_tbl',
            'user_notifications_tbl',
            'inquiry_tbl',
            'inquiries_tbl'
        ];

        for (const table of relatedTables) {
            try {
                await pool.query(`DELETE FROM ${table} WHERE user_id = ?`, [userId]);
            } catch (_) {
                // 存在しないテーブル名の場合はスキップ
            } 
        }

        const [result] = await pool.query(
            'DELETE FROM user_tbl WHERE user_id = ?',
            [userId]
        );

        return result.affectedRows;
    }
};

module.exports = User;
