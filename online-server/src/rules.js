/**
 * عرش الحصون — Authoritative Game Rules Module (v3.19.1 Parity)
 * مطابق حرفياً لمعادلات:
 *   /workspace/arsh-al-husooun/systems.js
 *   /workspace/arsh-al-husooun/continent.js
 *   /workspace/arsh-al-husooun/game.js
 *
 * جميع القواعد تُنفّذ على الخادم فقط (Authoritative Server) لمنع التلاعب بالذهب أو الجنود أو المستويات.
 */

export const WORLD_CONFIG = Object.freeze({
  WORLD_SEED: 20261229,
  TOTAL_CASTLES: 10000,
  WORLD_W: 4800,
  WORLD_D: 2880,
  GRID_COLS: 56,
  GRID_ROWS: 34,
  TOTAL_BRIDGES: 86, // 10 atlantic + 30 sea + 46 river
  BRIDGE_BREAKDOWN: Object.freeze({
    atlantic: 10,
    sea: 30,
    river: 46,
  }),
  TOTAL_TREES: 4702,
  STARTING_CASTLES_PER_PLAYER: 1,
  STARTING_CAPITAL_LEVEL: 1,
  STARTING_CAPITAL_TROOPS: 140,
  STARTING_GOLD: 200,
  STARTING_GEMS: 0,
  CASTLE_TYPE_NEUTRAL_VILLAGE: 0,
  CASTLE_TYPE_TOWN: 1,
  CASTLE_TYPE_FORTRESS: 2,
  CASTLE_TYPE_CAPITAL: 3,
});

export const MAX_CASTLE_LEVEL = 200;
export const BASE_UPGRADE_COST = 200;
export const BASE_GOLD_PER_TICK = 2; // per second at L1
export const BASE_TROOP_PER_MIN = 1.0; // per minute at L1
export const LEVEL_GROWTH_MULT = 1.3;
export const BASE_WALL_DEFENSE = 70;
export const BASE_DEFENSE_PCT_PER_LV = 30;
export const BASE_TROOP_CAP_BY_TYPE = Object.freeze({ 0: 160, 1: 220, 2: 300, 3: 400 });

export const TAX_COOLDOWN_MS = 12 * 60 * 60 * 1000; // 12 hours
export const TAX_RATE = 0.10; // 10% of current gold

export const SEASON_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const SEASON_HISTORY_LIMIT = 20;

export const MAX_GEAR_LEVEL = 10;
export const GEM_DROP_CHANCE = 0.40;
export const BASE_GEM_UPG = Object.freeze({ uncommon: 4, rare: 8, epic: 15, legendary: 26 });
export const BASE_GOLD_UPG = Object.freeze({ uncommon: 600, rare: 1200, epic: 2800, legendary: 6000 });

export const RARITY = Object.freeze({
  uncommon:  { key: 'uncommon',  label: 'غير شائع', color: '#34d399', mult: 1.0 },
  rare:      { key: 'rare',      label: 'نادر',     color: '#38bdf8', mult: 1.45 },
  epic:      { key: 'epic',      label: 'ملحمي',    color: '#c084fc', mult: 2.0 },
  legendary: { key: 'legendary', label: 'أسطوري',   color: '#fbbf24', mult: 2.8 },
});

export const SLOTS = Object.freeze([
  { key: 'helmet',    label: 'الخوذة',  icon: '⛑️', stat: 'def' },
  { key: 'armor',     label: 'الدرع',   icon: '🦺', stat: 'def' },
  { key: 'weapon',    label: 'السلاح',  icon: '⚔️', stat: 'atk' },
  { key: 'shield',    label: 'الترس',   icon: '🛡️', stat: 'def' },
  { key: 'boots',     label: 'الحذاء',  icon: '🥾', stat: 'spd' },
  { key: 'accessory', label: 'التميمة', icon: '💍', stat: 'gen' },
]);

