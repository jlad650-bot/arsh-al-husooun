/* =====================================================================
   عرش الحصون — Equipment & 4 Loadouts
   100% Original Strategy Meta-Progression Module (Arabic RTL)
   ===================================================================== */
(function (global) {
  'use strict';

  var RARITY = {
    uncommon:  { key: 'uncommon',  label: 'غير شائع', color: '#34d399', bg: 'linear-gradient(155deg, rgba(16,185,129,0.34) 0%, rgba(8,47,36,0.92) 100%)', mult: 1.0, dropChance: 0.90 },
    rare:      { key: 'rare',      label: 'نادر',     color: '#38bdf8', bg: 'linear-gradient(155deg, rgba(56,189,248,0.36) 0%, rgba(10,36,74,0.94) 100%)', mult: 1.45, dropChance: 0.60 },
    epic:      { key: 'epic',      label: 'ملحمي',    color: '#c084fc', bg: 'linear-gradient(155deg, rgba(168,85,247,0.42) 0%, rgba(39,14,68,0.94) 100%)', mult: 2.0, dropChance: 0.30 },
    legendary: { key: 'legendary', label: 'أسطوري',   color: '#fbbf24', bg: 'linear-gradient(155deg, rgba(251,191,36,0.44) 0%, rgba(69,36,6,0.95) 100%)', mult: 2.8, dropChance: 0.10 },
  };

  var SLOTS = [
    { key: 'helmet',    label: 'الخوذة',  icon: '⛑️', stat: 'def' },
    { key: 'armor',     label: 'الدرع',   icon: '🦺', stat: 'def' },
    { key: 'weapon',    label: 'السلاح',  icon: '⚔️', stat: 'atk' },
    { key: 'shield',    label: 'الترس',   icon: '🛡️', stat: 'def' },
    { key: 'boots',     label: 'الحذاء',  icon: '🥾', stat: 'spd' },
    { key: 'accessory', label: 'التميمة', icon: '💍', stat: 'gen' },
  ];

  // Original Arabic gear catalog spanning all 4 rarities!
  // v3.3.0: Harder progression requiring Upgrade Gems (جواهر التطوير) earned by capturing castles!
  var GEAR_CATALOG = [
    // Helmets
    { id: 'h_iron',   slot: 'helmet',    name: 'خوذة الفارس',    rarity: 'uncommon',  atk: 0,  def: 9,  gen: 0,  spd: 0,  cost: 0,    gemCost: 0 },
    { id: 'h_azure',  slot: 'helmet',    name: 'خوذة اللازورد',  rarity: 'rare',      atk: 0,  def: 16, gen: 0,  spd: 0,  cost: 1200, gemCost: 14 },
    { id: 'h_royal',  slot: 'helmet',    name: 'تاج الأرجوان',   rarity: 'epic',      atk: 0,  def: 24, gen: 0,  spd: 0,  cost: 3500, gemCost: 34 },
    { id: 'h_sun',    slot: 'helmet',    name: 'إكليل العرش',    rarity: 'legendary', atk: 0,  def: 36, gen: 0,  spd: 0,  cost: 9000, gemCost: 78 },
    // Armor
    { id: 'a_chain',  slot: 'armor',     name: 'زرد الحديد',     rarity: 'uncommon',  atk: 0,  def: 10, gen: 0,  spd: 0,  cost: 0,    gemCost: 0 },
    { id: 'a_bastion',slot: 'armor',     name: 'درع الحصن',      rarity: 'rare',      atk: 0,  def: 19, gen: 0,  spd: 0,  cost: 1400, gemCost: 16 },
    { id: 'a_storm',  slot: 'armor',     name: 'جوشن العاصفة',   rarity: 'epic',      atk: 0,  def: 27, gen: 0,  spd: 0,  cost: 3800, gemCost: 38 },
    { id: 'a_gold',   slot: 'armor',     name: 'درع الشمس',      rarity: 'legendary', atk: 0,  def: 40, gen: 0,  spd: 0,  cost: 9500, gemCost: 85 },
    // Weapons
    { id: 'w_spear',  slot: 'weapon',    name: 'رمح الثغر',      rarity: 'uncommon',  atk: 10, def: 0,  gen: 0,  spd: 0,  cost: 0,    gemCost: 0 },
    { id: 'w_blade',  slot: 'weapon',    name: 'سيف الصقر',      rarity: 'rare',      atk: 18, def: 0,  gen: 0,  spd: 0,  cost: 1300, gemCost: 15 },
    { id: 'w_halberd',slot: 'weapon',    name: 'تبر اللهب',      rarity: 'epic',      atk: 27, def: 0,  gen: 0,  spd: 0,  cost: 3900, gemCost: 40 },
    { id: 'w_crown',  slot: 'weapon',    name: 'حسام المجد',     rarity: 'legendary', atk: 40, def: 0,  gen: 0,  spd: 0,  cost: 9800, gemCost: 90 },
    // Shields
    { id: 's_oak',    slot: 'shield',    name: 'ترس السنديان',   rarity: 'uncommon',  atk: 0,  def: 11, gen: 0,  spd: 0,  cost: 0,    gemCost: 0 },
    { id: 's_tower',  slot: 'shield',    name: 'ترس البرج',      rarity: 'rare',      atk: 0,  def: 20, gen: 0,  spd: 0,  cost: 1250, gemCost: 14 },
    { id: 's_aegis',  slot: 'shield',    name: 'مجن الزمرد',     rarity: 'epic',      atk: 0,  def: 29, gen: 0,  spd: 0,  cost: 3600, gemCost: 36 },
    { id: 's_imperial',slot:'shield',    name: 'راية النصر',     rarity: 'legendary', atk: 0,  def: 43, gen: 0,  spd: 0,  cost: 9200, gemCost: 82 },
    // Boots
    { id: 'b_scout',  slot: 'boots',     name: 'حذاء الكشافة',   rarity: 'uncommon',  atk: 0,  def: 0,  gen: 0,  spd: 12, cost: 0,    gemCost: 0 },
    { id: 'b_wind',   slot: 'boots',     name: 'خف النسيم',      rarity: 'rare',      atk: 0,  def: 0,  gen: 0,  spd: 21, cost: 1100, gemCost: 12 },
    { id: 'b_falcon', slot: 'boots',     name: 'مهاميز الصقر',   rarity: 'epic',      atk: 0,  def: 0,  gen: 0,  spd: 31, cost: 3400, gemCost: 32 },
    { id: 'b_lightning',slot:'boots',    name: 'خطوة الشهاب',    rarity: 'legendary', atk: 0,  def: 0,  gen: 0,  spd: 45, cost: 8600, gemCost: 75 },
    // Accessories
    { id: 'x_coin',   slot: 'accessory', name: 'خاتم الخزينة',   rarity: 'uncommon',  atk: 0,  def: 0,  gen: 12, spd: 0,  cost: 0,    gemCost: 0 },
    { id: 'x_seal',   slot: 'accessory', name: 'ختم الوالي',     rarity: 'rare',      atk: 0,  def: 0,  gen: 21, spd: 0,  cost: 1300, gemCost: 14 },
    { id: 'x_amber',  slot: 'accessory', name: 'قلادة العنبر',   rarity: 'epic',      atk: 0,  def: 0,  gen: 31, spd: 0,  cost: 3700, gemCost: 36 },
    { id: 'x_star',   slot: 'accessory', name: 'جوهرة القارة',   rarity: 'legendary', atk: 0,  def: 0,  gen: 45, spd: 0,  cost: 10000,gemCost: 92 },
  ];

  // 4 Quick-Switch Loadout Presets!
  var LOADOUT_META = [
    { id: 'attack',     label: 'هجوم',  icon: '⚔️', color: '#ef4444' },
    { id: 'defense',    label: 'دفاع',  icon: '🛡️', color: '#3b82f6' },
    { id: 'production', label: 'إنتاج', icon: '🏰', color: '#10b981' },
    { id: 'speed',      label: 'سرعة',  icon: '⚡', color: '#f59e0b' },
  ];

  // 4 Selectable Castle Visual Themes
  var CASTLE_THEMES = [
    { id: 'royal',    name: 'الملكي الأزرق', color: '#1e5fd6', stone: '#c6baa2' },
    { id: 'desert',   name: 'الذهبي الصحراوي',color: '#c9881b', stone: '#d4ae76' },
    { id: 'obsidian', name: 'الأوبسيديان',    color: '#6b3ec2', stone: '#2b3242' },
    { id: 'emerald',  name: 'الزمرد السلطاني',color: '#0e7a52', stone: '#cbd6c4' },
  ];

  function createMetaState() {
    var owned = {};
    GEAR_CATALOG.forEach(function (g) { if (g.cost === 0) owned[g.id] = 1; });
    // One starter rare sword so rarity glow shows on the 3D hero immediately; upgrading still needs gems!
    owned.w_blade = 1;

    var loadouts = {
      attack:     { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_blade', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
      defense:    { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_spear', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
      production: { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_spear', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
      speed:      { helmet: 'h_iron', armor: 'a_chain', weapon: 'w_blade', shield: 's_oak', boots: 'b_scout', accessory: 'x_coin' },
    };

    return {
      activeLoadout: 'attack',
      ownedGear: owned, // id -> upgrade level (1..5)
      loadouts: loadouts,
      castleTheme: 'royal',
    };
  }

  function gearById(id) {
    for (var i = 0; i < GEAR_CATALOG.length; i++) if (GEAR_CATALOG[i].id === id) return GEAR_CATALOG[i];
    return null;
  }

  /* ---- v3.3.0 Harder Gear Upgrade & Capture Gem Reward Formulas ---- */
  var MAX_GEAR_LEVEL = 10;
  var BASE_GEM_UPG = { uncommon: 4, rare: 8, epic: 15, legendary: 26 };
  var BASE_GOLD_UPG = { uncommon: 600, rare: 1200, epic: 2800, legendary: 6000 };

  function gearUpgradeCost(gear, currentLevel) {
    var lv = Math.max(1, Math.floor(currentLevel || 1));
    if (!gear || lv >= MAX_GEAR_LEVEL) return { gems: 0, gold: 0, maxed: true };
    var rar = gear.rarity || 'uncommon';
    var gemBase = BASE_GEM_UPG[rar] || 4;
    var goldBase = BASE_GOLD_UPG[rar] || 600;
    var gems = Math.ceil(gemBase * Math.pow(1.65, lv - 1));
    var gold = Math.round((goldBase * Math.pow(1.8, lv - 1)) / 50) * 50;
    return { gems: gems, gold: gold, maxed: false };
  }

  // v4.8.0: rarity acquisition — higher rarity = harder to find!
  // uncommon 90% / rare 60% / epic 30% / legendary 10%. Roll the rarity tier first,
  // then its chance gates the gem reward (amount still scales with castle type/level).
  var RARITY_DROP_CHANCE = { uncommon: 0.90, rare: 0.60, epic: 0.30, legendary: 0.10 };
  var GEM_DROP_CHANCE = 0.90; // legacy export: best-tier (uncommon) chance

  function gemsForCapture(castleType, prevOwner, castleLevel) {
    var isEnemy = prevOwner > 1; // owned by an AI kingdom
    var base = castleType === 3 ? 15 : castleType === 2 ? (isEnemy ? 8 : 5) : castleType === 1 ? (isEnemy ? 4 : 2) : (isEnemy ? 2 : 1);
    var lvBonus = castleLevel >= 5 ? Math.floor(castleLevel / 5) : 0;
    return base + lvBonus;
  }

  function rollRarityTier(rng) {
    var r = typeof rng === 'function' ? rng() : Math.random();
    if (r < 0.10) return 'legendary';
    if (r < 0.10 + 0.30) return 'epic';
    if (r < 0.10 + 0.30 + 0.60) return 'rare';
    return 'uncommon';
  }

  function rollCaptureGems(castleType, prevOwner, castleLevel, rng) {
    var tier = rollRarityTier(rng);
    var chance = RARITY_DROP_CHANCE[tier] || 0.9;
    var r2 = typeof rng === 'function' ? rng() : Math.random();
    if (r2 >= chance) return 0;
    return gemsForCapture(castleType, prevOwner, castleLevel);
  }

  function rarityDropChance(rarityKey) {
    return (RARITY[rarityKey] && RARITY[rarityKey].dropChance) || RARITY_DROP_CHANCE[rarityKey] || 0.9;
  }

  // v4.11.0: cave exploration reward — rarity weights reuse the same drop chances
  // (uncommon 90% / rare 60% / epic 30% / legendary 10%), random slot gear of that rarity,
  // plus a 35% chance of one speedup card (troops / gold / gems).
  function rollCaveReward(rng) {
    var rnd = typeof rng === 'function' ? rng : Math.random;
    var tiers = ['uncommon', 'rare', 'epic', 'legendary'];
    var totalW = 0.90 + 0.60 + 0.30 + 0.10;
    var r = rnd() * totalW;
    var tier = 'uncommon';
    for (var i = 0; i < tiers.length; i++) {
      r -= RARITY_DROP_CHANCE[tiers[i]];
      if (r <= 0) { tier = tiers[i]; break; }
    }
    var pool = [];
    for (var j = 0; j < GEAR_CATALOG.length; j++) {
      if (GEAR_CATALOG[j].rarity === tier) pool.push(GEAR_CATALOG[j]);
    }
    var gear = pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
    var card = null;
    if (rnd() < 0.35) {
      var kinds = ['troops', 'gold', 'gems'];
      card = kinds[Math.floor(rnd() * kinds.length)];
    }
    return { gearId: gear ? gear.id : null, rarity: tier, card: card };
  }

  function computeBonuses(meta, baseUpgrades) {
    var tot = {
      atk: (baseUpgrades.atk || 0) * 14,
      def: (baseUpgrades.def || 0) * 16,
      gen: (baseUpgrades.gen || 0) * 16,
      spd: (baseUpgrades.atk || 0) * 8,
      gold: 0,
    };

    // Active Equipment Loadout
    var preset = meta.loadouts[meta.activeLoadout] || meta.loadouts.attack;
    SLOTS.forEach(function (sl) {
      var gid = preset[sl.key];
      var g = gearById(gid);
      if (!g) return;
      var lv = meta.ownedGear[gid] || 1;
      var mult = 1 + (lv - 1) * 0.25;
      tot.atk += g.atk * mult;
      tot.def += g.def * mult;
      tot.gen += g.gen * mult;
      tot.spd += g.spd * mult;
    });

    return {
      atk: Math.round(tot.atk),
      def: Math.round(tot.def),
      gen: Math.round(tot.gen),
      spd: Math.round(tot.spd),
      gold: Math.round(tot.gold),
    };
  }

  /* ---- v3.2.0 Castle Leveling (1..200) & Exact +30% Compounding Economy ---- */
  var MAX_CASTLE_LEVEL = 200;
  var BASE_UPGRADE_COST = 200;
  var BASE_GOLD_PER_TICK = 2;
  var BASE_TROOP_PER_MIN = 1.0;
  var LEVEL_GROWTH_MULT = 1.3;
  var COMPACT_SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

  function upgradeCostForLevel(level) {
    var lv = Math.max(1, Math.floor(level || 1));
    if (lv >= MAX_CASTLE_LEVEL) return 0;
    var raw = BASE_UPGRADE_COST * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
    if (!isFinite(raw)) return 0;
    if (raw < 1e9) return Math.round(raw / 10) * 10;
    return raw;
  }

  function castleGoldRate(level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    return BASE_GOLD_PER_TICK * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
  }

  function castleTroopRate(level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    return BASE_TROOP_PER_MIN * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
  }

  function castleTroopRatePerSec(level) {
    return castleTroopRate(level) / 60.0;
  }

  function castleTroopCap(type, level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    var baseCap = type === 3 ? 400 : type === 2 ? 300 : type === 1 ? 220 : 160;
    return baseCap * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
  }

  // Castle wall defense scales strictly with castle level (1..200) — uncapped!
  // v3.13.0: Inherent Castle Wall Defense (even with 0 garrison troops!)
  // Level 1 = 70 soldiers, compounding +30% each level up to Level 200.
  var BASE_WALL_DEFENSE = 70;
  var BASE_DEFENSE_PCT_PER_LV = 30;
  function baseWallDefense(level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    return Math.round(BASE_WALL_DEFENSE * Math.pow(LEVEL_GROWTH_MULT, lv - 1));
  }

  function totalCastleDefense(level, troops, defGearBonusPct) {
    var wall = baseWallDefense(level);
    var garrisonMult = 1 + (defGearBonusPct || 0) / 100;
    return wall + Math.max(0, troops || 0) * garrisonMult;
  }

  function resolveCastleCombat(atkCount, atkMult, defLevel, defTroops, defGearBonusPct) {
    var safeAtkMult = Math.max(0.01, atkMult || 1);
    var garrisonMult = 1 + (defGearBonusPct || 0) / 100;
    var wall = baseWallDefense(defLevel);
    var garrisonDef = Math.max(0, defTroops || 0) * garrisonMult;
    var defense = wall + garrisonDef;
    var power = Math.max(0, atkCount || 0) * safeAtkMult;
    if (power >= defense) {
      return {
        captured: true,
        power: power,
        defense: defense,
        wallDefense: wall,
        remainingTroops: Math.max(1, Math.round((power - defense) / safeAtkMult)),
      };
    }
    var remDef = defense - power;
    var remGarrison = remDef >= garrisonDef
      ? Math.max(0, defTroops || 0)
      : Math.max(0, Math.ceil(remDef / garrisonMult));
    return {
      captured: false,
      power: power,
      defense: defense,
      wallDefense: wall,
      remainingTroops: remGarrison,
    };
  }

  function castleDefenseBonusPct(level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    return (lv - 1) * BASE_DEFENSE_PCT_PER_LV;
  }

  function castleDefenseMult(level) {
    return 1 + castleDefenseBonusPct(level) / 100;
  }

  /* ---- v3.12.0 Equal Base Size (Matching Sub-Castles) + Step Growth Every 10 Levels (1..200) ---- */
  var BASE_CASTLE_SCALE = 0.72;
  var BASE_CASTLE_FOOT_R = 2.5;
  var BASE_BADGE_LIFT = 4.65;
  var GROWTH_STEP_PER_TIER = 0.045; // L1-9=1.00x, L10=1.045x, L50=1.225x, L100=1.45x, L200=1.90x

  function castleSizeTier(level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    return Math.floor(lv / 10);
  }

  function castleGrowthMult(level) {
    return 1 + castleSizeTier(level) * GROWTH_STEP_PER_TIER;
  }

  function castleVisualScale(level) {
    return BASE_CASTLE_SCALE * castleGrowthMult(level);
  }

  function formatCompact(num, allowCommaUnder10k) {
    if (typeof num !== 'number' || !isFinite(num)) return '0';
    var neg = num < 0;
    var n = Math.abs(num);
    if (n === 0) return '0';
    if (n < 1000) return (neg ? '-' : '') + String(Math.round(n));
    if (allowCommaUnder10k && n < 10000) return (neg ? '-' : '') + Math.round(n).toLocaleString('en-US');
    var tier = Math.floor(Math.log10(n) / 3);
    if (tier < COMPACT_SUFFIXES.length) {
      var scaled = n / Math.pow(10, tier * 3);
      var digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      var str = scaled.toFixed(digits).replace(/\.0+$|(\.\d*[1-9])0+$/, '$1');
      return (neg ? '-' : '') + str + COMPACT_SUFFIXES[tier];
    }
    return (neg ? '-' : '') + n.toExponential(2);
  }

  function formatRate(num) {
    if (typeof num !== 'number' || !isFinite(num) || num <= 0) return '0';
    if (num < 10) {
      return num.toFixed(1).replace(/\.0$/, '');
    }
    if (num < 1000) return String(Math.round(num));
    return formatCompact(num, false);
  }

  /* =====================================================================
     Guilds (Local + AI Kingdoms), Power Ranking & 30-Day Season System
     ===================================================================== */
  var GUILD_STORAGE_KEY = 'arsh_guild_state_v1';
  var SEASON_STORAGE_KEY = 'arsh_season_state_v1';
  var SEASON_DURATION_MS = 30 * 24 * 60 * 60 * 1000;

  var GUILD_EMBLEMS = ['🛡️', '👑', '⚔️', '🌙', '⭐', '🏰'];
  var GUILD_COLORS = ['#2570e8', '#e53935', '#18a86b', '#eb9c17', '#9b51e0', '#0ea5e9'];

  var AI_GUILDS_DEF = [
    {
      id: 'ai_storm',
      name: 'حلف العاصفة',
      tag: 'عاصف',
      emblem: '⚔️',
      color: '#e53935',
      motto: 'تحالف قلاع النار والحديد ضد الغزاة',
      privacy: 'open',
      isAI: true,
      members: [2, 6],
    },
    {
      id: 'ai_gold',
      name: 'مجلس الذهب',
      tag: 'ذهب',
      emblem: '👑',
      color: '#eb9c17',
      motto: 'اتحاد ممالك التجارة والزمرد والأرجوان',
      privacy: 'open',
      isAI: true,
      members: [3, 4, 5],
    },
  ];

  function defaultGuildState() {
    return { playerGuild: null, joinedAiGuildId: null };
  }

  function loadGuildState() {
    try {
      var raw = global.localStorage.getItem(GUILD_STORAGE_KEY);
      if (!raw) return defaultGuildState();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultGuildState();
      var pg = parsed.playerGuild || null;
      if (pg) {
        pg = {
          id: typeof pg.id === 'string' && pg.id ? pg.id : 'pg_1',
          name: String(pg.name || '').trim().slice(0, 22),
          tag: String(pg.tag || '').trim().slice(0, 4),
          emblem: GUILD_EMBLEMS.indexOf(pg.emblem) >= 0 ? pg.emblem : GUILD_EMBLEMS[0],
          color: GUILD_COLORS.indexOf(pg.color) >= 0 ? pg.color : GUILD_COLORS[0],
          motto: String(pg.motto || '').trim().slice(0, 60),
          privacy: pg.privacy === 'invite' ? 'invite' : 'open',
          members: Array.isArray(pg.members)
            ? pg.members.filter(function (m, idx, arr) {
                return (m === 1 || (m >= 2 && m <= 6)) && arr.indexOf(m) === idx;
              })
            : [1],
        };
        if (pg.members.indexOf(1) === -1) pg.members.unshift(1);
        if (!pg.name || !pg.tag) pg = null;
      }
      var joined = typeof parsed.joinedAiGuildId === 'string' ? parsed.joinedAiGuildId : null;
      if (pg) joined = null;
      if (joined && !AI_GUILDS_DEF.some(function (a) { return a.id === joined; })) joined = null;
      return { playerGuild: pg, joinedAiGuildId: joined };
    } catch (e) {
      return defaultGuildState();
    }
  }

  function saveGuildState(st) {
    try {
      global.localStorage.setItem(GUILD_STORAGE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  function getActivePlayerGuild(guildState) {
    if (!guildState) return null;
    if (guildState.playerGuild) return guildState.playerGuild;
    if (guildState.joinedAiGuildId) {
      return AI_GUILDS_DEF.find(function (a) { return a.id === guildState.joinedAiGuildId; }) || null;
    }
    return null;
  }

  function getPlayerGuildTag(guildState) {
    var g = getActivePlayerGuild(guildState);
    return g && g.tag ? g.tag : '';
  }

  function createFreshSeason(seasonNumber, nowMs, history) {
    var start = typeof nowMs === 'number' && isFinite(nowMs) ? nowMs : Date.now();
    return {
      seasonNumber: Math.max(1, Math.floor(seasonNumber || 1)),
      startedAt: start,
      endsAt: start + SEASON_DURATION_MS,
      history: Array.isArray(history) ? history.slice(0, 20) : [],
    };
  }

  function loadSeasonState() {
    try {
      var raw = global.localStorage.getItem(SEASON_STORAGE_KEY);
      if (!raw) {
        var fresh = createFreshSeason(1, Date.now(), []);
        saveSeasonState(fresh);
        return fresh;
      }
      var p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || typeof p.endsAt !== 'number' || !isFinite(p.endsAt)) {
        var reset = createFreshSeason(1, Date.now(), []);
        saveSeasonState(reset);
        return reset;
      }
      return {
        seasonNumber: Math.max(1, Math.floor(Number(p.seasonNumber) || 1)),
        startedAt: Number(p.startedAt) || (p.endsAt - SEASON_DURATION_MS),
        endsAt: Number(p.endsAt),
        history: Array.isArray(p.history) ? p.history.slice(0, 20) : [],
      };
    } catch (e) {
      return createFreshSeason(1, Date.now(), []);
    }
  }

  function saveSeasonState(st) {
    try {
      global.localStorage.setItem(SEASON_STORAGE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  function formatSeasonRemaining(remMs) {
    var ms = Math.max(0, Number(remMs) || 0);
    var totalMin = Math.floor(ms / 60000);
    var days = Math.floor(totalMin / 1440);
    var hours = Math.floor((totalMin % 1440) / 60);
    var mins = totalMin % 60;
    if (days > 0) return days + ' ي ' + hours + ' س ' + mins + ' د';
    if (hours > 0) return hours + ' س ' + mins + ' د';
    return mins + ' د';
  }

  function formatSeasonDate(ts) {
    try {
      var d = new Date(ts);
      return d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0');
    } catch (e) {
      return '';
    }
  }

  /* Transparent live Power formula:
     castles * 100 + levelSum * 50 + floor(troops) * 5 + gearBonus * 10 */
  function computeKingdomPower(castles, levelSum, troops, gearBonusSum) {
    return Math.max(0,
      Math.floor(castles || 0) * 100 +
      Math.floor(levelSum || 0) * 50 +
      Math.floor(troops || 0) * 5 +
      Math.round((gearBonusSum || 0) * 10)
    );
  }

  function buildGuildList(guildState) {
    var recruitedByPlayer = {};
    var pg = guildState && guildState.playerGuild ? guildState.playerGuild : null;
    if (pg) {
      pg.members.forEach(function (m) {
        if (m >= 2 && m <= 6) recruitedByPlayer[m] = true;
      });
    }
    var list = [];
    if (pg) {
      list.push({
        id: pg.id,
        name: pg.name,
        tag: pg.tag,
        emblem: pg.emblem,
        color: pg.color,
        motto: pg.motto,
        privacy: pg.privacy,
        isPlayerGuild: true,
        isAI: false,
        members: pg.members.slice(),
      });
    }
    var joinedId = !pg && guildState ? guildState.joinedAiGuildId : null;
    AI_GUILDS_DEF.forEach(function (def) {
      var mems = def.members.filter(function (m) { return !recruitedByPlayer[m]; });
      if (joinedId === def.id && mems.indexOf(1) === -1) mems.unshift(1);
      list.push({
        id: def.id,
        name: def.name,
        tag: def.tag,
        emblem: def.emblem,
        color: def.color,
        motto: def.motto,
        privacy: def.privacy,
        isPlayerGuild: false,
        isJoinedByPlayer: joinedId === def.id,
        isAI: true,
        members: mems,
      });
    });
    return list;
  }

  function buildPowerRankings(continent, factions, gearBonusSum, guildState) {
    var castles = [0, 0, 0, 0, 0, 0, 0];
    var levelSum = [0, 0, 0, 0, 0, 0, 0];
    var troops = [0, 0, 0, 0, 0, 0, 0];
    var n = continent.count;
    for (var i = 0; i < n; i++) {
      var o = continent.owner[i];
      if (o >= 1 && o <= 6) {
        castles[o]++;
        levelSum[o] += continent.level[i];
        troops[o] += continent.troops[i];
      }
    }
    var allGuilds = buildGuildList(guildState);
    var guildByKingdom = {};
    allGuilds.forEach(function (g) {
      g.members.forEach(function (m) {
        if (!guildByKingdom[m]) guildByKingdom[m] = g;
      });
    });

    var kingdoms = [];
    for (var fid = 1; fid <= 6; fid++) {
      var f = factions[fid];
      var g = guildByKingdom[fid] || null;
      var gb = fid === 1 ? (gearBonusSum || 0) : 0;
      var pwr = computeKingdomPower(castles[fid], levelSum[fid], troops[fid], gb);
      kingdoms.push({
        fid: fid,
        name: f ? f.name : ('مملكة ' + fid),
        color: f ? f.color : '#888',
        isPlayer: fid === 1,
        isAI: fid !== 1,
        guildTag: g ? g.tag : '',
        guildColor: g ? g.color : '',
        castles: castles[fid],
        levelSum: levelSum[fid],
        troops: Math.floor(troops[fid]),
        gearBonus: Math.round(gb),
        power: pwr,
      });
    }
    kingdoms.sort(function (a, b) {
      return b.power - a.power || b.castles - a.castles || b.troops - a.troops || a.fid - b.fid;
    });
    var byFid = {};
    kingdoms.forEach(function (k, idx) {
      k.rank = idx + 1;
      byFid[k.fid] = k;
    });

    var guilds = allGuilds.map(function (g) {
      var totalPwr = 0, totalCastles = 0, totalTroops = 0;
      g.members.forEach(function (m) {
        var km = byFid[m];
        if (km) {
          totalPwr += km.power;
          totalCastles += km.castles;
          totalTroops += km.troops;
        }
      });
      return {
        id: g.id,
        name: g.name,
        tag: g.tag,
        emblem: g.emblem,
        color: g.color,
        motto: g.motto,
        privacy: g.privacy,
        isPlayerGuild: !!g.isPlayerGuild,
        isJoinedByPlayer: !!g.isJoinedByPlayer,
        isAI: !!g.isAI,
        members: g.members.slice(),
        memberCount: g.members.length,
        castles: totalCastles,
        troops: totalTroops,
        power: totalPwr,
      };
    });
    guilds.sort(function (a, b) {
      return b.power - a.power || b.castles - a.castles || b.memberCount - a.memberCount;
    });
    guilds.forEach(function (g, idx) { g.rank = idx + 1; });

    return {
      kingdoms: kingdoms,
      guilds: guilds,
      playerKingdom: byFid[1] || null,
      recruitedMap: guildByKingdom,
    };
  }

  global.KingdomSystems = {
    RARITY: RARITY,
    SLOTS: SLOTS,
    GEAR_CATALOG: GEAR_CATALOG,
    LOADOUT_META: LOADOUT_META,
    CASTLE_THEMES: CASTLE_THEMES,
    MAX_CASTLE_LEVEL: MAX_CASTLE_LEVEL,
    MAX_GEAR_LEVEL: MAX_GEAR_LEVEL,
    GEM_DROP_CHANCE: GEM_DROP_CHANCE,
    RARITY_DROP_CHANCE: RARITY_DROP_CHANCE,
    rollRarityTier: rollRarityTier,
    rollCaveReward: rollCaveReward,
    rarityDropChance: rarityDropChance,
    gearUpgradeCost: gearUpgradeCost,
    gemsForCapture: gemsForCapture,
    rollCaptureGems: rollCaptureGems,
    BASE_UPGRADE_COST: BASE_UPGRADE_COST,
    BASE_GOLD_PER_TICK: BASE_GOLD_PER_TICK,
    BASE_TROOP_PER_MIN: BASE_TROOP_PER_MIN,
    BASE_DEFENSE_PCT_PER_LV: BASE_DEFENSE_PCT_PER_LV,
    LEVEL_GROWTH_MULT: LEVEL_GROWTH_MULT,
    BASE_CASTLE_SCALE: BASE_CASTLE_SCALE,
    BASE_CASTLE_FOOT_R: BASE_CASTLE_FOOT_R,
    BASE_BADGE_LIFT: BASE_BADGE_LIFT,
    GROWTH_STEP_PER_TIER: GROWTH_STEP_PER_TIER,
    castleSizeTier: castleSizeTier,
    castleGrowthMult: castleGrowthMult,
    castleVisualScale: castleVisualScale,
    upgradeCostForLevel: upgradeCostForLevel,
    castleGoldRate: castleGoldRate,
    castleTroopRate: castleTroopRate,
    castleTroopRatePerSec: castleTroopRatePerSec,
    castleTroopCap: castleTroopCap,
    castleDefenseBonusPct: castleDefenseBonusPct,
    castleDefenseMult: castleDefenseMult,
    BASE_WALL_DEFENSE: BASE_WALL_DEFENSE,
    baseWallDefense: baseWallDefense,
    totalCastleDefense: totalCastleDefense,
    resolveCastleCombat: resolveCastleCombat,
    formatCompact: formatCompact,
    formatRate: formatRate,
    createMetaState: createMetaState,
    gearById: gearById,
    computeBonuses: computeBonuses,
    GUILD_STORAGE_KEY: GUILD_STORAGE_KEY,
    SEASON_STORAGE_KEY: SEASON_STORAGE_KEY,
    SEASON_DURATION_MS: SEASON_DURATION_MS,
    GUILD_EMBLEMS: GUILD_EMBLEMS,
    GUILD_COLORS: GUILD_COLORS,
    AI_GUILDS_DEF: AI_GUILDS_DEF,
    loadGuildState: loadGuildState,
    saveGuildState: saveGuildState,
    getActivePlayerGuild: getActivePlayerGuild,
    getPlayerGuildTag: getPlayerGuildTag,
    createFreshSeason: createFreshSeason,
    loadSeasonState: loadSeasonState,
    saveSeasonState: saveSeasonState,
    formatSeasonRemaining: formatSeasonRemaining,
    formatSeasonDate: formatSeasonDate,
    computeKingdomPower: computeKingdomPower,
    buildGuildList: buildGuildList,
    buildPowerRankings: buildPowerRankings,
  };
})(window);
