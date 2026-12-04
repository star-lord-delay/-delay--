// inquiry_tbl
const pool = require('../config/database');

module.exports = {
    // お問い合わせをデータベースに保存
    async create(userId, inquiry) {
        const [result] = await pool.query(
            `INSERT INTO inquiry_tbl (
                user_id,
                inquiry_type,
                subject,
                message
            )
            VALUES (?, ?, ?, ?)`,
            [
                userId,
                inquiry.inquiry_type,
                inquiry.subject,
                inquiry.message
            ]
        );

        return {
            inquiry_id: result.insertId,
            user_id: userId,
            inquiry_type: inquiry.inquiry_type,
            subject: inquiry.subject,
            message: inquiry.message,
            status: '未対応'
        };
    },

    // ==============================
    // お問い合わせ送信
    // ==============================
    async submitInquiry(req, res) {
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
                message: 'お問い合わせの送信に失敗しました。'
            });
        }
    },
};