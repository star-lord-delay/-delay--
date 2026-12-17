// 利用駅設定、定期券管理、プロフィール管理

const User = require('../models/User');
const UserStation = require('../models/UserStation');
const CommuterPass = require('../models/CommuterPass');
const NotificationSettings = require('../models/NotificationSettings');
const Inquiry = require('../models/Inquiry');
const PasswordReset = require('../models/PasswordReset');
const SystemLog = require('../models/SystemLog');
const transporter = require('../config/email');
const NotificationStatus = require('../models/NotificationStatus');

// 日付が YYYY-MM-DD 形式の正しい日付か確認
const isValidDate = (date) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const [year, month, day] = date.split('-').map(Number);
    const check = new Date(Date.UTC(year, month - 1, day));

    return (
        check.getUTCFullYear() === year &&
        check.getUTCMonth() === month - 1 &&
        check.getUTCDate() === day
    );
};

// ==============================
// 管理者権限チェック
// ==============================
const checkAdmin = (req, res) => {
    if (!req.session.user) {
        res.status(401).json({
            success: false,
            message: 'ログインしてください。'
        });
        return false;
    }

    if (Number(req.session.user.role_id) !== 2) {
        res.status(403).json({
            success: false,
            message: '管理者権限が必要です。'
        });
        return false;
    }

    return true;
};

function getResetUrl(rawToken) {
    const baseUrl = (process.env.FRONTEND_BASE_URL || 'http://127.0.0.1:5500/frontend/pages').replace(/\/+$/, '');
    return `${baseUrl}/reset-password.html?token=${encodeURIComponent(rawToken)}`;
}

// ========================================
// ログイン中のユーザー情報を取得
// GET /api/users/me
// ========================================

exports.getMe = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const userId = req.session.user.user_id;
        const user = await User.findProfileById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'ユーザーが見つかりません。'
            });
        }

        return res.json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error('プロフィール取得エラー:', error);

        return res.status(500).json({
            success: false,
            message: 'プロフィール情報の取得に失敗しました。'
        });
    }
};


// ========================================
// ログイン中のユーザー情報を更新
// PATCH /api/users/me
// ========================================

exports.updateMe = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const { user_name } = req.body;

        if (
            typeof user_name !== 'string' ||
            !user_name.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: '氏名を入力してください。'
            });
        }

        const name = user_name.trim();

        if (name.length > 100) {
            return res.status(400).json({
                success: false,
                message: '氏名は100文字以内で入力してください。'
            });
        }

        const userId = req.session.user.user_id;

        await User.updateName(userId, name);

        req.session.user.user_name = name;

        return res.json({
            success: true,
            message: 'プロフィールを更新しました。',
            data: {
                user_id: userId,
                user_name: name
            }
        });

    } catch (error) {
        console.error('プロフィール更新エラー:', error);

        return res.status(500).json({
            success: false,
            message: 'プロフィールの更新に失敗しました。'
        });
    }
};


// ========================================
// ユーザー情報取得
// GET /api/users/:userId
// ========================================

exports.getUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'ユーザーが見つかりません。'
            });
        }

        delete user.password_hash;

        res.json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error('ユーザー情報取得エラー:', error);

        res.status(500).json({
            success: false,
            message: 'ユーザー情報の取得に失敗しました。'
        });
    }
};


// ========================================
// ユーザーの通学駅取得
// GET /api/users/:userId/stations
// ========================================

exports.getStations = async (req, res) => {
    try {
        res.json({
            success: true,
            data: await UserStation.findByUserId(req.params.userId)
        });

    } catch (error) {
        console.error('通学駅取得エラー:', error);

        res.status(500).json({
            success: false,
            message: '通学駅の取得に失敗しました。'
        });
    }
};


// ========================================
// ユーザーの通学駅追加
// POST /api/users/:userId/stations
// ========================================

