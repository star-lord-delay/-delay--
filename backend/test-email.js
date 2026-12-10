
require('dotenv').config();

const transporter = require('./config/email');

async function testEmail() {
    try {
        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.EMAIL_USER,
            subject: '安心通学ナビ OTP送信テスト',
            text: 'メール送信テストに成功しました！'
        });

        console.log('メール送信成功！');
    } catch (error) {
        console.error('メール送信失敗:', error);
    }
}

testEmail();
