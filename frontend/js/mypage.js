
document.addEventListener("DOMContentLoaded", () => {

    // ==============================
    // API設定
    // ==============================

    // ホーム画面・ログイン処理と同じホスト名に統一
    const API_BASE_URL = "http://127.0.0.1:3000/api";

    // ==============================
    // ユーザーデータ
    // ==============================

    const userData = {
        user_id: null,
        name: "",
        email: "",
        station: "土浦",
        commuterPass: "未登録"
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

            // APIから返された駅名を取得
            const station =
                result.stationName ||
                result.station_name ||
                result.station ||
                "土浦";

            // データを更新
            userData.station = station.replace(/駅$/, "");

            // 画面に反映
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

        const result = await handleApiResponse(response);

        return result;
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

        // 路線ごとに選択肢を作成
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

                            // MySQLに利用駅を保存
                            const result = await saveStation(station);

                            // 保存成功後に画面を更新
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
    // 定期券情報
    // ==============================

    document.getElementById("editPassBtn").addEventListener("click", () => {

        openModal(
            "定期券情報",
            `
                <p class="modal-message">
                    現在、定期券情報は登録されていません。<br>
                    定期券情報の登録機能は今後実装予定です。
                </p>
            `,
            [
                {
                    text: "閉じる",
                    type: "primary",
                    action: closeModal
                }
            ]
        );
    });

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
                    action: () => {

                        const email =
                            document.getElementById("newEmail").value.trim();

                        if (
                            !email ||
                            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                        ) {
                            alert("正しいメールアドレスを入力してください。");
                            return;
                        }

                        userData.email = email;

                        document.getElementById("profileEmail").textContent =
                            email;

                        closeModal();

                        alert(
                            "画面上のメールアドレスを変更しました。\n" +
                            "DBへの保存機能は今後実装予定です。"
                        );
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
                        placeholder="新しいパスワード"
                    >
                </div>

                <p class="modal-message">
                    パスワード変更機能は今後実装予定です。
                </p>
            `,
            [
                {
                    text: "閉じる",
                    type: "primary",
                    action: closeModal
                }
            ]
        );
    });

    // ==============================
    // アプリ設定
    // ==============================

    document.getElementById("appSettingsBtn").addEventListener("click", () => {

        openModal(
            "アプリ設定",
            `
                <p class="modal-message">
                    アプリの各種設定を管理する画面です。<br><br>
                    現在は表示のみの仮画面です。
                </p>
            `,
            [
                {
                    text: "閉じる",
                    type: "primary",
                    action: closeModal
                }
            ]
        );
    });

    // ==============================
    // ヘルプ・お問い合わせ
    // ==============================

    document.getElementById("helpBtn").addEventListener("click", () => {

        openModal(
            "ヘルプ・お問い合わせ",
            `
                <p class="modal-message">
                    安心通学ナビの使い方やお問い合わせに関するページです。<br><br>
                    お問い合わせ機能は今後実装予定です。
                </p>
            `,
            [
                {
                    text: "閉じる",
                    type: "primary",
                    action: closeModal
                }
            ]
        );
    });

    // ==============================
    // 緊急連絡先
    // ==============================

    document.getElementById("emergencyBtn").addEventListener("click", () => {

        openModal(
            "緊急連絡先",
            `
                <div class="modal-input-group">
                    <label for="emergencyName">連絡先の名前</label>
                    <input
                        type="text"
                        id="emergencyName"
                        class="modal-input"
                        placeholder="例：保護者"
                    >
                </div>

                <div class="modal-input-group">
                    <label for="emergencyPhone">電話番号</label>
                    <input
                        type="tel"
                        id="emergencyPhone"
                        class="modal-input"
                        placeholder="例：090-0000-0000"
                    >
                </div>

                <p class="modal-message">
                    緊急連絡先の保存機能は今後実装予定です。
                </p>
            `,
            [
                {
                    text: "閉じる",
                    type: "primary",
                    action: closeModal
                }
            ]
        );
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

    const notificationSwitches = [
        "delayNotification",
        "suspensionNotification",
        "busNotification"
    ];

    notificationSwitches.forEach(id => {

        const checkbox = document.getElementById(id);

        checkbox.addEventListener("change", () => {
            console.log(
                `${id}: ${checkbox.checked ? "ON" : "OFF"}`
            );
        });
    });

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

    // プロフィールと利用駅を取得
    loadProfile();
    loadStation();

});