exports.addStation = async (req, res) => {
    try {
        const { stationId } = req.body;

        if (!stationId) {
            return res.status(400).json({
                success: false,
                message: 'stationId は必須です。'
            });
        }

        const userStationId = await UserStation.add(
            req.params.userId,
            stationId
        );

        res.status(201).json({
            success: true,
            data: { userStationId }
        });

    } catch (error) {
        console.error('通学駅追加エラー:', error);

        res.status(500).json({
            success: false,
            message: '通学駅の追加に失敗しました。'
        });
    }
};


// ========================================
// ログイン中のユーザーの定期券取得
// GET /api/users/me/commuter-passes
// ========================================

exports.getMyCommuterPass = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const userId = req.session.user.user_id;
        const pass = await CommuterPass.findByUserId(userId);

        return res.json({
            success: true,
            data: pass
        });

    } catch (error) {
        console.error('定期券取得エラー:', error);

        return res.status(500).json({
            success: false,
            message: '定期券情報の取得に失敗しました。'
        });
    }
};


// ========================================
// ログイン中のユーザーの定期券登録・更新
// PUT /api/users/me/commuter-passes
// ========================================

exports.saveMyCommuterPass = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const { expiration_date } = req.body;

        if (!isValidDate(expiration_date)) {
            return res.status(400).json({
                success: false,
                message: '有効な有効期限を選択してください。'
            });
        }

        const userId = req.session.user.user_id;

        const pass = await CommuterPass.saveForUser(
            userId,
            expiration_date
        );

        return res.json({
            success: true,
            message: '定期券情報を保存しました。',
            data: pass
        });

    } catch (error) {
        console.error('定期券保存エラー:', error);

        return res.status(500).json({
            success: false,
            message: '定期券情報の保存に失敗しました。'
        });
    }
};


// ========================================
// ログイン中のユーザーの定期券削除
// DELETE /api/users/me/commuter-passes
// ========================================

exports.deleteMyCommuterPass = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const userId = req.session.user.user_id;

        await CommuterPass.deleteByUserId(userId);

        return res.json({
            success: true,
            message: '定期券情報を削除しました。'
        });

    } catch (error) {
        console.error('定期券削除エラー:', error);

        return res.status(500).json({
            success: false,
            message: '定期券情報の削除に失敗しました。'
        });
    }
};


// ========================================
// 管理者：学生一覧取得
// GET /api/users/admin/students
// ========================================

exports.getStudents = async (req, res) => {
    try {
        console.log('学生一覧APIのセッション:', req.session);
        console.log('ログインユーザー:', req.session.user);
        console.log('学生一覧APIのセッションID:', req.sessionID);

        const students = await User.findAllStudents();

        return res.json({
            success: true,
            data: students
        });

    } catch (error) {
        console.error('学生一覧取得エラー:', error);

        return res.status(500).json({
            success: false,
            message: '学生一覧の取得に失敗しました。'
        });
    }
};


// ========================================
// ログイン中のユーザーの通知設定取得
// GET /api/users/me/notification-settings
// ========================================

exports.getMyNotificationSettings = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const userId = req.session.user.user_id;

        const settings = await NotificationSettings.findByUserId(userId);

        return res.json({
            success: true,
            data: settings
        });

    } catch (error) {
        console.error('通知設定取得エラー:', error);

        return res.status(500).json({
            success: false,
            message: '通知設定の取得に失敗しました。',
            errorCode: error.code || 'UNKNOWN_ERROR'
        });
    }
};


// ========================================
// ログイン中のユーザーの通知設定保存
// PUT /api/users/me/notification-settings
// ========================================

exports.saveMyNotificationSettings = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const {
            delay_notification,
            service_alert_notification,
            bus_time_notification
        } = req.body;

        const settings = {
            delay_notification,
            service_alert_notification,
            bus_time_notification
        };

        // 0 または 1 だけを許可
        for (const value of Object.values(settings)) {
            if (value !== 0 && value !== 1) {
                return res.status(400).json({
                    success: false,
                    message: '通知設定には0または1を指定してください。'
                });
            }
        }

        const userId = req.session.user.user_id;

        const savedSettings = await NotificationSettings.save(
            userId,
            settings
        );

        return res.json({
            success: true,
            message: '通知設定を保存しました。',
            data: savedSettings
        });

    } catch (error) {
        console.error('通知設定保存エラー:', error);

        return res.status(500).json({
            success: false,
            message: '通知設定の保存に失敗しました。',
            errorCode: error.code || 'UNKNOWN_ERROR'
        });
    }
};


