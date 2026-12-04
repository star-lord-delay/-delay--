
document.addEventListener("DOMContentLoaded", () => {

    // ==============================
    // API設定
    // ==============================

    const API_BASE_URL = "http://127.0.0.1:3000/api";

    // ==============================
    // ユーザーデータ
    // ==============================

    const userData = {
        user_id: null,
        name: "",
        email: "",
        station: "土浦",
        commuterPass: null
    };

    // ==============================
    // 利用駅一覧
    // ==============================

    const stationData = {
        "常磐線（取手・土浦方面）": [
            "赤塚", "内原", "友部", "羽鳥", "石岡",
            "高浜", "神立", "土浦", "荒川沖",
            "ひたち野うしく", "牛久", "龍ケ崎市",
            "藤代", "取手"
        ],
        "常磐線（勝田・日立方面）": [
            "勝田", "佐和", "東海", "大甕", "常陸多賀",
            "日立", "小木津", "十王", "高萩",
            "南中郷", "磯原", "大津港"
        ],
        "水郡線（常陸大宮・大子方面）": [
            "常陸青柳", "常陸津田", "後台", "下菅谷",
            "中菅谷", "上菅谷", "常陸鴻巣", "瓜連",
            "静", "常陸大宮", "玉川村", "野上原",
            "山方宿", "中舟生", "下小川", "西金",
            "上小川", "袋田", "常陸大子", "下野宮"
        ],
        "水郡線（常陸太田方面）": [
            "南酒出", "額田", "河合", "谷河原", "常陸太田"
        ]
    };

    // ==============================
    // HTML要素の取得
    // ==============================

    const modal = document.getElementById("commonModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalBody = document.getElementById("modalBody");
    const modalFooter = document.getElementById("modalFooter");
    const modalClose = document.getElementById("modalClose");
    const modalOverlay = document.getElementById("modalOverlay");

    // ==============================
    // APIレスポンス処理
    // ==============================

    async function handleApiResponse(response) {
        let data;

        try {
            data = await response.json();
        } catch (error) {
            throw new Error(
                `サーバーから正しいJSONが返されませんでした。（HTTP ${response.status}）`
            );
        }

        if (!response.ok || data.success === false) {
            const message = data.message || "APIの処理に失敗しました。";

            throw new Error(
                `${message}（HTTP ${response.status}）`
            );
        }

        return data;
    }

    // ==============================
    // お問い合わせ送信
    // POST /api/users/me/inquiries
    // ==============================

    async function submitInquiry(inquiryData) {
        const response = await fetch(
            `${API_BASE_URL}/users/me/inquiries`,
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(inquiryData)
            }
        );

        return await handleApiResponse(response);
    }


// ==============================
// 緊急連絡先取得
// GET /api/users/me/emergency-contact
// ==============================

async function loadEmergencyContact() {
    const response = await fetch(
        `${API_BASE_URL}/users/me/emergency-contact`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    return await handleApiResponse(response);
}


// ==============================
// 緊急連絡先保存・更新
// PUT /api/users/me/emergency-contact
// ==============================

async function saveEmergencyContact(contactName, phoneNumber) {
    const response = await fetch(
        `${API_BASE_URL}/users/me/emergency-contact`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                contactName: contactName,
                phoneNumber: phoneNumber
            })
        }
    );

    return await handleApiResponse(response);
}


// ==============================
// 緊急連絡先削除
// DELETE /api/users/me/emergency-contact
// ==============================

