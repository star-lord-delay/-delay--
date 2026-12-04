'use strict';

// HTML要素
const notificationList = document.getElementById('notificationList');
const categoryButtons = document.querySelectorAll('.category');
const readAllBtn = document.getElementById('readAllBtn');

// カテゴリー番号
const categoryNames = {
    '0': '運行・遅延',
    '1': '学校・バス',
    '2': '定期券',
    '3': 'メンテナンス'
};

// 詳細モーダルの取得
const detailModal = document.getElementById('noticeDetailModal');
const detailModalClose = document.getElementById('detailModalClose');
const detailModalOkBtn = document.getElementById('detailModalOkBtn');

// 現在の通知データ
let notifications = [];
let selectedCategory = 'すべて';


// 通知一覧を取得
async function loadNotifications() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/notifications`,
            {
                method: 'GET',
                credentials: 'include'
            }
        );

        if (!response.ok) {
            throw new Error('通知一覧の取得に失敗しました。');
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || '通知を取得できませんでした。');
        }

        const dbNotifications = result.data || [];

        const realtimeNotice = await fetchRealtimeDelayNotification();
        notifications = realtimeNotice ? [realtimeNotice, ...dbNotifications] : dbNotifications;

        renderNotifications();

    } catch (error) {
        console.error('通知取得エラー:', error);

        notificationList.textContent =
            'お知らせを取得できませんでした。再度お試しください。';
    }
}

// 通知一覧を画面に表示
function renderNotifications() {
    notificationList.innerHTML = '';

    const filteredNotifications = notifications.filter(notification => {
        if (selectedCategory === 'すべて') {
            return true;
        }

        return categoryNames[String(notification.category)] === selectedCategory;
    });

    if (filteredNotifications.length === 0) {
        notificationList.textContent = 'お知らせはありません。';
        updateUnreadCount();
        return;
    }

    filteredNotifications.forEach(notification => {
        const isRead =
            notification.read_status === 'read' ||
            String(notification.read_status) === '1';

        const category =
            categoryNames[String(notification.category)] || '学校・バス';

        const card = document.createElement('article');

        card.className = `notice-card ${isRead ? 'read' : 'unread'}`;
        card.dataset.category = category;
        card.dataset.id = notification.notification_id;

        const icon = document.createElement('div');
        icon.className = `notice-icon ${
            category === '運行・遅延' ? 'important' :
            category === '学校・バス' ? 'bell' :
            category === 'メンテナンス' ? 'maintenance' : 'information'
        }`;
        icon.textContent =
            category === '運行・遅延' ? '!' :
            category === '学校・バス' ? '🔔' :
            category === 'メンテナンス' ? '⚙' : 'i';

        const content = document.createElement('div');
        content.className = 'notice-content';

        const title = document.createElement('h2');
        title.textContent = notification.title || 'お知らせ';

        const message = document.createElement('p');
        message.textContent = notification.content || '';

        const date = document.createElement('span');
        date.className = 'date';

        date.textContent = notification.created_at
            ? new Date(notification.created_at).toLocaleString('ja-JP')
            : '';

        content.appendChild(title);
        content.appendChild(message);
        content.appendChild(date);

        const dot = document.createElement('span');
        dot.className = 'unread-dot';

        card.appendChild(icon);
        card.appendChild(content);
        card.appendChild(dot);

        // 詳細モーダルの中央に表示、未読なら既読に
        card.addEventListener('click', () => {
            openNotificationDetail(notification);
            markAsRead(notification.notification_id);
        });

        notificationList.appendChild(card);
    });

    updateUnreadCount();
}

// 通知を既読にする
async function markAsRead(notificationId) {
    const notification = notifications.find(
        item => String(item.notification_id) === String(notificationId)
    );

    if (!notification) return;

    if (
        notification.read_status === 'read' ||
        String(notification.read_status) === '1'
    ) {
        return;
    }

    if (notification.isRealtime) {
        notification.read_status = 'read';
        sessionStorage.setItem(`read_${notificationId}`, '1');
        renderNotifications();
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/notifications/${notificationId}/read`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include'
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || '既読にできませんでした。');
        }

        notification.read_status = 'read';
        renderNotifications();

    } catch (error) {
        console.error('既読更新エラー:', error);
        alert('既読への更新に失敗しました。');
    }
}

