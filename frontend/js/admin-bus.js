'use strict';

const BUS_SCHEDULE_API = `${API_BASE_URL}/bus/schedules`;

// 通常ダイヤの基準時刻
const DEFAULT_TIMES = [
    '08:00',
    '08:15',
    '08:25',
    '08:40',
    '08:50',
    '09:05',
    '09:10'
];

let busList = [];

// DOM要素の取得
const totalBusCountEl = document.getElementById('totalBusCount');
const firstBusTimeEl = document.getElementById('firstBusTime');
const lastBusTimeEl = document.getElementById('lastBusTime');
const busTableBodyEl = document.getElementById('busTableBody');

const busModalEl = document.getElementById('busModal');
const busModalTitleEl = document.getElementById('busModalTitle');
const busFormEl = document.getElementById('busForm');
const editBusServiceEl = document.getElementById('editBusService');
const busHourSelectEl = document.getElementById('busHourSelect');
const busMinSelectEl = document.getElementById('busMinSelect');

document.addEventListener('DOMContentLoaded', () => {
    initBusTimeSelects();
    setupBusEvents();
    loadBuses();
});

function normalizeBusItem(raw, index) {
    const serviceNo =
        raw.bus_service ??
        raw.busService ??
        raw.bus_id ??
        raw.busId ??
        raw.service_no ??
        raw.id ??
        (index + 1);

    const busTime =
        raw.bus_time ??
        raw.busTime ??
        raw.departure_time ??
        raw.time ??
        '';

    const scheduleType = raw.schedule_type ?? raw.scheduleType ?? '通常ダイヤ';

    return {
        ...raw,
        bus_service: Number(serviceNo) || (index + 1),
        bus_time: busTime,
        schedule_type: scheduleType
    };
}

function getScheduleBadgeClass(scheduleType) {
    if (scheduleType === '特別・変更時刻') return 'cat-maintenance';
    return 'cat-notice';                                             
}

// "08:15:00" -> "08:15" に整形
function formatHHMM(timeStr) {
    if (!timeStr) return '--:--';
    const parts = String(timeStr).split(':');
    if (parts.length < 2) return String(timeStr);
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
}

