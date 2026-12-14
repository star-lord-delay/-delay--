'use strict';

const systemStatusGridEl = document.getElementById('systemStatusGrid');
const statusCheckedAtEl = document.getElementById('statusCheckedAt');
const refreshAllBtnEl = document.getElementById('refreshAllBtn');

const opCategoryFilterEl = document.getElementById('opCategoryFilter');
const opStatusFilterEl = document.getElementById('opStatusFilter');
const opKeywordInputEl = document.getElementById('opKeywordInput');
const searchOpLogsBtnEl = document.getElementById('searchOpLogsBtn');
const operationLogsBodyEl = document.getElementById('operationLogsBody');
const operationLogsCountEl = document.getElementById('operationLogsCount');

const errCategoryFilterEl = document.getElementById('errCategoryFilter');
const errKeywordInputEl = document.getElementById('errKeywordInput');
const searchErrLogsBtnEl = document.getElementById('searchErrLogsBtn');
const errorLogsBodyEl = document.getElementById('errorLogsBody');
const errorLogsCountEl = document.getElementById('errorLogsCount');

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDateTime(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function getHealthBadgeClass(statusText) {
    if (statusText === '正常') return 'cat-badge cat-notice';
    if (statusText === '警告') return 'cat-badge cat-maintenance';
    return 'cat-badge cat-important';
}

function renderSystemStatus(data, checkedAt) {
    const items = [data.api, data.database, data.transit, data.notification].filter(Boolean);
    if (statusCheckedAtEl) {
        statusCheckedAtEl.textContent = `最終確認: ${formatDateTime(checkedAt)}`;
    }
    if (!systemStatusGridEl) return;

    systemStatusGridEl.innerHTML = items.map(item => {
        const badgeClass = getHealthBadgeClass(item.status);
        return `
            <div class="summary-card">
                <div class="summary-label">${escapeHtml(item.name)}</div>
                <div class="summary-value"><span class="${badgeClass}">${escapeHtml(item.status)}</span></div>
                <div class="notice-body">${escapeHtml(item.detail)}</div>
            </div>
        `;
    }).join('');
}

async function loadSystemStatus() {
    try {
        const res = await fetch(`${API_BASE_URL}/system/status`, {
            method: 'GET',
            credentials: 'include'
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
            throw new Error(json.message || `HTTP ${res.status}`);
        }
        renderSystemStatus(json.data || {}, json.checkedAt);
    } catch (error) {
        console.error('稼働状況取得エラー:', error);
        if (systemStatusGridEl) {
            systemStatusGridEl.innerHTML = `
                <div class="summary-card">
                    <div class="summary-label">稼働状況取得</div>
                    <div class="summary-value"><span class="cat-badge cat-important">エラー</span></div>
                    <div class="notice-body">${escapeHtml(error.message)}</div>
                </div>
            `;
        }
    }
}

async function loadOperationLogs() {
    const params = new URLSearchParams();
    if (opCategoryFilterEl?.value) params.set('category', opCategoryFilterEl.value);
    if (opStatusFilterEl?.value) params.set('status', opStatusFilterEl.value);
    if (opKeywordInputEl?.value.trim()) params.set('keyword', opKeywordInputEl.value.trim());
    params.set('limit', '100');

    try {
        const res = await fetch(`${API_BASE_URL}/system/operation-logs?${params.toString()}`, {
            method: 'GET',
            credentials: 'include'
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
            throw new Error(json.message || `HTTP ${res.status}`);
        }
        const logs = Array.isArray(json.data) ? json.data : [];
        if (operationLogsCountEl) operationLogsCountEl.textContent = `${logs.length}件`;

        if (logs.length === 0) {
            operationLogsBodyEl.innerHTML = `
                <tr><td colspan="7" class="table-empty-cell">該当する操作履歴はありません。</td></tr>
            `;
            return;
        }

        operationLogsBodyEl.innerHTML = logs.map(log => {
            const isSuccess = log.result_status === '成功';
            const badgeStyle = isSuccess
                ? 'background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;'
                : 'background:#fee2e2;color:#991b1b;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;';
            const adminLabel = log.admin_name
                ? `${log.admin_name} (${log.admin_email || `ID:${log.admin_user_id}`})`
                : (log.admin_user_id ? `ID:${log.admin_user_id}` : '-');

            return `
                <tr>
                    <td>${escapeHtml(formatDateTime(log.created_at))}</td>
                    <td>${escapeHtml(log.category)}</td>
                    <td>${escapeHtml(log.action_name)}</td>
                    <td>${escapeHtml(log.target_info || '-')}</td>
                    <td>${escapeHtml(adminLabel)}</td>
                    <td><span style="${badgeStyle}">${escapeHtml(log.result_status)}</span></td>
                    <td>${escapeHtml(log.detail_message || '-')}</td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error('操作履歴取得エラー:', error);
        operationLogsBodyEl.innerHTML = `
            <tr><td colspan="7" class="table-empty-cell">操作履歴を取得できませんでした。</td></tr>
        `;
    }
}

async function loadErrorLogs() {
    const params = new URLSearchParams();
    if (errCategoryFilterEl?.value) params.set('category', errCategoryFilterEl.value);
    if (errKeywordInputEl?.value.trim()) params.set('keyword', errKeywordInputEl.value.trim());
    params.set('limit', '100');

    try {
        const res = await fetch(`${API_BASE_URL}/system/error-logs?${params.toString()}`, {
            method: 'GET',
            credentials: 'include'
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) {
            throw new Error(json.message || `HTTP ${res.status}`);
        }
        const logs = Array.isArray(json.data) ? json.data : [];
        if (errorLogsCountEl) errorLogsCountEl.textContent = `${logs.length}件`;

        if (logs.length === 0) {
            errorLogsBodyEl.innerHTML = `
                <tr><td colspan="5" class="table-empty-cell">該当するエラー履歴はありません。</td></tr>
            `;
            return;
        }

        errorLogsBodyEl.innerHTML = logs.map(err => `
            <tr>
                <td>${escapeHtml(formatDateTime(err.created_at))}</td>
                <td>${escapeHtml(err.error_category)}</td>
                <td>${escapeHtml(err.source_name)}</td>
                <td>${escapeHtml(err.error_message)}</td>
                <td>${escapeHtml(err.context_info || '-')}</td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('エラー履歴取得エラー:', error);
        errorLogsBodyEl.innerHTML = `
            <tr><td colspan="5" class="table-empty-cell">エラー履歴を取得できませんでした。</td></tr>
        `;
    }
}

async function refreshAll(isManual = false) {
    if (isManual && refreshAllBtnEl) {
        refreshAllBtnEl.disabled = true;
        refreshAllBtnEl.textContent = '更新中...';
        refreshAllBtnEl.style.opacity = '0.7';
    }

    const startTime = Date.now();
    await Promise.all([loadSystemStatus(), loadOperationLogs(), loadErrorLogs()]);

    if (isManual && refreshAllBtnEl) {
        const elapsed = Date.now() - startTime;
        if (elapsed < 400) {
            await new Promise(resolve => setTimeout(resolve, 400 - elapsed));
        }

        refreshAllBtnEl.textContent = '✓ 更新完了';
        refreshAllBtnEl.style.opacity = '1';

        setTimeout(() => {
            refreshAllBtnEl.disabled = false;
            refreshAllBtnEl.textContent = '最新状態に更新';
        }, 1200);
    }
}

refreshAllBtnEl?.addEventListener('click', () => refreshAll(true));
searchOpLogsBtnEl?.addEventListener('click', loadOperationLogs);
opCategoryFilterEl?.addEventListener('change', loadOperationLogs);
opStatusFilterEl?.addEventListener('change', loadOperationLogs);
searchErrLogsBtnEl?.addEventListener('click', loadErrorLogs);
errCategoryFilterEl?.addEventListener('change', loadErrorLogs);

document.addEventListener('DOMContentLoaded', () => refreshAll(false));