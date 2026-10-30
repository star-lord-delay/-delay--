const mysql = require('mysql2/promise');
const path = require('path');
// backendフォルダ内の.envを読み込む
require('dotenv').config({
  path: path.resolve(__dirname, '../.env')
});
// MySQL接続設定
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'anshin_tsugaku_navi',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = db;

module.exports = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'あなたのパスワード',
  database: process.env.DB_NAME || 'anshin_tsugaku_navi',
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

