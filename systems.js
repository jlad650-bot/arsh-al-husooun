/* =====================================================================
   عرش الحصون — Equipment, 4 Loadouts, Skill Tree, Advisors & Boosts
   100% Original Strategy Meta-Progression Module (Arabic RTL)
   ===================================================================== */
(function (global) {
  'use strict';

  var RARITY = {
    uncommon:  { key: 'uncommon',  label: 'غير شائع', color: '#2ecc71', bg: 'rgba(46,204,113,0.16)', mult: 1.0 },
    rare:      { key: 'rare',      label: 'نادر',     color: '#3498db', bg: 'rgba(52,152,219,0.18)', mult: 1.45 },
    epic:      { key: 'epic',      label: 'ملحمي',    color: '#9b59b6', bg: 'rgba(155,89,182,0.20)', mult: 2.0 },
    legendary: { key: 'legendary', label: 'أسطوري',   color: '#f5b82e', bg: 'rgba(245,184,46,0.22)', mult: 2.8 },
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
    { id: 'h_iron',   slot: 'helmet',    name: 'خوذة الفارس',    rarity: 'uncommon',  atk: 2,  def: 6,  gen: 0,  spd: 1,  cost: 0,    gemCost: 0 },
    { id: 'h_azure',  slot: 'helmet',    name: 'خوذة اللازورد',  rarity: 'rare',      atk: 4,  def: 11, gen: 2,  spd: 2,  cost: 1200, gemCost: 14 },
    { id: 'h_royal',  slot: 'helmet',    name: 'تاج الأرجوان',   rarity: 'epic',      atk: 7,  def: 16, gen: 6,  spd: 4,  cost: 3500, gemCost: 34 },
    { id: 'h_sun',    slot: 'helmet',    name: 'إكليل العرش',    rarity: 'legendary', atk: 12, def: 24, gen: 10, spd: 6,  cost: 9000, gemCost: 78 },
    // Armor
    { id: 'a_chain',  slot: 'armor',     name: 'زرد الحديد',     rarity: 'uncommon',  atk: 1,  def: 7,  gen: 3,  spd: 0,  cost: 0,    gemCost: 0 },
    { id: 'a_bastion',slot: 'armor',     name: 'درع الحصن',      rarity: 'rare',      atk: 3,  def: 13, gen: 6,  spd: 1,  cost: 1400, gemCost: 16 },
    { id: 'a_storm',  slot: 'armor',     name: 'جوشن العاصفة',   rarity: 'epic',      atk: 6,  def: 18, gen: 10, spd: 4,  cost: 3800, gemCost: 38 },
    { id: 'a_gold',   slot: 'armor',     name: 'درع الشمس',      rarity: 'legendary', atk: 10, def: 28, gen: 14, spd: 6,  cost: 9500, gemCost: 85 },
    // Weapons
    { id: 'w_spear',  slot: 'weapon',    name: 'رمح الثغر',      rarity: 'uncommon',  atk: 7,  def: 0,  gen: 0,  spd: 2,  cost: 0,    gemCost: 0 },
    { id: 'w_blade',  slot: 'weapon',    name: 'سيف الصقر',      rarity: 'rare',      atk: 13, def: 2,  gen: 0,  spd: 5,  cost: 1300, gemCost: 15 },
    { id: 'w_halberd',slot: 'weapon',    name: 'تبر اللهب',      rarity: 'epic',      atk: 20, def: 4,  gen: 3,  spd: 7,  cost: 3900, gemCost: 40 },
    { id: 'w_crown',  slot: 'weapon',    name: 'حسام المجد',     rarity: 'legendary', atk: 30, def: 6,  gen: 6,  spd: 10, cost: 9800, gemCost: 90 },
    // Shields
    { id: 's_oak',    slot: 'shield',    name: 'ترس السنديان',   rarity: 'uncommon',  atk: 0,  def: 8,  gen: 2,  spd: 0,  cost: 0,    gemCost: 0 },
    { id: 's_tower',  slot: 'shield',    name: 'ترس البرج',      rarity: 'rare',      atk: 2,  def: 14, gen: 4,  spd: 1,  cost: 1250, gemCost: 14 },
    { id: 's_aegis',  slot: 'shield',    name: 'مجن الزمرد',     rarity: 'epic',      atk: 4,  def: 21, gen: 7,  spd: 2,  cost: 3600, gemCost: 36 },
    { id: 's_imperial',slot:'shield',    name: 'راية النصر',     rarity: 'legendary', atk: 8,  def: 30, gen: 10, spd: 5,  cost: 9200, gemCost: 82 },
    // Boots
    { id: 'b_scout',  slot: 'boots',     name: 'حذاء الكشافة',   rarity: 'uncommon',  atk: 1,  def: 1,  gen: 0,  spd: 8,  cost: 0,    gemCost: 0 },
    { id: 'b_wind',   slot: 'boots',     name: 'خف النسيم',      rarity: 'rare',      atk: 2,  def: 3,  gen: 2,  spd: 14, cost: 1100, gemCost: 12 },
    { id: 'b_falcon', slot: 'boots',     name: 'مهاميز الصقر',   rarity: 'epic',      atk: 4,  def: 4,  gen: 4,  spd: 22, cost: 3400, gemCost: 32 },
    { id: 'b_lightning',slot:'boots',    name: 'خطوة الشهاب',    rarity: 'legendary', atk: 8,  def: 6,  gen: 6,  spd: 32, cost: 8600, gemCost: 75 },
    // Accessories
    { id: 'x_coin',   slot: 'accessory', name: 'خاتم الخزينة',   rarity: 'uncommon',  atk: 0,  def: 0,  gen: 8,  spd: 2,  cost: 0,    gemCost: 0 },
    { id: 'x_seal',   slot: 'accessory', name: 'ختم الوالي',     rarity: 'rare',      atk: 2,  def: 3,  gen: 14, spd: 4,  cost: 1300, gemCost: 14 },
    { id: 'x_amber',  slot: 'accessory', name: 'قلادة العنبر',   rarity: 'epic',      atk: 5,  def: 6,  gen: 22, spd: 6,  cost: 3700, gemCost: 36 },
    { id: 'x_star',   slot: 'accessory', name: 'جوهرة القارة',   rarity: 'legendary', atk: 10, def: 10, gen: 34, spd: 12, cost: 10000,gemCost: 92 },
  ];

  // 4 Quick-Switch Loadout Presets!
  var LOADOUT_META = [
    { id: 'attack',     label: 'هجوم',  icon: '⚔️', color: '#ef4444' },
    { id: 'defense',    label: 'دفاع',  icon: '🛡️', color: '#3b82f6' },
    { id: 'production', label: 'إنتاج', icon: '🏰', color: '#10b981' },
    { id: 'speed',      label: 'سرعة',  icon: '⚡', color: '#f59e0b' },
  ];

  // Visual 4-Branch Skill Tree (12 tactical nodes)
  var SKILL_NODES = [
    { id: 'atk1', branch: 'atk', tier: 1, name: 'حدّ السيوف',    desc: '+10% هجوم', cost: 40,  bonus: { atk: 10 } },
    { id: 'atk2', branch: 'atk', tier: 2, name: 'تشكيل الهجوم',  desc: '+15% هجوم', cost: 90,  req: 'atk1', bonus: { atk: 15 } },
    { id: 'atk3', branch: 'atk', tier: 3, name: 'سحق الأسوار',   desc: '+25% هجوم', cost: 165, req: 'atk2', bonus: { atk: 25 } },

    { id: 'def1', branch: 'def', tier: 1, name: 'متاريس حجرية',  desc: '+10% دفاع', cost: 40,  bonus: { def: 10 } },
    { id: 'def2', branch: 'def', tier: 2, name: 'أبراج الرماة',  desc: '+16% دفاع', cost: 90,  req: 'def1', bonus: { def: 16 } },
    { id: 'def3', branch: 'def', tier: 3, name: 'الحصن الأسطوري',desc: '+26% دفاع', cost: 165, req: 'def2', bonus: { def: 26 } },

    { id: 'gen1', branch: 'gen', tier: 1, name: 'سجلات التجنيد', desc: '+10% إنتاج', cost: 40,  bonus: { gen: 10 } },
    { id: 'gen2', branch: 'gen', tier: 2, name: 'ثكنات موسّعة',  desc: '+16% إنتاج', cost: 90,  req: 'gen1', bonus: { gen: 16 } },
    { id: 'gen3', branch: 'gen', tier: 3, name: 'نهضة المملكة',  desc: '+26% إنتاج', cost: 165, req: 'gen2', bonus: { gen: 26 } },

    { id: 'spd1', branch: 'spd', tier: 1, name: 'خيل سريعة',     desc: '+10% سرعة', cost: 40,  bonus: { spd: 10 } },
    { id: 'spd2', branch: 'spd', tier: 2, name: 'طرق معبّدة',    desc: '+16% سرعة', cost: 90,  req: 'spd1', bonus: { spd: 16 } },
    { id: 'spd3', branch: 'spd', tier: 3, name: 'زحف البرق',     desc: '+25% سرعة', cost: 165, req: 'spd2', bonus: { spd: 25 } },
  ];

  // 4 Royal Advisors (hireable + upgradable passive specialists)
  var ADVISORS = [
    { id: 'general',   name: 'القائد الحربي',  icon: '🗡️', role: 'يعزز قوة الجيوش المهاجمة',  baseCost: 75,  perLv: { atk: 8 } },
    { id: 'architect', name: 'كبير المهندسين', icon: '🧱', role: 'يقوي الأسوار والتحصينات',    baseCost: 75,  perLv: { def: 9 } },
    { id: 'treasurer', name: 'أمين الخزينة',   icon: '🪙', role: 'يرفع إنتاج الجنود والذهب',   baseCost: 80,  perLv: { gen: 8, gold: 15 } },
    { id: 'spymaster', name: 'رئيس الكشافة',   icon: '🔭', role: 'يسرّع الكشافة وحركة الزحف',  baseCost: 70,  perLv: { spd: 9 } },
  ];

  // 5 Temple Boosts (timed active kingdom buffs!)
  var TEMPLE_BOOSTS = [
    { id: 'b_gen',  name: 'بركة التجنيد', icon: '🏰', desc: '+30% إنتاج الجنود (45ث)', cost: 55, duration: 45, bonus: { gen: 30 } },
    { id: 'b_atk',  name: 'لهيب المعركة', icon: '🔥', desc: '+28% قوة الهجوم (45ث)',   cost: 55, duration: 45, bonus: { atk: 28 } },
    { id: 'b_def',  name: 'سور العز',     icon: '🛡️', desc: '+30% صمود الدفاع (45ث)',  cost: 50, duration: 45, bonus: { def: 30 } },
    { id: 'b_spd',  name: 'ريح الشمال',   icon: '⚡', desc: '+35% سرعة الزحف (45ث)',   cost: 50, duration: 45, bonus: { spd: 35 } },
    { id: 'b_gold', name: 'خزائن الذهب',  icon: '🪙', desc: '+60% دخل الذهب (60ث)',    cost: 65, duration: 60, bonus: { gold: 60 } },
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
      skills: {},        // nodeId -> true
      advisors: { general: 0, architect: 0, treasurer: 0, spymaster: 0 },
      boostTimers: { b_gen: 0, b_atk: 0, b_def: 0, b_spd: 0, b_gold: 0 },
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

  function gemsForCapture(castleType, prevOwner, castleLevel) {
    var isEnemy = prevOwner > 1; // owned by an AI kingdom
    var base = castleType === 3 ? 15 : castleType === 2 ? (isEnemy ? 8 : 5) : castleType === 1 ? (isEnemy ? 4 : 2) : (isEnemy ? 2 : 1);
    var lvBonus = castleLevel >= 5 ? Math.floor(castleLevel / 5) : 0;
    return base + lvBonus;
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

    // Unlocked Skill Tree Nodes
    SKILL_NODES.forEach(function (n) {
      if (!meta.skills[n.id]) return;
      if (n.bonus.atk) tot.atk += n.bonus.atk;
      if (n.bonus.def) tot.def += n.bonus.def;
      if (n.bonus.gen) tot.gen += n.bonus.gen;
      if (n.bonus.spd) tot.spd += n.bonus.spd;
    });

    // Active Advisors
    ADVISORS.forEach(function (a) {
      var lv = meta.advisors[a.id] || 0;
      if (lv <= 0) return;
      if (a.perLv.atk) tot.atk += a.perLv.atk * lv;
      if (a.perLv.def) tot.def += a.perLv.def * lv;
      if (a.perLv.gen) tot.gen += a.perLv.gen * lv;
      if (a.perLv.spd) tot.spd += a.perLv.spd * lv;
      if (a.perLv.gold) tot.gold += a.perLv.gold * lv;
    });

    // Active Temple Boosts
    TEMPLE_BOOSTS.forEach(function (b) {
      if ((meta.boostTimers[b.id] || 0) > 0) {
        if (b.bonus.atk) tot.atk += b.bonus.atk;
        if (b.bonus.def) tot.def += b.bonus.def;
        if (b.bonus.gen) tot.gen += b.bonus.gen;
        if (b.bonus.spd) tot.spd += b.bonus.spd;
        if (b.bonus.gold) tot.gold += b.bonus.gold;
      }
    });

    return {
      atk: Math.round(tot.atk),
      def: Math.round(tot.def),
      gen: Math.round(tot.gen),
      spd: Math.round(tot.spd),
      gold: Math.round(tot.gold),
    };
  }

  function stepBoosts(meta, dt) {
    var changed = false;
    Object.keys(meta.boostTimers).forEach(function (k) {
      if (meta.boostTimers[k] > 0) {
        meta.boostTimers[k] = Math.max(0, meta.boostTimers[k] - dt);
        changed = true;
      }
    });
    return changed;
  }

  /* ---- v3.2.0 Castle Leveling (1..200) & Exact +30% Compounding Economy ---- */
  var MAX_CASTLE_LEVEL = 200;
  var BASE_UPGRADE_COST = 200;
  var BASE_GOLD_PER_TICK = 2;
  var BASE_TROOP_PER_SEC = 1.0;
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
    return BASE_TROOP_PER_SEC * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
  }

  function castleTroopCap(type, level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    var baseCap = type === 3 ? 400 : type === 2 ? 300 : type === 1 ? 220 : 160;
    return baseCap * Math.pow(LEVEL_GROWTH_MULT, lv - 1);
  }

  // Castle wall defense scales strictly with castle level (1..200) — uncapped!
  var BASE_DEFENSE_PCT_PER_LV = 15;
  function castleDefenseBonusPct(level) {
    var lv = Math.max(1, Math.min(MAX_CASTLE_LEVEL, Math.floor(level || 1)));
    return (lv - 1) * BASE_DEFENSE_PCT_PER_LV;
  }

  function castleDefenseMult(level) {
    return 1 + castleDefenseBonusPct(level) / 100;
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

  global.KingdomSystems = {
    RARITY: RARITY,
    SLOTS: SLOTS,
    GEAR_CATALOG: GEAR_CATALOG,
    LOADOUT_META: LOADOUT_META,
    SKILL_NODES: SKILL_NODES,
    ADVISORS: ADVISORS,
    TEMPLE_BOOSTS: TEMPLE_BOOSTS,
    CASTLE_THEMES: CASTLE_THEMES,
    MAX_CASTLE_LEVEL: MAX_CASTLE_LEVEL,
    MAX_GEAR_LEVEL: MAX_GEAR_LEVEL,
    gearUpgradeCost: gearUpgradeCost,
    gemsForCapture: gemsForCapture,
    BASE_UPGRADE_COST: BASE_UPGRADE_COST,
    BASE_GOLD_PER_TICK: BASE_GOLD_PER_TICK,
    BASE_TROOP_PER_SEC: BASE_TROOP_PER_SEC,
    BASE_DEFENSE_PCT_PER_LV: BASE_DEFENSE_PCT_PER_LV,
    LEVEL_GROWTH_MULT: LEVEL_GROWTH_MULT,
    upgradeCostForLevel: upgradeCostForLevel,
    castleGoldRate: castleGoldRate,
    castleTroopRate: castleTroopRate,
    castleTroopCap: castleTroopCap,
    castleDefenseBonusPct: castleDefenseBonusPct,
    castleDefenseMult: castleDefenseMult,
    formatCompact: formatCompact,
    formatRate: formatRate,
    createMetaState: createMetaState,
    gearById: gearById,
    computeBonuses: computeBonuses,
    stepBoosts: stepBoosts,
  };
})(window);
