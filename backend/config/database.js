const mysql = require('mysql2/promise');
const path = require('path');
// backendフォルダ内の.envを読み込む
require('dotenv').config({
  path: path.resolve(__dirname, '../.env')
});
// MySQL接続設定
const poolConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'anshin_tsugaku_navi',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONN_LIMIT) || 5, // サーバーレスでは少なめ(5程度)が安全
  queueLimit: 0
};

// クラウドDB（Aiven / TiDB など）で SSL が必要な場合のみ有効化
if (process.env.DB_SSL === 'true') {
  poolConfig.ssl = {
    rejectUnauthorized: false
  };
}

const db = mysql.createPool(poolConfig);

module.exports = db;

