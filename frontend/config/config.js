// ====== アプリ全体の設定ファイル (config.js) ======

// 遅延テスト（数値をいれると全画面で遅延が発生します。本番は null にする）
const TEST_MODE_DELAY =null; 

// 時刻テスト（"07:30" などをいれると全画面でその時間になります。本番は null にする）
const TEST_MODE_TIME = "07:30"; 

// 運転見合わせのテスト（本番では false）
const TEST_MODE_SUSPENDED = false;
// APIのベースURL
const API_BASE_URL = 'http://localhost:3000/api';