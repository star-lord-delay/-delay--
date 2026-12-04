const Dashboard = require('../models/Dashboard');
const fs = require('fs');
const path = require('path');

//水郡線時刻表js読み込み//
let suigunData = {};
try {
  const suigunPath = path.join(__dirname, '../time_data/suigun_timetable.json');
  if (fs.existsSync(suigunPath)) {
    suigunData = JSON.parse(fs.readFileSync(suigunPath, 'utf8'));
  }
} catch (error) {
  console.error("水郡線時刻表の読み込みに失敗しました", error);
}

// 水戸線時刻表js読み込み //
let mitoData = {};
try {
  const mitoPath = path.join(__dirname, '../time_data/mito_timetable.json');
  if (fs.existsSync(mitoPath)) {
    mitoData = JSON.parse(fs.readFileSync(mitoPath, 'utf8'));
  }
} catch (error) {
  console.error("水戸線時刻表の読み込みに失敗しました", error);
}

const getUserId = (req) => {
  const id = req.session?.user?.user_id || req.session?.userId;
  return id ? Number(id) : null;
};

exports.getStation = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.json({
        success: true,
        stationName: '土浦',
        station_name: '土浦',
        station: '土浦'
      });
    }
    const stationData = await Dashboard.getStation(userId);
    const name = (stationData && stationData.station_name) ? stationData.station_name : '土浦';
    res.json({ 
      success: true, 
      stationName: name,
      station_name: name,
      station: name
    });
  } catch (error) {
    next(error);
  }
};

exports.saveStation = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, message: 'ログインが必要です。' });
    }
    const station = req.body.station || req.body.stationName;
    if (typeof station !== 'string' || station.trim() === '') {
      return res.status(400).json({ success: false, message: 'station は必須です。' });
    }
    const savedStation = station.trim();
    await Dashboard.saveStation(userId, savedStation);
    res.json({ success: true, station: savedStation });
  } catch (error) {
    next(error);
  }
};

