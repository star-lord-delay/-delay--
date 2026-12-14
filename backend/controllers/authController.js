const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const Otp = require('../models/Otp');
const PasswordReset = require('../models/PasswordReset');
const SystemLog = require('../models/SystemLog');
const transporter = require('../config/email');
const crypto = require('crypto');

function getResetUrl(rawToken) {
  const baseUrl = (process.env.FRONTEND_BASE_URL || 'http://127.0.0.1:5500/frontend/pages').replace(/\/+$/, '');
  return `${baseUrl}/reset-password.html?token=${encodeURIComponent(rawToken)}`;
}

async function sendResetEmail({ toEmail, userName, resetUrl, expiresMinutes }) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('メール送信環境変数（EMAIL_USER / EMAIL_PASS）が設定されていません。');
  }

  const displayName = userName ? `${userName} 様` : 'お客様';
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: toEmail,
    subject: '【Go School】パスワード再設定のご案内',
    text:
      `${displayName}\n\n` +
      `パスワード再設定のリクエストを受け付けました。\n` +
      `以下のURLから新しいパスワードを設定してください（有効期限：${expiresMinutes}分）。\n\n` +
      `${resetUrl}\n\n` +
      `※このURLは一度のみ有効です。\n` +
      `※心当たりがない場合は、このメールを破棄してください。`
  });
}

