-- ============================================================================
-- عرش الحصون — D1 / SQLite Database Schema (v1.0.0)
-- متوافق بالكامل مع Cloudflare D1 (SQLite 3) وقواعد الإصدار v3.19.1
-- ملاحظة: لا يحتوي على أي أسرار أو بيانات شخصية حقيقية.
-- التطبيق: wrangler d1 execute arsh_al_husooun_db --remote --file=./schema.sql
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1) المستخدمون والحسابات (لاعبون حقيقيون فقط — بدون حسابات AI مموّهة)
CREATE TABLE IF NOT EXISTS users (
  id                TEXT PRIMARY KEY,              -- UUID أو مُعرّف داخلي
  player_num        INTEGER UNIQUE,                -- رقم اللاعب داخل العالم (1..N)
  display_name      TEXT NOT NULL,                 -- اسم المملكة الظاهر
  kingdom_color     TEXT NOT NULL DEFAULT '#2570e8',
  email             TEXT UNIQUE,                   -- NULL لحساب الضيف قبل الترقية
  email_verified    INTEGER NOT NULL DEFAULT 0,    -- 0 أو 1
  auth_provider     TEXT NOT NULL DEFAULT 'guest', -- guest | email_otp | huawei | google
  provider_sub      TEXT,                          -- مُعرّف الحساب لدى Huawei ID / Google
  role              TEXT NOT NULL DEFAULT 'player',-- player | mod | admin
  gems              INTEGER NOT NULL DEFAULT 0,    -- محفوظ عبر المواسم
  gold              REAL NOT NULL DEFAULT 200,     -- يُعاد إلى 200 عند بداية كل موسم
  total_gold        REAL NOT NULL DEFAULT 200,
  tax_next_at       INTEGER NOT NULL DEFAULT 0,    -- طابع زمني (ms) لقفل الجباية 12 ساعة
  active_loadout    TEXT NOT NULL DEFAULT 'attack',-- attack | defense | production | speed
  castle_theme      TEXT NOT NULL DEFAULT 'royal', -- royal | desert | obsidian | emerald
  upgrade_def       INTEGER NOT NULL DEFAULT 0,
  upgrade_gen       INTEGER NOT NULL DEFAULT 0,
  upgrade_atk       INTEGER NOT NULL DEFAULT 0,
  loadouts_json     TEXT NOT NULL DEFAULT '{}',    -- خريطة الخانات الست لكل تشكيلة من التشكيلات الأربع
  last_economy_at   INTEGER NOT NULL DEFAULT 0,    -- آخر لحظة احتساب كسول للذهب والجنود
  muted_until       INTEGER NOT NULL DEFAULT 0,    -- وقت انتهاء الكتم الإداري للدردشة (ms)
  is_banned         INTEGER NOT NULL DEFAULT 0,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_provider_sub
  ON users(auth_provider, provider_sub)
  WHERE provider_sub IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_muted ON users(muted_until) WHERE muted_until > 0;

-- 2) الجلسات الموقّعة ورموز التحديث (يدعم إبطال الجلسات)
CREATE TABLE IF NOT EXISTS sessions (
  id                TEXT PRIMARY KEY,              -- jti للـ Token الموقّع
  user_id           TEXT NOT NULL,
  token_hash        TEXT NOT NULL UNIQUE,          -- SHA-256 للرمز (لا نخزن الرمز الخام)
  device_label      TEXT,
  ip_hash           TEXT,                          -- تجزئة مملّحة للحماية من الإساءة دون تخزين IP خام
  expires_at        INTEGER NOT NULL,
  revoked_at        INTEGER,
  created_at        INTEGER NOT NULL,
  last_seen_at      INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- 3) المواسم (دورة 30 يوماً تلقائية مع سجل الأبطال)
