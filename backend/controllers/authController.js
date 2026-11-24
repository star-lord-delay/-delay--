
const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const Otp = require('../models/Otp');

// 新規登録
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: '名前、メールアドレス、パスワードを入力してください。'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'パスワードは8文字以上にしてください。'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existingUsers] = await pool.query(
      'SELECT user_id FROM user_tbl WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'このメールアドレスは既に登録されています。'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO user_tbl
      (role_id, user_name, email, password_hash)
      VALUES (?, ?, ?, ?)`,
      [1, name.trim(), normalizedEmail, passwordHash]
    );

    return res.status(201).json({
      success: true,
      message: '新規登録が完了しました。ログインしてください。'
    });
  } catch (error) {
    console.error('新規登録エラー:', error.message);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'このメールアドレスは既に登録されています。'
      });
    }

    return res.status(500).json({
      success: false,
      message: '新規登録に失敗しました。'
    });
  }
};

// ログイン
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'メールアドレスとパスワードを入力してください。'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await pool.query(
      `SELECT
        u.user_id,
        u.role_id,
        u.user_name,
        u.email,
        u.password_hash,
        r.role_name
      FROM user_tbl AS u
      LEFT JOIN role_tbl AS r ON u.role_id = r.role_id
      WHERE u.email = ?
      LIMIT 1`,
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'メールアドレスまたはパスワードが正しくありません。'
      });
    }

    const user = users[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'メールアドレスまたはパスワードが正しくありません。'
      });
    }

    if (!req.session) {
      return res.status(500).json({
        success: false,
        message: 'セッションが設定されていません。'
      });
    }

    req.session.regenerate((error) => {
      if (error) {
        console.error('セッション作成エラー:', error.message);
        return res.status(500).json({
          success: false,
          message: 'ログイン処理に失敗しました。'
        });
      }

      req.session.user = {
        user_id: user.user_id,
        user_name: user.user_name,
        email: user.email,
        role_id: user.role_id,
        role_name: user.role_name
      };
      
      console.log('ログイン時に保存するユーザー:', req.session.user);
      console.log('ログイン時のセッションID:', req.sessionID);

      req.session.save((saveError) => {
        if (saveError) {
          console.error('セッション保存エラー:', saveError.message);
          return res.status(500).json({
            success: false,
            message: 'ログイン状態を保存できませんでした。'
          });
        }

        return res.json({
          success: true,
          message: 'ログインしました。',
          user: req.session.user
        });
      });
    });
  } catch (error) {
    console.error('ログインエラー:', error.message);

    return res.status(500).json({
      success: false,
      message: 'ログイン処理に失敗しました。'
    });
  }
};

// OTP認証コード発行
exports.requestOtp = async (req, res) => {
  try {
    const { email, usageType } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'メールアドレスは必須です。'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const otpCode = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    await Otp.create(
      null,
      normalizedEmail,
      otpCode,
      usageType || 0,
      new Date(Date.now() + 10 * 60 * 1000)
    );

    // 現状はメール送信機能がないため、コード自体は送信されません。
    return res.json({
      success: true,
      message: '認証コードを登録しました。メール送信機能は別途設定が必要です。'
    });
  } catch (error) {
    console.error('OTP発行エラー:', error.message);

    return res.status(500).json({
      success: false,
      message: '認証コードの発行に失敗しました。'
    });
  }
};

// OTP認証コード確認
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otpCode, usageType } = req.body;

    if (!email || !otpCode) {
      return res.status(400).json({
        success: false,
        message: 'メールアドレスと認証コードを入力してください。'
      });
    }

    const otpRecord = await Otp.verify(
      email.trim().toLowerCase(),
      otpCode,
      usageType || 0
    );

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: '認証コードが無効か、有効期限が切れています。'
      });
    }

    await Otp.markAsUsed(otpRecord.otp_id);

    return res.json({
      success: true,
      message: '認証に成功しました。'
    });
  } catch (error) {
    console.error('OTP確認エラー:', error.message);

    return res.status(500).json({
      success: false,
      message: '認証コードの確認に失敗しました。'
    });
  }
};

// ==============================
// ログアウト
// ==============================
exports.logout = (req, res) => {
    // セッションを破棄
    req.session.destroy((error) => {
        if (error) {
            console.error('ログアウトエラー:', error.message);

            return res.status(500).json({
                success: false,
                message: 'ログアウトに失敗しました。'
            });
        }

        // セッションCookieを削除
        res.clearCookie('delay0.sid', {
            path: '/',
            httpOnly: true,
            secure: false,
            sameSite: 'lax'
        });

        console.log('ログアウトしました。');

        return res.json({
            success: true,
            message: 'ログアウトしました。'
        });
    });
};