export const LOADOUT_META = Object.freeze([
  { id: 'attack',     label: 'هجوم',  icon: '⚔️', color: '#ef4444' },
  { id: 'defense',    label: 'دفاع',  icon: '🛡️', color: '#3b82f6' },
  { id: 'production', label: 'إنتاج', icon: '🏰', color: '#10b981' },
  { id: 'speed',      label: 'سرعة',  icon: '⚡', color: '#f59e0b' },
]);

export const CASTLE_THEMES = Object.freeze([
  { id: 'royal',    name: 'الملكي الأزرق',   color: '#1e5fd6', stone: '#c6baa2' },
  { id: 'desert',   name: 'الذهبي الصحراوي', color: '#c9881b', stone: '#d4ae76' },
  { id: 'obsidian', name: 'الأوبسيديان',     color: '#6b3ec2', stone: '#2b3242' },
  { id: 'emerald',  name: 'الزمرد السلطاني', color: '#0e7a52', stone: '#cbd6c4' },
]);

export const GUILD_EMBLEMS = Object.freeze(['🛡️', '👑', '⚔️', '🌙', '⭐', '🏰']);
export const GUILD_COLORS = Object.freeze(['#2570e8', '#e53935', '#18a86b', '#eb9c17', '#9b51e0', '#0ea5e9']);

// كتالوج العتاد المطابق حرفياً لملف systems.js (24 قطعة عبر 6 خانات و4 ندرات)
export const GEAR_CATALOG = Object.freeze([
  // Helmets
  { id: 'h_iron',      slot: 'helmet',    name: 'خوذة الفارس',    rarity: 'uncommon',  atk: 2,  def: 6,  gen: 0,  spd: 1,  cost: 0,     gemCost: 0 },
  { id: 'h_azure',     slot: 'helmet',    name: 'خوذة اللازورد',  rarity: 'rare',      atk: 4,  def: 11, gen: 2,  spd: 2,  cost: 1200,  gemCost: 14 },
  { id: 'h_royal',     slot: 'helmet',    name: 'تاج الأرجوان',   rarity: 'epic',      atk: 7,  def: 16, gen: 6,  spd: 4,  cost: 3500,  gemCost: 34 },
  { id: 'h_sun',       slot: 'helmet',    name: 'إكليل العرش',    rarity: 'legendary', atk: 12, def: 24, gen: 10, spd: 6,  cost: 9000,  gemCost: 78 },
  // Armor
  { id: 'a_chain',     slot: 'armor',     name: 'زرد الحديد',     rarity: 'uncommon',  atk: 1,  def: 7,  gen: 3,  spd: 0,  cost: 0,     gemCost: 0 },
  { id: 'a_bastion',   slot: 'armor',     name: 'درع الحصن',      rarity: 'rare',      atk: 3,  def: 13, gen: 6,  spd: 1,  cost: 1400,  gemCost: 16 },
  { id: 'a_storm',     slot: 'armor',     name: 'جوشن العاصفة',   rarity: 'epic',      atk: 6,  def: 18, gen: 10, spd: 4,  cost: 3800,  gemCost: 38 },
  { id: 'a_gold',      slot: 'armor',     name: 'درع الشمس',      rarity: 'legendary', atk: 10, def: 28, gen: 14, spd: 6,  cost: 9500,  gemCost: 85 },
  // Weapons
  { id: 'w_spear',     slot: 'weapon',    name: 'رمح الثغر',      rarity: 'uncommon',  atk: 7,  def: 0,  gen: 0,  spd: 2,  cost: 0,     gemCost: 0 },
  { id: 'w_blade',     slot: 'weapon',    name: 'سيف الصقر',      rarity: 'rare',      atk: 13, def: 2,  gen: 0,  spd: 5,  cost: 1300,  gemCost: 15 },
  { id: 'w_halberd',   slot: 'weapon',    name: 'تبر اللهب',      rarity: 'epic',      atk: 20, def: 4,  gen: 3,  spd: 7,  cost: 3900,  gemCost: 40 },
  { id: 'w_crown',     slot: 'weapon',    name: 'حسام المجد',     rarity: 'legendary', atk: 30, def: 6,  gen: 6,  spd: 10, cost: 9800,  gemCost: 90 },
  // Shields
  { id: 's_oak',       slot: 'shield',    name: 'ترس السنديان',   rarity: 'uncommon',  atk: 0,  def: 8,  gen: 2,  spd: 0,  cost: 0,     gemCost: 0 },
  { id: 's_tower',     slot: 'shield',    name: 'ترس البرج',      rarity: 'rare',      atk: 2,  def: 14, gen: 4,  spd: 1,  cost: 1250,  gemCost: 14 },
  { id: 's_aegis',     slot: 'shield',    name: 'مجن الزمرد',     rarity: 'epic',      atk: 4,  def: 21, gen: 7,  spd: 2,  cost: 3600,  gemCost: 36 },
  { id: 's_imperial',  slot: 'shield',    name: 'راية النصر',     rarity: 'legendary', atk: 8,  def: 30, gen: 10, spd: 5,  cost: 9200,  gemCost: 82 },
  // Boots
  { id: 'b_scout',     slot: 'boots',     name: 'حذاء الكشافة',   rarity: 'uncommon',  atk: 1,  def: 1,  gen: 0,  spd: 8,  cost: 0,     gemCost: 0 },
  { id: 'b_wind',      slot: 'boots',     name: 'خف النسيم',      rarity: 'rare',      atk: 2,  def: 3,  gen: 2,  spd: 14, cost: 1100,  gemCost: 12 },
  { id: 'b_falcon',    slot: 'boots',     name: 'مهاميز الصقر',   rarity: 'epic',      atk: 4,  def: 4,  gen: 4,  spd: 22, cost: 3400,  gemCost: 32 },
  { id: 'b_lightning', slot: 'boots',     name: 'خطوة الشهاب',    rarity: 'legendary', atk: 8,  def: 6,  gen: 6,  spd: 32, cost: 8600,  gemCost: 75 },
  // Accessories
  { id: 'x_coin',      slot: 'accessory', name: 'خاتم الخزينة',   rarity: 'uncommon',  atk: 0,  def: 0,  gen: 8,  spd: 2,  cost: 0,     gemCost: 0 },
  { id: 'x_seal',      slot: 'accessory', name: 'ختم الوالي',     rarity: 'rare',      atk: 2,  def: 3,  gen: 14, spd: 4,  cost: 1300,  gemCost: 14 },
  { id: 'x_amber',     slot: 'accessory', name: 'قلادة العنبر',   rarity: 'epic',      atk: 5,  def: 6,  gen: 22, spd: 6,  cost: 3700,  gemCost: 36 },
  { id: 'x_star',      slot: 'accessory', name: 'جوهرة القارة',   rarity: 'legendary', atk: 10, def: 10, gen: 34, spd: 12, cost: 10000, gemCost: 92 },
]);

