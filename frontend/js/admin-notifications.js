let notificationCache = []

const CATEGORY_TO_LABEL = {
    '0': '運行・遅延',
    '1': '学校・バス',
    '2': '定期券',
    '3': 'メンテナンス'
}

const LABEL_TO_CATEGORY = {
    '運行・遅延': '0',
    '学校・バス': '1',
    '定期券': '2',
    'メンテナンス': '3'
}

document.addEventListener('DOMContentLoaded', () => {
    loadNotifications();
    setupModalEvents();
})

// 通知の取得と表示
async function loadNotifications() {
    const tbody = document.getElementById('notificationTableBody');
    if (!tbody) return;

    try {
        const res = await fetch(`${API_BASE_URL}/notifications`, {
            method: 'GET',
            credentials: 'include'
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const result = await res.json();
        const dbNotifications = result.data || result || [];
        const realtimeNotices = await fetchAllRealtimeDelaysForAdmin();
        notificationCache = [...realtimeNotices, ...dbNotifications];

        updateSummaryCounts(notificationCache);
        renderTable(notificationCache);
    } catch (error) {
        console.error('通知の取得に失敗しました', error);
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: #dc2626; padding: 24px;">
                    お知らせの取得に失敗しました。
                </td>
            </tr>
        `;
    }
}

// DBの値からカテゴリ名を取得
function getCategoryLabel(category) {
    return CATEGORY_TO_LABEL[String(category)] || '学校・バス';
}

// DBの値から配信対象を取得
function getTargetLabel(n) {
    if (!n.isRealtime && String(n.category) !== '0') return '全員';
    if (String(n.target_audience) === '0') return '全員';
    if (n.route_name) return `${n.route_name}利用者`;
    if (Number(n.route_id) === 1) return '常磐線利用者';
    if (Number(n.route_id) === 2) return '水郡線利用者';
    if (Number(n.route_id) === 3) return '水戸線利用者';
    return '全員';
}

// サマリーカードの集計
function updateSummaryCounts(list) {
    const counts = {
        '運行・遅延': 0,
        '学校・バス': 0,
        '定期券': 0,
        'メンテナンス': 0
    };
    list.forEach(n => {
        const label = getCategoryLabel(n.category);
        if (counts[label] !== undefined) counts[label]++;
    });
    document.getElementById('countImportant').textContent = counts['運行・遅延'];
    document.getElementById('countNotice').textContent = counts['学校・バス'];
    document.getElementById('countGeneral').textContent = counts['定期券'];
    document.getElementById('countMaintenance').textContent = counts['メンテナンス'];
}

// テーブル描画
function renderTable(list) {
    const tbody = document.getElementById('notificationTableBody');

    if (list.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: #64748b; padding: 24px;">
                    現在、登録されているお知らせはありません。
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = list.map((n, index) => {
        const id = n.notification_id ?? n.id ?? index;
        const title = escapeHtml(n.title || '無題のお知らせ');
        const body = escapeHtml(n.message || n.content || n.body || '');
        const category = getCategoryLabel(n.category);
        const status = escapeHtml(n.status || '公開中');
        const start = formatDateCell(n.start_date);
        const end = formatDateCell(n.end_date);
        const target = escapeHtml(getTargetLabel(n));

        return `
            <tr>
                <td>
                    <div class="notice-title">${title}</div>
                    <div class="notice-body">${body}</div>
                </td>
                <td><span class="cat-badge ${getCategoryClass(category)}">${escapeHtml(category)}</span></td>
                <td><span class="state-text">${status}</span></td>
                <td class="date-cell">${start}</td>
                <td class="date-cell">${end}</td>
                <td>${target}</td>
                <td>
                    <div class="action-icons">
                        <button type="button" class="icon-btn view" title="詳細" onclick="viewNotice('${id}', ${index})">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                        </button>
                        <button type="button" class="icon-btn edit" title="編集" onclick="openEditModal('${id}', ${index})">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                        </button>
                        <button type="button" class="icon-btn delete" title="削除" onclick="deleteNotice('${id}')">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function getNowParts() {
    const now = new Date();
    return {
        dateStr: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
        hourStr: String(now.getHours()).padStart(2, '0'),
        minStr: String(now.getMinutes()).padStart(2, '0')
    };
}

// モーダルのイベント設定
function setupModalEvents() {
    const modal = document.getElementById('noticeModal');
    const form = document.getElementById('noticeForm');

    initTimeSelects();

    ['noticeStart', 'noticeEnd'].forEach((prefix) => {
        const dateEl = findDateInput(prefix);
        if (!dateEl || dateEl.calendarOnly) return;
        dateEl.dataset.calendarOnly = 'true';
        dateEl.readOnly = false;

        dateEl.addEventListener('keydown', (e) => {
            if (!['Tab', 'Escape', 'Enter'].includes(e.key)) {
                e.preventDefault();
            }
        });

        dateEl.addEventListener('click', () => {
            if (typeof dateEl.showPicker === 'function') {
                try {
                    dateEl.showPicker();
                } catch (_) {}
            }
        });
    });

    document.getElementById('createNoticeBtn').addEventListener('click', () => {
        document.getElementById('noticeModalTitle').textContent = 'お知らせ新規作成';
        document.getElementById('noticeId').value = '';
        form.reset();
        syncCustomTimeSelects();
        modal.hidden = false;
    });

    const closeModal = () => {
        modal.hidden = true;
    };

    document.getElementById('noticeModalClose').addEventListener('click', closeModal);
    document.getElementById('noticeCancelBtn').addEventListener('click', closeModal);

    // 登録・更新送信
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('noticeId').value;
        const bodyEl = document.getElementById('noticeBody') || document.getElementById('noticeContent');
        const selectedCategory = document.getElementById('noticeCategory').value;

        const payload = {
            route_id: 1,
            title: document.getElementById('noticeTitle').value.trim(),
            content: bodyEl.value.trim(),
            category: LABEL_TO_CATEGORY[selectedCategory] ?? '1',
            start_date: getSplitDatetime('noticeStart'),
            end_date: getSplitDatetime('noticeEnd')
        };
        console.log('お知らせ送信データ:', payload);

        const url = id !== '' ? `${API_BASE_URL}/notifications/${id}` : `${API_BASE_URL}/notifications`;
        const method = id !== '' ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            closeModal();
            await loadNotifications();
        } catch (error) {
            console.error('お知らせ保存エラー', error);
            alert('お知らせの保存に失敗しました。');
        }
    });

    const viewModal = document.getElementById('viewNoticeModal');
    if (viewModal) {
        const closeViewModal = () => { viewModal.hidden = true; };
        document.getElementById('viewModalClose')?.addEventListener('click', closeViewModal);
        document.getElementById('viewCloseBtn')?.addEventListener('click', closeViewModal);
    }
}

// 詳細表示
function viewNotice(id, index) {
    const n = notificationCache.find(item => String(item.notification_id ?? item.id) === String(id)) || notificationCache[index];
    if (!n) return;

    const viewModal = document.getElementById('viewNoticeModal');
    const category = getCategoryLabel(n.category);

    if (viewModal) {
        const badge = document.getElementById('viewCategoryBadge');
        badge.textContent = category;
        badge.className = `cat-badge ${getCategoryClass(category)}`;

        const targetEl = document.getElementById('viewTarget');
        if (targetEl) {
            targetEl.textContent = `配信対象：${getTargetLabel(n)}`;
        }

        const startText = n.start_date ? new Date(n.start_date).toLocaleString('ja-JP') : '-';
        const endText = n.end_date ? ` 〜 ${new Date(n.end_date).toLocaleString('ja-JP')}` : '';
        document.getElementById('viewTitle').textContent = n.title || '無題のお知らせ';
        document.getElementById('viewDate').textContent = `公開期間：${startText}${endText}`;
        document.getElementById('viewContent').textContent = n.message || n.content || n.body || '';

        viewModal.hidden = false;
    } else {
        alert(`【${n.title}】\n\n${n.message || n.content || n.body || ''}`);
    }
}

// 編集モーダルを開く
function openEditModal(id, index) {
    const n = notificationCache.find(item => String(item.notification_id ?? item.id) === String(id)) || notificationCache[index];
    if (!n) return;

    const category = getCategoryLabel(n.category);
    if (category !== '学校・バス' && category !== 'メンテナンス') {
        alert(`「${category}」はシステム自動通知のため手動編集できません。不要な場合は削除してください。`);
        return;
    }

    const bodyEl = document.getElementById('noticeBody') || document.getElementById('noticeContent');

    document.getElementById('noticeModalTitle').textContent = 'お知らせを編集';
    document.getElementById('noticeId').value = id;
    document.getElementById('noticeTitle').value = n.title || '';
    bodyEl.value = n.message || n.content || n.body || '';
    document.getElementById('noticeCategory').value = getCategoryLabel(n.category);
    setSplitDatetime('noticeStart', n.start_date);
    setSplitDatetime('noticeEnd', n.end_date);
    document.getElementById('noticeModal').hidden = false;
}

// 削除
async function deleteNotice(id) {
    if (String(id).startsWith('realtime-')) {
        alert('リアルタイム遅延通知は削除できません（平常運転に戻ると自動で消えます）。');
        return;
    }
    if (!confirm('このお知らせを削除しますか？')) return;

    try {
        const res = await fetch(`${API_BASE_URL}/notifications/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await loadNotifications();
    } catch (error) {
        console.error('お知らせ削除エラー', error);
        alert('お知らせの削除に失敗しました。');
    }
}

// ヘルパー関数
function getCategoryClass(category) {
    switch (category) {
        case '運行・遅延': return 'cat-important';
        case '学校・バス': return 'cat-notice';
        case '定期券': return 'cat-general';
        case 'メンテナンス': return 'cat-maintenance';
        default: return 'cat-general';
    }
}

function formatDateCell(d) {
    if (!d) return '-';
    const date = new Date(d);
    if (isNaN(date.getTime())) return escapeHtml(String(d));
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day}<br>${hh}:${mm}`;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// 時間プルダウンの選択肢を生成
function initTimeSelects() {
    const configs = [
        { id: 'noticeStartHour', count: 24, step: 1, unit: '時' },
        { id: 'noticeEndHour', count: 24, step: 1, unit: '時' },
        { id: 'noticeStartMin', count: 60, step: 1, unit: '分' },
        { id: 'noticeEndMin', count: 60, step: 1, unit: '分' }
    ];

    configs.forEach(({ id, count, step, unit }) => {
        const select = document.getElementById(id);
        if (!select || select.dataset.customized) return;
        select.dataset.customized = 'true';

        const options = [{ value: '', label: '--' }];
        for (let i = 0; i < count; i++) {
            const v = String(i * step).padStart(2, '0');
            options.push({ value: v, label: `${v}${unit}` });
        }
        select.innerHTML = options.map(o => `<option value="${o.value}">${o.label}</option>`).join('');
        select.hidden = true;

        const wrap = document.createElement('div');
        wrap.className = 'custom-time-wrap';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'custom-time-btn';
        btn.textContent = '--';

        const list = document.createElement('ul');
        list.className = 'custom-time-list';
        list.hidden = true;

        options.forEach(opt => {
            const li = document.createElement('li');
            li.className = 'custom-time-item';
            li.dataset.value = opt.value;
            li.textContent = opt.label;
            li.addEventListener('click', () => {
                select.value = opt.value;
                btn.textContent = opt.label;
                list.querySelectorAll('.custom-time-item').forEach(el => {
                    el.classList.toggle('selected', el.dataset.value === opt.value);
                });
                list.hidden = true;
            });
            list.appendChild(li);
        });

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = !list.hidden;
            document.querySelectorAll('.custom-time-list').forEach(el => { el.hidden = true; });
            list.hidden = isOpen;

            if (!list.hidden) {
                const selectedEl = list.querySelector('.custom-time-item.selected');
                const now = getNowParts();
                const targetValue = (selectedEl && selectedEl.dataset.value !== '')
                    ? selectedEl.dataset.value
                    : (id.endsWith('Hour') ? now.hourStr : now.minStr);
                const targetEl = list.querySelector(`.custom-time-item[data-value="${targetValue}"]`);
                if (targetEl) {
                    targetEl.scrollIntoView({ block: 'center' });
                }
            }
        });

        wrap.appendChild(btn);
        wrap.appendChild(list);
        select.insertAdjacentElement('afterend', wrap);
    });
    document.addEventListener('click', () => {
        document.querySelectorAll('.custom-time-list').forEach(el => { el.hidden = true; });
    });
}

function syncCustomTimeSelects() {
    ['noticeStartHour', 'noticeEndHour', 'noticeStartMin', 'noticeEndMin'].forEach(id => {
        const select = document.getElementById(id);
        const wrap = select?.nextElementSibling;
        if (!select || !wrap?.classList.contains('custom-time-wrap')) return;

        const selectedOpt = select.options[select.selectedIndex];
        wrap.querySelector('.custom-time-btn').textContent = selectedOpt ? selectedOpt.textContent : '--';
        wrap.querySelectorAll('.custom-time-item').forEach(el => {
            el.classList.toggle('selected', el.dataset.value === select.value);
        });
    });
}

function findDateInput(prefix) {
    const candidates = prefix === 'noticeStart'
        ? ['noticeStartDate', 'noticeStart', 'startDate', 'start_date']
        : ['noticeEndDate', 'noticeEnd', 'endDate', 'end_date'];

    for (const id of candidates) {
        const el = document.getElementById(id);
        if (el && el.tagName === 'INPUT' && el.type === 'date') return el;
    }

    const dateInputs = document.querySelectorAll('#noticeForm input[type="date"]');
    if (prefix === 'noticeStart' && dateInputs[0]) return dateInputs[0];
    if (prefix === 'noticeEnd' && dateInputs[1]) return dateInputs[1];
    return null;
}

// DBの日時を「日付・時・分」に分解してセット（編集モーダル用）
function setSplitDatetime(prefix, d) {
    const dateEl = findDateInput(prefix);
    const hourEl = document.getElementById(`${prefix}Hour`);
    const minEl = document.getElementById(`${prefix}Min`);
    if (!dateEl) return;

    if (!d) {
        dateEl.value = '';
        if (hourEl) hourEl.value = '';
        if (minEl) minEl.value = '';
        syncCustomTimeSelects();
        return;
    }

    const date = new Date(d);
    if (isNaN(date.getTime())) return;

    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');

    dateEl.value = `${y}-${m}-${day}`;
    hourEl.value = hh;
    minEl.value = mm;
    syncCustomTimeSelects();
}

function getSplitDatetime(prefix) {
    const dateEl = findDateInput(prefix);
    const date = dateEl?.value || '';
    if (!date) return null;

    const hour = document.getElementById(`${prefix}Hour`)?.value || '00';
    const min = document.getElementById(`${prefix}Min`)?.value || '00';
    return `${date} ${hour}:${min}:00`;
}

// リアルタイム遅延通知の取得（管理者用）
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
            const isSuspended = isTestSuspended || data.isCanceled === true || data.isSuspended === true || /運転見合わせ|運転停止|運休|運行停止/.test(statusText);

            const delayMinutes = Number(data.delayMinutes || 0);
            if (!isSuspended && delayMinutes <= 0) return null;

            return {
                notification_id: `realtime-${r.key}`,
                route_id: r.routeId,
                route_name: r.name,
                title: isSuspended ? `${r.name} 運転見合わせのお知らせ` : `${r.name} 遅延のお知らせ`,
                content: isSuspended ? `${r.name}は現在、運転見合わせ中です。` : `${r.name}で${delayMinutes}分程度の遅延が発生しています。`,
                category: '0',
                status: '公開中',
                target_audience: '1',
                start_date: new Date().toISOString(),
                end_date: null,
                isRealtime: true
            };
        } catch (error) {
            console.error(`${r.name}の遅延情報の取得に失敗しました`, error);
            return null;
        }
    }));

    return results.filter(n => n !== null);

}