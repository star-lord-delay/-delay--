const routeDefinitions = [
    {
        id: 'joban-south', name: '常磐線（取手・土浦方面）', type: 'joban', repStation: '土浦',
        stations: ["赤塚", "内原", "友部", "羽鳥", "石岡", "高浜", "神立", "土浦", "荒川沖", "ひたち野うしく", "牛久", "龍ケ崎市", "藤代", "取手"]
    },
    { 
        id: 'joban-north', name: '常磐線（勝田・日立方面）', type: 'joban', repStation: '日立',
        stations: ["勝田", "佐和", "東海", "大甕", "常陸多賀", "日立", "小木津", "十王", "高萩", "南中郷", "磯原", "大津港"]
    },
    { 
        id: 'suigun-main', name: '水郡線（常陸大宮・大子方面）', type: 'suigun', repStation: '常陸大宮',
        stations: ["常陸青柳", "常陸津田", "後台", "下菅谷", "中菅谷", "上菅谷", "常陸鴻巣", "瓜連", "静", "常陸大宮", "玉川村", "野上原", "山方宿", "中舟生", "下小川", "西金", "上小川", "袋田", "常陸大子", "下野宮"]
    },
    {
        id: 'suigun-branch', name: '水郡線（常陸太田方面）', type: 'suigun', repStation: '常陸太田',
        stations: ["南酒出", "額田", "河合", "谷河原", "常陸太田"]
    },
    {
        id: 'mito-main', name: '水戸線（笠間・下館方面）', type: 'mito', repStation: '下館',
        stations: ["宍戸", "笠間", "稲田", "福原", "羽黒", "岩瀬", "大和", "新治", "下館", "玉戸", "川島", "東結城", "結城", "小田林", "小山"]
    }
];

document.addEventListener('DOMContentLoaded', () => {
    fetchRouteStatuses();
    setupTextSearch();
    setupModalClose();
});

