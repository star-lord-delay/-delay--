// 全管理画面で共通の処理
document.addEventListener('DOMContentLoaded', async () => {
    const adminEmailEl = document.getElementById('adminEmail');
    const adminNameBadgeEl = document.getElementById('adminNameBadge');
    const logoutBtn = document.getElementById('logoutBtn');

    // ログイン中のユーザー情報取得
    try {
        const res = await fetch(`${API_BASE_URL}/users/me`, {
            method: 'GET',
            credentials: 'include'
        });

        if (res.ok) {
            const data = await res.json();
            const user = data.data || data.user || data;

            // 管理者権限のチェック
            if (user.role_id && user.role_id !== 2) {
                window.location.href = 'login.html';
                return;
            }

            if (adminEmailEl && user.email) {
                adminEmailEl.textContent = user.email;
            }
            if (adminNameBadgeEl && user.user_name) {
                adminNameBadgeEl.textContent = `管理者: ${user.user_name}`;
            }
        }
    } catch (error) {
        console.error('管理者情報の取得に失敗しました', error);
    }

    // ログアウト処理
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            if (!confirm('ログアウトしますか？')) return;

            try {
                await fetch(`${API_BASE_URL}/auth/logout`, {
                    method: 'POST',
                    credentials: 'include'
                });
            } catch (error) {
                console.error('ログアウト処理中にエラーが発生しました', error);
            } finally {
                window.location.href = 'login.html';
            }
        });
    }
});