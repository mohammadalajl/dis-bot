const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'economy.db');

let db;

function getDB() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initTables();
  }
  return db;
}

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id TEXT PRIMARY KEY,
      wallet INTEGER DEFAULT 100,
      bank INTEGER DEFAULT 0,
      bank_max INTEGER DEFAULT 10000,
      daily_streak INTEGER DEFAULT 0,
      last_daily INTEGER DEFAULT 0,
      last_weekly INTEGER DEFAULT 0,
      last_monthly INTEGER DEFAULT 0,
      last_work INTEGER DEFAULT 0,
      last_beg INTEGER DEFAULT 0,
      total_earned INTEGER DEFAULT 0,
      total_lost INTEGER DEFAULT 0,
      blackjack_wins INTEGER DEFAULT 0,
      warnings TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inventory (
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      PRIMARY KEY (user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS rob_cooldowns (
      user_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      last_rob INTEGER DEFAULT 0,
      PRIMARY KEY (user_id, target_id)
    );

    CREATE TABLE IF NOT EXISTS lottery_tickets (
      user_id TEXT PRIMARY KEY,
      tickets INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS lottery_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      winner_id TEXT NOT NULL,
      prize INTEGER NOT NULL,
      drawn_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS afk (
      user_id TEXT NOT NULL,
      guild_id TEXT NOT NULL,
      reason TEXT DEFAULT '',
      since INTEGER NOT NULL,
      PRIMARY KEY (user_id, guild_id)
    );

    CREATE TABLE IF NOT EXISTS muted (
      user_id TEXT NOT NULL,
      guild_id TEXT NOT NULL,
      expires_at INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, guild_id)
    );
  `);
}

function getOrCreateUser(userId) {
  const db = getDB();
  const existing = db.prepare('SELECT * FROM users WHERE user_id = ?').get(userId);
  if (existing) return existing;

  db.prepare('INSERT INTO users (user_id) VALUES (?)').run(userId);
  return db.prepare('SELECT * FROM users WHERE user_id = ?').get(userId);
}

function updateUser(userId, changes) {
  const db = getDB();
  const keys = Object.keys(changes);
  if (keys.length === 0) return;

  const setClauses = keys.map(k => `${k} = @${k}`).join(', ');
  const params = { user_id: userId, ...changes };
  db.prepare(`UPDATE users SET ${setClauses} WHERE user_id = @user_id`).run(params);
}

function getInventory(userId) {
  return getDB().prepare('SELECT * FROM inventory WHERE user_id = ?').all(userId);
}

function addItem(userId, itemId, qty = 1) {
  const db = getDB();
  const existing = db.prepare('SELECT * FROM inventory WHERE user_id = ? AND item_id = ?').get(userId, itemId);
  if (existing) {
    db.prepare('UPDATE inventory SET quantity = quantity + ? WHERE user_id = ? AND item_id = ?').run(qty, userId, itemId);
  } else {
    db.prepare('INSERT INTO inventory (user_id, item_id, quantity) VALUES (?, ?, ?)').run(userId, itemId, qty);
  }
}

function removeItem(userId, itemId, qty = 1) {
  const db = getDB();
  const existing = db.prepare('SELECT * FROM inventory WHERE user_id = ? AND item_id = ?').get(userId, itemId);
  if (!existing) return false;
  if (existing.quantity <= qty) {
    db.prepare('DELETE FROM inventory WHERE user_id = ? AND item_id = ?').run(userId, itemId);
  } else {
    db.prepare('UPDATE inventory SET quantity = quantity - ? WHERE user_id = ? AND item_id = ?').run(qty, userId, itemId);
  }
  return true;
}

function hasItem(userId, itemId) {
  const db = getDB();
  return !!db.prepare('SELECT 1 FROM inventory WHERE user_id = ? AND item_id = ? AND quantity > 0').get(userId, itemId);
}

function getLeaderboard(limit = 10) {
  const db = getDB();
  return db.prepare('SELECT user_id, (wallet + bank) AS net_worth FROM users ORDER BY net_worth DESC LIMIT ?').all(limit);
}

function getRobCooldown(userId, targetId) {
  const db = getDB();
  const row = db.prepare('SELECT last_rob FROM rob_cooldowns WHERE user_id = ? AND target_id = ?').get(userId, targetId);
  return row ? row.last_rob : 0;
}

function setRobCooldown(userId, targetId, time) {
  const db = getDB();
  db.prepare(`
    INSERT INTO rob_cooldowns (user_id, target_id, last_rob)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, target_id) DO UPDATE SET last_rob = excluded.last_rob
  `).run(userId, targetId, time);
}

function getLotteryTickets() {
  return getDB().prepare('SELECT * FROM lottery_tickets WHERE tickets > 0').all();
}

function addLotteryTickets(userId, qty) {
  const db = getDB();
  db.prepare(`
    INSERT INTO lottery_tickets (user_id, tickets)
    VALUES (?, ?)
    ON CONFLICT(user_id) DO UPDATE SET tickets = tickets + excluded.tickets
  `).run(userId, qty);
}

function clearLottery() {
  getDB().prepare('DELETE FROM lottery_tickets').run();
}

function setAfk(userId, guildId, reason) {
  const db = getDB();
  const now = Math.floor(Date.now() / 1000);
  db.prepare(`
    INSERT INTO afk (user_id, guild_id, reason, since)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, guild_id) DO UPDATE SET reason = excluded.reason, since = excluded.since
  `).run(userId, guildId, reason, now);
}

function removeAfk(userId, guildId) {
  getDB().prepare('DELETE FROM afk WHERE user_id = ? AND guild_id = ?').run(userId, guildId);
}

function getAfk(userId, guildId) {
  return getDB().prepare('SELECT * FROM afk WHERE user_id = ? AND guild_id = ?').get(userId, guildId);
}

function addMuted(userId, guildId, expiresAt) {
  getDB().prepare(`
    INSERT INTO muted (user_id, guild_id, expires_at)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, guild_id) DO UPDATE SET expires_at = excluded.expires_at, created_at = datetime('now')
  `).run(userId, guildId, expiresAt);
}

function removeMuted(userId, guildId) {
  getDB().prepare('DELETE FROM muted WHERE user_id = ? AND guild_id = ?').run(userId, guildId);
}

function getMutedInGuild(guildId) {
  return getDB().prepare('SELECT * FROM muted WHERE guild_id = ?').all(guildId);
}

function close() {
  if (db) { db.close(); db = null; }
}

module.exports = {
  getOrCreateUser,
  updateUser,
  getInventory,
  addItem,
  removeItem,
  hasItem,
  getLeaderboard,
  getRobCooldown,
  setRobCooldown,
  getLotteryTickets,
  addLotteryTickets,
  clearLottery,
  setAfk,
  removeAfk,
  getAfk,
  addMuted,
  removeMuted,
  getMutedInGuild,
  close,
};