// ========================================
// お問い合わせ送信
// POST /api/users/me/inquiries
// ========================================

exports.submitInquiry = async (req, res) => {
    try {
        // ログイン確認
        if (!req.session.user) {
            return res.status(401).json({
                success: false,
                message: 'ログインしてください。'
            });
        }

        const userId = req.session.user.user_id;

        const {
            inquiry_type,
            subject,
            message
        } = req.body;

        // 入力チェック
        if (
            !inquiry_type ||
            !subject ||
            !message ||
            !String(subject).trim() ||
            !String(message).trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'お問い合わせの種類・件名・内容を入力してください。'
            });
        }

        if (String(subject).trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: '件名は100文字以内で入力してください。'
            });
        }

        if (String(message).trim().length > 2000) {
            return res.status(400).json({
                success: false,
                message: 'お問い合わせ内容は2000文字以内で入力してください。'
            });
        }

        const allowedTypes = [
            '不具合・エラー',
            '機能について',
            'その他'
        ];

        if (!allowedTypes.includes(inquiry_type)) {
            return res.status(400).json({
                success: false,
                message: 'お問い合わせの種類が正しくありません。'
            });
        }

        // データベースに保存
        const inquiry = await Inquiry.create(userId, {
            inquiry_type,
            subject: String(subject).trim(),
            message: String(message).trim()
        });

        return res.status(201).json({
            success: true,
            message: 'お問い合わせを受け付けました。',
            data: inquiry
        });

    } catch (error) {
        console.error('お問い合わせ送信エラー:', error);

        return res.status(500).json({
            success: false,
            message: 'お問い合わせの送信に失敗しました。',
            errorCode: error.code || 'UNKNOWN_ERROR'
        });
    }
};

// ========================================
// 管理者：お問い合わせ一覧取得
// GET /api/users/admin/inquiries
// ========================================

exports.getAdminInquiries = async (req, res) => {
    try {
        if (!checkAdmin(req, res)) return;

        const inquiries = await Inquiry.findAll();

        return res.json({
            success: true,
            data: inquiries
        });

    } catch (error) {
        console.error('お問い合わせ一覧取得エラー:', error);

        return res.status(500).json({
            success: false,
            message: 'お問い合わせ一覧の取得に失敗しました。',
            errorCode: error.code || 'UNKNOWN_ERROR'
        });
    }
};


// ========================================
// 管理者：お問い合わせ詳細取得
// GET /api/users/admin/inquiries/:inquiryId
// ========================================

exports.getAdminInquiryById = async (req, res) => {
    try {
        if (!checkAdmin(req, res)) return;

        const inquiryId = Number(req.params.inquiryId);

        if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'お問い合わせIDが正しくありません。'
            });
        }

        const inquiry = await Inquiry.findById(inquiryId);

        if (!inquiry) {
            return res.status(404).json({
                success: false,
                message: 'お問い合わせが見つかりません。'
            });
        }

        return res.json({
            success: true,
            data: inquiry
        });

    } catch (error) {
        console.error('お問い合わせ詳細取得エラー:', error);

        return res.status(500).json({
            success: false,
            message: 'お問い合わせ詳細の取得に失敗しました。',
            errorCode: error.code || 'UNKNOWN_ERROR'
        });
    }
};

// ========================================
// 管理者：お問い合わせ対応状況更新
// PATCH /api/users/admin/inquiries/:inquiryId/status
// ========================================

