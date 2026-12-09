//  bus_tbl　バステーブル
const pool = require('../config/database');

// 通常時のデフォルト時刻表
const DEFAULT_BUS_TIMES = [
  '08:00:00',
  '08:15:00',
  '08:25:00',
  '08:40:00',
  '08:50:00',
  '09:05:00',
  '09:10:00'
];

let cachedPkCol = null;
let scheduleTypeColReady = false;

async function ensureTableSchema(executor = pool) {
  const [cols] = await executor.query('SHOW COLUMNS FROM bus_tbl');

  if (!cachedPkCol) {
    const pk = cols.find(c => c.Key === 'PRI') || cols.find(c => c.Field !== 'bus_time' && c.Field !== 'schedule_type');
    cachedPkCol = pk ? pk.Field : 'bus_id';
  }

  if (!scheduleTypeColReady) {
    const hasTypeCol = cols.some(c => c.Field === 'schedule_type');
    if (!hasTypeCol) {
      await executor.query(
        "ALTER TABLE bus_tbl ADD COLUMN schedule_type VARCHAR(30) NOT NULL DEFAULT '通常ダイヤ'"
      );
    }
    scheduleTypeColReady = true;
  }

  return cachedPkCol;
}

function formatRows(rows, pkCol) {
  return rows.map((row, idx) => {
    const idVal = row[pkCol] ?? row.bus_id ?? row.bus_service ?? (idx + 1);
    return {
      ...row,
      bus_id: idVal,
      bus_service: idx + 1,
      schedule_type: row.schedule_type || '通常ダイヤ'
    };
  });
}

const BusSchedule = {
  async findAll() {
    const pkCol = await ensureTableSchema();
    const [rows] = await pool.query('SELECT * FROM bus_tbl ORDER BY bus_time ASC');
    return formatRows(rows, pkCol);
  },

  async findUpcoming(currentTime) {
    const pkCol = await ensureTableSchema();
    const [rows] = await pool.query('SELECT * FROM bus_tbl WHERE bus_time >= ? ORDER BY bus_time ASC', [currentTime]);
    return formatRows(rows, pkCol);
  },

  async findById(busService) {
    const pkCol = await ensureTableSchema();
    const [rows] = await pool.query(`SELECT * FROM bus_tbl WHERE \`${pkCol}\` = ?`, [busId]);
    if (!rows[0]) return undefined;
    return formatRows(rows, pkCol)[0];
  },

// 時刻配列を受け取り、時刻順に第1便・第2便…と採番し直して保存
  async replaceAllSchedule(itemList) {
    const conn = await pool.getConnection();
    try {
      const pkCol = await ensureTableSchema(conn);
      await conn.beginTransaction();
      await conn.query('DELETE FROM bus_tbl');

      const normalized = itemList.map(item =>
        typeof item === 'string'
          ? { bus_time: item, schedule_type: '通常ダイヤ' }
          : { bus_time: String(item.bus_time), schedule_type: item.schedule_type || '通常ダイヤ' }
      );

      const sorted = normalized.sort((a, b) => a.bus_time.localeCompare(b.bus_time));

      for (let i = 0; i < sorted.length; i++) {
        await conn.query(
          `INSERT INTO bus_tbl (\`${pkCol}\`, bus_time, schedule_type) VALUES (?, ?, ?)`,
          [i + 1, sorted[i].bus_time, sorted[i].schedule_type]
        );
      }

      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
    return await this.findAll();
  },

// 指定した便の時刻を更新
  async updateTime(targetId, newTime, scheduleType = '通常ダイヤ') {
    const pkCol = await ensureTableSchema();
    const [rawRows] = await pool.query('SELECT * FROM bus_tbl ORDER BY bus_time ASC');

    let targetIndex = rawRows.findIndex(r => Number(r[pkCol]) === Number(targetId));
    if (targetIndex === -1 && Number(targetId) >= 1 && Number(targetId) <= rawRows.length) {
      targetIndex = Number(targetId) - 1;
    }
    if (targetIndex === -1) return null;

    const updatedItems = rawRows.map((r, idx) =>
      idx === targetIndex
        ? { bus_time: newTime, schedule_type: scheduleType }
        : { bus_time: String(r.bus_time), schedule_type: r.schedule_type || '通常ダイヤ' }
    );
    return await this.replaceAllSchedule(updatedItems);
  },

// 新しい便を追加
  async addService(newTime, scheduleType = '通常ダイヤ') {
    await ensureTableSchema();
    const [rawRows] = await pool.query('SELECT * FROM bus_tbl ORDER BY bus_time ASC');
    const updatedItems = [
      ...rawRows.map(r => ({
        bus_time: String(r.bus_time),
        schedule_type: r.schedule_type || '通常ダイヤ'
      })),
      { bus_time: newTime, schedule_type: scheduleType }
    ];
    return await this.replaceAllSchedule(updatedItems);
  },

// 指定した便を削除
  async deleteService(targetId) {
    const pkCol = await ensureTableSchema();
    const [rawRows] = await pool.query('SELECT * FROM bus_tbl ORDER BY bus_time ASC');

    let targetIndex = rawRows.findIndex(r => Number(r[pkCol]) === Number(targetId));
    if (targetIndex === -1 && Number(targetId) >= 1 && Number(targetId) <= rawRows.length) {
      targetIndex = Number(targetId) - 1;
    }
    if (targetIndex === -1) return null;

    const filteredItems = rawRows
      .filter((_, idx) => idx !== targetIndex)
      .map(r => ({
        bus_time: String(r.bus_time),
        schedule_type: r.schedule_type || '通常ダイヤ'
      }));

    return await this.replaceAllSchedule(filteredItems);
  },

// デフォルトの時刻表を復元
  async resetToDefault() {
    const defaultItems = DEFAULT_BUS_TIMES.map(t => ({
      bus_time: t,
      schedule_type: '通常ダイヤ'
    }));
    return await this.replaceAllSchedule(defaultItems);
  }
};

module.exports = BusSchedule;
