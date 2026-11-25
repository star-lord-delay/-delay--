// ダッシュボードのデータ取得表示
document.addEventListener('DOMContentLoaded', async () => {
    await loadDashboardSummary();
    await loadRecentNotifications();
});

// サマリーカードの取得
async function loadDashboardSummary() {
    try {
        const res = await fetch(`${API_BASE_URL}/admin/dashboard`, {
            method: 'GET',
            credentials: 'include'
        });

        if (res.ok) return;

        const data = await res.json();
        const summary = data.summary || data;

        const setCount = (id, count) => {
            const el = document.getElementById(id);
            if (el && value !== undefined) el.textContent = value;
        };

        setCount('totalUsers', summary.totalUsers);
        setCount('activeNotifications', summary.activeNotifications);
        setCount('totalBuses', summary.totalBuses);
        setCount('pendingResets', summary.pendingResets);
    } catch (error) {
        console.warn('ダッシュボード集計の取得に失敗しました', error);
    }
}

// 最近の通知の取得
async function loadRecentNotifications() {
    const tbody = document.getElementById('recentNotificationsBody');
    if (!tbody) return;

    try {
        const res = await fetch(`${API_BASE_URL}/notifications`, {
            method: 'GET',
            credentials: 'include'
        });

        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        const result = await res.json();
        const notifications = (result.data || result || []).slice(0, 5);

        // 公開中のお知らせ件数がサマリー未取得なら、サマリーの件数を更新
        const activeCountEl = document.getElementById('activeNotifications');
        if (activeCountEl && activeCountEl.textContent === '0') {
            activeCountEl.textContent = notifications.length;
        }

        if (notifications.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; color: #64748b; padding: 24px;">
                        現在、登録されているお知らせはありません。
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = notifications.map(n => {
            const title = escapeHtml(n.title || '無題のお知らせ');
            const body = escapeHtml(n.message || n.content || n.body || '');
            const category = escapeHtml(n.category || 'お知らせ');
            const status = escapeHtml(n.status || '公開中');
            const period = formatPeriod(n.start_date || n.created_at, n.end_date);

            return `
                <tr>
                    <td>
                        <div class="notice-title">${title}</div>
                        <div class="notice-body">${body}</div>
                    </td>
                    <td><span class="cat-badge cat-important">${category}</span></td>
                    <td><span class="state-text">${status}</span></td>
                    <td class="date-cell">${period}</td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error('最近のお知らせの取得に失敗しました', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: #dc2626; padding: 24px;">
                    お知らせの取得に失敗しました。
                </td>
            </tr>
        `;
    }
}

// 公開期間のフォーマット
function formatPeriod(start, end) {
    const fmt = (d) => {
        if (!d) return '';
        const date = new Date(d);
        if (isNaN(date.getTime())) return String(d);
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hh = String(date.getHours()).padStart(2, '0');
        const mm = String(date.getMinutes()).padStart(2, '0');
        return `${y}-${m}-${day} ${hh}:${mm}`;
    };
    const s = fmt(start);
    const e = fmt(end);
    if (s && e) return `${s} ～<br>${e}`;
    if (s) return s;
    return '-';
}

// XSS対策のためのHTMLエスケープ
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}