
let inquiryCache = [];
let currentInquiryId = null;

const INQUIRY_STATUSES = ['未対応', '対応中', '対応済み'];

document.addEventListener('DOMContentLoaded', () => {
    loadInquiries();
    setupInquiryEvents();
});

// ======================================
// お問い合わせ一覧取得
// ======================================
async function loadInquiries() {
    const tbody = document.getElementById('inquiryTableBody');

    try {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="inquiry-message">
                    データを読み込み中...
                </td>
            </tr>
        `;

        const res = await fetch(`${API_BASE_URL}/users/admin/inquiries`, {
            method: 'GET',
            credentials: 'include'
        });

        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        const result = await res.json();
        inquiryCache = Array.isArray(result.data) ? result.data : [];

        updateInquirySummary();
        renderInquiryTable();

    } catch (error) {
        console.error('お問い合わせ一覧の取得に失敗しました', error);

        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="inquiry-message error">
                    お問い合わせの取得に失敗しました。
                    サーバーの状態や通信状況を確認してください。
                </td>
            </tr>
        `;

        document.getElementById('inquiryResultCount').textContent = '';
    }
}

// ======================================
// サマリー集計
// ======================================
function updateInquirySummary() {
    const total = inquiryCache.length;
    const pending = inquiryCache.filter(
        item => item.status === '未対応'
    ).length;
    const progress = inquiryCache.filter(
        item => item.status === '対応中'
    ).length;
    const done = inquiryCache.filter(
        item => item.status === '対応済み'
    ).length;

    document.getElementById('totalCount').textContent = total;
    document.getElementById('pendingCount').textContent = pending;
    document.getElementById('progressCount').textContent = progress;
    document.getElementById('doneCount').textContent = done;
}

// ======================================
// 対応状況の表示
// ======================================
function getInquiryStatusClass(status) {
    switch (status) {
        case '未対応':
            return 'inquiry-status-pending';
        case '対応中':
            return 'inquiry-status-progress';
        case '対応済み':
            return 'inquiry-status-done';
        default:
            return '';
    }
}