exports.updateAdminInquiryStatus = async (req, res) => {
    try {
        if (!checkAdmin(req, res)) return;

        const inquiryId = Number(req.params.inquiryId);
        const { status } = req.body;

        if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'お問い合わせIDが正しくありません。'
            });
        }

        const allowedStatuses = [
            '未対応',
            '対応中',
            '対応済み'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: '対応状況が正しくありません。'
            });
        }

        // 対象のお問い合わせが存在するか確認
        const inquiry = await Inquiry.findById(inquiryId);

        if (!inquiry) {
            return res.status(404).json({
                success: false,
                message: 'お問い合わせが見つかりません。'
            });
        }

        await Inquiry.updateStatus(inquiryId, status);

        return res.json({
            success: true,
            message: 'お問い合わせの対応状況を更新しました。',
            data: {
                inquiry_id: inquiryId,
                status: status
            }
        });

    } catch (error) {
        console.error('お問い合わせ対応状況更新エラー:', error);

        return res.status(500).json({
            success: false,
            message: 'お問い合わせの対応状況の更新に失敗しました。',
            errorCode: error.code || 'UNKNOWN_ERROR'
        });
    }
};


// ========================================
// 管理者：お問い合わせへの返信
// POST /api/users/admin/inquiries/:inquiryId/reply
// ========================================

exports.replyAdminInquiry = async (req, res) => {
    try {
        // 管理者権限確認
        if (!checkAdmin(req, res)) return;

        const inquiryId = Number(req.params.inquiryId);
        const { reply } = req.body;

        // お問い合わせID確認
        if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'お問い合わせIDが正しくありません。'
            });
        }

        // 返信内容確認
        if (
            typeof reply !== 'string' ||
            !reply.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: '返信内容を入力してください。'
            });
        }

        const trimmedReply = reply.trim();

        if (trimmedReply.length > 2000) {
            return res.status(400).json({
                success: false,
                message: '返信内容は2000文字以内で入力してください。'
            });
        }

        // 対象のお問い合わせが存在するか確認
        const inquiry = await Inquiry.findById(inquiryId);

        if (!inquiry) {
            return res.status(404).json({
                success: false,
                message: 'お問い合わせが見つかりません。'
            });
        }

        // ログイン中の管理者ID
        const adminId = req.session.user.user_id;

        // 返信を保存
        const updated = await Inquiry.updateReply(
            inquiryId,
            trimmedReply,
            adminId
        );

        // 返信した学生に通知を作成
        await NotificationStatus.createPersonalNotification({
            user_id: inquiry.user_id,
            title: 'お問い合わせへの返信が届きました',
            content: `お問い合わせ「${inquiry.subject}」への管理者からの返信です。\n\n${trimmedReply}`
        });

        if (!updated) {
            return res.status(500).json({
                success: false,
                message: '返信の保存に失敗しました。'
            });
        }

        return res.json({
            success: true,
            message: 'お問い合わせに返信しました。',
            data: {
                inquiry_id: inquiryId,
                admin_reply: trimmedReply,
                replied_by: adminId
            }
        });

    } catch (error) {
        console.error('お問い合わせ返信エラー:', error);

        return res.status(500).json({
            success: false,
            message: 'お問い合わせへの返信に失敗しました。',
            errorCode: error.code || 'UNKNOWN_ERROR'
        });
    }
};


// ========================================
// 管理者：全ユーザー一覧取得（利用駅つき）
// GET /api/users
// ========================================

exports.getAllUsersForAdmin = async (req, res) => {
    try {
        const users = await User.findAllWithStation();

        return res.json({
            success: true,
            data: users
        });
    } catch (error) {
        console.error('全ユーザー一覧取得エラー:', error);
        return res.status(500).json({
            success: false,
            message: 'ユーザー一覧の取得に失敗しました。'
        });
    }
};


// ========================================
// 管理者：指定ユーザーの氏名更新
// PUT / PATCH /api/users/:userId
// ========================================

