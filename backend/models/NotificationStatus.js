
// notification_statuses_tbl
const pool = require('../config/database');

const NotificationStatus = {
  // ユーザーごとの通知一覧を取得
  async getUserNotifications(userId) {
    const [rows] = await pool.query(
      `SELECT
        n.*,
        CASE
          WHEN ns.status = '1' THEN 'read'
          ELSE 'unread'
        END AS read_status
      FROM notification_tbl n
      LEFT JOIN notification_statuses_tbl ns
        ON n.notification_id = ns.notification_id
        AND ns.user_id = ?
      ORDER BY n.created_at DESC`,
      [userId]
    );

    return rows;
  },

  // 通知を既読にする
  async markAsRead(userId, notificationId) {
    await pool.query(
      `INSERT INTO notification_statuses_tbl
        (user_id, notification_id, status)
      VALUES (?, ?, '1')
      ON DUPLICATE KEY UPDATE status = '1'`,
      [userId, notificationId]
    );
  }
};

module.exports = NotificationStatus;
