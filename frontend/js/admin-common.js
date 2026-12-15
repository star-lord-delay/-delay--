
// 全管理画面で共通の処理
document.addEventListener('DOMContentLoaded', async () => {

    // ==============================
    // 共通サイドバーの生成
    // ==============================
    const sidebar = document.getElementById('adminSidebar');

    if (sidebar) {
        const currentPage = window.location.pathname.split('/').pop();

        const menuItems = [
            {
                href: 'admin-home.html',
                label: 'ダッシュボード',
                icon: `
                    <rect x="3" y="3" width="7" height="7"></rect>
                    <rect x="14" y="3" width="7" height="7"></rect>
                    <rect x="14" y="14" width="7" height="7"></rect>
                    <rect x="3" y="14" width="7" height="7"></rect>
                `
            },
            {
                href: 'admin-notifications.html',
                label: 'お知らせ管理',
                icon: `
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                `
            },
            {
                href: 'admin-users.html',
                label: 'ユーザー管理',
                icon: `
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                `
            },
            {
                href: 'admin-bus.html',
                label: 'スクールバス管理',
                icon: `
                    <rect x="3" y="4" width="18" height="12" rx="2"></rect>
                    <path d="M3 10h18"></path>
                    <circle cx="7" cy="19" r="1.5"></circle>
                    <circle cx="17" cy="19" r="1.5"></circle>
                `
            },
            {
                href: 'admin-inquiries.html',
                label: 'お問い合わせ管理',
                icon: `
                    <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                    <path d="m3 7 9 6 9-6"></path>
                `
            },
            {
                href: 'admin-system.html',
                label: 'システム管理',
                icon: `
                    <rect x="2" y="3" width="20" height="14" rx="2"></rect>
                    <line x1="8" y1="21" x2="16" y2="21"></line>
                    <line x1="12" y1="17" x2="12" y2="21"></line>
                `
            },
            {
                href: 'admin-settings.html',
                label: '管理者設定',
                icon: `
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                `
            }
        ];

        const menuHtml = menuItems.map(item => {
            const isActive = currentPage === item.href;

            return `
                <a href="${item.href}"
                   class="nav-item${isActive ? ' active' : ''}"
                   ${isActive ? 'aria-current="page"' : ''}>
                    <svg viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         stroke-width="2"
                         stroke-linecap="round"
                         stroke-linejoin="round">
                        ${item.icon}
                    </svg>
                    <span>${item.label}</span>
                </a>
            `;
        }).join('');

        sidebar.innerHTML = `
            <div class="sidebar-header">
                <div class="sidebar-logo">
                    <svg viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2"
                         stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                        <polyline points="9 12 11 14 15 10"></polyline>
                    </svg>
                </div>
                <div class="sidebar-brand">
                    <div class="brand-title">管理者システム</div>
                    <div class="brand-subtitle">遅延情報アプリ</div>
                </div>
            </div>

            <div class="admin-profile-card">
                <div class="profile-label">ログイン中の管理者</div>
                <div class="profile-email" id="adminEmail">読み込み中...</div>
                <div class="profile-role" id="adminRole">読み込み中...</div>
            </div>

            <nav class="sidebar-nav">
                ${menuHtml}
            </nav>

            <div class="sidebar-footer">
                <button type="button" class="logout-btn" id="logoutBtn">
                    <svg viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2"
                         stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                        <polyline points="16 17 21 12 16 7"></polyline>
                        <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    <span>ログアウト</span>
                </button>
            </div>
        `;
    }

    // ==============================
    // 管理者情報取得
    // ==============================

    const adminEmailEl = document.getElementById('adminEmail');
    const adminRoleEl = document.getElementById('adminRole') || document.querySelector('.profile-role');
    const adminNameBadgeEl = document.getElementById('adminNameBadge');
    const logoutBtn = document.getElementById('logoutBtn');

    const ROLE_MAP = {
        2: '全権管理者',
        3: '運行管理者',
        4: '教員',
        5: '事務'
    };

    try {
        const res = await fetch(`${API_BASE_URL}/users/me`, {
            method: 'GET',
            credentials: 'include'
        });

        if (res.ok) {
            const data = await res.json();
            const user = data.data || data.user || data;

            // 管理者権限のチェック
            const roleId = Number(user.role_id);

            if (![2, 3, 4, 5, 6].includes(roleId)) {
                window.location.href = 'login.html';
                return;
            }

            if (adminEmailEl) {
                adminEmailEl.textContent = user.email || user.user_name || '';
            }

            if (adminRoleEl) {
                const rawRole = user.role_name || ROLE_MAP[roleId] || '管理者';
                adminRoleEl.textContent = rawRole === '全管理者' ? '全権管理者' : rawRole;
            }

            if (adminNameBadgeEl && user.user_name) {
                adminNameBadgeEl.textContent = `管理者: ${user.user_name}`;
            }
        } else {
            window.location.href = 'login.html';
        }
    } catch (error) {
        console.error('管理者情報の取得に失敗しました', error);
    }

    // ==============================
    // ログアウト処理
    // ==============================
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
