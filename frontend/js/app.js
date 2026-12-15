// 通知の許可をリクエスト
if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
}

const stationData = {
    "常磐線（取手・土浦方面）": [
        "赤塚", "内原", "友部", "羽鳥", "石岡", "高浜", "神立", "土浦", "荒川沖", "ひたち野うしく", "牛久", "龍ケ崎市", "藤代", "取手"
    ],
    "常磐線（勝田・日立方面）": [
        "勝田", "佐和", "東海", "大甕", "常陸多賀", "日立", "小木津", "十王", "高萩", "南中郷", "磯原", "大津港"
    ],
    "水郡線（常陸大宮・大子方面）": [
        "常陸青柳", "常陸津田", "後台", "下菅谷", "中菅谷", "上菅谷", "常陸鴻巣", "瓜連", "静", "常陸大宮", "玉川村", "野上原", "山方宿", "中舟生", "下小川", "西金", "上小川", "袋田", "常陸大子", "下野宮"
    ],
    "水郡線（常陸太田方面）": [
        "南酒出", "額田", "河合", "谷河原", "常陸太田"
    ],
    "水戸線（笠間・下館方面）": [
        "宍戸", "笠間", "稲田", "福原", "羽黒", "岩瀬", "大和", "新治", "下館", "玉戸", "川島", "東結城", "結城", "小田林"
    ]
};

// エラーメッセージを表示する
function showError(message) {
    const errorBox = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorMessageText');

    if (errorBox && errorText) {
        errorText.textContent = message;
        errorBox.hidden = false;
    }
}

// エラーメッセージを非表示にする
function clearError() {
    const errorBox = document.getElementById('errorMessage');

    if (errorBox) {
        errorBox.hidden = true;
    }
}

// API更新 5分ごと
let autoUpdateInterval = null;

function startAutoUpdate(stationName) {
    if (autoUpdateInterval) {
        clearInterval(autoUpdateInterval);
    }
    autoUpdateInterval = setInterval(() => {
        console.log(`[自動更新] ${stationName}駅の最新情報を取得します...`);
        updateApp(stationName);
    }, 300000); // 5分ごとに更新
}

document.addEventListener('DOMContentLoaded', async () => {
    const selectBox = document.getElementById('stationModalTrigger');
    const modal = document.getElementById('stationModal');
    const closeBtn = document.getElementById('stationModalClose');
    const modalStationList = document.getElementById('modalStationList');
    const setBtn = document.getElementById('stationSetBtn');

    let userStation = "土浦"; // デフォルトの駅を設定
    let tempSelectedStation = "土浦";

    // 駅ボタンを生成
    for (const lineName in stationData) {
        const title = document.createElement('div');
        title.className = 'line-title';
        title.textContent = lineName;
        modalStationList.appendChild(title);

        const grid = document.createElement('div');
        grid.className = 'station-grid';

        stationData[lineName].forEach(station => {
            const btn = document.createElement('button');
            btn.className = 'station-btn';
            btn.textContent = station;
            btn.dataset.station = station;
            btn.addEventListener('click', () => {
                document.querySelectorAll('.station-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                tempSelectedStation = station;
            });
            grid.appendChild(btn);
        });
        modalStationList.appendChild(grid);
    }

    // 前回登録した駅取得
    try {
        const res = await fetch(`${API_BASE_URL}/user/station`, {
            method: 'GET',
            credentials: 'include'
        });

        // HTTPエラーを検知する
        if (!res.ok) {
            throw new Error(`利用駅の取得に失敗しました（HTTP ${res.status}）`);
        }

        const data = await res.json();
        let raw = data.stationName || data.station_name || data.station || "土浦";

        if (typeof raw === 'object' && raw !== null) {
            raw = raw.station_name || raw.station || "土浦";
        }

        userStation = typeof raw === 'string' ? raw : "土浦";
        tempSelectedStation = userStation;

        // 利用駅の取得に成功したら、以前のエラーを消す
        clearError();

    } catch (error) {
        console.error("利用駅の取得に失敗しました", error);
        showError("システムの一時的なエラーにより、利用駅を取得できませんでした。時間をおいて再度お試しください。");
    }

    // 初期表示更新
    selectBox.textContent = `${userStation}駅▼`;
    updateApp(userStation);
    startAutoUpdate(userStation);

    // モーダル表示
    selectBox.addEventListener('click', () => {
        modal.style.display = 'flex';
        document.querySelectorAll('.station-btn').forEach(btn => {
            if (btn.dataset.station === userStation) {
                btn.classList.add('selected');
            } else {
                btn.classList.remove('selected');
            }
        });
        tempSelectedStation = userStation;
    });

    // モーダル閉じる
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    // 駅設定確定
    setBtn.addEventListener('click', async () => {
        userStation = tempSelectedStation;
        selectBox.textContent = `${userStation}駅▼`;
        modal.style.display = 'none';
        
        // サーバーに登録
        try {
            await fetch(`${API_BASE_URL}/user/station`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ station: userStation, stationName: userStation })
            });
        } catch (error) {
            console.error("サーバーへの登録に失敗しました", error);
        }
        updateApp(userStation);
        startAutoUpdate(userStation);
    });
});

