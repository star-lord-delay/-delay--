'use strict';

const pool = require('../config/database');

// ログの保存期間
const LOG_RETENTION_DAYS = 90;

const SystemLog = {
    async createOperationLog({
        adminUserId = null,
        category = 'その他',
        actionName,
        targetInfo = null,
        resultStatus = '成功',
        detailMessage = null
    }) {
        const safeAdminId = adminUserId !== null && adminUserId !== undefined && !Number.isNaN(Number(adminUserId))
            ? Number(adminUserId) : null;
        
        const safeCategory = String(category || 'その他').slice(0, 50);
    const safeAction = String(actionName || '管理操作').slice(0, 120);
    const safeTarget = targetInfo ? String(targetInfo).slice(0, 255) : null;
    const safeStatus = resultStatus === '失敗' ? '失敗' : '成功';
    const safeDetail = detailMessage ? String(detailMessage).slice(0, 255) : null;

    const [result] = await pool.query(
        `INSERT INTO admin_operation_logs_tbl
        (admin_user_id, category, action_name, target_info, result_status, detail_message)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [safeAdminId, safeCategory, safeAction, safeTarget, safeStatus, safeDetail]
    );

    // 古い操作履歴ログの削除
    pool.query(
        `DELETE FROM admin_operation_logs_tbl
        WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [LOG_RETENTION_DAYS]
    ).catch(() => {});

    return result.insertId;
},
async findOperationLogs({ category = '', status = '', keyword = '', limit = 100 } = {}) {
    const safeLimit = Number.isInteger(limit) && Number(limit) > 0 && Number(limit) <= 500
        ? Number(limit) : 100;
    
    const conditions = [];
    const params = [];

    if (category) {
        conditions.push('l.category = ?');
        params.push(category);
    }

    if (status) {
        conditions.push('l.result_status = ?');
        params.push(status);
    }

    if (keyword) {
        conditions.push(
            '(l.action_name LIKE ? OR l.target_info LIKE ? OR l.detail_message LIKE ? OR u.user_name LIKE ? OR u.email LIKE ?)'
        );
        const like = `%${keyword}%`;
        params.push(like, like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(safeLimit);

    const [rows] = await pool.query(
        `SELECT
        l.log_id,
        l.admin_user_id,
        u.user_name AS admin_name,
        u.email AS admin_email,
        l.category,
        l.action_name,
        l.target_info,
        l.result_status,
        l.detail_message,
        l.created_at
        FROM admin_operation_logs_tbl AS l
        LEFT JOIN user_tbl AS u ON l.admin_user_id = u.user_id
        ${whereSql}
        ORDER BY l.created_at DESC, l.log_id DESC
        LIMIT ?`,
        params
    );
    return rows;
},

async createErrorLog({
    errorCategory = 'システム',
    sourceName,
    errorMessage,
    contextInfo = null
}) {
    const safeCategory = String(errorCategory || 'システム').slice(0, 50);
    const safeSource = String(sourceName || '不明').slice(0, 120);
    const safeMessage = String(errorMessage || 'エラーが発生しました。').slice(0, 255);
    const safeContext = contextInfo ? String(contextInfo).slice(0, 255) : null;

    const [result] = await pool.query(
        `INSERT INTO system_error_logs_tbl
        (error_category, source_name, error_message, context_info)
        VALUES (?, ?, ?, ?)`,
        [safeCategory, safeSource, safeMessage, safeContext]
    );

    // 古いエラー履歴ログの削除
    pool.query(
        `DELETE FROM system_error_logs_tbl
        WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [LOG_RETENTION_DAYS]
    ).catch(() => {});

    return result.insertId;
},

async findErrorLogs({ category = '', keyword = '', limit = 100 } = {}) {
    const safeLimit = Number.isInteger(Number(limit)) && Number(limit) > 0 && Number(limit) <= 500
        ? Number(limit) : 100;
    
    const conditions = [];
    const params = [];

    if (category) {
        conditions.push('error_category = ?');
        params.push(category);
    }

    if (keyword) {
        conditions.push('(source_name LIKE ? OR error_message LIKE ? OR context_info LIKE ?)');
        const like = `%${keyword}%`;
        params.push(like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(safeLimit);

    const [rows] = await pool.query(
        `SELECT
        error_id,
        error_category,
        source_name,
        error_message,
        context_info,
        created_at
        FROM system_error_logs_tbl
        ${whereSql}
        ORDER BY created_at DESC, error_id DESC
        LIMIT ?`,
        params
    );
    return rows;
}
};

module.exports = SystemLog;