CREATE TABLE IF NOT EXISTS seasons (
  season_number     INTEGER PRIMARY KEY,
  world_seed        INTEGER NOT NULL DEFAULT 20261229,
  started_at        INTEGER NOT NULL,
  ends_at           INTEGER NOT NULL,              -- started_at + 30 * 24 * 60 * 60 * 1000
  status            TEXT NOT NULL DEFAULT 'active',-- active | ended
  champion_user_id  TEXT,
  champion_name     TEXT,
  champion_guild_id TEXT,
  champion_guild_tag TEXT,
  champion_power    INTEGER NOT NULL DEFAULT 0,
  champion_castles  INTEGER NOT NULL DEFAULT 0,
  top_guild_name    TEXT,
  top_guild_tag     TEXT,
  ended_at          INTEGER,
  FOREIGN KEY (champion_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_seasons_status ON seasons(status);

-- 4) القلاع (10,000 قلعة على خريطة العالم ذات البذرة الثابتة 20261229)
CREATE TABLE IF NOT EXISTS castles (
  season_number     INTEGER NOT NULL,
  castle_id         INTEGER NOT NULL,              -- 0..9999
  owner_user_id     TEXT,                          -- NULL = محايدة
  castle_type       INTEGER NOT NULL DEFAULT 0,    -- 0 عادية | 1 كبيرة | 2 كبرى | 3 عاصمة
  level             INTEGER NOT NULL DEFAULT 1,    -- 1..200
  troops            REAL NOT NULL DEFAULT 0,
  x                 REAL NOT NULL,
  z                 REAL NOT NULL,
  biome             INTEGER NOT NULL DEFAULT 0,
  is_capital        INTEGER NOT NULL DEFAULT 0,
  last_accrual_at   INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL,
  PRIMARY KEY (season_number, castle_id),
  FOREIGN KEY (season_number) REFERENCES seasons(season_number) ON DELETE CASCADE,
  FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_castles_season_owner ON castles(season_number, owner_user_id);
CREATE INDEX IF NOT EXISTS idx_castles_season_level ON castles(season_number, level DESC);

-- 5) المسيرات العسكرية والاستكشافات (توقيت عبر الجسور الـ 86 + حسْم موثوق على الخادم)
CREATE TABLE IF NOT EXISTS marches (
  id                TEXT PRIMARY KEY,
  season_number     INTEGER NOT NULL,
  attacker_user_id  TEXT NOT NULL,
  from_castle_id    INTEGER NOT NULL,
  to_castle_id      INTEGER NOT NULL,
  troops_sent       INTEGER NOT NULL,
  is_scout          INTEGER NOT NULL DEFAULT 0,    -- 1 = كشف سريع
  is_boosted        INTEGER NOT NULL DEFAULT 0,
  route_bridges_json TEXT NOT NULL DEFAULT '[]',   -- مُعرّفات الجسور المستخدمة ضمن الجسور الـ 86
  distance          REAL NOT NULL,
  departed_at       INTEGER NOT NULL,
  arrives_at        INTEGER NOT NULL,
  status            TEXT NOT NULL DEFAULT 'in_flight', -- in_flight | resolved | cancelled
  result_json       TEXT,                          -- نتيجة المعركة (أُسرِت/صمدت، متبقي، جواهر)
  resolved_at       INTEGER,
  FOREIGN KEY (season_number) REFERENCES seasons(season_number) ON DELETE CASCADE,
  FOREIGN KEY (attacker_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_marches_status_arrive ON marches(status, arrives_at);
CREATE INDEX IF NOT EXISTS idx_marches_attacker ON marches(season_number, attacker_user_id);
CREATE INDEX IF NOT EXISTS idx_marches_target ON marches(season_number, to_castle_id, status);

-- 6) مخزون العتاد (6 خانات، 24 قطعة، مستوى 1..10 — محفوظ عبر المواسم)
CREATE TABLE IF NOT EXISTS equipment_inventory (
  user_id           TEXT NOT NULL,
  gear_id           TEXT NOT NULL,                 -- يطابق GEAR_CATALOG في rules.js
  level             INTEGER NOT NULL DEFAULT 1,    -- 1..10
  acquired_at       INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL,
  PRIMARY KEY (user_id, gear_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_equip_user ON equipment_inventory(user_id);

-- 7) النقابات (محفوظة عبر المواسم)
CREATE TABLE IF NOT EXISTS guilds (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL UNIQUE,          -- حتى 22 حرفاً
  tag               TEXT NOT NULL UNIQUE,          -- حتى 4 أحرف
  emblem            TEXT NOT NULL DEFAULT '🛡️',
  color             TEXT NOT NULL DEFAULT '#2570e8',
  motto             TEXT NOT NULL DEFAULT '',      -- حتى 60 حرفاً
  privacy           TEXT NOT NULL DEFAULT 'open',  -- open | invite
  leader_user_id    TEXT NOT NULL,
  max_members       INTEGER NOT NULL DEFAULT 50,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL,
  FOREIGN KEY (leader_user_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_guilds_privacy ON guilds(privacy);

-- 8) أعضاء النقابات
CREATE TABLE IF NOT EXISTS guild_members (
  guild_id          TEXT NOT NULL,
  user_id           TEXT NOT NULL UNIQUE,          -- لاعب واحد في نقابة واحدة فقط
  role              TEXT NOT NULL DEFAULT 'member',-- leader | officer | member
  joined_at         INTEGER NOT NULL,
  PRIMARY KEY (guild_id, user_id),
  FOREIGN KEY (guild_id) REFERENCES guilds(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_guild_members_guild ON guild_members(guild_id);

-- 9) رسائل الدردشة الفورية (غرفة عالمية + غرفة خاصة لكل نقابة — تاريخ محدود)
CREATE TABLE IF NOT EXISTS chat_messages (
  id                TEXT PRIMARY KEY,
  room_key          TEXT NOT NULL,                 -- 'global' أو 'guild:<guild_id>'
  sender_user_id    TEXT NOT NULL,
  sender_name       TEXT NOT NULL,
  sender_guild_tag  TEXT NOT NULL DEFAULT '',
  body              TEXT NOT NULL,                 -- بعد الفلترة والتطهير (حد أقصى 280 حرفاً)
  is_deleted        INTEGER NOT NULL DEFAULT 0,
  created_at        INTEGER NOT NULL,
  FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_chat_room_time ON chat_messages(room_key, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_sender ON chat_messages(sender_user_id, created_at DESC);

-- 10) بلاغات الإساءة والإشراف (الدردشة والأسماء والسلوك)
CREATE TABLE IF NOT EXISTS moderation_reports (
  id                TEXT PRIMARY KEY,
  reporter_user_id  TEXT NOT NULL,
  target_user_id    TEXT,
  message_id        TEXT,
  room_key          TEXT,
  reason            TEXT NOT NULL,                 -- spam | abuse | cheat | name | other
  details           TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'open',  -- open | reviewed | actioned | dismissed
  reviewed_by       TEXT,
  created_at        INTEGER NOT NULL,
  resolved_at       INTEGER,
  FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (message_id) REFERENCES chat_messages(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON moderation_reports(status, created_at DESC);

-- 11) سجل التدقيق الأمني ومكافحة الغش (Audit Log)
CREATE TABLE IF NOT EXISTS audit_log (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type        TEXT NOT NULL,                 -- auth | attack | capture | upgrade | tax | gem_drop | season_reset | guild | mod | anti_cheat
  actor_user_id     TEXT,
  season_number     INTEGER,
  entity_type       TEXT,                          -- castle | march | guild | user | message | season
  entity_id         TEXT,
  payload_json      TEXT NOT NULL DEFAULT '{}',
  created_at        INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_time ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_log(actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_type ON audit_log(event_type, created_at DESC);

-- جدول مساعد لحظر اللاعبين في الدردشة (Per-user Block List)
CREATE TABLE IF NOT EXISTS user_blocks (
  blocker_user_id   TEXT NOT NULL,
  blocked_user_id   TEXT NOT NULL,
  created_at        INTEGER NOT NULL,
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  FOREIGN KEY (blocker_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (blocked_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- صف الموسم الأول الافتراضي (يمكن تنفيذه عند التهيئة الأولى)
INSERT OR IGNORE INTO seasons (
  season_number, world_seed, started_at, ends_at, status
) VALUES (
  1,
  20261229,
  strftime('%s', 'now') * 1000,
  strftime('%s', 'now') * 1000 + 2592000000,
  'active'
);
