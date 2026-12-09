
document.addEventListener("DOMContentLoaded", () => {

    // ==============================
    // HTMLの要素を取得
    // ==============================
    const adminForm = document.getElementById("adminForm");
    const addAdminBtn = document.getElementById("addAdminBtn");
    const cancelAdminBtn = document.getElementById("cancelAdminBtn");
    const saveAdminBtn = document.getElementById("saveAdminBtn");

    const adminNewEmail = document.getElementById("adminNewEmail");
    const adminNewRole = document.getElementById("adminNewRole");

    const saveContactBtn = document.getElementById("saveContactBtn");
    const settingsMessage = document.getElementById("settingsMessage");

    const adminListBody = document.getElementById("adminListBody");
    const totalAdmins = document.getElementById("totalAdmins");

    // ロール設定の要素
    const roleGrid = document.getElementById("roleGrid");

    const permissionItems = [
        { name: "users", label: "ユーザー管理" },
        { name: "notifications", label: "お知らせ管理" },
        { name: "bus", label: "バス管理" },
        { name: "settings", label: "管理者設定" }
    ];

    let currentRoleId = null;

    // ==============================
    // 管理者一覧を取得
    // ==============================
    async function loadAdmins() {
        try {
            const res = await fetch(`${API_BASE_URL}/admin-settings/admins`, {
                method: "GET",
                credentials: "include"
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || "管理者一覧の取得に失敗しました");
            }

            adminListBody.innerHTML = "";
            totalAdmins.textContent = data.admins.length;

            if (data.admins.length === 0) {
                adminListBody.innerHTML = `
                    <tr>
                        <td colspan="3" class="empty-message">
                            管理者アカウントはありません。
                        </td>
                    </tr>
                `;
                return;
            }

            data.admins.forEach(admin => {
                const tr = document.createElement("tr");

                const emailTd = document.createElement("td");
                emailTd.textContent = admin.email;

                const roleTd = document.createElement("td");
                roleTd.textContent = admin.role_name || "未設定";

                const actionTd = document.createElement("td");
                actionTd.textContent = "—";

                tr.append(emailTd, roleTd, actionTd);
                adminListBody.appendChild(tr);
            });

        } catch (error) {
            console.error("管理者一覧取得エラー:", error);

            adminListBody.innerHTML = `
                <tr>
                    <td colspan="3" class="empty-message">
                        管理者一覧を取得できませんでした。
                    </td>
                </tr>
            `;
        }
    }

    // ==============================
    // ロール一覧と権限を取得
    // ==============================
    async function loadRoles() {
        try {
            const res = await fetch(`${API_BASE_URL}/admin-settings/roles`, {
                method: "GET",
                credentials: "include"
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || "ロール一覧の取得に失敗しました");
            }

            // administrator = 1 のロールだけ表示
            const adminRoles = data.roles.filter(
                role => Number(role.administrator) === 1
            );

            roleGrid.innerHTML = "";

            for (const role of adminRoles) {

                // ロールごとの権限を取得
                const permissionRes = await fetch(
                    `${API_BASE_URL}/admin-settings/roles/${role.role_id}/permissions`,
                    {
                        method: "GET",
                        credentials: "include"
                    }
                );

                const permissionData = await permissionRes.json();

                if (!permissionRes.ok || !permissionData.success) {
                    throw new Error("ロールの権限取得に失敗しました");
                }

                const permissions = permissionData.permissions;

                // ロールカードを作成
                const card = document.createElement("div");
                card.className = "role-card";

                const title = document.createElement("h3");
                title.textContent = role.role_name;

                const description = document.createElement("p");
                description.className = "role-description";
                description.textContent = "利用できる管理機能を設定します。";

                const permissionList = document.createElement("div");
                permissionList.className = "permission-list";

                permissionItems.forEach(item => {
                    const permission = permissions.find(
                        p => p.permission_name === item.name
                    );

                    const allowed =
                        permission && Number(permission.is_allowed) === 1;

                    const span = document.createElement("span");
                    span.textContent =
                        `${allowed ? "✓" : "－"} ${item.label}`;

                    permissionList.appendChild(span);
                });

                const editButton = document.createElement("button");
                editButton.className = "btn-secondary edit-role-btn";
                editButton.textContent = "権限を変更";
                editButton.dataset.roleId = role.role_id;
                editButton.dataset.roleName = role.role_name;

                card.append(
                    title,
                    description,
                    permissionList,
                    editButton
                );

                roleGrid.appendChild(card);
            }

        } catch (error) {
            console.error("ロール取得エラー:", error);
            roleGrid.textContent =
                "ロール情報を取得できませんでした。";
        }
    }

    // ==============================
    // 権限編集欄を作成
    // ==============================
    const roleEditorPanel = document.createElement("div");
    roleEditorPanel.className = "sub-panel";
    roleEditorPanel.hidden = true;

    roleGrid.insertAdjacentElement("afterend", roleEditorPanel);

    // 権限編集欄を開く
    async function openRoleEditor(roleId, roleName) {
        try {
            const res = await fetch(
                `${API_BASE_URL}/admin-settings/roles/${roleId}/permissions`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const data = await res.json();

            if (!res.ok || !data.success) {
                throw new Error(data.message || "権限の取得に失敗しました");
            }

            currentRoleId = roleId;

            roleEditorPanel.innerHTML = "";

            const title = document.createElement("h3");
            title.className = "sub-title";
            title.textContent = `${roleName}の権限編集`;

            const description = document.createElement("p");
            description.textContent = "利用を許可する機能にチェックを入れてください。";

            const checkboxArea = document.createElement("div");
            checkboxArea.className = "permission-checkboxes";

            permissionItems.forEach(item => {
                const permission = data.permissions.find(
                    p => p.permission_name === item.name
                );

                const label = document.createElement("label");
                const checkbox = document.createElement("input");

                checkbox.type = "checkbox";
                checkbox.value = item.name;
                checkbox.checked =
                    permission && Number(permission.is_allowed) === 1;

                label.append(checkbox, ` ${item.label}`);
                checkboxArea.appendChild(label);
            });

            const message = document.createElement("p");
            message.id = "roleEditorMessage";

            const saveButton = document.createElement("button");
            saveButton.className = "btn-primary";
            saveButton.textContent = "権限を保存する";

            const cancelButton = document.createElement("button");
            cancelButton.className = "btn-secondary";
            cancelButton.textContent = "キャンセル";

            roleEditorPanel.append(
                title,
                description,
                checkboxArea,
                saveButton,
                cancelButton,
                message
            );

            roleEditorPanel.hidden = false;
            roleEditorPanel.scrollIntoView({ behavior: "smooth" });

            // 権限を保存
            saveButton.addEventListener("click", async () => {
                const permissions = {};

                permissionItems.forEach(item => {
                    const checkbox = checkboxArea.querySelector(
                        `input[value="${item.name}"]`
                    );

                    permissions[item.name] = checkbox.checked;
                });

                try {
                    saveButton.disabled = true;
                    message.textContent = "保存しています...";

                    const saveRes = await fetch(
                        `${API_BASE_URL}/admin-settings/roles/${currentRoleId}/permissions`,
                        {
                            method: "PUT",
                            credentials: "include",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                permissions: permissions
                            })
                        }
                    );

                    const saveData = await saveRes.json();

                    if (!saveRes.ok || !saveData.success) {
                        throw new Error(
                            saveData.message || "権限の保存に失敗しました"
                        );
                    }

                    message.textContent = "権限を保存しました！";

                    // MySQLから最新の権限を再取得
                    await loadRoles();

                    roleEditorPanel.hidden = true;

                } catch (error) {
                    console.error("権限保存エラー:", error);
                    message.textContent = error.message;

                } finally {
                    saveButton.disabled = false;
                }
            });

            // 編集をキャンセル
            cancelButton.addEventListener("click", () => {
                roleEditorPanel.hidden = true;
                currentRoleId = null;
            });

        } catch (error) {
            console.error("権限編集エラー:", error);
            alert(error.message);
        }
    }

    // ロールカードのボタンをクリックしたとき
    roleGrid.addEventListener("click", event => {
        const button = event.target.closest(".edit-role-btn");

        if (!button) return;

        openRoleEditor(
            Number(button.dataset.roleId),
            button.dataset.roleName
        );
    });

    // ==============================
    // 管理者追加フォーム
    // ==============================
    addAdminBtn.addEventListener("click", () => {
        adminForm.hidden = false;
        adminForm.scrollIntoView({ behavior: "smooth" });
    });

    cancelAdminBtn.addEventListener("click", () => {
        adminForm.hidden = true;
        adminNewEmail.value = "";
        adminNewRole.value = "";
    });

    saveAdminBtn.addEventListener("click", () => {
        const email = adminNewEmail.value.trim();
        const role = adminNewRole.value;

        if (!email || !role) {
            alert("メールアドレスとロールを入力してください。");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            alert("正しいメールアドレスを入力してください。");
            return;
        }

        alert("入力内容を確認しました。管理者登録APIはこれから実装します。");
    });

    // ==============================
    // お問い合わせ先設定
    // ==============================
    saveContactBtn.addEventListener("click", () => {
        const contactEmail =
            document.getElementById("contactEmail").value.trim();

        const contactPhone =
            document.getElementById("contactPhone").value.trim();

        const contactHours =
            document.getElementById("contactHours").value.trim();

        if (!contactEmail || !contactPhone || !contactHours) {
            settingsMessage.textContent =
                "お問い合わせメールアドレス・電話番号・受付時間を入力してください。";
            return;
        }

        settingsMessage.textContent =
            "入力内容を確認しました。MySQLへの保存機能はこれから実装します。";
    });

    // ==============================
    // 新規ロール作成
    // ==============================
    document.getElementById("createRoleBtn").addEventListener("click", () => {
        const roleName =
            document.getElementById("newRoleName").value.trim();

        if (!roleName) {
            alert("ロール名を入力してください。");
            return;
        }

        alert("ロール作成APIはこれから実装します。");
    });

    // ==============================
    // 画面を開いたときの処理
    // ==============================
    loadAdmins();
    loadRoles();

});
