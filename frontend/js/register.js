'use strict';

// バックエンドの登録API
const API_BASE_URL = 'http://localhost:3000/api';

const registerForm = document.getElementById('registerForm');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirmPassword');
const registerButton = document.getElementById('registerButton');
const messageElement = document.getElementById('message');

// メッセージ表示
function showMessage(message, type) {
    messageElement.textContent = message;
    messageElement.className = `message ${type}`;
    messageElement.hidden = false;
}

// パスワード表示・非表示
document.querySelectorAll('.toggle-password').forEach((button) => {
    button.addEventListener('click', () => {
        const target = document.getElementById(button.dataset.target);

        if (!target) return;

        const isHidden = target.type === 'password';
        target.type = isHidden ? 'text' : 'password';
        button.textContent = isHidden ? '非表示' : '表示';
        button.setAttribute(
            'aria-label',
            isHidden ? 'パスワードを隠す' : 'パスワードを表示'
        );
    });
});

// 新規登録
registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    // 入力チェック
    if (!name || !email || !password || !confirmPassword) {
        showMessage('すべての項目を入力してください。', 'error');
        return;
    }

    if (name.length > 100) {
        showMessage('名前は100文字以内で入力してください。', 'error');
        return;
    }

    if (email.length > 255) {
        showMessage('メールアドレスが長すぎます。', 'error');
        return;
    }

    if (password.length < 8) {
        showMessage('パスワードは8文字以上で設定してください。', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showMessage('パスワードが一致しません。', 'error');
        confirmPasswordInput.focus();
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = '登録しています...';
    messageElement.hidden = true;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        // JSON以外のエラーページが返ってきても処理できるようにする
        const responseText = await response.text();
        let result = {};

        try {
            result = responseText ? JSON.parse(responseText) : {};
        } catch {
            throw new Error(
                'サーバーから正しいJSONが返されませんでした。バックエンドの状態を確認してください。'
            );
        }

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message ||
                result.error ||
                `登録に失敗しました（HTTP ${response.status}）。`
            );
        }

        showMessage(
            '登録が完了しました。ログイン画面へ移動します。',
            'success'
        );

        registerForm.reset();

        // 登録成功後、ログイン画面へ移動
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1200);

    } catch (error) {
        console.error('新規登録エラー:', error);

        if (error instanceof TypeError) {
            showMessage(
                'サーバーに接続できません。バックエンドが起動しているか確認してください。',
                'error'
            );
        } else {
            showMessage(
                error.message || '登録中にエラーが発生しました。',
                'error'
            );
        }

    } finally {
        registerButton.disabled = false;
        registerButton.textContent = 'アカウントを作成';
    }
});