
// commuter_pass_tbl
const pool = require('../config/database');

module.exports = {
    // ユーザーの定期券情報を取得（1件）
    async findByUserId(userId) {
        const [rows] = await pool.query(
            `SELECT
                commuter_pass_id,
                user_id,
                DATE_FORMAT(expiration_date, '%Y-%m-%d') AS expiration_date
             FROM commuter_pass_tbl
             WHERE user_id = ?
             ORDER BY commuter_pass_id ASC
             LIMIT 1`,
            [userId]
        );

        return rows[0] || null;
    },

    // 定期券情報を登録または更新
    async saveForUser(userId, expirationDate) {
        const [rows] = await pool.query(
            `SELECT commuter_pass_id
             FROM commuter_pass_tbl
             WHERE user_id = ?
             ORDER BY commuter_pass_id ASC
             LIMIT 1`,
            [userId]
        );

        // 既に登録されている場合は更新
        if (rows.length > 0) {
            await pool.query(
                `UPDATE commuter_pass_tbl
                 SET expiration_date = ?
                 WHERE commuter_pass_id = ?
                   AND user_id = ?`,
                [
                    `${expirationDate} 23:59:59`,
                    rows[0].commuter_pass_id,
                    userId
                ]
            );
        } else {
            // 未登録の場合は新規登録
            await pool.query(
                `INSERT INTO commuter_pass_tbl
                    (user_id, expiration_date)
                 VALUES (?, ?)`,
                [userId, `${expirationDate} 23:59:59`]
            );
        }

        return this.findByUserId(userId);
    },

    // 定期券情報を削除
    async deleteByUserId(userId) {
        await pool.query(
            'DELETE FROM commuter_pass_tbl WHERE user_id = ?',
            [userId]
        );
    }
};