// ======================================
// 日時の表示
// ======================================
function formatInquiryDate(value) {
    if (!value) return '-';

    const date = new Date(value);

    if (isNaN(date.getTime())) {
        return escapeInquiryHtml(String(value));
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');

    return `${year}/${month}/${day} ${hour}:${minute}`;
}

// ======================================
// 一覧テーブル描画
// ======================================
function renderInquiryTable() {
    const tbody = document.getElementById('inquiryTableBody');
    const keyword = document.getElementById('inquirySearch').value
        .trim()
        .toLowerCase();

    const filtered = inquiryCache.filter(item => {
        const searchText = [
            item.inquiry_id,
            item.inquiry_type,
            item.subject,
            item.user_name,
            item.email,
            item.message
        ].join(' ').toLowerCase();

        return searchText.includes(keyword);
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="inquiry-message">
                    ${keyword
                        ? '検索条件に一致するお問い合わせはありません。'
                        : '現在、お問い合わせはありません。'}
                </td>
            </tr>
        `;

        document.getElementById('inquiryResultCount').textContent =
            `表示件数：0件 / 全${inquiryCache.length}件`;
        return;
    }

    tbody.innerHTML = filtered.map(item => {
        const status = INQUIRY_STATUSES.includes(item.status)
            ? item.status
            : '未対応';

        return `
            <tr>
                <td>${escapeInquiryHtml(item.inquiry_id)}</td>
                <td>${escapeInquiryHtml(item.inquiry_type || '-')}</td>
                <td>
                    <div class="inquiry-subject">
                        ${escapeInquiryHtml(item.subject || '件名なし')}
                    </div>
                </td>
                <td>
                    <div class="inquiry-sender">
                        <div class="inquiry-sender-name">
                            ${escapeInquiryHtml(item.user_name || '-')}
                        </div>
                        <div class="inquiry-sender-email">
                            ${escapeInquiryHtml(item.email || '-')}
                        </div>
                    </div>
                </td>
                <td>${formatInquiryDate(item.created_at)}</td>
                <td>
                    <span class="inquiry-status-badge ${getInquiryStatusClass(status)}">
                        ${escapeInquiryHtml(status)}
                    </span>
                </td>
                <td>
                    <button
                        type="button"
                        class="inquiry-action-btn"
                        data-inquiry-id="${escapeInquiryHtml(item.inquiry_id)}"
                    >
                        詳細・対応
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    document.getElementById('inquiryResultCount').textContent =
        `表示件数：${filtered.length}件 / 全${inquiryCache.length}件`;
}

// ======================================
// イベント設定
// ======================================
function setupInquiryEvents() {
    const tbody = document.getElementById('inquiryTableBody');
    const modal = document.getElementById('inquiryDetailModal');

    // 一覧の詳細ボタン
    tbody.addEventListener('click', event => {
        const button = event.target.closest('[data-inquiry-id]');
        if (!button) return;

        openInquiryDetail(button.dataset.inquiryId);
    });

    // キーワード検索
    document.getElementById('inquirySearch').addEventListener('input', () => {
        renderInquiryTable();
    });

    // 検索クリア
    document.getElementById('clearSearchBtn').addEventListener('click', () => {
        document.getElementById('inquirySearch').value = '';
        renderInquiryTable();
    });

    // モーダルを閉じる
    const closeModal = () => {
        modal.hidden = true;
        currentInquiryId = null;
    };

    document.getElementById('inquiryModalClose')
        .addEventListener('click', closeModal);

    document.getElementById('inquiryCloseBtn')
        .addEventListener('click', closeModal);

    // 背景クリックで閉じる
    modal.addEventListener('click', event => {
        if (event.target === modal) {
            closeModal();
        }
    });

    // 対応状況の保存
    document.getElementById('saveInquiryStatusBtn')
        .addEventListener('click', saveInquiryStatus);
}

// ======================================
// お問い合わせ詳細取得・表示
// ======================================
async function openInquiryDetail(inquiryId) {
    try {
        const res = await fetch(
            `${API_BASE_URL}/users/admin/inquiries/${encodeURIComponent(inquiryId)}`,
            {
                method: 'GET',
                credentials: 'include'
            }
        );

        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        const result = await res.json();
        const inquiry = result.data;

        if (!inquiry) {
            throw new Error('お問い合わせデータがありません');
        }

        currentInquiryId = inquiry.inquiry_id;

        document.getElementById('detailInquiryId').textContent =
            inquiry.inquiry_id ?? '-';

        document.getElementById('detailType').textContent =
            inquiry.inquiry_type || '-';

        document.getElementById('detailUserName').textContent =
            inquiry.user_name || '-';

        document.getElementById('detailEmail').textContent =
            inquiry.email || '-';

        document.getElementById('detailCreatedAt').textContent =
            formatInquiryDate(inquiry.created_at);

        document.getElementById('detailSubject').textContent =
            inquiry.subject || '件名なし';

        document.getElementById('detailMessage').textContent =
            inquiry.message || '';

        document.getElementById('detailStatus').value =
            INQUIRY_STATUSES.includes(inquiry.status)
                ? inquiry.status
                : '未対応';

        document.getElementById('inquiryDetailModal').hidden = false;

    } catch (error) {
        console.error('お問い合わせ詳細の取得に失敗しました', error);
        alert('お問い合わせの詳細を取得できませんでした。');
    }
}

// ======================================
// 対応状況更新
// ======================================
async function saveInquiryStatus() {
    if (currentInquiryId === null) {
        alert('お問い合わせが選択されていません。');
        return;
    }

    const status = document.getElementById('detailStatus').value;

    if (!INQUIRY_STATUSES.includes(status)) {
        alert('正しい対応状況を選択してください。');
        return;
    }

    const saveButton = document.getElementById('saveInquiryStatusBtn');
    saveButton.disabled = true;
    saveButton.textContent = '保存中...';

    try {
        const res = await fetch(
            `${API_BASE_URL}/users/admin/inquiries/${encodeURIComponent(currentInquiryId)}/status`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ status })
            }
        );

        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        const result = await res.json();

        if (result.success === false) {
            throw new Error(result.message || '更新に失敗しました');
        }

        alert('対応状況を更新しました。');

        document.getElementById('inquiryDetailModal').hidden = true;
        currentInquiryId = null;

        await loadInquiries();

    } catch (error) {
        console.error('対応状況の更新に失敗しました', error);
        alert('対応状況の更新に失敗しました。');
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = '対応状況を保存';
    }
}

// ======================================
// HTMLエスケープ
// ======================================
function escapeInquiryHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
