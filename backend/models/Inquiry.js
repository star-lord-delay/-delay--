
const pool = require('../config/database');

module.exports = {
    // ==============================
    // お問い合わせをデータベースに保存
    // ==============================
    async create(userId, inquiry) {
        const [result] = await pool.query(
            `INSERT INTO inquiry_tbl (
                user_id,
                inquiry_type,
                subject,
                message
            )
            VALUES (?, ?, ?, ?)`,
            [
                userId,
                inquiry.inquiry_type,
                inquiry.subject,
                inquiry.message
            ]
        );

        return {
            inquiry_id: result.insertId,
            user_id: userId,
            inquiry_type: inquiry.inquiry_type,
            subject: inquiry.subject,
            message: inquiry.message,
            status: '未対応'
        };
    },

    // ==============================
    // 管理者：お問い合わせ一覧取得
    // ==============================
    async findAll() {
        const [rows] = await pool.query(
            `SELECT
                i.inquiry_id,
                i.user_id,
                u.user_name,
                u.email,
                i.inquiry_type,
                i.subject,
                i.message,
                i.status,
                i.created_at,
                i.admin_reply,
                i.replied_at,
                i.replied_by
            FROM inquiry_tbl i
            LEFT JOIN user_tbl u
                ON i.user_id = u.user_id
            ORDER BY
                CASE i.status
                    WHEN '未対応' THEN 1
                    WHEN '対応中' THEN 2
                    WHEN '対応済み' THEN 3
                    ELSE 4
                END,
                i.created_at DESC`
        );

        return rows;
    },

    // ==============================
    // 管理者：お問い合わせ詳細取得
    // ==============================
    async findById(inquiryId) {
        const [rows] = await pool.query(
            `SELECT
                i.inquiry_id,
                i.user_id,
                u.user_name,
                u.email,
                i.inquiry_type,
                i.subject,
                i.message,
                i.status,
                i.created_at,
                i.admin_reply,
                i.replied_at,
                i.replied_by
            FROM inquiry_tbl i
            LEFT JOIN user_tbl u
                ON i.user_id = u.user_id
            WHERE i.inquiry_id = ?`,
            [inquiryId]
        );

        return rows[0] || null;
    },

    // ==============================
    // 管理者：対応状況更新
    // ==============================
    async updateStatus(inquiryId, status) {
        const [result] = await pool.query(
            `UPDATE inquiry_tbl
            SET status = ?
            WHERE inquiry_id = ?`,
            [status, inquiryId]
        );

        return result.affectedRows > 0;
    },

    // ==============================
    // 管理者：お問い合わせへの返信
    // ==============================
    async updateReply(inquiryId, reply, adminId) {
        const [result] = await pool.query(
            `UPDATE inquiry_tbl
            SET
                admin_reply = ?,
                replied_at = NOW(),
                replied_by = ?
            WHERE inquiry_id = ?`,
            [
                reply,
                adminId,
                inquiryId
            ]
        );

        return result.affectedRows > 0;
    }
};