exports.getBusSchedule = async (req, res, next) => {
  try {
    const station = req.query.station;
    const delayMinutes = req.query.delay || 0;
    const delay = Number(delayMinutes);

    if (typeof station !== 'string' || station.trim() === '' || !Number.isFinite(delay) || delay < 0) {
      return res.status(400).json({
        success: false,
        message: 'station と0以上の delayMinutes が必要です。'
      });
    }

    const now = new Date();
    const isHoliday = [0, 6].includes(now.getDay());
    const weekday = isHoliday ? 'holiday' : 'weekday';

    //現在時刻//
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    let currentTimeStr = req.query.testTime || `${hours}:${minutes}`;
    
    //利用駅の時刻表//
    let trainTime = "--:--";
    let arriveTime = "計算中";

    //日本語の駅名をローマ字返還//
    const stationMap = {
      //常磐線//
      "取手": "Toride", "藤代": "Fujishiro", "龍ケ崎市": "Ryugasakishi", "牛久": "Ushiku",
      "ひたち野うしく": "Hitachinoushiku", "荒川沖": "Arakawaoki", "土浦": "Tsuchiura",
      "神立": "Kandatsu", "高浜": "Takahama", "石岡": "Ishioka", "羽鳥": "Hatori",
      "友部": "Tomobe", "内原": "Uchihara", "赤塚": "Akatsuka",
      "勝田": "Katsuta", "佐和": "Sawa", "東海": "Tokai", "大甕": "Omika",
      "常陸多賀": "HitachiTaga", "日立": "Hitachi", "小木津": "Ogitsu", "十王": "Juo",
      "高萩": "Takahagi", "南中郷": "Minaminakago", "磯原": "Isohara", "大津港": "Otsuko",
      //水郡線//
      "常陸青柳": "Hitachiaoyagi", "常陸津田": "Hitachitsuda", "後台": "Godai",
      "下菅谷": "Shimosugaya", "中菅谷": "Nakasugaya", "上菅谷": "Kamisugaya",
      "常陸鴻巣": "Hitachikonosu", "瓜連": "Urizura", "静": "Shizu", "常陸大宮": "Hitachiomiya",
      "玉川村": "Tamagawamura", "野上原": "Nogamihara", "山方宿": "Yamagatajuku",
      "中舟生": "Nakafunyu", "下小川": "Shimoogawa", "西金": "Saigane",
      "上小川": "Kamiogawa", "袋田": "Fukuroda", "常陸大子": "Hitachidaigo", "下野宮": "Shimonomiya",
      "南酒出": "Minamisakaide", "額田": "Nukada", "河合": "Kawai", "谷河原": "Yagawara", "常陸太田": "Hitachiota",
      // 水戸線 //
      "宍戸": "Shishido", "笠間": "Kasama", "稲田": "Inada", "福原": "Fukuhara",
      "羽黒": "Haguro", "岩瀬": "Iwase", "大和": "Yamato", "新治": "Niihari",
      "下館": "Shimodate", "玉戸": "Tamado", "川島": "Kawashima", "東結城": "Higashiyuki",
      "結城": "Yuki", "小田林": "Otabayashi"
    };

    //各駅から水戸駅までの時間//
    const travelTimeMap = {
      //常磐線//
      "取手": 75, "藤代": 70, "龍ケ崎市": 65, "牛久": 60,
      "ひたち野うしく": 55, "荒川沖": 50, "土浦": 45, "神立": 40,
      "高浜": 35, "石岡": 30, "羽鳥": 25, "友部": 15,
      "内原": 10, "赤塚": 6, "勝田": 6, "佐和": 10,
      "東海": 15, "大甕": 23, "常陸多賀": 28, "日立": 33,
      "小木津": 38, "十王": 43, "高萩": 50, "南中郷": 55,
      "磯原": 60, "大津港": 65,
      //水郡線//
      "常陸青柳": 5, "常陸津田": 8, "後台": 11, "下菅谷": 14, "中菅谷": 16, "上菅谷": 18,
      "常陸鴻巣": 23, "瓜連": 26, "静": 30, "常陸大宮": 34, "玉川村": 40, "野上原": 43,
      "山方宿": 47, "中舟生": 52, "下小川": 55, "西金": 60, "上小川": 65, "袋田": 70,
      "常陸大子": 75, "下野宮": 82, "南酒出": 23, "額田": 26, "河合": 30, "谷河原": 33, "常陸太田": 38,
      // 水戸線
      "宍戸": 20, "笠間": 25, "稲田": 30, "福原": 35, "羽黒": 40, "岩瀬": 45, 
      "大和": 50, "新治": 55, "下館": 60, "玉戸": 65, "川島": 70, "東結城": 75,
      "結城": 80, "小田林": 85
    };


    const trimStation = station.trim();
    const travelMins = travelTimeMap[trimStation] || 40;
    const romajiStation = stationMap[trimStation];

    //路線と上り下り判定//
    const suigunStations = [
      "常陸青柳", "常陸津田", "後台", "下菅谷", "中菅谷", "上菅谷", "常陸鴻巣", "瓜連", "静", "常陸大宮", 
      "玉川村", "野上原", "山方宿", "中舟生", "下小川", "西金", "上小川", "袋田", "常陸大子", "下野宮",
      "南酒出", "額田", "河合", "谷河原", "常陸太田"
    ];
    const mitoStations = [
      "宍戸", "笠間", "稲田", "福原", "羽黒", "岩瀬", "大和", "新治", "下館", "玉戸", "川島", "東結城", "結城", "小田林"
    ]
    const jobanInboundStations = [
      "勝田", "佐和", "東海", "大甕", "常陸多賀", "日立", "小木津", "十王", "高萩", "南中郷", "磯原", "大津港"
    ];

    let candidatesList = [];

    //水郡線が選択されている場合//
    if (suigunStations.includes(trimStation) || mitoStations.includes(trimStation)) {
      const timetableData = suigunStations.includes(trimStation) ? suigunData : mitoData;
      if (timetableData[trimStation]) {
        const timetable = timetableData[trimStation];
        const futureTrains = timetable.filter(tTime => tTime >= currentTimeStr);
        const nextTrain = futureTrains.slice(0, 4);
// 遅延計算 //
      for (const tTime of nextTrain) {
        const [tH, tM] = tTime.split(':').map(Number);
        //水戸駅到着時刻
        const arriveMins = (tH * 60) + tM + travelMins + delay;
        const aH = Math.floor(arriveMins / 60) % 24;
        const aM = arriveMins % 60;
        const aTime = `${String(aH).padStart(2, '0')}:${String(aM).padStart(2, '0')}`;

        // バス判定（水戸着　+５分）
        const busBoardMins = arriveMins + 5;
        const bH = Math.floor(busBoardMins / 60) % 24;
        const bM = busBoardMins % 60;
        const busBoardTime = `${String(bH).padStart(2, '0')}:${String(bM).padStart(2, '0')}`;

        const schedule = await Dashboard.findNextBus(trimStation, weekday, delay, busBoardTime);
        const rawTime = schedule ? (schedule.bus_departure_time || schedule.busTime || schedule.adjusted_arrival_time) : null;
        let fBusTime = rawTime ? String(rawTime).slice(0, 5) : "利用できるバスがありません";

        if (fBusTime !== "利用できるバスがありません" && fBusTime < busBoardTime) {
          fBusTime = "利用できるバスがありません";
        }
        candidatesList.push({ trainTime: tTime, arriveTime: aTime, busTime: fBusTime});
      }
    }
  }
  //常磐線が選択されている場合//
  else {
    const timeEndpoint = process.env.TRAIN__JOBAN_TIME_API_URL;
    const apiKey = process.env.TRAIN__JOBAN_TIME_API_KEY;
    //　路線ID切り替え //
    const railwayId = "JR-East.Joban";
    let direction = jobanInboundStations.includes(trimStation) ? "Inbound" : "Outbound";

    //現在時刻から電車を4本取得し、それぞれもバスを計算//
    if (timeEndpoint && apiKey && romajiStation) {
      try {
        // APIリクエストURLの作成 //
        let targetUrl = `${timeEndpoint}?odpt:railway=odpt.Railway:${railwayId}&odpt:station=odpt.Station:${railwayId}.${romajiStation}&odpt:railDirection=odpt.RailDirection:${direction}&acl:consumerKey=${apiKey}`;

        const timeRes = await fetch(targetUrl);
        let timeData = [];
        if (timeRes.ok) {
          timeData = await timeRes.json();
          console.log("【JRからのデータ：常磐線時刻表】", JSON.stringify(timeData, null, 2));
        } 
        if (!timeData || timeData.length === 0) {
          console.log("【JRからのデータ：常磐線時刻表】: 取得失敗");
          const fallbackUrl = `${timeEndpoint}?odpt:railway=odpt.Railway:${railwayId}&odpt:station=odpt.Station:${railwayId}.${romajiStation}&acl:consumerKey=${apiKey}`;
          const fbRes = await fetch(fallbackUrl);
          if (fbRes.ok) {
            timeData = await fbRes.json();
          }
        }

        let combinedTimetable = [];

        if (timeData && timeData.length > 0) {
          const targetTimetableObj = timeData.find(d =>
            d["odpt:calendar"] && d["odpt:calendar"].includes(isHoliday ? "Holiday" : "Weekday")
          ) || timeData[0];

          // 特急（LimitedExpress）を除外したい場合はここでフィルタリング可能
          combinedTimetable = (targetTimetableObj["odpt:stationTimetableObject"] || []).filter(
            t => t["odpt:trainType"] !== "odpt.TrainType:JR-East.LimitedExpress"
          );
        }

        // 友部・内原・赤塚の場合、mito_timetable.json にある水戸線直通便も合体する
        if (Array.isArray(mitoData[trimStation])) {
          mitoData[trimStation].forEach(depTime => {
            combinedTimetable.push({ "odpt:departureTime": depTime });
          });
        }

        // 重複を除いて発車時刻順にソート
        const uniqueMap = new Map();
        combinedTimetable.forEach(t => {
          const dep = t["odpt:departureTime"];
          if (dep && !uniqueMap.has(dep)) {
            uniqueMap.set(dep, t);
          }
        });
        const timetable = Array.from(uniqueMap.values()).sort((a, b) =>
          a["odpt:departureTime"].localeCompare(b["odpt:departureTime"])
        );

        if (timetable.length > 0) {
          const futureTrains = timetable.filter(t => t["odpt:departureTime"] >= currentTimeStr);
          const nextTrain = futureTrains.slice(0, 4);

            for (const train of nextTrain) {
              const tTime = train["odpt:departureTime"];
              const [tH, tM] = tTime.split(':').map(Number);

              const arriveMins = (tH * 60) + tM + travelMins + delay;
              const aH = Math.floor(arriveMins / 60) % 24;
              const aM = arriveMins % 60;
              const aTime = `${String(aH).padStart(2, '0')}:${String(aM).padStart(2, '0')}`;

              const busBoardMins = arriveMins + 5;
              const bH = Math.floor(busBoardMins / 60) % 24;
              const bM = busBoardMins % 60;
              const busBoardTime = `${String(bH).padStart(2, '0')}:${String(bM).padStart(2, '0')}`;

              const schedule = await Dashboard.findNextBus(station.trim(), weekday, delay, busBoardTime);
              const rawTime = schedule ? (schedule.bus_departure_time || schedule.bus_time || schedule.adjusted_arrival_time) : null;
              let fBusTime = rawTime ? String(rawTime).slice(0, 5) : "利用できるバスがありません";

              if (fBusTime !== "利用できるバスがありません" && fBusTime < busBoardTime) {
                fBusTime = "利用できるバスがありません";
              }

              candidatesList.push({
                trainTime: tTime,
                arriveTime: aTime,
                busTime: fBusTime
              });
            }
        }
      } catch (error) {
        console.error("運行情報APIの取得に失敗しました", error);
      }
    }
  }

    //推奨データ設定//
    let recommendTrain = "--:--";
    let recommendBus = "利用できるバスがありません";
    let isLate = false;
    let alertMessage = "";
    const cutoffTime = "08:50";

    if (candidatesList.length > 0) {
      recommendTrain = candidatesList[0].trainTime;
      recommendBus = candidatesList[0].busTime;

      if ((recommendTrain > cutoffTime) || recommendBus === "利用できるバスがありません") {
        isLate = true;
        alertMessage = "スクールバスに間に合いません";
      }
    }

    if (currentTimeStr >= "10:00") {
      recommendBus = "利用できるバスがありません";
      isLate = true;
      alertMessage = "";
    }

    res.json({
      success: true,
      recommendTrain: recommendTrain,
      recommendBus: recommendBus,
      isLate: isLate,
      alertMessage: alertMessage,
      candidates: candidatesList.length > 0 ? candidatesList : [{ trainTime: "--:--", arriveTime: "計算中", busTime: "利用できるバスがありません" }]
    });
  } catch (error) {
    next(error);
  }
};

