// notification_statuses_tbl
const pool = require('../config/database');

const NotificationStatus = {
  // ユーザーごとの通知一覧を取得
  async getUserNotifications(userId) {
    const [rows] = await pool.query(
      `SELECT
        n.*,
        r.route_name,
        CASE
          WHEN ns.status = '1' THEN 'read'
          ELSE 'unread'
        END AS read_status
      FROM notification_tbl n
      LEFT JOIN route_tbl r
        ON n.route_id = r.route_id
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
  },
  
  // 管理者お知らせ新規作成
  async createNotification({ route_id, title, content, delay_minutes, target_audience, category}) {
    const [[maxRow]] = await pool.query(
      'SELECT COALESCE(MAX(notification_id), 0) + 1 AS nextId FROM notification_tbl'
    );
    const nextId = maxRow.nextId;

    await pool.query(
      `INSERT INTO notification_tbl
        (notification_id, route_id, title, content, delay_minutes, target_audience, category)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nextId,
        route_id || 1,
        title,
        content,
        delay_minutes !== '' && delay_minutes !== null && delay_minutes !== undefined ? Number(delay_minutes) : null,
        String(target_audience ?? '0'),
        String(category ?? '0')
      ]
    );
    return nextId;
  },

  // 管理者お知らせ更新
  async updateNotification(notificationId, { route_id, title, content, delay_minutes, target_audience, category}) {
    await pool.query(
      `UPDATE notification_tbl
      SET
        route_id = ?,
        title = ?,
        content = ?,
        delay_minutes = ?,
        target_audience = ?,
        category = ?
      WHERE notification_id = ?`,
      [
        route_id || 1,
        title,
        content,
        delay_minutes !== '' && delay_minutes !== null && delay_minutes !== undefined ? Number(delay_minutes) : null,
        String(target_audience ?? '0'),
        String(category ?? '0'),
        notificationId
      ]
    );
  },
  // 管理者お知らせ削除
  async deleteNotification(notificationId) {
    await pool.query(
      'DELETE FROM notification_statuses_tbl WHERE notification_id = ?',
      [notificationId]
    );
    await pool.query(
      'DELETE FROM notification_tbl WHERE notification_id = ?',
      [notificationId]
    );
  }
};
module.exports = NotificationStatus;
