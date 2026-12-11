'use strict';

const API_ORIGIN = (typeof API_BASE_URL === 'string' && API_BASE_URL.trim()) ? API_BASE_URL.replace(/\/+$/, '') : 'http://127.0.0.1:3000/api';

const params = new URLSearchParams(window.location.search);
const token = (params.get('token') || '').trim();

const resetPasswordForm = document.getElementById('resetPasswordForm');
const newPasswordInput = document.getElementById('newPassword');
const confirmPasswordInput = document.getElementById('confirmPassword');
const messageEl = document.getElementById('message');
const submitBtn = document.getElementById('submitNewPasswordBtn');
const completedArea = document.getElementById('completedArea');
const completedMessageEl = document.getElementById('completedMessage');

async function verifyInitialToken() {
    if (!token) {
        messageEl.textContent = '再設定用URLが正しくありません。再度リセット申請を行ってください。';
        if (submitBtn) submitBtn.disabled = true;
        return;
    }

    try {
        const res = await fetch(
            `${API_ORIGIN}/auth/password-reset/verify?token=${encodeURIComponent(token)}`,
            {
                method: 'GET',
                credentials: 'include'
            }
        );
        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.success) {
            messageEl.textContent = data.message || '再設定用URLが無効か、有効期限が切れています。';
            if (submitBtn) submitBtn.disabled = true;
        }
    } catch (error) {
        console.error('トークン確認エラー:', error);
        messageEl.textContent = '接続できません。ネットワークの状態を確認してください。';
    }
}

resetPasswordForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    messageEl.classList.remove('success');
    messageEl.textContent = '';

    if (!token) {
        messageEl.textContent = '再設定用トークンが見つかりません。';
        return;
    }

    if (!newPassword || !confirmPassword) {
        messageEl.textContent = '新しいパスワードと確認用パスワードを入力してください。';
        return;
    }

    if (newPassword.length < 8) {
        messageEl.textContent = 'パスワードは8文字以上で入力してください。';
        return;
    }

    if (newPassword !== confirmPassword) {
        messageEl.textContent = '新しいパスワードと確認用パスワードが一致しません。';
        return;
    }

    if (submitBtn) submitBtn.disabled = true;
    messageEl.textContent = 'パスワードの更新をしています...';

    try {
        const res = await fetch(`${API_ORIGIN}/auth/password-reset/confirm`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                token,
                newPassword,
                confirmPassword
            })
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.success) {
            messageEl.textContent = data.message || 'パスワードの更新に失敗しました。';
            return;
        }

        resetPasswordForm.style.display = 'none';
        if (completedArea && completedMessageEl) {
            completedMessageEl.textContent = data.message || 'パスワードを再設定しました。新しいパスワードでログインしてください。';
            completedArea.style.display = 'block';
        }
    } catch (error) {
        console.error('パスワード更新エラー:', error);
        messageEl.textContent = '接続できません。ネットワークの状態を確認してください。';
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
});

document.addEventListener('DOMContentLoaded', verifyInitialToken);