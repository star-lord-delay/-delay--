'use strict';

let allUsers = [];
let filteredUsers = [];
let currentDetailUser = null;
let currentDeleteUser = null;

// DOM要素の取得
const totalUsersCountEl = document.getElementById('totalUsersCount');
const staffUsersCountEl = document.getElementById('staffUsersCount');
const filteredCountTextEl = document.getElementById('filteredCountText');
const userSearchInputEl = document.getElementById('userSearchInput');
const clearSearchBtnEl = document.getElementById('clearSearchBtn');
const usersTableBodyEl = document.getElementById('usersTableBody');

// 詳細モーダル要素
const userDetailModalEl = document.getElementById('userDetailModal');
const closeDetailModalBtnEl = document.getElementById('closeDetailModalBtn');
const okDetailModalBtnEl = document.getElementById('okDetailModalBtn');
const editFromDetailBtnEl = document.getElementById('editFromDetailBtn');

// 編集モーダル要素
const userEditModalEl = document.getElementById('userEditModal');
const closeEditModalBtnEl = document.getElementById('closeEditModalBtn');
const cancelEditModalBtnEl = document.getElementById('cancelEditModalBtn');
const userEditFormEl = document.getElementById('userEditForm');
const editUserIdEl = document.getElementById('editUserId');
const editUserEmailEl = document.getElementById('editUserEmail');
const editUserNameEl = document.getElementById('editUserName');

// 削除モーダル要素
const userDeleteModalEl = document.getElementById('userDeleteModal');
const closeDeleteModalBtnEl = document.getElementById('closeDeleteModalBtn');
const cancelDeleteModalBtnEl = document.getElementById('cancelDeleteModalBtn');
const confirmDeleteUserBtnEl = document.getElementById('confirmDeleteUserBtn');

// テーブル列数取得関数
function getTableColCount() {
    const thCount = document.querySelectorAll('.data-table thead th').length;
    return thCount || 7;
}

// バックエンドのレスポンス形式の違いを吸収して正規化
function normalizeUser(raw) {
    const id = raw.user_id ?? raw.id ?? '';
    const name = raw.user_name ?? raw.name ?? raw.user_name ?? '未設定';
    const email = raw.email ?? '';
    const station = raw.station_name ?? raw.station ?? '未登録';
    const createdAt = raw.created_at ?? raw.registered_at ?? '';

    const rawRoleText = String(raw.role_name ?? raw.role ?? '');
    const isAdminUser = Number(raw.role_id) === 2 || rawRoleText.includes('管理') || rawRoleText.toLowerCase().includes('admin');
    const roleLabel = isAdminUser ? '管理者' : '利用者';

    return {
        id,
        name,
        email,
        roleLabel,
        roleId: raw.role_id ?? null,
        isAdmin: isAdminUser,
        station,
        createdAt
    };
}

// IDを三桁に揃える
function formatUserId(id) {
    if (id === '' || id === null || id === undefined) return '-';
    const num = Number(id);
    if (!Number.isNaN(num)) {
        return String(num).padStart(3, '0');
    }
    return String(id);
}

// 登録日時の整形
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
    });
}

function getRoleBadgeClass(user) {
    return user.isAdmin ? 'role-admin' : 'role-user';
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ユーザー一覧取得
async function loadUsers() {
    const colSpan = getTableColCount();
    usersTableBodyEl.innerHTML = `
        <tr>
            <td colspan="${colSpan}" class="table-empty-cell">ユーザーデータを読み込み中...</td>
        </tr>
    `;

    try {
        const res = await fetch(`${API_BASE_URL}/users`, {
            method: 'GET',
            credentials: 'include'
        });

        if (res.status === 401 || res.status === 403) {
            usersTableBodyEl.innerHTML = `
                <tr>
                    <td colspan="${colSpan}" class="table-empty-cell">
                        管理者権限がありません。管理者アカウントでログインし直してください。
                    </td>
                </tr>
            `;
            updateSummary([]);
            return;
        }
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.data || data.users || []);
        allUsers = list.map(normalizeUser);

        updateSummary(allUsers);
        applySearchFilter();
    } catch (error) {
        console.error('ユーザー一覧取得エラー:', error);
        usersTableBodyEl.innerHTML = `
            <tr>
                <td colspan="${colSpan}" class="table-empty-cell">
                    ユーザー一覧を取得できませんでした。バックエンドサーバーを再起動して確認してください。
                </td>
            </tr>
        `;
        updateSummary([]);
    }
}

