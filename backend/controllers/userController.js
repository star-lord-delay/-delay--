// 利用駅設定、定期券管理
const User = require('../models/User');
const UserStation = require('../models/UserStation');
const CommuterPass = require('../models/CommuterPass');

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'ユーザーが見つかりません。' });
    }
    delete user.password_hash;
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStations = async (req, res) => {
  try {
    res.json({ success: true, data: await UserStation.findByUserId(req.params.userId) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addStation = async (req, res) => {
  try {
    const { stationId } = req.body;
    if (!stationId) {
      return res.status(400).json({ success: false, message: 'stationId は必須です。' });
    }
    const userStationId = await UserStation.add(req.params.userId, stationId);
    res.status(201).json({ success: true, data: { userStationId } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCommuterPasses = async (req, res) => {
  try {
    res.json({
      success: true,
      data: await CommuterPass.findByUserId(req.params.userId)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// 管理者：学生一覧取得
exports.getStudents = async (req, res) => {
  try {
    // セッション確認用
console.log('学生一覧APIのセッション:', req.session);
console.log('ログインユーザー:', req.session.user);
console.log('学生一覧APIのセッションID:', req.sessionID);
    // 管理者かどうか確認
    if (!req.session.user || Number(req.session.user.role_id) !== 2) {
      return res.status(403).json({
        success: false,
        message: '管理者のみ利用できます。'
      });
    }

    // 学生一覧を取得
    const students = await User.findAllStudents();

    return res.json({
      success: true,
      data: students
    });

  } catch (error) {
    console.error('学生一覧取得エラー:', error.message);

    return res.status(500).json({
      success: false,
      message: '学生一覧の取得に失敗しました。'
    });
  }
};
