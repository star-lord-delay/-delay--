'use strict';

const crypto = require('crypto');
const pool = require('../config/database');

const DEFAULT_EXPIRES_MINUTES = 30;

function hashToken(rawToken) {
    return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

const PasswordReset = {
    generateRawToken() {
        return crypto.randomBytes(32).toString('hex');
    },
    
    hashToken,
    
    async createToken(userId, expiresMinutes = DEFAULT_EXPIRES_MINUTES) {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();
            await conn.query(
                `UPDATE password_reset_tokens_tbl
                SET used_at = NOW()
                WHERE user_id = ? AND used_at IS NULL`,
                [userId]
            );
            
            const rawToken = this.generateRawToken();
            const tokenHash = hashToken(rawToken);
            const mins = Number.isFinite(Number(expiresMinutes)) && Number(expiresMinutes) > 0 ? Number(expiresMinutes) : DEFAULT_EXPIRES_MINUTES;
            
            const [result] = await conn.query(
                `INSERT INTO password_reset_tokens_tbl
                (user_id, token_hash, expires_at)
                VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
                [userId, tokenHash, mins]
            );
            
            await conn.commit();
            
            return {
                resetId: result.insertId,
                rawToken,
                tokenHash,
                expiresMinutes: mins
            };
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    },
    
    async invalidateById(resetId) {
        if (!resetId) return;
        await pool.query(
            `UPDATE password_reset_tokens_tbl
            SET used_at = COALESCE(used_at, NOW())
            WHERE reset_id = ?`,
            [resetId]
        );
    },
    
    async findValidByRawToken(rawToken) {
        if (!rawToken || typeof rawToken !== 'string') return null;
        const tokenHash = hashToken(rawToken.trim());
        
        const [rows] = await pool.query(
            `SELECT
            prt.reset_id,
            prt.user_id,
            prt.expires_at,
            prt.used_at,
            u.email,
            u.user_name,
            u.role_id
            FROM password_reset_tokens_tbl AS prt
            INNER JOIN user_tbl AS u ON prt.user_id = u.user_id
            WHERE prt.token_hash = ?
            AND prt.used_at IS NULL
            AND prt.expires_at > NOW()
            LIMIT 1`,
            [tokenHash]
        );
        
        return rows[0] || null;
    },
    
    async consumeAndUpdatePassword(rawToken, newPasswordHash) {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();
            
            const tokenHash = hashToken(String(rawToken).trim());
            
            const [rows] = await conn.query(
                `SELECT reset_id, user_id
                FROM password_reset_tokens_tbl
                WHERE token_hash = ?
                AND used_at IS NULL
                AND expires_at > NOW()
                LIMIT 1
                FOR UPDATE`,
                [tokenHash]
            );
            
            if (rows.length === 0) {
                await conn.rollback();
                return { success: false, reason: 'INVALID_OR_EXPIRED' };
            }
            
            const tokenRow = rows[0];
            
            const [markRes] = await conn.query(
                `UPDATE password_reset_tokens_tbl
                SET used_at = NOW()
                WHERE reset_id = ? AND used_at IS NULL`,
                [tokenRow.reset_id]
            );
            
            if (markRes.affectedRows === 0) {
                await conn.rollback();
                return { success: false, reason: 'ALREADY_USED' };
            }
            
            const [userRes] = await conn.query(
                `UPDATE user_tbl
                SET password_hash = ?,
                session_version = COALESCE(session_version, 1) + 1
                WHERE user_id = ?`,
                [newPasswordHash, tokenRow.user_id]
            );
            
            if (userRes.affectedRows === 0) {
                await conn.rollback();
                return { success: false, reason: 'USER_NOT_FOUND' };
            }
            
            await conn.query(
                `UPDATE password_reset_tokens_tbl
                SET used_at = COALESCE(used_at, NOW())
                WHERE user_id = ? AND used_at IS NULL`,
                [tokenRow.user_id]
            );
            
            await conn.commit();
            return { success: true, userId: tokenRow.user_id };
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    }
};

module.exports = PasswordReset;