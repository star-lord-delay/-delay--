'use strict';

const API_ORIGIN =
(typeof API_BASE_URL === 'string' && API_BASE_URL.trim())
    ? API_BASE_URL.replace(/\/+$/, '')
    : 'http://127.0.0.1:3000/api';

const forgotPasswordForm = document.getElementById('forgotPasswordForm');
const emailInput = document.getElementById('email');
const messageEl = document.getElementById('message');
const submitBtn = document.getElementById('submitResetRequestBtn');

forgotPasswordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    messageEl.classList.remove('success');
    messageEl.textContent = '';
    
    if (!email) {
        messageEl.textContent = 'メールアドレスを入力してください。';
        return;
    }
    
    if (submitBtn) submitBtn.disabled = true;
    messageEl.textContent = '送信処理を行っています...';
    
    try {
        const res = await fetch(`${API_ORIGIN}/auth/password-reset/request`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email })
        });
        
        const data = await res.json().catch(() => ({}));
        
        if (!res.ok || !data.success) {
            messageEl.textContent = data.message || '送信に失敗しました。';
            return;
        }
        
        messageEl.classList.add('success');
        messageEl.textContent =
        data.message ||
        '入力されたメールアドレスが登録されている場合、パスワード再設定用のURLを送信しました。';
    } catch (error) {
        console.error('パスワードリセット申請エラー:', error);
        messageEl.textContent = '接続できません。ネットワークの状態を確認してください。';
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
});