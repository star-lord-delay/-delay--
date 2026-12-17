
// notification_statuses_tbl
const pool = require('../config/database');

// 日時データをフォーマットする関数
function normalizeDateTime(value) {
  if (!value) return null;

  const str = String(value).trim().replace(/\//g, '-').replace('T', ' ');
  if (!str) return null;

  const match = str.match(/^(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);

  if (match) {
    const datePart = match[1];
    const hh = match[2] || '00';
    const mm = match[3] || '00';
    const ss = match[4] || '00';

    return `${datePart} ${hh}:${mm}:${ss}`;
  }

  const date = new Date(str.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return null;

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');

  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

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
      WHERE
        n.user_id IS NULL
        OR n.user_id = ?
      ORDER BY
        COALESCE(n.start_date, '1970-01-01') DESC,
        n.notification_id DESC`,
      [userId, userId]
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
  async createNotification({
    route_id,
    title,
    content,
    category,
    start_date,
    end_date
  }) {
    const [[maxRow]] = await pool.query(
      'SELECT COALESCE(MAX(notification_id), 0) + 1 AS nextId FROM notification_tbl'
    );

    const nextId = maxRow.nextId;
    const formattedStartDate = normalizeDateTime(start_date);
    const formattedEndDate = normalizeDateTime(end_date);

    await pool.query(
      `INSERT INTO notification_tbl
        (notification_id, route_id, title, content, category, start_date, end_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nextId,
        route_id || 1,
        title,
        content,
        String(category ?? '1'),
        formattedStartDate,
        formattedEndDate
      ]
    );

    return nextId;
  },

  // お問い合わせ返信を特定のユーザーに通知
  async createPersonalNotification({ user_id, title, content }) {
    const [[maxRow]] = await pool.query(
      'SELECT COALESCE(MAX(notification_id), 0) + 1 AS nextId FROM notification_tbl'
    );

    const nextId = maxRow.nextId;

    await pool.query(
      `INSERT INTO notification_tbl
        (
          notification_id,
          route_id,
          user_id,
          title,
          content,
          category,
          start_date,
          end_date
        )
      VALUES (?, ?, ?, ?, ?, ?, NOW(), NULL)`,
      [
        nextId,
        1,
        user_id,
        title,
        content,
        '1'
      ]
    );

    return nextId;
  },

  // 管理者お知らせ更新
  async updateNotification(notificationId, {
    route_id,
    title,
    content,
    category,
    start_date,
    end_date
  }) {
    const formattedStartDate = normalizeDateTime(start_date);
    const formattedEndDate = normalizeDateTime(end_date);

    await pool.query(
      `UPDATE notification_tbl
      SET
        route_id = ?,
        title = ?,
        content = ?,
        category = ?,
        start_date = ?,
        end_date = ?
      WHERE notification_id = ?`,
      [
        route_id || 1,
        title,
        content,
        String(category ?? '1'),
        formattedStartDate,
        formattedEndDate,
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