exports.updateUserByAdmin = async (req, res) => {
    try {

        const rawName = req.body.user_name ?? req.body.name;
        if (typeof rawName !== 'string' || !rawName.trim()) {
            return res.status(400).json({
                success: false,
                message: '氏名を入力してください。'
            });
        }

        const trimmedName = rawName.trim();
        if (trimmedName.length > 100) {
            return res.status(400).json({
                success: false,
                message: '氏名は100文字以内で入力してください。'
            });
        }

        const targetUserId = req.params.userId;
        await User.updateName(targetUserId, trimmedName);

        // 自分自身の氏名を更新した場合、セッション情報も更新
        if (String(req.session.user.user_id) === String(targetUserId)) {
            req.session.user.user_name = trimmedName;
        }

        SystemLog.createOperationLog({
            adminUserId: req.session?.user?.user_id,
            category: 'ユーザー管理',
            actionName: 'ユーザー氏名更新',
            targetInfo: `ユーザーID: ${targetUserId}`,
            resultStatus: '成功',
            detailMessage: `新氏名: ${trimmedName}`
        }).catch(() => {});

        return res.json({
            success: true,
            message: '氏名を更新しました。',
            data: {
                user_id: Number(targetUserId),
                user_name: trimmedName
            }
        });
    } catch (error) {
        console.error('ユーザー氏名更新エラー:', error);

        SystemLog.createOperationLog({
            adminUserId: req.session?.user?.user_id,
            category: 'ユーザー管理',
            actionName: 'ユーザー氏名更新',
            targetInfo: `ユーザーID: ${req.params.userId}`,
            resultStatus: '失敗',
            detailMessage: error.message || '氏名の更新に失敗しました。'
        }).catch(() => {});

        SystemLog.createErrorLog({
            errorCategory: 'DB接続',
            sourceName: 'PATCH /api/users/:userId',
            errorMessage: error.message || '氏名の更新に失敗しました。',
            contextInfo: `対象ユーザーID=${req.params.userId}`
        }).catch(() => {});

        return res.status(500).json({
            success: false,
            message: error.message || '氏名の更新に失敗しました。'
        });
    }
};


// ========================================
// 管理者：ユーザーアカウント削除
// DELETE /api/users/:userId
// ========================================

exports.deleteUserByAdmin = async (req, res) => {
    try {

        const targetUserId = req.params.userId;

        // ログイン中の管理者自身は誤削除できないように保護
        if (String(req.session.user.user_id) === String(targetUserId)) {
            return res.status(400).json({
                success: false,
                message: '現在ログイン中の管理者自身のアカウントは削除できません。'
            });
        }

        const deletedCount = await User.deleteById(targetUserId);
        if (deletedCount === 0) {
            return res.status(404).json({
                success: false,
                message: '削除対象のユーザーが見つかりません。'
            });
        }

        SystemLog.createOperationLog({
            adminUserId: req.session?.user?.user_id,
            category: 'ユーザー管理',
            actionName: 'ユーザーアカウント削除',
            targetInfo: `ユーザーID: ${targetUserId}`,
            resultStatus: '成功',
            detailMessage: 'アカウント削除完了'
        }).catch(() => {});

        return res.json({
            success: true,
            message: 'ユーザーアカウントを削除しました。'
        });
    } catch (error) {
        console.error('ユーザー削除エラー:', error);

        SystemLog.createOperationLog({
            adminUserId: req.session?.user?.user_id,
            category: 'ユーザー管理',
            actionName: 'ユーザーアカウント削除',
            targetInfo: `ユーザーID: ${req.params.userId}`,
            resultStatus: '失敗',
            detailMessage: error.message || 'ユーザーアカウントの削除に失敗しました。'
        }).catch(() => {});

        SystemLog.createErrorLog({
            errorCategory: 'DB接続',
            sourceName: 'DELETE /api/users/:userId',
            errorMessage: error.message || 'ユーザーアカウントの削除に失敗しました。',
            contextInfo: `対象ユーザーID=${req.params.userId}`
        }).catch(() => {});

        return res.status(500).json({
            success: false,
            message: 'ユーザーアカウントの削除に失敗しました。'
        });
    }
};