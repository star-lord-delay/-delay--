
/* ==============================
   アプリ共通設定
============================== */

(() => {
    const DEFAULT_APP_SETTINGS = {
        fontSize: "normal",
        theme: "light"
    };

    const APP_SETTINGS_KEY = "delay0_app_settings";

    let appSettings = { ...DEFAULT_APP_SETTINGS };

    // 設定値の確認
    function normalizeSettings(settings) {
        return {
            fontSize: ["normal", "large", "extra-large"].includes(
                settings?.fontSize
            )
                ? settings.fontSize
                : DEFAULT_APP_SETTINGS.fontSize,

            theme: ["light", "dark"].includes(settings?.theme)
                ? settings.theme
                : DEFAULT_APP_SETTINGS.theme
        };
    }

    // 設定を画面に反映
    function apply() {
        document.body.dataset.fontSize = appSettings.fontSize;
        document.body.dataset.theme = appSettings.theme;
    }

    // 設定を読み込む
    function load() {
        try {
            const savedSettings = localStorage.getItem(APP_SETTINGS_KEY);

            if (savedSettings) {
                appSettings = normalizeSettings(
                    JSON.parse(savedSettings)
                );
            } else {
                appSettings = { ...DEFAULT_APP_SETTINGS };
            }
        } catch (error) {
            console.error("アプリ設定の読み込みエラー:", error);
            appSettings = { ...DEFAULT_APP_SETTINGS };
        }

        apply();
    }

    // 設定を保存して反映
    function set(newSettings) {
        const updatedSettings = normalizeSettings({
            ...appSettings,
            ...newSettings
        });

        try {
            localStorage.setItem(
                APP_SETTINGS_KEY,
                JSON.stringify(updatedSettings)
            );

            appSettings = updatedSettings;
            apply();

            return true;

        } catch (error) {
            console.error("アプリ設定の保存エラー:", error);
            alert("設定を保存できませんでした。");

            return false;
        }
    }

    // 初期設定に戻す
    function reset() {
        return set(DEFAULT_APP_SETTINGS);
    }

    // 現在の設定を取得
    function get() {
        return { ...appSettings };
    }

    // 他のJavaScriptファイルから利用できるようにする
    window.AppSettings = {
        get,
        set,
        reset,
        apply
    };

    // このファイルを読み込んだ画面に設定を適用
    load();

})();