// バス時刻表の取得
async function loadBuses() {
    busTableBodyEl.innerHTML = `
        <tr>
            <td colspan="4" class="table-empty-cell">バス時刻表を読み込み中...</td>
        </tr>
    `;

    try {
        const res = await fetch(BUS_SCHEDULE_API, {
            method: 'GET',
            credentials: 'include'
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const result = await res.json();
        const rawList = Array.isArray(result) ? result : (result.data || []);

        if (rawList.length > 0) {
            console.log('バスAPI取得データ(1件目):', rawList[0]);
        }
        busList = rawList.map((item, idx) => normalizeBusItem(item, idx));

        updateBusSummary(busList);
        renderBusTable(busList);
    } catch (error) {
        console.error('バス時刻表の取得エラー:', error);
        busTableBodyEl.innerHTML = `
            <tr>
                <td colspan="4" class="table-empty-cell" style="color: #dc2626;">
                    バス時刻表の取得に失敗しました。バックエンドサーバーを再起動して確認してください。
                </td>
            </tr>
        `;
        updateBusSummary([]);
    }
}

// サマリーカード更新
function updateBusSummary(list) {
    totalBusCountEl.textContent = `${list.length}便`;

    if (list.length === 0) {
        firstBusTimeEl.textContent = '--:--';
        lastBusTimeEl.textContent = '--:--';
        return;
    }

    firstBusTimeEl.textContent = formatHHMM(list[0].bus_time);
    lastBusTimeEl.textContent = formatHHMM(list[list.length - 1].bus_time);
}

// テーブル描画
function renderBusTable(list) {
    if (!list || list.length === 0) {
        busTableBodyEl.innerHTML = `
            <tr>
                <td colspan="4" class="table-empty-cell">
                    現在、登録されているバス便はありません。（長期運休中、または「+ 便を追加」「通常ダイヤに戻す」から登録してください）
                </td>
            </tr>
        `;
        return;
    }

    const isAllDefault = list.length === DEFAULT_TIMES.length &&
        list.every((b, idx) => formatHHMM(b.bus_time) === DEFAULT_TIMES[idx]);

    busTableBodyEl.innerHTML = '';

    list.forEach((bus, index) => {
        const serviceNo = bus.bus_service ?? (index + 1);
        const hhmm = formatHHMM(bus.bus_time);

        const badgeLabel = bus.schedule_type || '通常ダイヤ';
        const badgeClass = getScheduleBadgeClass(badgeLabel);

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><span class="bus-service-badge">第${serviceNo}便</span></td>
            <td><span class="bus-time-text">${hhmm}</span></td>
            <td><span class="cat-badge ${badgeClass}">${badgeLabel}</span></td>
            <td>
                <div class="action-icons">
                    <button type="button" class="icon-btn edit" title="時刻を変更" aria-label="時刻を変更">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button type="button" class="icon-btn delete" title="この便を削除" aria-label="この便を削除">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </td>
        `;

        const editBtn = tr.querySelector('.icon-btn.edit');
        const deleteBtn = tr.querySelector('.icon-btn.delete');
        if (editBtn) {
            editBtn.addEventListener('click', (e) => {
                e.preventDefault();
                openEditBusModal(bus);
            });
        }
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.preventDefault();
                handleDeleteBus(bus);
            });
        }

        busTableBodyEl.appendChild(tr);
    });
}

// イベント設定
function setupBusEvents() {
    document.getElementById('addBusBtn').addEventListener('click', openAddBusModal);
    document.getElementById('resetDefaultBusBtn').addEventListener('click', handleResetDefault);

    document.getElementById('closeBusModalBtn').addEventListener('click', closeBusModal);
    document.getElementById('cancelBusModalBtn').addEventListener('click', closeBusModal);
    busModalEl.addEventListener('click', (e) => {
        if (e.target === busModalEl) closeBusModal();
    });

    busFormEl.addEventListener('submit', handleSaveBus);
}

// 新規追加モーダルを開く
function openAddBusModal() {
    const typeSelect = document.getElementById('busScheduleTypeSelect');
    if (!busModalEl) return;
    if (busModalTitleEl) busModalTitleEl.textContent = 'バス便を追加';
    if (editBusServiceEl) editBusServiceEl.value = '';
    if (busHourSelectEl) busHourSelectEl.value = '08';
    if (busMinSelectEl) busMinSelectEl.value = '30';
    if (typeSelect) typeSelect.value = '通常ダイヤ';
    syncBusCustomSelects();
    busModalEl.hidden = false;
}

// 時刻編集モーダルを開く
function openEditBusModal(bus) {
    const typeSelect = document.getElementById('busScheduleTypeSelect');
    if (!busModalEl) return;
    const hhmm = formatHHMM(bus.bus_time);
    const [hh, mm] = hhmm.split(':');

    if (busModalTitleEl) busModalTitleEl.textContent = `第${bus.bus_service}便の発車時刻を変更`;
    if (editBusServiceEl) editBusServiceEl.value = bus.bus_service;
    if (busHourSelectEl) busHourSelectEl.value = hh || '08';
    if (busMinSelectEl) busMinSelectEl.value = mm || '00';
    if (typeSelect) typeSelect.value = bus.schedule_type || '通常ダイヤ';
    syncBusCustomSelects();
    busModalEl.hidden = false;
}

function closeBusModal() {
    busModalEl.hidden = true;
}

// 追加・更新の保存処理
async function handleSaveBus(e) {
    e.preventDefault();
    const typeSelect = document.getElementById('busScheduleTypeSelect');
    const serviceNo = editBusServiceEl ? editBusServiceEl.value : '';
    const hh = busHourSelectEl ? busHourSelectEl.value : '';
    const mm = busMinSelectEl ? busMinSelectEl.value : '';
    const scheduleType = typeSelect ? typeSelect.value : '通常ダイヤ';
    if (!hh || !mm) {
        alert('発車時刻（時・分）を選択してください。');
        return;
    }

    const newTime = `${hh}:${mm}:00`;
    const isEdit = serviceNo !== '';
    const url = isEdit ? `${BUS_SCHEDULE_API}/${serviceNo}` : BUS_SCHEDULE_API;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                bus_time: newTime,
                schedule_type: scheduleType
            })
        });

        const result = await res.json().catch(() => ({}));
        if (!res.ok || result.success === false) {
            throw new Error(result.message || '保存に失敗しました。');
        }

        closeBusModal();
        await loadBuses();
    } catch (error) {
        console.error('バス時刻保存エラー:', error);
        alert(error.message || '発車時刻の保存に失敗しました。');
    }
}

// 便の削除
async function handleDeleteBus(bus) {
    const hhmm = formatHHMM(bus.bus_time);
    if (!confirm(`第${bus.bus_service}便（${hhmm}発）を削除しますか？\n※残りの便番号は自動で詰められます。`)) {
        return;
    }

    try {
        const res = await fetch(`${BUS_SCHEDULE_API}/${bus.bus_service}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const result = await res.json().catch(() => ({}));
        if (!res.ok || result.success === false) {
            throw new Error(result.message || '削除に失敗しました。');
        }

        await loadBuses();
    } catch (error) {
        console.error('バス便削除エラー:', error);
        alert(error.message || '便の削除に失敗しました。');
    }
}

// 通常ダイヤ（7便）に戻す
async function handleResetDefault() {
    if (!confirm('スクールバスの時刻表を通常ダイヤ（08:00〜09:10 の全7便）に戻しますか？')) {
        return;
    }

    try {
        const res = await fetch(`${BUS_SCHEDULE_API}/reset`, {
            method: 'POST',
            credentials: 'include'
        });

        const result = await res.json().catch(() => ({}));
        if (!res.ok || result.success === false) {
            throw new Error(result.message || '復元に失敗しました。');
        }

        await loadBuses();
        alert('通常ダイヤに復元しました。');
    } catch (error) {
        console.error('通常ダイヤ復元エラー:', error);
        alert(error.message || '通常ダイヤへの復元に失敗しました。');
    }
}

// カスタム時間スクロールプルダウン
function initBusTimeSelects() {
    const configs = [
        { id: 'busHourSelect', count: 24, unit: '時' },
        { id: 'busMinSelect', count: 60, unit: '分' }
    ];

    configs.forEach(({ id, count, unit }) => {
        const select = document.getElementById(id);
        if (!select || select.dataset.customized) return;
        select.dataset.customized = 'true';

        const options = [];
        for (let i = 0; i < count; i++) {
            const v = String(i).padStart(2, '0');
            options.push({ value: v, label: `${v}${unit}` });
        }
        select.innerHTML = options.map(o => `<option value="${o.value}">${o.label}</option>`).join('');
        select.hidden = true;

        const wrap = document.createElement('div');
        wrap.className = 'custom-time-wrap bus-custom-time-wrap';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'custom-time-btn';
        btn.textContent = options[0].label;

        const list = document.createElement('ul');
        list.className = 'custom-time-list bus-custom-time-list';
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
                const targetEl = list.querySelector(`.custom-time-item[data-value="${select.value}"]`);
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

function syncBusCustomSelects() {
    ['busHourSelect', 'busMinSelect'].forEach(id => {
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