// サマリーカード更新
function updateSummary(users) {
    const totalCount = users.length;
    const adminCount = users.filter(u => u.isAdmin).length;

    if (totalUsersCountEl) totalUsersCountEl.textContent = totalCount;
    if (staffUsersCountEl) staffUsersCountEl.textContent = adminCount;
}

// 検索フィルター適用
function applySearchFilter() {
    const keyword = (userSearchInputEl.value || '').trim().toLowerCase();
    if (clearSearchBtnEl) {
        clearSearchBtnEl.hidden = keyword.length === 0;
    }

    if (!keyword) {
        filteredUsers = [...allUsers];
    } else {
        filteredUsers = allUsers.filter(u => {
            const targetText = [
                formatUserId(u.id),
                String(u.id),
                u.name,
                u.email,
                u.roleLabel,
                u.station
            ].join(' ').toLowerCase();
            return targetText.includes(keyword);
        });
    }

    if (filteredCountTextEl) {
        filteredCountTextEl.textContent = `${filteredUsers.length}件表示中`;
    }
    renderUsersTable(filteredUsers);
}

// テーブル描画
function renderUsersTable(users) {
    const colSpan = getTableColCount();
    const hasRoleColumn = colSpan >= 7;

    if (!users || users.length === 0) {
        usersTableBodyEl.innerHTML = `
            <tr>
                <td colspan="${colSpan}" class="table-empty-cell">該当するユーザーが見つかりません。</td>
            </tr>
        `;
        return;
    }

    usersTableBodyEl.innerHTML = '';

    users.forEach(user => {
        const tr = document.createElement('tr');
        const badgeClass = getRoleBadgeClass(user.roleLabel);

        tr.innerHTML = `
            <td class="user-id-cell">${escapeHtml(formatUserId(user.id))}</td>
            <td class="user-name-cell">${escapeHtml(user.name)}</td>
            <td>
                <span class="role-badge ${badgeClass}">
                    ${escapeHtml(user.roleLabel)}
                </span>
            </td>
            <td class="user-email-cell">${escapeHtml(user.email)}</td>
            <td>${escapeHtml(user.station)}</td>
            <td class="date-cell">${escapeHtml(formatDateTime(user.createdAt))}</td>
            <td>
                <div class="action-icons">
                    <button type="button" class="icon-btn view" title="詳細" aria-label="詳細">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </button>
                    <button type="button" class="icon-btn edit" title="氏名編集" aria-label="氏名編集">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button type="button" class="icon-btn delete" title="削除" aria-label="削除">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            </td>
        `;

        tr.querySelector('.icon-btn.view').addEventListener('click', () => openDetailModal(user));
        tr.querySelector('.icon-btn.edit').addEventListener('click', () => openEditModal(user));
        tr.querySelector('.icon-btn.delete').addEventListener('click', () => openDeleteModal(user));

        usersTableBodyEl.appendChild(tr);
    });
}

// 詳細モーダル開閉
function openDetailModal(user) {
    currentDetailUser = user;
    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setText('detailUserId', formatUserId(user.id));
    setText('detailUserName', user.name || '-');
    setText('detailUserEmail', user.email || '-');
    setText('detailUserRole', user.roleLabel || '-');
    setText('detailUserStation', user.station || '-');
    setText('detailUserCreatedAt', formatDateTime(user.createdAt));
    userDetailModalEl.hidden = false;
}

function closeDetailModal() {
    userDetailModalEl.hidden = true;
    currentDetailUser = null;
}