const GEAR_BY_ID = new Map(GEAR_CATALOG.map((g) => [g.id, g]));

export function gearById(id) {
  return GEAR_BY_ID.get(id) || null;
}

export function createMetaState() {
  const ownedGear = {};
  for (const g of GEAR_CATALOG) {
    if (g.cost === 0) ownedGear[g.id] = 1;
  }
  // سيف الصقر النادر الابتدائي لإظهار توهج الندرة على القائد ثلاثي الأبعاد
  ownedGear.w_blade = 1;

  return {
    activeLoadout: 'attack',
    ownedGear,
    loadouts: {
      attack:     { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_blade', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
      defense:    { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_spear', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
      production: { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_spear', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
      speed:      { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_blade', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
    },
    castleTheme: 'royal',
  };
}

export function gearUpgradeCost(gear, currentLevel) {
  const lv = Math.max(1, Math.floor(currentLevel || 1));
  if (!gear || lv >= MAX_GEAR_LEVEL) return { gems: 0, gold: 0, maxed: true };
  const rar = gear.rarity || 'uncommon';
  const gemBase = BASE_GEM_UPG[rar] || 4;
  const goldBase = BASE_GOLD_UPG[rar] || 600;
  return {
    gems: Math.ceil(gemBase * Math.pow(1.65, lv - 1)),
    gold: Math.round((goldBase * Math.pow(1.8, lv - 1)) / 50) * 50,
    maxed: false,
  };
}

export function computeBonuses(meta, baseUpgrades = {}) {
  const tot = {
    atk: (baseUpgrades.atk || 0) * 14,
    def: (baseUpgrades.def || 0) * 16,
    gen: (baseUpgrades.gen || 0) * 16,
    spd: (baseUpgrades.atk || 0) * 8,
    gold: 0,
  };

  if (meta && meta.loadouts) {
    const preset = meta.loadouts[meta.activeLoadout] || meta.loadouts.attack || {};
    for (const sl of SLOTS) {
      const gid = preset[sl.key];
      const g = gearById(gid);
      if (!g) continue;
      const lv = (meta.ownedGear && meta.ownedGear[gid]) || 1;
      const mult = 1 + (lv - 1) * 0.25;
      tot.atk += g.atk * mult;
      tot.def += g.def * mult;
      tot.gen += g.gen * mult;
      tot.spd += g.spd * mult;
    }
  }

  return {
    atk: Math.round(tot.atk),
    def: Math.round(tot.def),
    gen: Math.round(tot.gen),
    spd: Math.round(tot.spd),
    gold: Math.round(tot.gold),
  };
}

/**
 * مجموع مكافآت العتاد المستخدم في معادلة القوة (castles*100 + levelSum*50 + troops*5 + gearBonus*10)
 */
export function sumGearBonusPoints(bonuses) {
  if (!bonuses) return 0;
  return (bonuses.atk || 0) + (bonuses.def || 0) + (bonuses.gen || 0) + (bonuses.spd || 0);
}

/* ---- الاقتصاد وتطوير القلاع (1..200) بنمو مركّب +30% لكل مستوى ---- */

export function upgradeCostForLevel(level) {
  const lv = Math.max(1, Math.floor(level || 1));
  if (lv >= MAX_CASTLE_LEVEL) return 0;
  const raw = BASE_UPGRADE_COST * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
  if (!Number.isFinite(raw)) return 0;
  if (raw < 1e9) return Math.round(raw / 10) * 10;
  return raw;
}

export function castleGoldRate(level) {
  const lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
  return BASE_GOLD_PER_TICK * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
}

export function castleTroopRate(level) {
  const lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
  return BASE_TROOP_PER_MIN * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
}

export function castleTroopRatePerSec(level) {
  return castleTroopRate(level) / 60.0;
}

export function castleTroopCap(type, level) {
  const lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
  const baseCap = BASE_TROOP_CAP_BY_TYPE[type] ?? 160;
  return baseCap * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
}

export function castleDefenseBonusPct(level) {
  const lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
  return (lv - 1) * BASE_DEFENSE_PCT_PER_LV;
}

export function castleDefenseMult(level) {
  return 1 + castleDefenseBonusPct(level) / 100;
}

/**
 * الدفاع الجوهري لجدار القلعة (حتى لو كان عدد الحامية 0):
 * L1 = 70, L2 = 91, L3 = 118, L5 = 200, L10 = 742
 */
export function baseWallDefense(level) {
  const lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
  return Math.round(BASE_WALL_DEFENSE * Math.pow(LEVEL_GROWTH_MULT, lv - 1));
}

export function totalCastleDefense(level, troops, defGearBonusPct = 0) {
  const wall = baseWallDefense(level);
  const garrisonMult = 1 + (defGearBonusPct || 0) / 100;
  return wall + Math.max(0, troops || 0) * garrisonMult;
}

/**
 * حسم المعركة الموثوق على الخادم — يطابق systems.js حرفياً.
 * أي هجوم بقوة أقل من 70 يخسر أمام قلعة م1 حتى لو كانت فارغة (0 جنود).
 */
export function resolveCastleCombat(atkCount, atkMult, defLevel, defTroops, defGearBonusPct = 0) {
  const safeAtkMult = Math.max(0.01, atkMult || 1);
  const garrisonMult = 1 + (defGearBonusPct || 0) / 100;
  const wall = baseWallDefense(defLevel);
  const garrisonDef = Math.max(0, defTroops || 0) * garrisonMult;
  const defense = wall + garrisonDef;
  const power = Math.max(0, atkCount || 0) * safeAtkMult;

  if (power >= defense) {
    return {
      captured: true,
      power,
      defense,
      wallDefense: wall,
      remainingTroops: Math.max(1, Math.round((power - defense) / safeAtkMult)),
    };
  }

  const remDef = defense - power;
  const remGarrison = remDef >= garrisonDef
    ? Math.max(0, defTroops || 0)
    : Math.max(0, Math.ceil(remDef / garrisonMult));

  return {
    captured: false,
    power,
    defense,
    wallDefense: wall,
    remainingTroops: remGarrison,
  };
}

/**
 * مكافأة الذهب عند فتح قلعة (مطابقة لملف game.js سطر 1434)
 */
export function captureGoldReward(castleType, goldBonusPct = 0) {
  const base = castleType === 3 ? 250 : castleType === 2 ? 36 : 15;
  return Math.round(base * (1 + (goldBonusPct || 0) / 100));
}

/**
 * جواهر التطوير عند فتح قلعة (نسبة سقوط 40%)
 * في الوضع الأونلاين: أي مالك سابق بشري مختلف عن المهاجم يُعدّ مملكة خصم (isEnemy = true).
 */
export function gemsForCapture(castleType, prevOwner, castleLevel, attackerOwnerId = null) {
  const isEnemy = attackerOwnerId !== null
    ? (prevOwner !== null && prevOwner !== 0 && prevOwner !== attackerOwnerId)
    : (typeof prevOwner === 'boolean' ? prevOwner : Number(prevOwner) > 1);
  const base = castleType === 3
    ? 15
    : castleType === 2
      ? (isEnemy ? 8 : 5)
      : castleType === 1
        ? (isEnemy ? 4 : 2)
        : (isEnemy ? 2 : 1);
  const lvBonus = castleLevel >= 5 ? Math.floor(castleLevel / 5) : 0;
  return base + lvBonus;
}

export function rollCaptureGems(castleType, prevOwner, castleLevel, rng = Math.random, attackerOwnerId = null) {
  const r = typeof rng === 'function' ? rng() : Math.random();
  if (r >= GEM_DROP_CHANCE) return 0;
  return gemsForCapture(castleType, prevOwner, castleLevel, attackerOwnerId);
}

/**
 * حساب الجباية (10% من الذهب الحالي — مرة كل 12 ساعة)
 */
export function computeTaxAmount(currentGold) {
  return Math.floor(Math.max(0, Number(currentGold) || 0) * TAX_RATE);
}

/**
 * تقدير زمن المسيرة العسكرية أو الاستكشاف (مطابق لملف game.js سطر 1284–1296)
 */
export function estimateTravelSeconds(distance, isScout, armyCount, speedBonusPct = 0) {
  const dist = Math.max(0, Number(distance) || 0);
  const speedMult = 1 + (Number(speedBonusPct) || 0) / 100;
  if (isScout) {
    return Math.max(2.2, 1.4 + dist / (14.5 * speedMult));
  }
  const cnt = Math.max(1, Number(armyCount) || 1);
  const sizeSlowFactor = 1.0 + Math.log10(cnt) * 0.42 + Math.min(0.65, Math.max(0, cnt - 1) / 8000);
  const effSpeed = (4.2 * speedMult) / sizeSlowFactor;
  return Math.max(3.2, dist / effSpeed);
}

/**
 * التحقق من مسار الجسر المركزي (الحد الأدنى للمسافة عبر إحداثيات القلعتين والجسور المستخدمة ضمن الجسور الـ 86)
 * يمنع العميل من إرسال مسافة مزوّرة أقصر من المسافة الحقيقية للوصول السريع.
 */
export function computeAuthoritativeDistance(fromPos, toPos, bridgeWaypoints = []) {
  const points = [fromPos, ...bridgeWaypoints, toPos].filter(Boolean);
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = (points[i].x || 0) - (points[i - 1].x || 0);
    const dz = (points[i].z || 0) - (points[i - 1].z || 0);
    total += Math.hypot(dx, dz);
  }
  const direct = Math.hypot((toPos.x || 0) - (fromPos.x || 0), (toPos.z || 0) - (fromPos.z || 0));
  return Math.max(direct, total);
}

/**
 * معادلة القوة الشفافة للوحة الصدارة (مطابقة حرفياً لملف systems.js سطر 456–463):
 * castles * 100 + levelSum * 50 + floor(troops) * 5 + round(gearBonusSum * 10)
 */
export function computeKingdomPower(castles, levelSum, troops, gearBonusSum = 0) {
  return Math.max(
    0,
    Math.floor(castles || 0) * 100 +
    Math.floor(levelSum || 0) * 50 +
    Math.floor(troops || 0) * 5 +
    Math.round((gearBonusSum || 0) * 10)
  );
}

/* ---- التحقق من بيانات النقابة ---- */
export function sanitizeGuildPayload(input = {}) {
  const name = String(input.name || '').trim().replace(/\s+/g, ' ').slice(0, 22);
  const tag = String(input.tag || '').trim().replace(/\s+/g, '').slice(0, 4);
  const motto = String(input.motto || '').trim().slice(0, 60);
  const emblem = GUILD_EMBLEMS.includes(input.emblem) ? input.emblem : GUILD_EMBLEMS[0];
  const color = GUILD_COLORS.includes(input.color) ? input.color : GUILD_COLORS[0];
  const privacy = input.privacy === 'invite' ? 'invite' : 'open';
  if (name.length < 2) return { ok: false, error: 'اسم النقابة يجب أن يكون حرفين على الأقل.' };
  if (tag.length < 2) return { ok: false, error: 'وسم النقابة يجب أن يكون من 2 إلى 4 أحرف.' };
  return { ok: true, guild: { name, tag, motto, emblem, color, privacy } };
}

/* ---- المواسم (دورة 30 يوماً) ---- */
export function createFreshSeason(seasonNumber, nowMs = Date.now(), history = []) {
  const start = Number.isFinite(nowMs) ? Math.floor(nowMs) : Date.now();
  return {
    seasonNumber: Math.max(1, Math.floor(seasonNumber || 1)),
    worldSeed: WORLD_CONFIG.WORLD_SEED,
    startedAt: start,
    endsAt: start + SEASON_DURATION_MS,
    history: Array.isArray(history) ? history.slice(0, SEASON_HISTORY_LIMIT) : [],
  };
}

export function isSeasonExpired(season, nowMs = Date.now()) {
  return Boolean(season && nowMs >= season.endsAt);
}

/**
 * تنسيق هندسة القلعة الاحتياطي عند بدء موسم جديد — لاعب واحد يبدأ بقلعة واحدة م1 (1/10,000)
 */
export function buildSeasonResetPlayerState(player) {
  return {
    gold: WORLD_CONFIG.STARTING_GOLD,
    totalGold: WORLD_CONFIG.STARTING_GOLD,
    taxNextAt: 0,
    upgradeDef: 0,
    upgradeGen: 0,
    upgradeAtk: 0,
    // محفوظ عبر المواسم: العتاد + الجواهر + مظهر القلعة + النقابة
    gems: player.gems || 0,
    meta: player.meta || createMetaState(),
  };
}

/**
 * توليد سجل بطل الموسم عند التصفير
 */
export function createSeasonChampionRecord(seasonNumber, rankings, nowMs = Date.now()) {
  const champ = rankings.kingdoms[0] || {
    userId: null,
    name: '—',
    guildTag: '',
    power: 0,
    castles: 0,
  };
  const topGuild = rankings.guilds[0] || null;
  const d = new Date(nowMs);
  const endedDate = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`;
  return {
    seasonNumber,
    endedAt: nowMs,
    endedDate,
    championUserId: champ.userId || null,
    championName: champ.name,
    guildTag: champ.guildTag || '',
    championPower: champ.power,
    championCastles: champ.castles,
    topGuildName: topGuild ? topGuild.name : '',
    topGuildTag: topGuild ? topGuild.tag : '',
  };
}
