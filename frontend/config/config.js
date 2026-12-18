// ====== アプリ全体の設定ファイル (config.js) ======

// ローカル環境（Live Serverなど）か本番環境（Vercel）かを自動判定
const IS_LOCAL =
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === 'localhost';

// 遅延テスト（数値をいれると全画面で遅延が発生します。本番は null にする）
const TEST_MODE_DELAY = null; 

// 時刻テスト（"07:30" などをいれると全画面でその時間になります。本番は null にする）
// ※もしVercel上でも昼・夜にデモを見せたい場合は、ここを "07:30" に固定してもOKです
// const TEST_MODE_TIME = IS_LOCAL ? "07:30" : null;
const TEST_MODE_TIME = "07:30";

// 各路線ごと遅延テスト
const TEST_MODE_ROUTE_DELAYS = {
    joban: null, // 常磐線
    suigun: null, // 水郡線
    mito: null, // 水戸線
};

// 運転見合わせのテスト（本番では false）
const TEST_MODE_SUSPENDED = false;

// ローカルなら 3000番ポート、Vercel本番なら同じドメインの /api を自動で使う
const API_BASE_URL = IS_LOCAL ? 'http://127.0.0.1:3000/api' : '/api';