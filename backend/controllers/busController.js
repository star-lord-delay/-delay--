// バス運行情報API
const BusSchedule = require('../models/BusSchedule');
const SystemLog = require('../models/SystemLog');

// HH:MM または HH:MM:SS 形式のバリデーションと正規化
function normalizeTime(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if (!match) return null;
  return `${match[1]}:${match[2]}:${match[3] || '00'}`;
}

// ダイヤ状態のバリエーション
const ALLOWED_SCHEDULE_TYPES = ['通常ダイヤ', '特別・変更時刻'];
function normalizeScheduleType(raw) {
  if (typeof raw === 'string' && ALLOWED_SCHEDULE_TYPES.includes(raw.trim())) {
    return raw.trim();
  }
  return '通常ダイヤ';
}

// 管理者チェック
function isAdmin(req) {
  return req.session && req.session.user && Number(req.session.user.role_id) === 2;
}

exports.getBusSchedules = async (req, res) => {
  try {
    const data = req.query.upcoming === 'true'
      ? await BusSchedule.findUpcoming(req.query.from || new Date().toTimeString().slice(0, 8))
      : await BusSchedule.findAll();
    res.json({ success: true, data });
  } catch (error) {
    SystemLog.createErrorLog({
      errorCategory: 'DB接続',
      sourceName: 'GET /api/bus-schedule',
      errorMessage: error.message || 'バス時刻表の取得に失敗しました。',
      contextInfo: 'バス運行情報取得'
    }).catch(() => {});

    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBusSchedule = async (req, res) => {
  try {
    const schedule = await BusSchedule.findById(req.params.busId);
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'バス便が見つかりません。' });
    }
    res.json({ success: true, data: schedule });
  } catch (error) {
    SystemLog.createErrorLog({
      errorCategory: 'DB接続',
      sourceName: 'GET /api/bus-schedule/:busId',
      errorMessage: error.message || 'バス便の取得に失敗しました。',
      contextInfo: `便ID=${req.params.busId}`
    }).catch(() => {});

    res.status(500).json({ success: false, message: error.message });
  }
};

// 管理者によるバス便追加
exports.addBusSchedule = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ success: false, message: '管理者権限が必要です。' });
    }

    const time = normalizeTime(req.body.bus_time);
    const scheduleType = normalizeScheduleType(req.body.schedule_type);
    if (!time) {
      return res.status(400).json({ success: false, message: '正しい時刻（HH:MM）を指定してください。' });
    }

    const current = await BusSchedule.findAll();
    if (current.some(b => String(b.bus_time).slice(0, 5) === time.slice(0, 5))) {
      return res.status(400).json({ success: false, message: '同じ時刻の便がすでに登録されています。' });
    }

    const updated = await BusSchedule.addService(time, scheduleType);
    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: 'バス便追加',
      targetInfo: `時刻: ${time.slice(0, 5)}（${scheduleType}）`,
      resultStatus: '成功',
      detailMessage: '新規バス便を追加'
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: '新しいバス便を追加しました。',
      data: updated
    });
  } catch (error) {
    console.error('バス便追加エラー:', error);

    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: 'バス便追加',
      targetInfo: `時刻: ${req.body?.bus_time || '-'}`,
      resultStatus: '失敗',
      detailMessage: error.message || 'バス便の追加に失敗しました。'
    }).catch(() => {});

    SystemLog.createErrorLog({
      errorCategory: 'DB接続',
      sourceName: 'POST /api/bus-schedule',
      errorMessage: error.message || 'バス便の追加に失敗しました。',
      contextInfo: `時刻=${req.body?.bus_time || '-'}`
    }).catch(() => {});SystemLog.createErrorLog({
      errorCategory: 'DB接続',
      sourceName: 'POST /api/bus-schedule',
      errorMessage: error.message || 'バス便の追加に失敗しました。',
      contextInfo: `時刻=${req.body?.bus_time || '-'}`
    }).catch(() => {});

    return res.status(500).json({ success: false, message: 'バス便の追加に失敗しました。' });
  }
};