// すべて既読にする
async function markAllAsRead() {
    const unreadNotifications = notifications.filter(notification =>
        notification.read_status !== 'read' &&
        String(notification.read_status) !== '1'
    );

    for (const notification of unreadNotifications) {
        await markAsRead(notification.notification_id);
    }
}

// カテゴリー切り替え
categoryButtons.forEach(button => {
    button.addEventListener('click', () => {
        categoryButtons.forEach(btn => {
            btn.classList.remove('active');
        });

        button.classList.add('active');

        selectedCategory = button.dataset.category;

        renderNotifications();
    });
});

// すべて既読ボタン
if (readAllBtn) {
    readAllBtn.addEventListener('click', markAllAsRead);
}

// 未読件数更新
function updateUnreadCount() {
    const unreadNotifications = notifications.filter(notification =>
        notification.read_status !== 'read' &&
        String(notification.read_status) !== '1'
    );

    const badge = document.querySelector('.nav-badge');

    if (badge) {
        badge.textContent = unreadNotifications.length;
        badge.style.display =
            unreadNotifications.length > 0 ? 'flex' : 'none';
    }

    categoryButtons.forEach(button => {
        const count = button.querySelector('.count');
        if (!count) return;

        const category = button.dataset.category;

        const countNumber = unreadNotifications.filter(notification => {
            if (category === 'すべて') return true;

            return categoryNames[String(notification.category)] === category;
        }).length;

        count.textContent = countNumber;
    });
}