function destroyCurrentSession(req, res) {
  return new Promise((resolve) => {
    const clearCookie = () => {
      res.clearCookie('delay0.sid', {
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'lax'
      });
    };

    if (!req.session) {
      clearCookie();
      return resolve();
    }

    req.session.destroy((error) => {
      if (error) {
        console.error('セッション破棄エラー:', error.message);
      }
      clearCookie();
      resolve();
    });
  });
}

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
      (role_id, user_name, email, password_hash, session_version)
      VALUES (?, ?, ?, ?, 1)`,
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
        COALESCE(u.session_version, 1) AS session_version,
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
      if (Number(user.role_id) === 2) {
        SystemLog.createOperationLog({
          adminUserId: user.user_id,
          category: '認証',
          actionName: '管理者ログイン試行',
          targetInfo: normalizedEmail,
          resultStatus: '失敗',
          detailMessage: 'パスワード不一致'
        }).catch(() => {});
      }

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
        role_name: user.role_name,
        session_version: Number(user.session_version) || 1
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

// ユーザー自身によるパスワードリセット申請
exports.requestPasswordReset = async (req, res) => {
  const genericMessage =
    '入力されたメールアドレスが登録されている場合、パスワード再設定用のURLを送信しました。';

  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'メールアドレスを入力してください。'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: '正しいメールアドレスを入力してください。'
      });
    }

    const [users] = await pool.query(
      'SELECT user_id, user_name, email FROM user_tbl WHERE email = ? LIMIT 1',
      [normalizedEmail]
    );

    if (users.length > 0) {
      const targetUser = users[0];
      const expiresMinutes = Number(process.env.RESET_TOKEN_EXPIRES_MINUTES) || 30;
      const created = await PasswordReset.createToken(targetUser.user_id, expiresMinutes);
      const resetUrl = getResetUrl(created.rawToken);

      try {
        await sendResetEmail({
          toEmail: targetUser.email,
          userName: targetUser.user_name,
          resetUrl,
          expiresMinutes: created.expiresMinutes
        });
      } catch (emailError) {
        await PasswordReset.invalidateById(created.resetId);
        console.error('パスワードリセットメール送信エラー:', emailError.message);

        SystemLog.createErrorLog({
          errorCategory: '通知処理',
          sourceName: 'パスワードリセットメール送信',
          errorMessage: emailError.message || 'メール送信に失敗しました。',
          contextInfo: `宛先=${normalizedEmail}`
        }).catch(() => {});
      }
    }

    return res.json({
      success: true,
      message: genericMessage
    });
} catch (error) {
    console.error('パスワードリセット申請エラー:', error.message);
    return res.json({
      success: true,
      message: genericMessage
    });
  }
};

// トークン有効性確認
exports.verifyPasswordResetToken = async (req, res) => {
  try {
    const rawToken = req.query.token || req.body?.token;

    if (!rawToken || typeof rawToken !== 'string' || !rawToken.trim()) {
      return res.status(400).json({
        success: false,
        message: 'トークンが指定されていません。'
      });
    }

    const record = await PasswordReset.findValidByRawToken(rawToken.trim());
    if (!record) {
      return res.status(400).json({
        success: false,
        message: '再設定用URLが無効か、有効期限が切れています。再度申請してください。'
      });
    }

    return res.json({
      success: true,
      message: 'トークンは有効です。新しいパスワードを入力してください。'
    });
  } catch (error) {
    console.error('パスワードリセットトークン確認エラー:', error.message);
    return res.status(500).json({
      success: false,
      message: 'トークンの確認に失敗しました。'
    });
  }
};

// 新しいパスワードの設定
exports.resetPasswordWithToken = async (req, res) => {
  try {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token || typeof token !== 'string' || !token.trim()) {
      return res.status(400).json({
        success: false,
        message: '再設定用トークンが無効です。'
      });
    }

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: '新しいパスワードと確認用パスワードを入力してください。'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: '新しいパスワードは8文字以上にしてください。'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: '新しいパスワードと確認用パスワードが一致しません。'
      });
    }

    const validRecord = await PasswordReset.findValidByRawToken(token.trim());
    if (!validRecord) {
      return res.status(400).json({
        success: false,
        message: '再設定用URLが無効か、有効期限が切れています。再度申請してください。'
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);
    const result = await PasswordReset.consumeAndUpdatePassword(token.trim(), newPasswordHash);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: '再設定用URLは既に使用されているか、有効期限が切れています。'
      });
    }

    await destroyCurrentSession(req, res);

    return res.json({
      success: true,
      message: 'パスワードを再設定しました。既存のログイン状態は無効化されましたので、新しいパスワードでログインしてください。'
    });
  } catch (error) {
    console.error('パスワード再設定エラー:', error.message);
    return res.status(500).json({
      success: false,
      message: 'パスワードの再設定に失敗しました。'
    });
  }
};


// OTP認証コード発行
exports.requestOtp = async (req, res) => {
  let otpId = null;

  try {
    const { email, usageType } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'メールアドレスは必須です。'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // メールアドレスの形式確認
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: '正しいメールアドレスを入力してください。'
      });
    }


    // 6桁のランダムな認証コードを生成
    const otpCode = crypto.randomInt(100000, 1000000).toString();

    // 有効期限10分
    const expiryAt = new Date(Date.now() + 10 * 60 * 1000);

    // MySQLに保存
    otpId = await Otp.create(
      null,
      normalizedEmail,
      otpCode,
      usageType ?? 0,
      expiryAt
    );

    try {
      // メール送信
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: normalizedEmail,
        subject: '【Go School】ワンタイムパスワード',
        text:
          `Go Schoolをご利用いただきありがとうございます。\n\n` +
          `認証コード：${otpCode}\n\n` +
          `この認証コードの有効期限は10分です。\n` +
          `心当たりがない場合は、このメールを破棄してください。`
      });
    } catch (mailError) {
      // メール送信失敗時はOTPを無効化
      await Otp.markAsUsed(otpId);

      SystemLog.createErrorLog({
        errorCategory: '通知処理',
        sourceName: 'OTPメール送信',
        errorMessage: mailError.message || 'OTPメール送信に失敗しました。',
        contextInfo: `宛先=${normalizedEmail}`
      }).catch(() => {});

      throw mailError;
    }

    return res.json({
      success: true,
      message: '認証コードをメールで送信しました。'
    });

  } catch (error) {
    console.error('OTP発行・メール送信エラー:', error.message);

    return res.status(500).json({
      success: false,
      message: '認証コードの送信に失敗しました。'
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

// ==============================
// メールアドレス変更
// ==============================
exports.changeEmail = async (req, res) => {
  try {
    // ログイン確認
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: 'ログインしてください。'
      });
    }


    const { newEmail, currentPassword } = req.body;


    if (!newEmail || !currentPassword) {
      return res.status(400).json({
        success: false,
        message: '新しいメールアドレスと現在のパスワードを入力してください。'
      });
    }


    const normalizedEmail = newEmail.trim().toLowerCase();


    // メールアドレスの形式確認
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: '正しいメールアドレスを入力してください。'
      });
    }


    const userId = req.session.user.user_id;
    const oldEmail = req.session.user.email;
    const isAdmin = Number(req.session.user.role_id) === 2;


    // 現在のユーザー情報を取得
    const [users] = await pool.query(
      'SELECT user_id, password_hash FROM user_tbl WHERE user_id = ? LIMIT 1',
      [userId]
    );


    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'ユーザーが見つかりません。'
      });
    }


    // 現在のパスワードを確認
    const passwordMatches = await bcrypt.compare(
      currentPassword,
      users[0].password_hash
    );


    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: '現在のパスワードが正しくありません。'
      });
    }


    // メールアドレスの重複確認
    const [existingUsers] = await pool.query(
      'SELECT user_id FROM user_tbl WHERE email = ? AND user_id != ? LIMIT 1',
      [normalizedEmail, userId]
    );


    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'このメールアドレスは既に登録されています。'
      });
    }


    // MySQLを更新
    await pool.query(
      'UPDATE user_tbl SET email = ? WHERE user_id = ?',
      [normalizedEmail, userId]
    );


    // セッション内のメールアドレスも更新
    req.session.user.email = normalizedEmail;

    // 管理者がメールを変更した場合は、操作ログを記録
    if (isAdmin) {
      SystemLog.createOperationLog({
        adminUserId: userId,
        category: '認証',
        actionName: '管理者メールアドレス変更',
        targetInfo: normalizedEmail,
        resultStatus: '成功',
        detailMessage: `旧メール: ${oldEmail}`
      }).catch(() => {});
    }

    req.session.save((error) => {
      if (error) {
        console.error('セッション更新エラー:', error.message);
        return res.status(500).json({
          success: false,
          message: 'メールアドレスは更新されましたが、ログイン情報の更新に失敗しました。'
        });
      }


      return res.json({
        success: true,
        message: 'メールアドレスを変更しました。',
        email: normalizedEmail
      });
    });
  } catch (error) {
    console.error('メールアドレス変更エラー:', error.message);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'このメールアドレスは既に登録されています。'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'メールアドレスの変更に失敗しました。'
    });
  }
};

// ==============================
// パスワード変更
// ==============================
exports.changePassword = async (req, res) => {
  try {
    // ログイン確認
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: 'ログインしてください。'
      });
    }

    const {
      currentPassword,
      newPassword,
      confirmPassword
    } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'すべての項目を入力してください。'
      });
    }

    // 新しいパスワードの確認
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: '新しいパスワードは8文字以上にしてください。'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: '新しいパスワードが一致しません。'
      });
    }

    const userId = req.session.user.user_id;
    const isAdmin = Number(req.session.user.role_id) === 2;

    // 現在のパスワードをDBから取得
    const [users] = await pool.query(
      'SELECT password_hash FROM user_tbl WHERE user_id = ? LIMIT 1',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'ユーザーが見つかりません。'
      });
    }

    // 現在のパスワードを照合
    const passwordMatches = await bcrypt.compare(
      currentPassword,
      users[0].password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: '現在のパスワードが正しくありません。'
      });
    }

    // 現在と同じパスワードは禁止
    const samePassword = await bcrypt.compare(
      newPassword,
      users[0].password_hash
    );

    if (samePassword) {
      return res.status(400).json({
        success: false,
        message: '現在とは異なるパスワードを設定してください。'
      });
    }

    // 新しいパスワードをハッシュ化
    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // MySQLを更新
    await pool.query(
      `UPDATE user_tbl
      SET password_hash = ?,
      session_version = COALESCE(session_version, 1) + 1
      WHERE user_id = ?`,
      [newPasswordHash, userId]
    );

    if (req.session.user) {
      req.session.user.session_version = (Number(req.session.user.session_version) || 1) + 1;
    }

    // 管理者がパスワードを変更した場合は、操作ログを記録
    if (isAdmin) {
      SystemLog.createOperationLog({
        adminUserId: userId,
        category: '認証',
        actionName: '管理者パスワード変更',
        targetInfo: req.session.user.email,
        resultStatus: '成功',
        detailMessage: 'パスワード変更完了'
      }).catch(() => {});
    }

    return res.json({
      success: true,
      message: 'パスワードを変更しました。'
    });

  } catch (error) {
    console.error('パスワード変更エラー:', error.message);

    return res.status(500).json({
      success: false,
      message: 'パスワードの変更に失敗しました。'
    });
  }
};

// ログイン中のユーザー情報を取得
exports.me = async (req, res) => {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        message: 'ログインしていません'
      });
    }

    const [rows] = await pool.query(
      'SELECT COALESCE(session_version, 1) AS session_version FROM user_tbl WHERE user_id = ? LIMIT 1',
      [req.session.user.user_id]
    );

    if (rows.length === 0) {
      await destroyCurrentSession(req, res);
      return res.status(401).json({
        success: false,
        message: 'ログインしていません'
      });
    }

    const dbVersion = Number(rows[0].session_version) || 1;
    const sessionVersion = Number(req.session.user.session_version) || 1;

    if (dbVersion !== sessionVersion) {
      await destroyCurrentSession(req, res);
      return res.status(401).json({
        success: false,
        message: 'パスワードが変更されたため、再ログインが必要です。'
      });
    }

    res.json({
      success: true,
      user: req.session.user
    });
  } catch (error) {
    console.error('ユーザー情報取得エラー:', error);

    res.status(500).json({
      success: false,
      message: 'ユーザー情報の取得に失敗しました'
    });
  }
};