// 管理者によるバス時刻の変更
exports.updateBusSchedule = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ success: false, message: '管理者権限が必要です。' });
    }

    const targetId = Number(req.params.busId);
    const time = normalizeTime(req.body.bus_time);
    const scheduleType = normalizeScheduleType(req.body.schedule_type);

    if (!targetId || !time) {
      return res.status(400).json({ success: false, message: '便番号または時刻が正しくありません。' });
    }

    const current = await BusSchedule.findAll();
    const isDuplicate = current.some((b) => {
      const sameTime = String(b.bus_time).slice(0, 5) === time.slice(0, 5);
      const isSelf = Number(b.bus_service) === targetId || Number(b.bus_id) === targetId;
      return sameTime && !isSelf;
    });

    if (isDuplicate) {
      return res.status(400).json({ success: false, message: '同じ時刻の便がすでに存在します。' });
    }

    const updated = await BusSchedule.updateTime(targetId, time, scheduleType);
    if (!updated) {
      return res.status(404).json({ success: false, message: '対象のバス便が見つかりません。' });
    }

    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: 'バス時刻変更',
      targetInfo: `便ID: ${targetId} → ${time.slice(0, 5)}（${scheduleType}）`,
      resultStatus: '成功',
      detailMessage: '発車時刻を更新'
    }).catch(() => {});

    return res.json({
      success: true,
      message: '発車時刻を更新しました。',
      data: updated
    });
  } catch (error) {
    console.error('バス時刻更新エラー:', error);

    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: 'バス時刻変更',
      targetInfo: `便ID: ${req.params.busId}`,
      resultStatus: '失敗',
      detailMessage: error.message || '発車時刻の更新に失敗しました。'
    }).catch(() => {});

    SystemLog.createErrorLog({
      errorCategory: 'DB接続',
      sourceName: 'PUT /api/bus-schedule/:busId',
      errorMessage: error.message || '発車時刻の更新に失敗しました。',
      contextInfo: `便ID=${req.params.busId}`
    }).catch(() => {});

    return res.status(500).json({ success: false, message: '発車時刻の更新に失敗しました。' });
  }
};

// 管理者によるバス便の削除
exports.deleteBusSchedule = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ success: false, message: '管理者権限が必要です。' });
    }

    const targetId = Number(req.params.busId);
    const updated = await BusSchedule.deleteService(targetId);
    if (!updated) {
      return res.status(404).json({ success: false, message: '削除対象のバス便が見つかりません。' });
    }

    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: 'バス便削除',
      targetInfo: `便ID: ${targetId}`,
      resultStatus: '成功',
      detailMessage: 'バス便を削除'
    }).catch(() => {});

    return res.json({
      success: true,
      message: 'バス便を削除しました。',
      data: updated
    });
  } catch (error) {
    console.error('バス便削除エラー:', error);

    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: 'バス便削除',
      targetInfo: `便ID: ${req.params.busId}`,
      resultStatus: '失敗',
      detailMessage: error.message || 'バス便の削除に失敗しました。'
    }).catch(() => {});

    SystemLog.createErrorLog({
      errorCategory: 'DB接続',
      sourceName: 'DELETE /api/bus-schedule/:busId',
      errorMessage: error.message || 'バス便の削除に失敗しました。',
      contextInfo: `便ID=${req.params.busId}`
    }).catch(() => {});

    return res.status(500).json({ success: false, message: 'バス便の削除に失敗しました。' });
  }
};

// 管理者によるデフォルト時刻表へのリセット
exports.resetBusSchedules = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({ success: false, message: '管理者権限が必要です。' });
    }

    const updated = await BusSchedule.resetToDefault();

    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: '通常ダイヤ復元',
      targetInfo: 'スクールバス時刻表',
      resultStatus: '成功',
      detailMessage: 'デフォルト時刻表へリセット'
    }).catch(() => {});

    return res.json({
      success: true,
      message: '通常ダイヤに復元しました。',
      data: updated
    });
  } catch (error) {
    console.error('通常ダイヤ復元エラー:', error);

    SystemLog.createOperationLog({
      adminUserId: req.session?.user?.user_id,
      category: '時刻表管理',
      actionName: '通常ダイヤ復元',
      targetInfo: 'スクールバス時刻表',
      resultStatus: '失敗',
      detailMessage: error.message || '通常ダイヤへの復元に失敗しました。'
    }).catch(() => {});

    SystemLog.createErrorLog({
      errorCategory: 'DB接続',
      sourceName: 'POST /api/bus-schedule/reset',
      errorMessage: error.message || '通常ダイヤへの復元に失敗しました。',
      contextInfo: '通常ダイヤ復元'
    }).catch(() => {});

    return res.status(500).json({ success: false, message: '通常ダイヤへの復元に失敗しました。' });
  }
};