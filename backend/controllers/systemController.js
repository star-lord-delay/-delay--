'use strict';

const pool = require('../config/database');
const SystemLog = require('../models/SystemLog');

function isAdminUser(req) {
    return Boolean(req.session && req.session.user && Number(req.session.user.role_id) === 2);
}

// 秒数を日本語変換
function formatUptimeJP(totalSeconds) {
    if (totalSeconds < 60) {
        return `${totalSeconds}秒`;
    }
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    const parts = [];
    if (days > 0) parts.push(`${days}日`);
    if (hours > 0) parts.push(`${hours}時間`);
    if (minutes > 0) parts.push(`${minutes}分`);
    return parts.join('');
}

// システム稼働状況の取得
exports.getSystemStatus = async (req, res) => {
    if (!req.session || !req.session.user) {
    return res.status(401).json({ success: false, message: 'ログインしてください。' });
    }
    if (!isAdminUser(req)) {
        return res.status(403).json({ success: false, message: '管理者権限が必要です。' });
    }

    const checkedAt = new Date().toISOString();
    const uptimeText = formatUptimeJP(Math.floor(process.uptime()));

    // APIサーバーの稼働状況を取得
    const apiStatus = {
        name: 'バックエンドAPI',
        status: '正常',
        detail: `正常に稼働しています（連続稼働：${uptimeText}）`
    };

    // データベースの稼働状況を取得
    let dbStatus = {
        name: 'データベース(MySQL)',
        status: '正常',
        detail: '接続確認OK'
    };

    try {
        await pool.query('SELECT 1');
    } catch (dbError) {
        dbStatus = {
            name: 'データベース(MySQL)',
            status: '異常',
            detail: 'データ保存先への接続に問題が発生しています'
        };

        try {
            await SystemLog.createErrorLog({
                errorCategory: 'DB接続',
                sourceName: 'システム稼働チェック',
                errorMessage: dbError.message,
                contextInfo: 'データベース接続確認時のエラー'
            });
        } catch (_) {}
    }

    // 運行情報の稼働状況を取得
    let transitStatus = {
        name: '運行情報取得',
    status: '正常',
    detail: '常磐線・水郡線・水戸線およびスクールバスの情報を取得できます'
    };

    try {
        const [recentTransitErrors] = await pool.query(
            `SELECT error_message, created_at
            FROM system_error_logs_tbl
            WHERE error_category = 'API取得'
            ORDER BY created_at DESC
            LIMIT 1`
        );
        const hasOdptToken = Boolean(process.env.ODPT_ACCESS_TOKEN || process.env.ODPT_API_KEY);
        if (recentTransitErrors.length > 0) {
            const latest = recentTransitErrors[0];
            const ageMs = Date.now() - new Date(latest.created_at).getTime();
            if (ageMs < 1000 * 60 * 30) {
                transitStatus = {
                    name: '運行情報取得',
                    status: '警告',
                    detail: '直近30分以内に運行情報の取得で一時的なエラーが発生しています'
                };
            }
        } else if (!hasOdptToken) {
            transitStatus = {
                name: '運行情報取得',
                status: '正常',
                detail: '常磐線・水郡線・水戸線およびスクールバスの運行情報を取得できます'
            };
        }
    } catch (_) {}

    // 通知処理状態
    const hasMailConfig = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
    let notificationStatus = hasMailConfig
    ? {
        name: '通知処理',
        status: '正常',
        detail: `メール送信の準備ができています（送信元: ${process.env.EMAIL_USER}）`
    }
    : {
        name: '通知処理',
        status: '警告',
        detail: 'メール送信用のアカウント設定がまだ完了していません'
    };

try {
    const [recentNotifyErrors] = await pool.query(
        `SELECT error_message, created_at
        FROM system_error_logs_tbl
        WHERE error_category = '通知処理'
        ORDER BY created_at DESC
        LIMIT 1`
    );

    if (recentNotifyErrors.length > 0) {
        const latest = recentNotifyErrors[0];
        const ageMs = Date.now() - new Date(latest.created_at).getTime();
        if (ageMs < 1000 * 60 * 30) {
            notificationStatus = {
                name: '通知処理',
                status: '警告',
                detail: '直近30分以内にメール送信でエラーが発生しています'
            };
        }
    }
} catch (_) {}
    res.json({
        success: true,
    checkedAt,
    data: {
        api: apiStatus,
        database: dbStatus,
        transit: transitStatus,
        notification: notificationStatus
    }
});
};

// 管理者操作履歴取得
exports.getOperationLogs = async (req, res) => {
    if (!req.session || !req.session.user) {
        return res.status(401).json({ success: false, message: 'ログインしてください。' });
    }
    if (!isAdminUser(req)) {
        return res.status(403).json({ success: false, message: '管理者権限が必要です。' });
    }

    try {
        const logs = await SystemLog.findOperationLogs({
            category: (req.query.category || '').trim(),
            status: (req.query.status || '').trim(),
            keyword: (req.query.keyword || '').trim(),
            limit: Number(req.query.limit) || 100
        });
        res.json({ success: true, data: logs });
    } catch (error) {
        console.error('管理者操作履歴取得エラー:', error.message);
        return res.status(500).json({ success: false, message: '管理者操作履歴の取得に失敗しました。' });
    }
};

// システムエラー履歴取得
exports.getErrorLogs = async (req, res) => {
    if (!req.session || !req.session.user) {
        return res.status(401).json({ success: false, message: 'ログインしてください。' });
    }
    if (!isAdminUser(req)) {
        return res.status(403).json({ success: false, message: '管理者権限が必要です。' });
    }

    try {
        const logs = await SystemLog.findErrorLogs({
            category: (req.query.category || '').trim(),
            keyword: (req.query.keyword || '').trim(),
            limit: Number(req.query.limit) || 100
        });
        return res.json({ success: true, data: logs });
    } catch (error) {
    console.error('エラー履歴取得エラー:', error.message);
    return res.status(500).json({ success: false, message: 'エラー履歴の取得に失敗しました。' });
    }
};