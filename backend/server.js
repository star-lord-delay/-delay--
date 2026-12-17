const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./config/database');
const SystemLog = require('./models/SystemLog');

const app = express();
app.set('trust proxy', 1);

const isProduction = process.env.NODE_ENV === 'production';

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || true,
    credentials: true
}));
app.use(express.json());

// MySQLセッションストアの作成
const sessionStore = new MySQLStore({
    clearExpired: true,
    checkExpirationInterval: 1000 * 60 * 15,
    expiration: 1000 * 60 * 60 * 24
}, pool);

app.use(session({
    name: 'delay0.sid',
    secret: process.env.SESSION_SECRET || 'delay-0-local-development-secret',
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        maxAge: 1000 * 60 * 60 * 24
    }
}));

app.use((req, res, next) => {
    console.log(
        'Session check:',
        req.method,
        req.path,
        'session =',
        !!req.session
    );
    next();
});
// セッション動作確認用（一時的なテスト）
app.get('/test-session', (req, res) => {
    res.json({
        sessionExists: !!req.session,
        sessionIDExists: !!req.sessionID
    });
});


app.use('/api/train', require('./routes/trainRoutes'));
app.use('/api/bus', require('./routes/busRoutes'));
app.use('/api/routes', require('./routes/routeRoutes'));
// ログイン
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/user', require('./routes/userStationRoutes'));
app.use('/api/admin-settings', require('./routes/adminSettingsRoutes'));
app.use('/api/train-status', require('./routes/trainStatusRoutes'));
app.use('/api/suigun-status', require('./routes/suigunStatusRoutes'));
app.use('/api/mito-status', require('./routes/mitoStatusRoutes'));
app.use('/api/bus-schedule', require('./routes/busScheduleRoutes'));
app.use('/api/system', require('./routes/systemRoutes'));

app.get('/health', (req, res) => {
  res.json({ status: 'OK', system: '安心通学ナビ delay-0' });
});

app.use(async (error, req, res, next) => {
  console.error(error);
  try {
    const isDbErr =
      error.code === 'ECONNREFUSED' ||
      error.code === 'PROTOCOL_CONNECTION_LOST' ||
      String(error.message || '').toLowerCase().includes('mysql');
    await SystemLog.createErrorLog({
      errorCategory: isDbErr ? 'DB接続' : 'システム',
      sourceName: `${req.method} ${req.originalUrl || req.path}`,
      errorMessage: error.message || 'サーバー内部でエラーが発生しました。',
      contextInfo: error.code ? `code=${error.code}` : null
    });
  } catch (_) {}

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : 'サーバー内部でエラーが発生しました。'
  });
});

const PORT = Number(process.env.PORT) || 3000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;