// inquiry_tbl
const pool = require('../config/database');

module.exports = {
    // お問い合わせをデータベースに保存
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
    }
};