// 遅延・運行情報のリアルタイム通知を取得
async function fetchRealtimeDelayNotification() {
    const suigunStations = [
        '常陸青柳', '常陸津田', '後台', '下菅谷', '中菅谷', '上菅谷',
        '常陸鴻巣', '瓜連', '静', '常陸大宮', '玉川村', '野上原',
        '山方宿', '中舟生', '下小川', '西金', '上小川', '袋田',
        '常陸大子', '下野宮', '南酒出', '額田', '河合', '谷河原', '常陸太田'
    ];

    const mitoStations = [
        '宍戸', '笠間', '稲田', '福原', '羽黒', '岩瀬', '大和',
        '新治', '下館', '玉戸', '川島', '東結城', '結城', '小田林'
    ];

    try {
        // ユーザー利用駅を取得
        let stationName = '土浦';
        const stationRes = await fetch(`${API_BASE_URL}/user/station`, {
            method: 'GET',
            credentials: 'include'
        });
        if (stationRes.ok) {
            const sData = await stationRes.json();
            let raw = sData.stationName || sData.stationName || sData.station || '土浦';
            if (typeof raw === 'object' && raw !== null) {
                raw = raw.stationName || raw.station || '土浦';
            }
            if (typeof raw === 'string') stationName = raw;
        }

        // 利用駅から路線を判定
        const isSuigun = suigunStations.includes(stationName);
        const isMito = mitoStations.includes(stationName);
        const routeType = isSuigun ? 'suigun' : (isMito ? 'mito' : 'joban');
        const routeName = isSuigun ? '水郡線' : (isMito ? '水戸線' : '常磐線');

        // 遅延テストに対応
        const testDelay = (typeof TEST_MODE_ROUTE_DELAYS !== 'undefined' && TEST_MODE_ROUTE_DELAYS[routeType] !== null) ? TEST_MODE_ROUTE_DELAYS[routeType] : (typeof TEST_MODE_DELAY !== 'undefined' ? TEST_MODE_DELAY : null);

        const isTestSuspended = typeof TEST_MODE_SUSPENDED !== 'undefined' && TEST_MODE_SUSPENDED === true;

        // 遅延API呼び出し
        let fetchUrl = '';
        if (isSuigun) {
            fetchUrl = testDelay !== null ? `${API_BASE_URL}/suigun-status?testDelay=${testDelay}` : `${API_BASE_URL}/suigun-status`;
        } else if (isMito) {
            fetchUrl = testDelay !== null ? `${API_BASE_URL}/mito-status?testDelay=${testDelay}` : `${API_BASE_URL}/mito-status`;
        } else {
            fetchUrl = testDelay !== null ? `${API_BASE_URL}/train-status?station=${encodeURIComponent(stationName)}&testDelay=${testDelay}` : `${API_BASE_URL}/train-status?station=${encodeURIComponent(stationName)}`;
        }

        const res = await fetch(fetchUrl);
        if (!res.ok) return null;
        const trainData = await res.json();

        const statusText = String(trainData.status || trainData.trainStatus || trainData.message || '');
        const isSuspended = isTestSuspended || trainData.isCanceled === true || /運転見合わせ|運転停止|運休|運行停止/.test(statusText);

        const delayMinutes = Number(trainData.delayMinutes || 0);

        // 平常運転ならお知らせに表示させない
        if (!isSuspended && delayMinutes <= 0) return null;

        const realtimeId = `realtime-${routeType}-${isSuspended ? 'suspended' : delayMinutes}`;
        const isAlreadyRead = Boolean(sessionStorage.getItem(`read_${realtimeId}`));

        return {
            notification_id: realtimeId,
            title: isSuspended ? `${routeName} 運転見合わせのお知らせ` : `${routeName} 遅延のお知らせ`,
            content: isSuspended ? `${stationName}駅を通る${routeName}は現在、運転見合わせ中です。運転再開情報をご確認下さい。` : `${stationName}駅を通る${routeName}で${delayMinutes}分程度の遅延が発生しています。`,
            category: 0,
            created_at: new Date().toISOString(),
            read_status: isAlreadyRead ? 'read' : 'unread',
            isRealtime: true
        };
    } catch (error) {
        console.error('リアルタイム遅延情報の取得エラー:', error);
        return null;
    }
}

// 詳細モーダルの開閉処理
function openNotificationDetail(notification) {
    if (!detailModal || !notification) return;

    const categoryLabel = categoryNames[String(notification.category)] || '学校・バス';
    const badgeEl = document.getElementById('detailModalCategory');
    const titleEl = document.getElementById('detailModalTitle');
    const dateEl = document.getElementById('detailModalDate');
    const contentEl = document.getElementById('detailModalContent');

    if (badgeEl) {
        badgeEl.textContent = categoryLabel;
        badgeEl.className = 'detail-modal-badge';
        if (categoryLabel === '運行・遅延') badgeEl.classList.add('is-delay');
        if (categoryLabel === 'メンテナンス') badgeEl.classList.add('is-maintenance');
    }

    if (titleEl) {
        titleEl.textContent = notification.title || 'お知らせ';
    }

    const rawDate = notification.start_date || notification.created_at;
    if (dateEl) {
        dateEl.textContent = rawDate ? `配信日時：${new Date(rawDate).toLocaleString('ja-JP')}` : '';
    }

    if (contentEl) {
        contentEl.textContent = notification.content || '';
    }

    detailModal.hidden = false;
}

function closeNotificationDetail() {
    if (detailModal) {
        detailModal.hidden = true;
    }
}

if (detailModalClose) {
    detailModalClose.addEventListener('click', closeNotificationDetail);
}

if (detailModalOkBtn) {
    detailModalOkBtn.addEventListener('click', closeNotificationDetail);
}

if (detailModal) {
    detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) {
            closeNotificationDetail();
        }
    });
}

// 画面を開いたときに通知を取得
loadNotifications();
