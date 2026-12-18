// カテゴリ番号と日本語名の対応
const CATEGORY_TO_LABEL = {
    '0': '運行・遅延',
    '1': '学校・バス',
    '2': '定期券',
    '3': 'メンテナンス'
};

// ダッシュボードのデータ取得表示
document.addEventListener('DOMContentLoaded', async () => {
    await loadDashboardSummary();
    await loadErrorLogsSummary();
    await loadRecentNotifications();
});

// エラー履歴の件数取得
async function loadErrorLogsSummary() {
    const countEl = document.getElementById('errorLogsCountSummary');
    if (!countEl) return;

    try {
        const res = await fetch(`${API_BASE_URL}/system/error-logs?limit=100`, {
            method: 'GET',
            credentials: 'include'
        });
        if (!res.ok) return;

        const json = await res.json().catch(() => ({}));
        if (!json.success) return;

        const logs = Array.isArray(json.data) ? json.data : [];
        countEl.textContent = String(logs.length);
    } catch (error) {
        console.warn('エラー履歴件数の取得に失敗しました', error);
    }
}

// サマリーカードの取得
async function loadDashboardSummary() {
    const setCount = (id, value) => {
        const el = document.getElementById(id);
        if (el && value !== undefined && value !== null) {
            el.textContent = String(value);
        }
    };

    try {
        const res = await fetch(`${API_BASE_URL}/admin/dashboard`, {
            method: 'GET',
            credentials: 'include'
        });

        if (res.ok) {
            const data = await res.json();
            const summary = data.summary || data;

            setCount('totalUsers', summary.totalUsers);
            setCount('activeNotifications', summary.activeNotifications);
            setCount('totalBuses', summary.totalBuses);
            return;
        }
    } catch (error) {
        console.warn('ダッシュボード集計の取得に失敗しました', error);
    }

    await loadDashboardSummaryFallback(setCount);
}

// 既存APIからユーザー数・バス便数を保管する関数
async function loadDashboardSummaryFallback(setCount) {
    const countFromEndpoint = async (path) => {
        try {
            const res = await fetch(`${API_BASE_URL}${path}`, {
                method: 'GET',
                credentials: 'include'
            });
            if (!res.ok) return null;
            const json = await res.json().catch(() => ({}));
            if (typeof json.total === 'number') return json.total;
            if (typeof json.count === 'number') return json.count;
            const list = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : null);
            return list ? list.length : null;
        } catch {
            return null;
        }
    };

    const usersCount = await countFromEndpoint('/users');
    const busEndpoints = ['/bus/schedules', '/schedules', '/bus-schedules', '/buses', '/school-buses', '/admin/buses'];
    let busesCount = null;
    for (const endpoint of busEndpoints) {
        busesCount = await countFromEndpoint(endpoint);
        if (busesCount !== null) break;
    }

    if (usersCount !== null) setCount('totalUsers', usersCount);
    if (busesCount !== null) setCount('totalBuses', busesCount);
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
        const dbNotifications = result.data || result || [];
        const realtimeNotices = await fetchAllRealtimeDelaysForAdmin();
        const allNotifications = [...realtimeNotices, ...dbNotifications];
        const notifications = allNotifications.slice(0, 5);

        // 公開中のお知らせ件数がサマリー未取得なら、サマリーの件数を更新
        const activeCountEl = document.getElementById('activeNotifications');
        if (activeCountEl) {
            activeCountEl.textContent = allNotifications.length;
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
            const categoryLabel = CATEGORY_TO_LABEL[String(n.category)] || '学校・バス';
            const categoryClass = getCategoryClass(categoryLabel);
            const status = escapeHtml(n.status || '公開中');
            const period = formatPeriod(n.start_date || n.created_at, n.end_date);

            return `
                <tr>
                    <td>
                        <div class="notice-title">${title}</div>
                        <div class="notice-body">${body}</div>
                    </td>
                    <td><span class="cat-badge ${categoryClass}">${escapeHtml(categoryLabel)}</span></td>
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

// リアルタイム遅延取得
function getCategoryClass(category) {
    switch (category) {
        case '運行・遅延': return 'cat-important';
        case '学校・バス': return 'cat-notice';
        case '定期券': return 'cat-general';
        case 'メンテナンス': return 'cat-maintenance';
        default: return 'cat-general';
    }
}

async function fetchAllRealtimeDelaysForAdmin() {
    const routes = [
        { routeId: 1, key: 'joban', name: '常磐線', endpoint: '/train-status?station=土浦' },
        { routeId: 2, key: 'suigun', name: '水郡線', endpoint: '/suigun-status' },
        { routeId: 3, key: 'mito', name: '水戸線', endpoint: '/mito-status' }
    ];

    const isTestSuspended = typeof TEST_MODE_SUSPENDED !== 'undefined' && TEST_MODE_SUSPENDED === true;

    const results = await Promise.all(routes.map(async (r) => {
        try {
            const testDelay = (typeof TEST_MODE_ROUTE_DELAYS !== 'undefined' && TEST_MODE_ROUTE_DELAYS[r.key] !== null) ? TEST_MODE_ROUTE_DELAYS[r.key] : (typeof TEST_MODE_DELAY !== 'undefined' ? TEST_MODE_DELAY : null);

            let url = `${API_BASE_URL}${r.endpoint}`;
            if (testDelay !== null) {
                url += (url.includes('?') ? '&' : '?') + `testDelay=${testDelay}`;
            }

            const res = await fetch(url);
            if (!res.ok) return null;
            const data = await res.json();

            const statusText = String(data.status || data.trainStatus || data.message || '');
            const isSuspended =
                isTestSuspended ||
                data.isCanceled === true ||
                data.isSuspended === true ||
                /運転見合わせ|運転停止|運休|運行停止/.test(statusText);

            const delayMinutes = Number(data.delayMinutes || 0);
            if (!isSuspended && delayMinutes <= 0) return null;

            return {
                notification_id: `realtime-${r.key}`,
                route_id: r.routeId,
                route_name: r.name,
                title: isSuspended
                    ? `${r.name} 運転見合わせのお知らせ`
                    : `${r.name} 遅延のお知らせ`,
                content: isSuspended
                    ? `${r.name}は現在、運転見合わせ中です。`
                    : `${r.name}で${delayMinutes}分程度の遅延が発生しています。`,
                category: '0',
                status: 'リアルタイム配信中',
                start_date: new Date().toISOString(),
                end_date: null,
                isRealtime: true
            };
        } catch (error) {
            console.error(`${r.name}の遅延情報取得エラー:`, error);
            return null;
        }
    }));
    return results.filter(Boolean);
}