//常磐線遅延情報//
exports.getTrainStatus = async (req, res, next) => {
  const baseUrl = process.env.TRAIN__JOBAN_DELAY_API_URL;
  const apiKey = process.env.TRAIN__JOBAN_DELAY_API_KEY;
  const testDelay = req.query.testDelay ? parseInt(req.query.testDelay, 10) : null;

  try {
    let delayMinutes = 0;
    let statusMessage = "常磐線は平常運転です。";

    if (apiKey) {
      const targetUrl = `${baseUrl}?odpt:railway=odpt.Railway:JR-East.Joban&acl:consumerKey=${apiKey}`;
      const response = await fetch(targetUrl);
      if (response.ok) {
        const trains = await response.json();
        console.log("【JRからのデータ：常磐線遅延】", JSON.stringify(trains, null, 2));
        let maxDelaySeconds = 0;
        if (Array.isArray(trains)) {
          for (const train of trains) {
            if (train["odpt:delay"] && train["odpt:delay"] > maxDelaySeconds) {
              maxDelaySeconds = train["odpt:delay"];
            }
          }
        }
        delayMinutes = Math.floor(maxDelaySeconds / 60);
      }
    }

    if (testDelay !== null) {
      delayMinutes = testDelay;
      statusMessage = `常磐線は${delayMinutes}分遅れています。`;
    } else if (delayMinutes > 0) {
      statusMessage = `常磐線は${delayMinutes}分遅れています。`;
    }

    res.json({ success: true, delayMinutes: delayMinutes, infoText: statusMessage });
  } catch (error) {
    res.json({ success: true, delayMinutes: testDelay !== null ? testDelay : 0, infoText: testDelay !== null ? `【テスト】${testDelay}分遅延` : "情報取得エラー（平常運転と仮定）"
    });
  }
};