async function fetchRouteStatuses() {
    const container = document.getElementById('routeListContainer');
    const alertBanner = document.getElementById('alertBanner');
    const alertText = document.getElementById('alert-Text');

    let htmlContent = '';
    let hasGlobalError = false;

    for (const route of routeDefinitions) {
        let delayMinutes = 0;
        let isCanceled = false;
        let alertMsg = '';
        let isError = false;
        let isSuspended = false;
        let timetableHTML = '';

        try {
            // 路線ごとの個別設定を優先し、なければ全体の TEST_MODE_DELAY を使う
            const routeTestDelay = (typeof TEST_MODE_ROUTE_DELAYS !== 'undefined' && TEST_MODE_ROUTE_DELAYS[route.type] !== null)
                ? TEST_MODE_ROUTE_DELAYS[route.type]
                : TEST_MODE_DELAY;
            let fetchUrl = '';

            if (route.type === 'suigun') {
                // 水郡線
                fetchUrl = routeTestDelay !== null ? `${API_BASE_URL}/suigun-status?testDelay=${routeTestDelay}` : `${API_BASE_URL}/suigun-status`;
            } else if (route.type === 'mito') {
                // 水戸線
                fetchUrl = routeTestDelay !== null ? `${API_BASE_URL}/mito-status?testDelay=${routeTestDelay}` : `${API_BASE_URL}/mito-status`;
            } else {
                // 常磐線
                fetchUrl = routeTestDelay !== null ? `${API_BASE_URL}/train-status?station=${encodeURIComponent(route.repStation)}&testDelay=${routeTestDelay}` : `${API_BASE_URL}/train-status?station=${encodeURIComponent(route.repStation)}`;
            }

            const res = await fetch(fetchUrl);
            // HTTPエラー(DB停止)の処理//
            if (!res.ok) {
                throw new Error(`HTTP Error: ${res.status}`);
            }

            const data = await res.json();
            delayMinutes = data.delayMinutes || 0;

            // 運転見合わせの判定//
            const statusTextFromAPI = String(data.infoText || data.status || data.alertMessage || '');
            isSuspended = (typeof TEST_MODE_SUSPENDED !== 'undefined' && TEST_MODE_SUSPENDED) || data.isCanceled === true || data.isSuspended === true || /運転見合わせ|運転停止|運休|運行停止/.test(statusTextFromAPI);

            if (isSuspended) {
                alertMsg = '運転見合わせ中です。運転再開情報を確認してください。';
            } else {
                alertMsg = data.alertMessage || data.infoText || '';
            }

            // 時刻表の取得//
            if (!isSuspended) {
                let busApiUrl = `${API_BASE_URL}/bus-schedule?station=${encodeURIComponent(route.repStation)}&delay=${delayMinutes}`;
                if (typeof TEST_MODE_TIME !== 'undefined' && TEST_MODE_TIME !== null) {
                    busApiUrl += `&testTime=${TEST_MODE_TIME}`;
                }
                const busRes = await fetch(busApiUrl);
                if (busRes.ok) {
                    const busData = await busRes.json();
                    if (busData.candidates && busData.candidates.length > 0) {
                        timetableHTML = busData.candidates.map(c => {
                            if (c.trainTime && c.trainTime !== "--:--") {
                                return `<li><span class="time">${c.trainTime}</span> <span class="dest">水戸方面</span></li>`;
                            }
                            return '';
                        }).join('');
                    }
                }
            }
            // 時刻表がない場合
            if (!timetableHTML) {
                timetableHTML = `<li><span style="color:#666;">現在、利用可能な電車がありません</span></li>`;
            }

        } catch (error) {
            console.error(`${route.name}の取得エラー:`, error);
            isError = true;
            hasGlobalError = true;
            timetableHTML = `<li><span style="color:#dc2626;">時刻表を取得できませんでした</span></li>`;
        }

// ステータス判定//
            let statusColorClass = 'status-normal';
            let statusIcon = '✅';
            let statusBadge = '平常運転';
            let dataStatus = 'normal';

            if (isError) {
                // DB停止
                statusColorClass = 'status-delay';
                statusIcon = '❌';
                statusBadge = '取得失敗';
                alertMsg = '';
                dataStatus = 'delay';
            } else if (isSuspended) {
                // 運転見合わせ
                statusColorClass = 'status-delay';
                statusIcon = '🛑';
                statusBadge = '運転見合わせ';
                dataStatus = 'delay';
            } else if (delayMinutes > 0) {
                // 遅延
                statusColorClass = 'status-delay';
                statusIcon = '⚠️';
                statusBadge = `約${delayMinutes}分遅れ`;
                dataStatus = 'delay';
            } else {
                // 平常運転
                alertMsg = '';
            }

// 現在時刻//
            let timeStr = '';
            if (typeof TEST_MODE_TIME !== 'undefined' && TEST_MODE_TIME !== null) {
                timeStr = `${TEST_MODE_TIME}更新`;
            } else {
                const now = new Date();
                timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}更新`;
            }

            htmlContent += `
        <div class="route-card" data-status="${dataStatus}" data-stations="${route.stations.join(',')}">
            <div class="route-card-main">
                <div class="route-header">
                    <div class="route-color ${route.type}"></div>
                    <div class="route-info">
                        <div class="route-name" style="font-size: 16px;">${route.name}</div>
                    </div>
                    ${(!isError && !isSuspended && delayMinutes > 0) ? `<div class="delay-badge">約${delayMinutes}分遅れ</div>` : ''}
                </div>
                <div class="status-row ${statusColorClass}">
                    <span class="status-icon">${statusIcon}</span>
                    <span style="font-weight:bold;">${statusBadge}</span>
                </div>
                ${alertMsg ? `<div style="font-size:12px; color:#dc2626; margin-bottom:8px; line-height: 1.4;">${alertMsg}</div>` : ''}
                <div class="update-time">${timeStr}</div>
                
                <div class="accordion-toggle">
                    <span>時刻表を見る</span>
                    <svg class="chevron-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></svg>
                </div>
            </div>

            <div class="route-details">
                <!--クリックで openStationModal 関数を呼び出し、モーダルを開く -->
                <button class="station-select-btn" onclick="openStationModal('${route.id}', '${route.repStation}', ${delayMinutes}, this)">
                    <span class="selected-station-name">${route.repStation}駅からの時刻表</span>
                    <span>駅を変更</span>
                </button>
                <ul class="timetable-list">
                    ${timetableHTML}
                </ul>
            </div>
        </div>
        `;
        await new Promise(resolve => setTimeout(resolve, 500)); // 0.5秒の遅延を追加
    }
    container.innerHTML = htmlContent;
    if (hasGlobalError && alertBanner && alertText) {
        alertBanner.style.display = 'block';
        alertText.textContent = 'システムの一時的なエラーにより、情報を取得できませんでした。時間をおいて再度お試しください。';
    } else if (alertBanner) {
        alertBanner.style.display = 'none';
    }

    setupFilters();
    setupAccordions();
}

let currentTargetButton = null; // 現在のモーダルを開いたボタンを保持する変数

// 対象の駅のモーダルを開く
function openStationModal(routeId, currentStation, delayMinutes, buttonElement) {
    const modal = document.getElementById('stationModal');
    const listContainer = document.getElementById('modalStationList');
    currentTargetButton = buttonElement; // 現在のボタンを保持

    // 対象の路線の駅リストを取得
    const routeInfo = routeDefinitions.find(r => r.id === routeId);
    if (!routeInfo) return;

    // 駅リストをモーダルに表示
    const html = routeInfo.stations.map(station => {
        const isSelected = station === currentStation ? 'selected' : '';
        // 駅を選んだら updateTimetable 関数を呼んでモーダルを閉じる
        return `<button class="${isSelected}" onclick="updateTimetable('${station}', ${delayMinutes})">${station}駅</button>`;
    }).join(''); 

    listContainer.innerHTML = html;
    modal.style.display = 'flex';
}

// モーダルを閉じる
function setupModalClose() {
    const modal = document.getElementById('stationModal');
    const closeBtn = document.getElementById('closeModalBtn');

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }
}

// 駅を選んだら時刻表を更新してモーダルを閉じる
async function updateTimetable(selectedStation, delayMinutes) {
    document.getElementById('stationModal').style.display = 'none';

    if (currentTargetButton) {
        const nameSpan = currentTargetButton.querySelector('.selected-station-name');
        if (nameSpan) nameSpan.textContent = `${selectedStation}駅からの時刻表`;

        // 選択した駅の時刻表を取得して表示
        const listContainer = currentTargetButton.closest('.route-details').querySelector('.timetable-list');
        listContainer.innerHTML = `<li><span style="color:#666;">取得中...</span></li>`;

        try {
            let busApiUrl = `${API_BASE_URL}/bus-schedule?station=${encodeURIComponent(selectedStation)}&delay=${delayMinutes}`;
            if (typeof TEST_MODE_TIME !== 'undefined' && TEST_MODE_TIME !== null) {
                busApiUrl += `&testTime=${TEST_MODE_TIME}`;
            }

            const res = await fetch(busApiUrl);

            if (res.ok) {
                const data = await res.json();

                if (data.candidates && data.candidates.length > 0) {
                    const html = data.candidates.map(c => {
                        if (c.trainTime && c.trainTime !== "--:--") {
                            return `<li><span class="time">${c.trainTime}</span> <span class="dest">水戸方面</span></li>`;
                        }
                        return '';
                    }).join('');

                    listContainer.innerHTML = html || `<li><span style="color:#666;">現在、利用可能な電車がありません</span></li>`;
                } else {
                    listContainer.innerHTML = `<li><span style="color:#666;">現在、利用可能な電車がありません</span></li>`;
                }
                } else {
                    throw new Error('API Error');
                }
            } catch (error) {
                console.error('時刻表取得エラー:', error);
                listContainer.innerHTML = `<li><span style="color:#dc2626;">時刻表を取得できませんでした</span></li>`;
            }
    }
}

// アコーディオンの開閉//
function setupAccordions() {
    const cards = document.querySelectorAll('.route-card');
    cards.forEach(card => {
        const mainArea = card.querySelector('.route-card-main');
        const detailsArea = card.querySelector('.route-details');

        mainArea.addEventListener('click', () => {
            const isOpen = card.classList.contains('open');
            if (isOpen) {
                card.classList.remove('open');
                detailsArea.style.display = 'none';
            } else {
                card.classList.add('open');
                detailsArea.style.display = 'block';
            }
        });
    });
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
            const stationList = card.dataset.stations || "";

            // 路線名、または駅名リストに検索文字が含まれていれば表示する
            if (routeName.includes(searchText) || stationList.includes(searchText)) {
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