async function deleteEmergencyContact() {
    const response = await fetch(
        `${API_BASE_URL}/users/me/emergency-contact`,
        {
            method: "DELETE",
            credentials: "include"
        }
    );

    return await handleApiResponse(response);
}


    // ==============================
    // プロフィール取得
    // ==============================

    async function loadProfile() {
        try {
            console.log("プロフィール情報を取得しています...");

            const response = await fetch(
                `${API_BASE_URL}/users/me`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const result = await handleApiResponse(response);
            const user = result.data;

            if (!user) {
                throw new Error("ユーザー情報が取得できませんでした。");
            }

            userData.user_id = user.user_id;
            userData.name = user.user_name || "";
            userData.email = user.email || "";

            document.getElementById("profileName").textContent =
                userData.name || "未設定";

            document.getElementById("profileEmail").textContent =
                userData.email || "未登録";

            console.log("プロフィール取得成功", userData);

        } catch (error) {
            console.error("プロフィール取得エラー:", error);

            alert(
                "プロフィール情報を取得できませんでした。\n\n" +
                error.message
            );
        }
    }

    // ==============================
    // 利用駅取得
    // ==============================

    async function loadStation() {
        try {
            console.log("利用駅情報を取得しています...");

            const response = await fetch(
                `${API_BASE_URL}/user/station`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const result = await handleApiResponse(response);

            const station =
                result.stationName ||
                result.station_name ||
                result.station ||
                "土浦";

            userData.station = station.replace(/駅$/, "");

            document.getElementById("stationName").textContent =
                `${userData.station}駅`;

            console.log("利用駅取得成功:", userData.station);

        } catch (error) {
            console.error("利用駅取得エラー:", error);

            alert(
                "利用駅情報を取得できませんでした。\n\n" +
                error.message
            );
        }
    }

    // ==============================
    // 利用駅保存
    // ==============================

    async function saveStation(station) {
        const response = await fetch(
            `${API_BASE_URL}/user/station`,
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    station: station
                })
            }
        );

        return await handleApiResponse(response);
    }

    // ==============================
    // プロフィール更新
    // ==============================

    async function updateProfile(name) {
        const response = await fetch(
            `${API_BASE_URL}/users/me`,
            {
                method: "PATCH",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_name: name
                })
            }
        );

        return await handleApiResponse(response);
    }

    // ==============================
    // 定期券情報取得
    // ==============================

    async function loadCommuterPass() {
        try {
            console.log("定期券情報を取得しています...");

            const response = await fetch(
                `${API_BASE_URL}/users/me/commuter-passes`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            const result = await handleApiResponse(response);

            userData.commuterPass = result.data;

            updateCommuterPassDisplay();

            console.log(
                "定期券情報取得成功:",
                userData.commuterPass
            );

        } catch (error) {
            console.error("定期券情報取得エラー:", error);

            alert(
                "定期券情報を取得できませんでした。\n\n" +
                error.message
            );
        }
    }

    // ==============================
    // 定期券情報の画面表示
    // ==============================

    function updateCommuterPassDisplay() {
        const passStatus = document.getElementById("passStatus");

        if (!userData.commuterPass) {
            passStatus.textContent = "未登録";
            return;
        }

        const date = userData.commuterPass.expiration_date;

        if (!date) {
            passStatus.textContent = "登録済み";
            return;
        }

        const [year, month, day] = date.split("-");

        passStatus.textContent =
            `${year}年${Number(month)}月${Number(day)}日まで`;
    }

    // ==============================
    // 定期券情報保存
    // ==============================

    async function saveCommuterPass(expirationDate) {
        const response = await fetch(
            `${API_BASE_URL}/users/me/commuter-passes`,
            {
                method: "PUT",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    expiration_date: expirationDate
                })
            }
        );

        return await handleApiResponse(response);
    }

    // ==============================
    // 定期券情報削除
    // ==============================

    async function deleteCommuterPass() {
        const response = await fetch(
            `${API_BASE_URL}/users/me/commuter-passes`,
            {
                method: "DELETE",
                credentials: "include"
            }
        );

        return await handleApiResponse(response);
    }

    // ==============================
    // モーダル表示
    // ==============================

    function openModal(title, body, buttons = []) {
        modalTitle.textContent = title;
        modalBody.innerHTML = body;
        modalFooter.innerHTML = "";

        buttons.forEach(button => {
            const btn = document.createElement("button");

            btn.className = `modal-button ${button.type || "secondary"}`;
            btn.textContent = button.text;

            btn.addEventListener("click", () => {
                if (button.action) {
                    button.action();
                }
            });

            modalFooter.appendChild(btn);
        });

        modal.classList.add("active");
    }

    // ==============================
    // モーダルを閉じる
    // ==============================

    function closeModal() {
        modal.classList.remove("active");
    }

    modalClose.addEventListener("click", closeModal);
    modalOverlay.addEventListener("click", closeModal);

    // ==============================
    // プロフィール編集
    // ==============================

    document.getElementById("editProfileBtn").addEventListener("click", () => {

        openModal(
            "プロフィール編集",
            `
                <div class="modal-input-group">
                    <label for="editName">氏名</label>
                    <input
                        type="text"
                        id="editName"
                        class="modal-input"
                        value="${escapeHTML(userData.name)}"
                        maxlength="100"
                    >
                </div>
            `,
            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: closeModal
                },
                {
                    text: "保存",
                    type: "primary",
                    action: async () => {
                        const nameInput = document.getElementById("editName");
                        const name = nameInput.value.trim();

                        if (!name) {
                            alert("氏名を入力してください。");
                            return;
                        }

                        const saveButton = modalFooter.querySelector(
                            ".modal-button.primary"
                        );

                        if (saveButton.disabled) return;

                        try {
                            saveButton.disabled = true;
                            saveButton.textContent = "保存中...";

                            const result = await updateProfile(name);
                            const updatedUser = result.data;

                            userData.name =
                                updatedUser?.user_name || name;

                            if (updatedUser?.user_id) {
                                userData.user_id = updatedUser.user_id;
                            }

                            document.getElementById("profileName").textContent =
                                userData.name;

                            closeModal();

                            alert("プロフィールを更新しました。");

                        } catch (error) {
                            console.error("プロフィール更新エラー:", error);

                            alert(
                                "プロフィールの更新に失敗しました。\n\n" +
                                error.message
                            );

                            saveButton.disabled = false;
                            saveButton.textContent = "保存";
                        }
                    }
                }
            ]
        );
    });

    // ==============================
    // 利用駅変更
    // ==============================

    document.getElementById("editStationBtn").addEventListener("click", () => {

        const options = Object.entries(stationData).map(
            ([lineName, stations]) => {

                const stationOptions = stations.map(station => {
                    const selected =
                        userData.station === station ? "selected" : "";

                    return `
                        <option value="${escapeHTML(station)}" ${selected}>
                            ${escapeHTML(station)}駅
                        </option>
                    `;
                }).join("");

                return `
                    <optgroup label="${escapeHTML(lineName)}">
                        ${stationOptions}
                    </optgroup>
                `;
            }
        ).join("");

        openModal(
            "利用駅の変更",
            `
                <p class="modal-message">
                    通学で利用する駅を選択してください。
                </p>
                <br>
                <select id="stationSelect" class="modal-select">
                    ${options}
                </select>
            `,
            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: closeModal
                },
                {
                    text: "変更する",
                    type: "primary",
                    action: async () => {
                        const stationSelect =
                            document.getElementById("stationSelect");

                        const station = stationSelect.value;

                        const saveButton = modalFooter.querySelector(
                            ".modal-button.primary"
                        );

                        if (saveButton.disabled) return;

                        try {
                            saveButton.disabled = true;
                            saveButton.textContent = "保存中...";

                            console.log("利用駅を保存しています:", station);

                            const result = await saveStation(station);

                            userData.station =
                                (result.station || station).replace(/駅$/, "");

                            document.getElementById("stationName").textContent =
                                `${userData.station}駅`;

                            closeModal();

                            alert("利用駅を変更しました。");

                            console.log("利用駅保存成功:", result);

                        } catch (error) {
                            console.error("利用駅保存エラー:", error);

                            alert(
                                "利用駅の変更に失敗しました。\n\n" +
                                error.message
                            );

                            saveButton.disabled = false;
                            saveButton.textContent = "変更する";
                        }
                    }
                }
            ]
        );
    });

    // ==============================
    // 定期券情報確認
    // ==============================

    document.getElementById("editPassBtn").addEventListener("click", () => {

        const pass = userData.commuterPass;

        if (!pass) {
            openPassEditModal();
            return;
        }

        const date = pass.expiration_date;
        const [year, month, day] = date.split("-");

        openModal(
            "定期券情報",
            `
                <div class="modal-input-group">
                    <label>有効期限</label>
                    <p class="modal-message">
                        ${year}年${Number(month)}月${Number(day)}日
                    </p>
                </div>
            `,
            [
                {
                    text: "閉じる",
                    type: "secondary",
                    action: closeModal
                },
                {
                    text: "削除",
                    type: "secondary",
                    action: () => {
                        openPassDeleteModal();
                    }
                },
                {
                    text: "変更",
                    type: "primary",
                    action: () => {
                        openPassEditModal();
                    }
                }
            ]
        );
    });

    // ==============================
    // 定期券登録・変更画面
    // ==============================

    function openPassEditModal() {
        const currentDate =
            userData.commuterPass?.expiration_date || "";

        openModal(
            userData.commuterPass ? "定期券情報の変更" : "定期券情報の登録",
            `
                <p class="modal-message">
                    定期券の有効期限を選択してください。
                </p>

                <div class="modal-input-group">
                    <label for="passExpirationDate">
                        有効期限
                    </label>

                    <input
                        type="date"
                        id="passExpirationDate"
                        class="modal-input"
                        value="${escapeHTML(currentDate)}"
                    >
                </div>
            `,
            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: () => {
                        closeModal();
                    }
                },
                {
                    text: "保存",
                    type: "primary",
                    action: async () => {
                        const dateInput =
                            document.getElementById("passExpirationDate");

                        const expirationDate = dateInput.value;

                        if (!expirationDate) {
                            alert("有効期限を選択してください。");
                            return;
                        }

                        const saveButton = modalFooter.querySelector(
                            ".modal-button.primary"
                        );

                        if (saveButton.disabled) return;

                        try {
                            saveButton.disabled = true;
                            saveButton.textContent = "保存中...";

                            const result = await saveCommuterPass(
                                expirationDate
                            );

                            userData.commuterPass = result.data;

                            updateCommuterPassDisplay();

                            closeModal();

                            alert("定期券情報を保存しました。");

                            console.log(
                                "定期券情報保存成功:",
                                result.data
                            );

                        } catch (error) {
                            console.error("定期券保存エラー:", error);

                            alert(
                                "定期券情報の保存に失敗しました。\n\n" +
                                error.message
                            );

                            saveButton.disabled = false;
                            saveButton.textContent = "保存";
                        }
                    }
                }
            ]
        );
    }

    // ==============================
    // 定期券削除確認
    // ==============================

    function openPassDeleteModal() {
        openModal(
            "定期券情報の削除",
            `
                <p class="modal-message">
                    登録されている定期券情報を削除しますか？
                </p>
            `,
            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: () => {
                        closeModal();
                    }
                },
                {
                    text: "削除する",
                    type: "primary",
                    action: async () => {
                        const deleteButton = modalFooter.querySelector(
                            ".modal-button.primary"
                        );

                        if (deleteButton.disabled) return;

                        try {
                            deleteButton.disabled = true;
                            deleteButton.textContent = "削除中...";

                            await deleteCommuterPass();

                            userData.commuterPass = null;

                            updateCommuterPassDisplay();

                            closeModal();

                            alert("定期券情報を削除しました。");

                        } catch (error) {
                            console.error("定期券削除エラー:", error);

                            alert(
                                "定期券情報の削除に失敗しました。\n\n" +
                                error.message
                            );

                            deleteButton.disabled = false;
                            deleteButton.textContent = "削除する";
                        }
                    }
                }
            ]
        );
    }

    // ==============================
    // メールアドレス変更
    // ==============================


    document.getElementById("emailBtn").addEventListener("click", () => {


        openModal(
            "メールアドレス変更",


            `
                <div class="modal-input-group">
                    <label>現在のメールアドレス</label>
                    <input
                        type="email"
                        class="modal-input"
                        value="${escapeHTML(userData.email)}"
                        disabled
                    >
                </div>


                <div class="modal-input-group">
                    <label for="newEmail">新しいメールアドレス</label>
                    <input
                        type="email"
                        id="newEmail"
                        class="modal-input"
                        placeholder="新しいメールアドレスを入力"
                    >
                </div>


                <div class="modal-input-group">
                    <label for="emailCurrentPassword">現在のパスワード</label>
                    <input
                        type="password"
                        id="emailCurrentPassword"
                        class="modal-input"
                        placeholder="本人確認のため入力してください"
                    >
                </div>
            `,


            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: closeModal
                },
                {
                    text: "変更する",
                    type: "primary",


                    action: async () => {


                        const email = document.getElementById("newEmail").value.trim();
                        const currentPassword = document.getElementById("emailCurrentPassword").value;


                        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                            alert("正しいメールアドレスを入力してください。");
                            return;
                        }


                        if (!currentPassword) {
                            alert("現在のパスワードを入力してください。");
                            return;
                        }


                        const saveButton = modalFooter.querySelector(".modal-button.primary");


                        if (saveButton.disabled) return;


                        try {
                            saveButton.disabled = true;
                            saveButton.textContent = "変更中...";


                            const response = await fetch(
                                `${API_BASE_URL}/auth/change-email`,
                                {
                                    method: "PATCH",
                                    credentials: "include",
                                    headers: {
                                        "Content-Type": "application/json"
                                    },
                                    body: JSON.stringify({
                                        newEmail: email,
                                        currentPassword: currentPassword
                                    })
                                }
                            );


                            const result = await handleApiResponse(response);


                            // 更新されたメールアドレスを画面に反映
                            userData.email = result.email || email;


                            document.getElementById("profileEmail").textContent =
                                userData.email;


                            closeModal();


                            alert("メールアドレスを変更しました。\n次回から新しいメールアドレスでログインしてください。");


                            console.log("メールアドレス変更成功:", result);


                        } catch (error) {


                            console.error("メールアドレス変更エラー:", error);


                            alert(
                                "メールアドレスの変更に失敗しました。\n\n" +
                                error.message
                            );


                            saveButton.disabled = false;
                            saveButton.textContent = "変更する";
                        }
                    }
                }
            ]
        );


    });




    // ==============================
    // パスワード変更
    // ==============================


    document.getElementById("passwordBtn").addEventListener("click", () => {


        openModal(
            "パスワード変更",


            `
                <div class="modal-input-group">
                    <label for="currentPassword">現在のパスワード</label>
                    <input
                        type="password"
                        id="currentPassword"
                        class="modal-input"
                        placeholder="現在のパスワード"
                    >
                </div>


                <div class="modal-input-group">
                    <label for="newPassword">新しいパスワード</label>
                    <input
                        type="password"
                        id="newPassword"
                        class="modal-input"
                        placeholder="8文字以上で入力"
                    >
                </div>


                <div class="modal-input-group">
                    <label for="confirmPassword">新しいパスワード（確認）</label>
                    <input
                        type="password"
                        id="confirmPassword"
                        class="modal-input"
                        placeholder="もう一度入力"
                    >
                </div>
            `,


            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: closeModal
                },
                {
                    text: "変更する",
                    type: "primary",


                    action: async () => {


                        const currentPassword =
                            document.getElementById("currentPassword").value;


                        const newPassword =
                            document.getElementById("newPassword").value;


                        const confirmPassword =
                            document.getElementById("confirmPassword").value;


                        if (!currentPassword || !newPassword || !confirmPassword) {
                            alert("すべての項目を入力してください。");
                            return;
                        }


                        if (newPassword.length < 8) {
                            alert("新しいパスワードは8文字以上にしてください。");
                            return;
                        }


                        if (newPassword !== confirmPassword) {
                            alert("新しいパスワードが一致しません。");
                            return;
                        }


                        const saveButton = modalFooter.querySelector(".modal-button.primary");


                        if (saveButton.disabled) return;


                        try {
                            saveButton.disabled = true;
                            saveButton.textContent = "変更中...";


                            const response = await fetch(
                                `${API_BASE_URL}/auth/change-password`,
                                {
                                    method: "PATCH",
                                    credentials: "include",
                                    headers: {
                                        "Content-Type": "application/json"
                                    },
                                    body: JSON.stringify({
                                        currentPassword: currentPassword,
                                        newPassword: newPassword,
                                        confirmPassword: confirmPassword
                                    })
                                }
                            );


                            const result = await handleApiResponse(response);


                            closeModal();


                            alert(
                                "パスワードを変更しました。\n次回から新しいパスワードでログインしてください。"
                            );


                            console.log("パスワード変更成功:", result);


                        } catch (error) {


                            console.error("パスワード変更エラー:", error);


                            alert(
                                "パスワードの変更に失敗しました。\n\n" +
                                error.message
                            );


                            saveButton.disabled = false;
                            saveButton.textContent = "変更する";
                        }
                    }
                }
            ]
        );


    });



    
    // ==============================
    // アプリ設定
    // ==============================

    document.getElementById("appSettingsBtn").addEventListener("click", () => {

        // 共通ファイルから現在の設定を取得
        const appSettings = window.AppSettings.get();

        openModal(
            "アプリ設定",
            `
                <div class="app-setting-group">
                    <label for="appFontSize">文字サイズ</label>

                    <select id="appFontSize" class="modal-select">
                        <option value="normal"
                            ${appSettings.fontSize === "normal" ? "selected" : ""}>
                            標準
                        </option>

                        <option value="large"
                            ${appSettings.fontSize === "large" ? "selected" : ""}>
                            大
                        </option>

                        <option value="extra-large"
                            ${appSettings.fontSize === "extra-large" ? "selected" : ""}>
                            特大
                        </option>
                    </select>

                    <p class="app-setting-description">
                        画面内の文字の大きさを変更できます。
                    </p>
                </div>

                <div class="app-setting-group">
                    <label for="appTheme">画面テーマ</label>

                    <select id="appTheme" class="modal-select">
                        <option value="light"
                            ${appSettings.theme === "light" ? "selected" : ""}>
                            ライトモード
                        </option>

                        <option value="dark"
                            ${appSettings.theme === "dark" ? "selected" : ""}>
                            ダークモード
                        </option>
                    </select>

                    <p class="app-setting-description">
                        画面の背景色や文字色を変更できます。
                    </p>
                </div>

                <p class="app-setting-note">
                    設定は自動的に保存されます。
                </p>
            `,
            [
                {
                    text: "初期設定に戻す",
                    type: "secondary",
                    action: () => {

                        const confirmed = confirm(
                            "文字サイズと画面テーマを初期設定に戻しますか？"
                        );

                        if (!confirmed) return;

                        if (window.AppSettings.reset()) {

                            document.getElementById("appFontSize").value =
                                "normal";

                            document.getElementById("appTheme").value =
                                "light";

                            alert("アプリ設定を初期状態に戻しました。");
                        }
                    }
                },
                {
                    text: "閉じる",
                    type: "primary",
                    action: closeModal
                }
            ]
        );

        // 文字サイズ変更
        document.getElementById("appFontSize").addEventListener(
            "change",
            (event) => {
                window.AppSettings.set({
                    fontSize: event.target.value
                });
            }
        );

        // テーマ変更
        document.getElementById("appTheme").addEventListener(
            "change",
            (event) => {
                window.AppSettings.set({
                    theme: event.target.value
                });
            }
        );
    });

    // 初期設定
    const DEFAULT_APP_SETTINGS = {
        fontSize: "normal",
        theme: "light"
    };

    // 設定を保存するキー
    const APP_SETTINGS_KEY = "delay0_app_settings";

    // 現在のアプリ設定
    let appSettings = { ...DEFAULT_APP_SETTINGS };

    // ==============================
    // 設定の読み込み
    // ==============================

    function loadAppSettings() {
        try {
            const savedSettings = localStorage.getItem(APP_SETTINGS_KEY);

            if (savedSettings) {
                const parsedSettings = JSON.parse(savedSettings);

                // 不正な値が保存されていた場合は初期値にする
                appSettings = {
                    fontSize: ["normal", "large", "extra-large"].includes(
                        parsedSettings.fontSize
                    )
                        ? parsedSettings.fontSize
                        : DEFAULT_APP_SETTINGS.fontSize,

                    theme: ["light", "dark"].includes(parsedSettings.theme)
                        ? parsedSettings.theme
                        : DEFAULT_APP_SETTINGS.theme
                };
            }
        } catch (error) {
            console.error("アプリ設定の読み込みエラー:", error);
            appSettings = { ...DEFAULT_APP_SETTINGS };
        }

        applyAppSettings();
    }

    // ==============================
    // 設定の保存
    // ==============================

    function saveAppSettings() {
        try {
            localStorage.setItem(
                APP_SETTINGS_KEY,
                JSON.stringify(appSettings)
            );
            return true;
        } catch (error) {
            console.error("アプリ設定の保存エラー:", error);
            alert("設定を保存できませんでした。");
            return false;
        }
    }

    // ==============================
    // 設定の画面反映
    // ==============================

    function applyAppSettings() {
        document.body.dataset.fontSize = appSettings.fontSize;
        document.body.dataset.theme = appSettings.theme;
    }

    // ==============================
    // アプリ設定画面
    // ==============================

    document.getElementById("appSettingsBtn").addEventListener("click", () => {

        openModal(
            "アプリ設定",
            `
                <div class="app-setting-group">
                    <label for="appFontSize">文字サイズ</label>

                    <select id="appFontSize" class="modal-select">
                        <option value="normal"
                            ${appSettings.fontSize === "normal" ? "selected" : ""}>
                            標準
                        </option>

                        <option value="large"
                            ${appSettings.fontSize === "large" ? "selected" : ""}>
                            大
                        </option>

                        <option value="extra-large"
                            ${appSettings.fontSize === "extra-large" ? "selected" : ""}>
                            特大
                        </option>
                    </select>

                    <p class="app-setting-description">
                        画面内の文字の大きさを変更できます。
                    </p>
                </div>

                <div class="app-setting-group">
                    <label for="appTheme">画面テーマ</label>

                    <select id="appTheme" class="modal-select">
                        <option value="light"
                            ${appSettings.theme === "light" ? "selected" : ""}>
                            ライトモード
                        </option>

                        <option value="dark"
                            ${appSettings.theme === "dark" ? "selected" : ""}>
                            ダークモード
                        </option>
                    </select>

                    <p class="app-setting-description">
                        画面の背景色や文字色を変更できます。
                    </p>
                </div>

                <p class="app-setting-note">
                    設定は自動的に保存されます。
                </p>
            `,
            [
                {
                    text: "初期設定に戻す",
                    type: "secondary",
                    action: () => {

                        const confirmed = confirm(
                            "文字サイズと画面テーマを初期設定に戻しますか？"
                        );

                        if (!confirmed) return;

                        appSettings = { ...DEFAULT_APP_SETTINGS };

                        if (saveAppSettings()) {
                            applyAppSettings();

                            // 選択欄も初期値に戻す
                            document.getElementById("appFontSize").value =
                                appSettings.fontSize;

                            document.getElementById("appTheme").value =
                                appSettings.theme;

                            alert("アプリ設定を初期状態に戻しました。");
                        }
                    }
                },
                {
                    text: "閉じる",
                    type: "primary",
                    action: closeModal
                }
            ]
        );

        // 文字サイズ変更
        document.getElementById("appFontSize").addEventListener(
            "change",
            (event) => {

                appSettings.fontSize = event.target.value;

                if (saveAppSettings()) {
                    applyAppSettings();
                }
            }
        );

        // テーマ変更
        document.getElementById("appTheme").addEventListener(
            "change",
            (event) => {

                appSettings.theme = event.target.value;

                if (saveAppSettings()) {
                    applyAppSettings();
                }
            }
        );
    });


    // ==============================
    // ヘルプ・お問い合わせ
    // ==============================

    document.getElementById("helpBtn").addEventListener("click", () => {

        openModal(
            "ヘルプ・お問い合わせ",
            `
                <div class="modal-input-group">
                    <label for="inquiryType">お問い合わせの種類</label>
                    <select id="inquiryType" class="modal-select">
                        <option value="不具合・エラー">不具合・エラー</option>
                        <option value="機能について">機能について</option>
                        <option value="その他">その他</option>
                    </select>
                </div>

                <div class="modal-input-group">
                    <label for="inquirySubject">件名</label>
                    <input
                        type="text"
                        id="inquirySubject"
                        class="modal-input"
                        placeholder="件名を入力してください"
                        maxlength="100"
                    >
                </div>

                <div class="modal-input-group">
                    <label for="inquiryMessage">お問い合わせ内容</label>
                    <textarea
                        id="inquiryMessage"
                        class="modal-input"
                        placeholder="お問い合わせ内容を入力してください"
                        maxlength="2000"
                        rows="6"
                    ></textarea>
                </div>

                <p class="modal-message">
                    内容を確認して送信してください。
                </p>
            `,
            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: closeModal
                },
                {
                    text: "送信する",
                    type: "primary",
                    action: async () => {

                        const inquiryType =
                            document.getElementById("inquiryType").value;

                        const subject =
                            document.getElementById("inquirySubject").value.trim();

                        const message =
                            document.getElementById("inquiryMessage").value.trim();

                        if (!subject || !message) {
                            alert("件名とお問い合わせ内容を入力してください。");
                            return;
                        }

                        const sendButton = modalFooter.querySelector(
                            ".modal-button.primary"
                        );

                        if (sendButton.disabled) return;

                        try {
                            sendButton.disabled = true;
                            sendButton.textContent = "送信中...";

                            const result = await submitInquiry({
                                inquiry_type: inquiryType,
                                subject: subject,
                                message: message
                            });

                            console.log("お問い合わせ送信成功:", result);

                            closeModal();

                            alert("お問い合わせを送信しました。");

                        } catch (error) {
                            console.error("お問い合わせ送信エラー:", error);

                            alert(
                                "お問い合わせの送信に失敗しました。\n\n" +
                                error.message
                            );

                            sendButton.disabled = false;
                            sendButton.textContent = "送信する";
                        }
                    }
                }
            ]
        );
    });


    // ==============================
    // 緊急連絡先
    // ==============================

    document.getElementById("emergencyBtn").addEventListener("click", async () => {

        try {
            // 登録済みの緊急連絡先を取得
            const result = await loadEmergencyContact();
        const contact = result.data;

        const contactName = contact?.contact_name || "";
        const phoneNumber = contact?.phone_number || "";

        // 登録済みかどうかで画面タイトルを変更
        const modalTitleText = contact
            ? "緊急連絡先の編集"
            : "緊急連絡先の登録";

        openModal(
            modalTitleText,
            `
                <p class="modal-message">
                    緊急時に連絡する相手を登録してください。
                </p>

                <div class="modal-input-group">
                    <label for="emergencyName">連絡先の名前</label>
                    <input
                        type="text"
                        id="emergencyName"
                        class="modal-input"
                        placeholder="例：保護者"
                        maxlength="100"
                            value="${escapeHTML(contactName)}"
                    >
                </div>

                <div class="modal-input-group">
                    <label for="emergencyPhone">電話番号</label>
                        <input
                            type="tel"
                            id="emergencyPhone"
                            class="modal-input"
                            placeholder="例：090-0000-0000"
                            maxlength="20"
                            value="${escapeHTML(phoneNumber)}"
                        >
                    </div>

                    <p class="modal-message">
                        登録できる緊急連絡先は1人です。
                    </p>
                `,
                [
                    {
                        text: "閉じる",
                        type: "secondary",
                        action: closeModal
                    },

                    ...(contact ? [{
                        text: "削除",
                        type: "secondary",
                        action: async () => {

                            if (!confirm("緊急連絡先を削除しますか？")) {
                                return;
                            }

                            const deleteButton = modalFooter.querySelector(
                                ".modal-button.secondary"
                            );

                            try {
                                deleteButton.disabled = true;
                                deleteButton.textContent = "削除中...";

                                await deleteEmergencyContact();

                                closeModal();

                                alert("緊急連絡先を削除しました。");

                            } catch (error) {
                                console.error("緊急連絡先削除エラー:", error);

                                alert(
                                    "緊急連絡先の削除に失敗しました。\n\n" +
                                    error.message
                                );

                                deleteButton.disabled = false;
                                deleteButton.textContent = "削除";
                            }
                        }
                    }] : []),

                    {
                        text: "保存",
                        type: "primary",
                        action: async () => {

                            const name = document
                                .getElementById("emergencyName")
                                .value.trim();

                            const phone = document
                                .getElementById("emergencyPhone")
                                .value.trim();

                            if (!name || !phone) {
                                alert("名前と電話番号を入力してください。");
                                return;
                            }

                            if (!/^[0-9+\-()\s]{9,20}$/.test(phone)) {
                                alert("電話番号を正しく入力してください。");
                                return;
                            }

                            const saveButton = modalFooter.querySelector(
                                ".modal-button.primary"
                            );

                            if (saveButton.disabled) return;

                            try {
                                saveButton.disabled = true;
                                saveButton.textContent = "保存中...";

                                await saveEmergencyContact(name, phone);

                                closeModal();

                                alert(
                                    contact
                                        ? "緊急連絡先を更新しました。"
                                        : "緊急連絡先を登録しました。"
                                );

                            } catch (error) {
                                console.error("緊急連絡先保存エラー:", error);

                                alert(
                                    "緊急連絡先の保存に失敗しました。\n\n" +
                                    error.message
                                );

                                saveButton.disabled = false;
                                saveButton.textContent = "保存";
                            }
                        }
                    }
                ]
            );

        } catch (error) {
            console.error("緊急連絡先取得エラー:", error);

            alert(
                "緊急連絡先を取得できませんでした。\n\n" +
                error.message
            );
        }
    });


    // ==============================
    // ログアウト
    // ==============================

    document.getElementById("logoutBtn").addEventListener("click", () => {

        openModal(
            "ログアウト",
            `
                <p class="modal-message">
                    ログアウトしますか？
                </p>
            `,
            [
                {
                    text: "キャンセル",
                    type: "secondary",
                    action: closeModal
                },
                {
                    text: "ログアウト",
                    type: "primary",
                    action: async () => {
                        const logoutButton = modalFooter.querySelector(
                            ".modal-button.primary"
                        );

                        if (logoutButton.disabled) return;

                        try {
                            logoutButton.disabled = true;
                            logoutButton.textContent = "ログアウト中...";

                            console.log("ログアウト処理を開始します...");

                            const response = await fetch(
                                `${API_BASE_URL}/auth/logout`,
                                {
                                    method: "POST",
                                    credentials: "include"
                                }
                            );

                            const result = await handleApiResponse(response);

                            console.log("ログアウト成功:", result);

                            closeModal();

                            window.location.href = "top.html";

                        } catch (error) {
                            console.error("ログアウトエラー:", error);

                            alert(
                                "ログアウトに失敗しました。\n\n" +
                                error.message
                            );

                            logoutButton.disabled = false;
                            logoutButton.textContent = "ログアウト";
                        }
                    }
                }
            ]
        );
    });