//水郡線遅延情報//
exports.getSuigunStatus = async (req, res, next) => {
  const baseUrl = process.env.TRAIN__SUIGUN_DELAY_API_URL;
  const apiKey = process.env.TRAIN__SUIGUN_DELAY_API_KEY;
  const testDelay = req.query.testDelay ? parseInt(req.query.testDelay, 10) : null;

  try {
    let delayMinutes = 0;
    let statusMessage = "平常運転です。";

    if (baseUrl && apiKey) {
      const targetUrl = `${baseUrl}?odpt:railway=odpt.Railway:JR-East.Suigun&acl:consumerKey=${apiKey}`;
      const response = await fetch(targetUrl);

      if (response.ok) {
        const infoData = await response.json();
        console.log("【JRからのデータ：水郡線遅延】", JSON.stringify(infoData, null, 2));
        if (infoData.length > 0 && infoData[0]["odpt:trainInformationText"]) {
          const rawText = infoData[0]["odpt:trainInformationText"].ja;
          const match = rawText.match(/(\d+)分遅れ/);

          if (match) {
            delayMinutes = parseInt(match[1], 10);
          }
        }
      } 
    }

    if (testDelay !== null) {
      delayMinutes = testDelay;
      statusMessage = `水郡線は${delayMinutes}分遅れています。`;
    } else if (delayMinutes > 0) {
      statusMessage = `水郡線は${delayMinutes}分遅れています。`;
    }
    res.json({ 
      success: true,
      delayMinutes: delayMinutes, 
      infoText: statusMessage,
      isCanceled: false,
      alertMessage: ""
    });
  } catch (error) {
    res.json({
      success: true, 
      delayMinutes: testDelay !== null ? testDelay : 0, 
      infoText: testDelay !== null ? `【テスト】${testDelay}分遅延` : "情報取得エラー（平常運転と仮定）", 
      isCanceled: false, 
      alertMessage: ""
    })
  }
}

