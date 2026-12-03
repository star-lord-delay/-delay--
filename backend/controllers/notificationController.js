// 通知一覧・既読処理
const NotificationStatus = require('../models/NotificationStatus');

// ログイン中のユーザーIDを取得
function getLoginUserId(req) {
  return req.session?.user?.user_id;
}

// 管理者かどうかを判定
function isAdmin(req) {
  return Number(req.session?.user?.role_id) === 2;
}

// 通知一覧を取得
exports.getNotifications = async (req, res) => {
  try {
  console.log('通知APIのセッションID:', req.sessionID);
  console.log('通知APIのログイン情報:', req.session?.user);

    const userId = getLoginUserId(req);

    // ログインしていない場合
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'ログインしてください。'
      });
    }

    const notifications = await NotificationStatus.getUserNotifications(userId);

    res.json({
      success: true,
      data: notifications
    });
  } catch (error) {
    console.error('通知一覧取得エラー:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 通知を既読にする
exports.markAsRead = async (req, res) => {
  try {
    const userId = getLoginUserId(req);
    const notificationId = req.params.notificationId;

    // ログインしていない場合
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'ログインしてください。'
      });
    }

    if (!notificationId || !Number.isInteger(Number(notificationId))) {
      return res.status(400).json({
        success: false,
        message: '正しい通知IDを指定してください。'
      });
    }

    await NotificationStatus.markAsRead(userId, notificationId);

    res.json({
      success: true,
      message: '既読に更新しました。'
    });
  } catch (error) {
    console.error('通知既読処理エラー:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 管理者用: お知らせ新規作成
exports.createNotification = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: '管理者権限が必要です。'
      });
    }

    const { route_id, title, content, delay_minutes, target_audience, category } = req.body;
    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'タイトルと内容は必須です。'
      });
    }

    const id = await NotificationStatus.createNotification({ route_id, title, content, delay_minutes, target_audience, category });
    res.status(201).json({
      success: true,
      notification_id: id,
      message: 'お知らせを作成しました。'
    });
  } catch (error) {
    console.error('お知らせ作成エラー:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 管理者用: お知らせ更新
exports.updateNotification = async (req, res) => {
  try {
    if (isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: '管理者権限が必要です。'
      });
    }

    const notificationId = Number(req.params.notificationId);
    const { route_id, title, content, delay_minutes, target_audience, category } = req.body;
    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'タイトルと内容は必須です。'
      });
    }

    await NotificationStatus.updateNotification(notificationId, { route_id, title, content, delay_minutes, target_audience, category });
    res.json({
      success: true,
      message: 'お知らせを更新しました。'
    });
  } catch (error) {
    console.error('お知らせ更新エラー:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 管理者用: お知らせ削除
exports.deleteNotification = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: '管理者権限が必要です。'
      });
    }

    const notificationId = Number(req.params.notificationId);
    await NotificationStatus.deleteNotification(notificationId);
    res.json({
      success: true,
      message: 'お知らせを削除しました。'
    });
  } catch (error) {
    console.error('お知らせ削除エラー:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
