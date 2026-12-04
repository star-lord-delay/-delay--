
// 緊急連絡先管理
const pool = require('../config/database');

module.exports = {
    // ログインユーザーの緊急連絡先を取得
    async findByUserId(userId) {
        const sql = `
            SELECT
                emergency_contact_id,
                user_id,
                contact_name,
                phone_number,
                created_at,
                updated_at
            FROM emergency_contact_tbl
            WHERE user_id = ?
        `;

        const [rows] = await pool.execute(sql, [userId]);

        return rows.length > 0 ? rows[0] : null;
    },

    // 緊急連絡先を登録・更新
    async saveForUser(userId, contactName, phoneNumber) {
        const sql = `
            INSERT INTO emergency_contact_tbl
                (user_id, contact_name, phone_number)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE
                contact_name = VALUES(contact_name),
                phone_number = VALUES(phone_number)
        `;

        const [result] = await pool.execute(sql, [
            userId,
            contactName,
            phoneNumber
        ]);

        return result;
    },

    // 緊急連絡先を削除
    async deleteByUserId(userId) {
        const sql = `
            DELETE FROM emergency_contact_tbl
            WHERE user_id = ?
        `;

        const [result] = await pool.execute(sql, [userId]);

        return result;
    }
};