// データ取得・表示更新
async function updateApp(stationName) {
    document.getElementById('userStationName').textContent = `利用駅・${stationName}駅`;
    document.getElementById('recStationName').textContent = `${stationName}駅発`;
    document.getElementById('candidateStation').textContent = stationName;
    document.getElementById('alertBanner').style.display = 'none';

    const candidateList = document.getElementById('candidateList');
    if (candidateList) {
        candidateList.innerHTML = `<p class="candidate__loading" style="text-align:center; padding: 20px; color: #666;">最新のダイヤと遅延情報を計算中</p>`;
    }

    // 9時10分以降スクールバス処理を止める
    let currentHour, currentMinute;

    if (TEST_MODE_TIME !== null) {
        // テストモードの時刻を使用する場合
        const timeParts = TEST_MODE_TIME.split(':');
        currentHour = parseInt(timeParts[0], 10);
        currentMinute = parseInt(timeParts[1], 10);
    } else {
        // 本番モードの現在時刻を使用する場合
        const now = new Date();
        currentHour = now.getHours();
        currentMinute = now.getMinutes();
    }

    if (currentHour > 9 || (currentHour === 9 && currentMinute > 10)) {
        const busTimeEl = document.getElementById('recBusTime');
        const planBox = document.getElementById('planBox');

        if (busTimeEl) {
            busTimeEl.textContent = "本日の朝の運行は終了しました";
            busTimeEl.style.fontSize = "16px";
            busTimeEl.style.color = "#dc2626";
            if (planBox) planBox.style.borderColor = "#dc2626";
        }
        if (candidateList) {
            candidateList.innerHTML = `<p style="text-align:center; padding: 20px; color: #dc2626; font-weight:bold;">本日の案内は終了しました。<br>明日のご利用をお待ちしております。</p>`;
        }
        return;
    }
    // 失敗したAPIを判別 //
    let failedApi = 'train';

    try {
        // 各路線ごとの遅延テストを適用
        const isSuigun = stationData["水郡線（常陸大宮・大子方面）"].includes(stationName) || stationData["水郡線（常陸太田方面）"].includes(stationName);
        const isMito = stationData["水戸線（笠間・下館方面）"]?.includes(stationName);
        const routeType = isSuigun ? 'suigun' : (isMito ? 'mito' : 'joban');

        // 路線ごとの個別テスト設定を優先し、なければ全体の TEST_MODE_DELAY を使う
        const routeTestDelay = (typeof TEST_MODE_ROUTE_DELAYS !== 'undefined' && TEST_MODE_ROUTE_DELAYS[routeType] !== null)
            ? TEST_MODE_ROUTE_DELAYS[routeType]
            : TEST_MODE_DELAY;
        let trainData = { delayMinutes: 0 };

        if (isSuigun) {
            const fetchUrl = routeTestDelay !== null 
                ? `${API_BASE_URL}/suigun-status?testDelay=${routeTestDelay}` 
                : `${API_BASE_URL}/suigun-status`;
            const suigunRes = await fetch(fetchUrl);
            if (!suigunRes.ok) throw new Error("水郡線遅延情報の取得に失敗しました");
            trainData = await suigunRes.json();
        } else if (isMito) {
            const fetchUrl = routeTestDelay !== null
                ? `${API_BASE_URL}/mito-status?testDelay=${routeTestDelay}` 
                : `${API_BASE_URL}/mito-status`;
            const mitoRes = await fetch(fetchUrl);
            if (!mitoRes.ok) throw new Error("水戸線遅延情報の取得に失敗しました");
            trainData = await mitoRes.json();
        } else {
            const fetchUrl = routeTestDelay !== null 
                ? `${API_BASE_URL}/train-status?station=${encodeURIComponent(stationName)}&testDelay=${routeTestDelay}` 
                : `${API_BASE_URL}/train-status?station=${encodeURIComponent(stationName)}`;
            const trainRes = await fetch(fetchUrl);
            if (!trainRes.ok) throw new Error("常磐線の遅延情報の取得に失敗しました");
            trainData = await trainRes.json();
        }

        // DBからバス時刻取得
        failedApi = 'bus';
        let busApiUrl = `${API_BASE_URL}/bus-schedule?station=${encodeURIComponent(stationName)}&delay=${trainData.delayMinutes || 0}`;
        if (TEST_MODE_TIME !== null) {
            busApiUrl += `&testTime=${TEST_MODE_TIME}`;
        }

        const busRes = await fetch(busApiUrl);
        if (!busRes.ok) throw new Error("バス時刻の取得に失敗しました");
        const busData = await busRes.json();
        
        // データを表示
        renderUI(stationName, trainData, busData);

    } catch (error) {
        console.error("データの取得または表示に失敗しました", error);
        showError("時間をおいて再度お試しください。");

        // 推奨プランの表示をエラー状態にする
        const trainTimeEl = document.getElementById('recTrainTime');
        const busTimeEl = document.getElementById('recBusTime');
        const statusLabel = document.getElementById('recStatusLabel');
        const planBox = document.getElementById('planBox');
        const alertBanner = document.getElementById('alertBanner');
        const alertText = document.getElementById('alert-Text');
        const alternativeBox = document.getElementById('alternativeRouteBox');
        // エラーの種類を判別
    let errorMessage = '';


    if (failedApi === 'train') {
        errorMessage = '電車の運行情報を取得できません。';
    } else {
        errorMessage = 'スクールバスの時刻表を取得できません。';
    }
        // 遅延情報取得失敗を表示
        if (alertBanner) {
            alertBanner.style.display = 'block';
            alertBanner.style.backgroundColor = '#fef2f2';
            alertBanner.style.color = '#dc2626';
        }


        if (alertText) {
            alertText.textContent =
    errorMessage + ' 時間をおいて再度お試しください。';
        }


        if (trainTimeEl) trainTimeEl.textContent = '--:--';
        if (busTimeEl) {
            busTimeEl.textContent = '取得できません';
            busTimeEl.style.fontSize = '16px';
            busTimeEl.style.color = '#dc2626';
        }
        if (statusLabel) {
            statusLabel.textContent = '取得失敗';
            statusLabel.style.color = '#dc2626';
        }
        if (planBox) planBox.style.borderColor = '#dc2626';
        if (alertBanner) alertBanner.style.display = 'none';
        if (alternativeBox) alternativeBox.style.display = 'none';

        if (candidateList) {
            candidateList.innerHTML = `
                <p style="text-align:center; padding:20px; color:#dc2626;">
                    システムの一時的なエラーにより、情報を取得できませんでした。<br>
                    お手数ですが、時間をおいて再度お試しください。
                </p>
            `;
        }
    }
}

