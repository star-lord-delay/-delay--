
// notification_settings_tbl
const pool = require('../config/database');


module.exports = {
    // ユーザーの通知設定を取得
    async findByUserId(userId) {
        const [rows] = await pool.query(
            `SELECT
                user_id,
                delay_notification,
                service_alert_notification,
                bus_time_notification
             FROM notification_settings_tbl
             WHERE user_id = ?
             LIMIT 1`,
            [userId]
        );

        // 設定が未登録なら初期設定を返す
        if (rows.length === 0) {
            return {
                user_id: userId,
                delay_notification: 1,
                service_alert_notification: 1,
                bus_time_notification: 1
            };
        }

        return rows[0];
    },

    // ユーザーの通知設定を保存
    async save(userId, settings) {
        await pool.query(
            `INSERT INTO notification_settings_tbl (
                user_id,
                delay_notification,
                service_alert_notification,
                bus_time_notification
            )
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                delay_notification = VALUES(delay_notification),
                service_alert_notification = VALUES(service_alert_notification),
                bus_time_notification = VALUES(bus_time_notification)`,
            [
                userId,
                settings.delay_notification,
                settings.service_alert_notification,
                settings.bus_time_notification
            ]
        );

        return this.findByUserId(userId);
    }
};