// ==============================
// 通知設定
// ==============================

// 通知設定のチェックボックスを取得
const delayNotification =
    document.getElementById("delayNotification");

const suspensionNotification =
    document.getElementById("suspensionNotification");

const busNotification =
    document.getElementById("busNotification");

// チェックボックスをまとめる
const notificationSwitches = [
    delayNotification,
    suspensionNotification,
    busNotification
];

// ==============================
// 通知設定取得
// GET /api/users/me/notification-settings
// ==============================

async function loadNotificationSettings() {
    try {
        console.log("通知設定を取得しています...");

        // 読み込み中は操作できないようにする
        notificationSwitches.forEach(checkbox => {
            checkbox.disabled = true;
        });

        const response = await fetch(
            `${API_BASE_URL}/users/me/notification-settings`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        const result = await handleApiResponse(response);

        const settings = result.data;

        if (!settings) {
            throw new Error("通知設定が取得できませんでした。");
        }

        // DBの設定を画面に反映
        delayNotification.checked =
            Number(settings.delay_notification) === 1;

        suspensionNotification.checked =
            Number(settings.service_alert_notification) === 1;

        busNotification.checked =
            Number(settings.bus_time_notification) === 1;

        console.log("通知設定取得成功:", settings);

    } catch (error) {
        console.error("通知設定取得エラー:", error);

        alert(
            "通知設定を取得できませんでした。\n\n" +
            error.message
        );

    } finally {
        // 取得処理終了後に操作可能にする
        notificationSwitches.forEach(checkbox => {
            checkbox.disabled = false;
        });
    }
}

// ==============================
// 通知設定保存
// PUT /api/users/me/notification-settings
// ==============================

async function saveNotificationSettings() {

    // 変更後の設定を取得
    const settings = {
        delay_notification: delayNotification.checked ? 1 : 0,
        service_alert_notification: suspensionNotification.checked ? 1 : 0,
        bus_time_notification: busNotification.checked ? 1 : 0
    };

    const response = await fetch(
        `${API_BASE_URL}/users/me/notification-settings`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(settings)
        }
    );

    return await handleApiResponse(response);
}

    // ==============================
    // 通知設定の変更イベント
    // ==============================

    notificationSwitches.forEach(checkbox => {

        checkbox.addEventListener("change", async () => {

            // 変更前の状態を保存
            const previousSettings = notificationSwitches.map(
                item => item.checked
            );

            // 保存中は操作できないようにする
            notificationSwitches.forEach(item => {
                item.disabled = true;
            });

            try {
                console.log("通知設定を保存しています...");

                const result = await saveNotificationSettings();

                console.log("通知設定保存成功:", result.data);

            } catch (error) {
                console.error("通知設定保存エラー:", error);

                // 保存に失敗した場合は変更前に戻す
                notificationSwitches.forEach((item, index) => {
                    item.checked = previousSettings[index];
                });

                alert(
                    "通知設定の保存に失敗しました。\n\n" +
                    error.message
                );

            } finally {
                // 保存処理終了後に操作可能にする
                notificationSwitches.forEach(item => {
                    item.disabled = false;
                });
            }
        });
    });

    // ==============================
// お問い合わせ送信
// POST /api/users/me/inquiries
// ==============================

async function submitInquiry(inquiryData) {
    const response = await fetch(
        `${API_BASE_URL}/users/me/inquiries`,
        {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(inquiryData)
        }
    );

    return await handleApiResponse(response);
}

    // ==============================
    // HTMLエスケープ
    // ==============================

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[char];
        });
    }

    // ==============================
    // 初期処理
    // ==============================

    // アプリ設定を読み込む
    loadAppSettings();

    // プロフィール・通学情報を読み込む
    loadProfile();
    loadStation();
    loadCommuterPass();
    loadNotificationSettings();

});