// 画面描画
function renderUI(stationName, trainData, busData) {
    const alertBanner = document.getElementById('alertBanner');
    const alertText = document.getElementById('alert-Text');
    const headerTag = document.getElementById('header-Tag');
    
    // 運転見合わせの判定
    const status = String(trainData.status || trainData.trainStatus || trainData.message || '');
    const isSuspended = TEST_MODE_SUSPENDED || trainData.isCanceled === true || trainData.isSuspended === true || /運転見合わせ|運転停止|運休|運行停止/.test(status);

    // 運転見合わせの場合は通常の通学プランを表示しない
    if (isSuspended)  {
        alertBanner.style.display = 'block';
        alertBanner.style.backgroundColor = '#fef2f2';
        alertBanner.style.color = '#dc2626';
        alertText.textContent = '運転見合わせ中です。運転再開情報を確認してください。';

        const trainTimeEl = document.getElementById('recTrainTime');
        const statusLabel = document.getElementById('recStatusLabel');
        const busTimeEl = document.getElementById('recBusTime');
        const planBox = document.getElementById('planBox');
        const alternativeBox = document.getElementById('alternativeRouteBox');
        const candidateList = document.getElementById('candidateList');

        if (statusLabel) {
            statusLabel.textContent = '運転見合わせ';
            statusLabel.style.color = '#dc2626';
        }
        if (trainTimeEl) {
            trainTimeEl.textContent = '予測停止中';
            trainTimeEl.style.fontSize = '20px';
            trainTimeEl.style.color = '#dc2626';
        }
        if (busTimeEl) {
            busTimeEl.textContent = '運行状況を確認中';
            busTimeEl.style.fontSize = '16px';
            busTimeEl.style.color = '#dc2626';
            busTimeEl.style.whiteSpace = 'normal';
        }
        if (planBox) planBox.style.borderColor = '#dc2626';
        if (alternativeBox) {
            alternativeBox.style.display = 'block';
            alternativeBox.textContent = '電車が運転見合わせ中です。運転再開情報を確認し、利用可能な別の交通手段をご検討ください。';
        }
        if (candidateList) {
            candidateList.innerHTML = `
                <p style="text-align:center; padding:20px; color:#dc2626; font-weight:bold;">
                    現在、通常の通学プランを計算できません。<br>運転再開情報を確認してください。
                </p>
            `;
        }
        return;
    }    

    // 遅延バナー
    if (trainData.isCanceled) {
        alertBanner.style.display = 'block';
        alertText.textContent = "現在、路線が運休または運転見合わせです";
    } else if (trainData.delayMinutes > 0){
        alertBanner.style.display = 'block';
        alertText.textContent = `${stationName}駅を通る路線で${trainData.delayMinutes}分の遅延が発生しています。`;
        // ブラウザ更新しても前回の通知時間を取り出す
        const savedDelay = parseInt(sessionStorage.getItem('lastNotifiedDelay') || '0', 10);
        // 前回の通知と通知時間が違う場合通知を出す
        if (trainData.delayMinutes !== savedDelay) {
            if ("Notification" in window && Notification.permission === "granted") {
                new Notification("Go School", {
                    body: `${stationName}駅を通る路線で${trainData.delayMinutes}分の遅延が発生しています。`,
                });
            }
            sessionStorage.setItem('lastNotifiedDelay', trainData.delayMinutes); // 通知した時間を記憶
        }
    } else if (trainData.alertMessage) {
        alertBanner.style.display = 'block';
        alertText.textContent = trainData.alertMessage;
    } else {
        if (alertBanner) alertBanner.style.display = 'none';
        if (headerTag) {
            headerTag.textContent = "Go School";
        }
        sessionStorage.setItem('lastNotifiedDelay', '0'); // 遅延がない場合は通知時間をリセット
    }

    // 時刻の反映
    const trainTimeEl = document.getElementById('recTrainTime');
    if (trainTimeEl) trainTimeEl.textContent = busData.recommendTrain || "--:--";
    const statusLabel = document.getElementById('recStatusLabel');
    if (statusLabel) statusLabel.textContent = "推奨プラン";
    const busTimeEl = document.getElementById('recBusTime');
    const planBox = document.getElementById('planBox');
    const alternativeBox = document.getElementById('alternativeRouteBox');

    if (busTimeEl) {
        const isMissed = busData.isLate || busData.recommendBus === "利用できるバスがありません";
        if (isMissed) {
            busTimeEl.textContent = "スクールバスに間に合いません";
            busTimeEl.style.fontSize = "16px";
            busTimeEl.style.color = "#dc2626";
            busTimeEl.style.whiteSpace = "normal";
            if (planBox) planBox.style.borderColor = "#dc2626";
            if (alternativeBox) alternativeBox.style.display = 'block';
        } else if (busData.recommendBus) {
            busTimeEl.textContent = `${busData.recommendBus}発`;
            busTimeEl.style.fontSize = "32px";
            busTimeEl.style.color = "";
            if (planBox) planBox.style.borderColor = "#10b981";
            if (alternativeBox) alternativeBox.style.display = 'none';
        } else {
            busTimeEl.textContent = "--:--発";
            busTimeEl.style.fontSize = "32px";
            busTimeEl.style.color = "";
            if (planBox) planBox.style.borderColor = "#10b981";
            if (alternativeBox) alternativeBox.style.display = 'none';
        }
    }

    // 候補リスト
    const candidateList = document.getElementById('candidateList');
    if (candidateList) {
        candidateList.innerHTML = busData.candidates.map(c => {
            let displayBusTime;
            let textColor = "#10b981";
            const cIsMissed = busData.isLate || (c.busTime && c.busTime.includes("利用できるバスがありません"));

            if (cIsMissed) {
                displayBusTime = "スクールバスに間に合いません";
                textColor = "#dc2626";
            } else {
                displayBusTime = `${c.busTime}発`;
            }

            return `
            <div style="padding: 16px 0; border-bottom:1px solid #f0f4f8;">
                <div style="font-weight: bold; font-size: 16px; margin-bottom: 8px;">
                    <span style="color: #4169e1; margin-right: 4px;"></span>${c.trainTime}発
                    <span style="font-size: 12px; color: #666; font-weight: normal; margin-left: 4px;">${stationName}駅</span>
                </div>
                <div style="font-size: 13px; color: #666;">
                    水戸着 ${c.arriveTime} <span style="margin: 0 8px;">→</span>
                    <span style="color: ${textColor}; font-weight: bold;">${displayBusTime}</span>
                </div>
            </div>
            `;
        }).join('');
    }
}


// ===== お知らせの未読件数を取得 =====
async function updateNotificationBadge() {
    const badge = document.querySelector('.nav-badge');

    if (!badge) return;

    try {
    const response = await fetch(
    `${API_BASE_URL}/notifications`,
    {
        method: 'GET',
        credentials: 'include'
    }
);

        if (!response.ok) {
            throw new Error('通知情報の取得に失敗しました');
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error('通知データを取得できませんでした');
        }

        const notifications = result.data || [];

        // 未読件数を数える
        const unreadCount = notifications.filter(notification => {
            return (
                notification.read_status === 0 ||
                notification.read_status === '0' ||
                notification.read_status === 'unread'
            );
        }).length;

        // ホーム画面のベルに件数を表示
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? 'flex' : 'none';

    } catch (error) {
        console.error('未読件数の取得エラー:', error);
    }
}

// ホーム画面を開いたときに未読件数を取得
document.addEventListener('DOMContentLoaded', () => {
    updateNotificationBadge();
});