// 水戸線遅延情報 //
exports.getMitoStatus = async (req, res, next) => {
  // 遅延がテキスト形式のため水郡線と同じ処理を行う//
  const baseUrl = process.env.TRAIN__SUIGUN_DELAY_API_URL;
  const apiKey = process.env.TRAIN__JOBAN_DELAY_API_KEY;
  const testDelay = req.query.testDelay ? parseInt(req.query.testDelay, 10) : null;

  try {
    let delayMinutes = 0;
    let statusMessage = "平常運転です。";

    if (baseUrl && apiKey) {
      const targetUrl = `${baseUrl}?odpt:railway=odpt.Railway:JR-East.Mito&acl:consumerKey=${apiKey}`;
      const response = await fetch(targetUrl);

      if (response.ok) {
        const infoData = await response.json();
        console.log("【JRからのデータ：水戸線遅延】", JSON.stringify(infoData, null, 2));
        if (infoData.length > 0 && infoData[0]["odpt:trainInformationText"]) {
          const rawText = infoData[0]["odpt:trainInformationText"].ja;
          const match = rawText.match(/(\d+)分遅れ/);
          if (match) {
            delayMinutes = parseInt(match[1], 10);
          }
        }
      }
    }
    if (testDelay !== null) {
      delayMinutes = testDelay;
      statusMessage = `水戸線は${delayMinutes}分遅れています。`;
    }  else if (delayMinutes > 0) {
      statusMessage = `水戸線は${delayMinutes}分遅れています。`;
    }
    res.json({
      success: true,
      delayMinutes: delayMinutes,
      infoText: statusMessage,
      isCanceled: false,
      alertMessage: ""
    });
  } catch (error) {
    res.json({
      success: true,
      delayMinutes: testDelay !== null ? testDelay : 0,
      infoText: "情報取得エラー",
    });
  }
}