// 編集モーダル開閉
function openEditModal(user) {
    editUserIdEl.value = user.id;
    editUserEmailEl.value = user.email;
    editUserNameEl.value = user.name;
    userEditModalEl.hidden = false;
    editUserNameEl.focus();
}


function closeEditModal() {
    userEditModalEl.hidden = true;
    userEditFormEl.reset();
}

// 氏名更新送信
async function handleEditSubmit(e) {
    e.preventDefault();
    const userId = editUserIdEl.value;
    const newName = editUserNameEl.value.trim();

    if (!newName) {
        alert('氏名を入力してください。');
        editUserNameEl.focus();
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/users/${userId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ user_name: newName })
        });

        const result = await res.json().catch(() => ({}));
        if (!res.ok || result.success === false) {
            throw new Error(result.message || '氏名の更新に失敗しました。');
        }

        allUsers = allUsers.map(u => String(u.id) === String(userId) ? { ...u, name: newName } : u);
        applySearchFilter();
        closeEditModal();
        alert('氏名を更新しました。');
    } catch (error) {
        console.error('氏名更新エラー:', error);
        alert(error.message || '氏名の更新に失敗しました。');
    }
}

// 削除確認モーダル開閉
function openDeleteModal(user) {
    currentDeleteUser = user;
    document.getElementById('deleteTargetId').textContent = formatUserId(user.id);
    document.getElementById('deleteTargetName').textContent = user.name || '-';
    document.getElementById('deleteTargetEmail').textContent = user.email || '-';
    userDeleteModalEl.hidden = false;
}

function closeDeleteModal() {
    userDeleteModalEl.hidden = true;
    currentDeleteUser = null;
}

// アカウント削除実行
async function handleConfirmDelete() {
    if (!currentDeleteUser) return;
    const targetId = currentDeleteUser.id;

    try {
        const res = await fetch(`${API_BASE_URL}/users/${targetId}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        const result = await res.json().catch(() => ({}));
        if (!res.ok || result.success === false) {
            throw new Error(result.message || 'ユーザーアカウントの削除に失敗しました。');
        }

        allUsers = allUsers.filter(u => String(u.id) !== String(targetId));
        updateSummary(allUsers);
        applySearchFilter();
        closeDeleteModal();
        alert('ユーザーアカウントを削除しました。');
    } catch (error) {
        console.error('アカウント削除エラー:', error);
        alert(error.message || 'ユーザーアカウントの削除に失敗しました。');
    }
}

// イベントリスナー設定
if (userSearchInputEl) {
    userSearchInputEl.addEventListener('input', applySearchFilter);
}

if (clearSearchBtnEl) {
    clearSearchBtnEl.addEventListener('click', () => {
        userSearchInputEl.value = '';
        applySearchFilter();
        userSearchInputEl.focus();
    });
}

closeDetailModalBtnEl?.addEventListener('click', closeDetailModal);
okDetailModalBtnEl?.addEventListener('click', closeDetailModal);
userDetailModalEl?.addEventListener('click', e => {
    if (e.target === userDetailModalEl) closeDetailModal();
});

editFromDetailBtnEl?.addEventListener('click', () => {
    if (!currentDetailUser) return;
    const target = currentDetailUser;
    closeDetailModal();
    openEditModal(target);
});

closeEditModalBtnEl?.addEventListener('click', closeEditModal);
cancelEditModalBtnEl?.addEventListener('click', closeEditModal);
userEditModalEl?.addEventListener('click', e => {
    if (e.target === userEditModalEl) closeEditModal();
});
userEditFormEl?.addEventListener('submit', handleEditSubmit);

closeDeleteModalBtnEl?.addEventListener('click', closeDeleteModal);
cancelDeleteModalBtnEl?.addEventListener('click', closeDeleteModal);
userDeleteModalEl?.addEventListener('click', e => {
    if (e.target === userDeleteModalEl) closeDeleteModal();
});
confirmDeleteUserBtnEl?.addEventListener('click', handleConfirmDelete);

document.addEventListener('DOMContentLoaded', loadUsers);
