
'use strict';

// HTML要素
const notificationList = document.getElementById('notificationList');
const categoryButtons = document.querySelectorAll('.category');
const readAllBtn = document.getElementById('readAllBtn');

// カテゴリー番号
const categoryNames = {
    '0': '重要',
    '1': 'お知らせ',
    '2': '一般'
};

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

        notifications = result.data || [];

        renderNotifications();

    } catch (error) {
        console.error('通知取得エラー:', error);

        notificationList.textContent =
            'お知らせを取得できませんでした。サーバーの状態を確認してください。';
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
            categoryNames[String(notification.category)] || '一般';

        const card = document.createElement('article');

        card.className = `notice-card ${isRead ? 'read' : 'unread'}`;
        card.dataset.category = category;
        card.dataset.id = notification.notification_id;

        const icon = document.createElement('div');
        icon.className = `notice-icon ${
            category === '重要' ? 'important' :
            category === 'お知らせ' ? 'bell' : 'information'
        }`;
        icon.textContent =
            category === '重要' ? '!' :
            category === 'お知らせ' ? '♧' : 'i';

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

        // 通知をクリックしたら既読にする
        card.addEventListener('click', () => {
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

// 画面を開いたときに通知を取得
loadNotifications();
