const routeDefinitions = [
    { id: 'joban-south', name: '常磐線（取手・土浦方面）', type: 'joban', repStation: '土浦' },
    { id: 'joban-north', name: '常磐線（勝田・日立方面）', type: 'joban', repStation: '日立' },
    { id: 'suigun-main', name: '水郡線（常陸大宮・大子方面）', type: 'suigun', repStation: '常陸大宮' },
    { id: 'suigun-branch', name: '水郡線（常陸太田方面）', type: 'suigun', repStation: '常陸太田' }
];

document.addEventListener('DOMContentLoaded', () => {
    fetchRouteStatuses();
    setupTextSearch();
});

async function fetchRouteStatuses() {
    const container = document.getElementById('routeListContainer');

    let htmlContent = '';

    for (const route of routeDefinitions) {
        try {
            let delayMinutes = 0;
            let isCanceled = false;
            let alertMsg = '';

            if (route.type === 'suigun') {
                const fetchUrl = TEST_MODE_DELAY !== null ? `${API_BASE_URL}/suigun-status?testDelay=${TEST_MODE_DELAY}` : `${API_BASE_URL}/suigun-status`;
                const res = await fetch(fetchUrl);
                if (res.ok) {
                    const data = await res.json();
                    delayMinutes = data.delayMinutes || 0;
                    isCanceled = data.isCancelled || false;
                    alertMsg = data.alertMessage || '';
                }
            } else {
                // 常磐//
                const fetchUrl = TEST_MODE_DELAY !== null ? `${API_BASE_URL}/train-status?station=${encodeURIComponent(route.repStation)}&testDelay=${TEST_MODE_DELAY}` : `${API_BASE_URL}/train-status?station=${encodeURIComponent(route.repStation)}`;
                const res = await fetch(fetchUrl);
                if (res.ok) {
                    const data = await res.json();
                    delayMinutes = data.delayMinutes || 0;
                    isCanceled = data.isCancelled || false;
                    alertMsg = data.alertMessage || '';
                }
            }

// ステータス判定//
            const isDelay = delayMinutes > 0 || isCanceled || alertMsg !== '';
            const statusColorClass = isDelay ? 'status-delay' : 'status-normal';
            const statusIcon = isDelay ? '⚠️' : '✅';
            const statusText = isCanceled ? '運転見合わせ' : (isDelay ? '遅延あり' : '平常運転');

// 現在時刻//
            let timeStr = '';
            if (typeof TEST_MODE_TIME !== 'undefined' && TEST_MODE_TIME !== null) {
                timeStr = `${TEST_MODE_TIME}更新`;
            } else {
                const now = new Date();
                timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}更新`;
            }

            htmlContent += `
                <div class="route-card" data-status="${isDelay ? 'delay' : 'normal'}">
                    <div class="route-header">
                        <div class="route-color ${route.type}"></div>
                        <div class="route-info">
                            <div class="route-name" style="font-size: 16px;">${route.name}</div>
                        </div>
                        ${isDelay ? `<div class="delay-badge">約${delayMinutes}分遅れ</div>` : ''}
                    </div>
                    <div class="status-row ${statusColorClass}">
                        <span class="status-icon">${statusIcon}</span>
                        <span>${statusText}</span>
                    </div>
                    ${alertMsg ? `<div style="font-size:12px; color:#dc2626; margin-bottom:8px;">${alertMsg}</div>` : ''}
                    <div class="update-time">${timeStr}</div>
                </div>
            `;
        } catch (error) {
            console.error(`${route.name}の取得エラー:`, error);
        }
    }
    container.innerHTML = htmlContent;
    setupFilters();
}

// フィルター機能//
function setupFilters() {
    const buttons = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.route-card');

    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filter = btn.dataset.filter;

            // カードの表示切替//
            cards.forEach(card => {
                if (filter === 'all') {
                    card.style.display = 'flex';
                } else if (filter === card.dataset.status) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

// 検索 //
function setupTextSearch() {
    const searchInput = document.getElementById('routeSearchInput');
    if (!searchInput) return;

    const executeSearch = () => {
        const searchText = searchInput.value.trim();
        const cards = document.querySelectorAll('.route-card');

        cards.forEach(card => {
            const routeName = card.querySelector('.route-name').textContent;

            if (routeName.includes(searchText)) {
                card.style.display = 'flex';
            } else {
                card.style.display = 'none';
            }
        });
    
        const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
        if (allBtn && searchText !== '') {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            allBtn.classList.add('active');
        }
    };

    searchInput.addEventListener('input', executeSearch);

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            executeSearch();
            searchInput.blur();
        }
    });
}