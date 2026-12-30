/**
 * عرش الحصون — WorldDurableObject (Authoritative Game Server)
 * المصدر الوحيد للحقيقة (Single Source of Truth) لجميع أحداث العالم:
 *   - 10,000 قلعة على بذرة العالم الثابتة (20261229) و86 جسراً و4,702 شجرة
 *   - احتساب كسول (Lazy Accrual) للذهب والجنود دون الحاجة لحلقة 60Hz مكلفة
 *   - التحقق الكامل من الهجوم/الكشف/التطوير/الجباية/سقوط الجواهر (40%)
 *   - نقابات لاعبين حقيقيين فقط + لوحة صدارة + تصفير تلقائي للموسم كل 30 يوماً (Alarm)
 */

import {
  WORLD_CONFIG,
  MAX_CASTLE_LEVEL,
  MAX_GEAR_LEVEL,
  TAX_COOLDOWN_MS,
  SEASON_DURATION_MS,
  createMetaState,
  gearById,
  gearUpgradeCost,
  computeBonuses,
  sumGearBonusPoints,
  upgradeCostForLevel,
  castleGoldRate,
  castleTroopRatePerSec,
  castleTroopCap,
  resolveCastleCombat,
  captureGoldReward,
  rollCaptureGems,
  computeTaxAmount,
  estimateTravelSeconds,
  computeAuthoritativeDistance,
  computeKingdomPower,
  sanitizeGuildPayload,
  createFreshSeason,
  isSeasonExpired,
  buildSeasonResetPlayerState,
  createSeasonChampionRecord,
} from './rules.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class WorldDurableObject {
  constructor(state, env = {}, options = {}) {
    this.state = state;
    this.env = env;
    this.storage = state?.storage || null;
    this.db = env?.DB || null;
    this.rng = options.rng || Math.random;

    const nowMs = options.nowMs ?? Date.now();
    this.season = createFreshSeason(1, nowMs, []);
    this.players = new Map();     // userId -> player object
    this.guilds = new Map();      // guildId -> guild object
    this.guildByUser = new Map(); // userId -> guildId
    this.marches = new Map();     // marchId -> march object
    this.sockets = new Map();     // ws -> { userId }
    this.auditLog = [];
    this.castles = [];
    this.castleCount = Number(options.castleCount || WORLD_CONFIG.TOTAL_CASTLES);

    this._initCastles(nowMs);
    this._scheduleSeasonAlarm();
  }

  _initCastles(nowMs) {
    const rand = mulberry32(WORLD_CONFIG.WORLD_SEED);
    const n = this.castleCount;
    this.castles = new Array(n);

    // توزيع ثابت وموحّد للقلاع عبر إحداثيات العالم (4800 x 2880) من البذرة 20261229
    const halfW = WORLD_CONFIG.WORLD_W * 0.5;
    const halfD = WORLD_CONFIG.WORLD_D * 0.5;
    for (let i = 0; i < n; i++) {
      const rRoll = rand();
      const type = rRoll > 0.945 ? 2 : rRoll > 0.72 ? 1 : 0;
      const troops = type === 2
        ? 14 + rand() * 10
        : type === 1
          ? 7 + rand() * 6
          : 3 + rand() * 5;
      this.castles[i] = {
        id: i,
        ownerUserId: null, // محايدة عند بداية كل موسم
        type,
        level: 1,
        troops,
        x: (rand() - 0.5) * (WORLD_CONFIG.WORLD_W * 0.92),
        z: (rand() - 0.5) * (WORLD_CONFIG.WORLD_D * 0.88),
        biome: Math.floor(rand() * 5),
        isCapital: false,
        lastAccrualAt: nowMs,
      };
      // ضمان بقاء الإحداثيات داخل حدود العالم
      if (this.castles[i].x < -halfW) this.castles[i].x = -halfW;
      if (this.castles[i].z < -halfD) this.castles[i].z = -halfD;
    }
  }

  async _scheduleSeasonAlarm() {
    if (this.storage && typeof this.storage.setAlarm === 'function') {
      try {
        await this.storage.setAlarm(this.season.endsAt);
      } catch (_) {
        // بيئة اختبار محلية بدون Alarm API
      }
    }
  }

  _logAudit(eventType, actorUserId, entityType, entityId, payload = {}, nowMs = Date.now()) {
    const entry = {
      eventType,
      actorUserId: actorUserId || null,
      seasonNumber: this.season.seasonNumber,
      entityType,
      entityId: String(entityId ?? ''),
      payload,
      createdAt: nowMs,
    };
    this.auditLog.push(entry);
    if (this.auditLog.length > 500) this.auditLog.shift();
  }

  _pickFreeCapitalCastleId() {
    // البحث عن قلعة محايدة لتكون عاصمة اللاعب (1/10,000)
    for (let i = 0; i < this.castles.length; i++) {
      if (this.castles[i].ownerUserId === null) return i;
    }
    return -1;
  }

  /**
   * تسجيل لاعب حقيقي جديد في العالم بقلعة واحدة م1 (1/10,000)
   */
  ensurePlayer(userId, profile = {}, nowMs = Date.now()) {
    let p = this.players.get(userId);
    if (p) {
      if (profile.displayName) p.displayName = String(profile.displayName).trim().slice(0, 28);
      if (profile.kingdomColor) p.kingdomColor = String(profile.kingdomColor);
      return p;
    }

    const capId = this._pickFreeCapitalCastleId();
    if (capId < 0) {
      throw new Error('لا توجد قلاع شاغرة حالياً في هذا العالم.');
    }

    const castle = this.castles[capId];
    castle.ownerUserId = userId;
    castle.type = WORLD_CONFIG.CASTLE_TYPE_CAPITAL;
    castle.level = WORLD_CONFIG.STARTING_CAPITAL_LEVEL;
    castle.troops = WORLD_CONFIG.STARTING_CAPITAL_TROOPS;
    castle.isCapital = true;
    castle.lastAccrualAt = nowMs;

    p = {
      userId,
      displayName: String(profile.displayName || `مملكة ${this.players.size + 1}`).trim().slice(0, 28),
      kingdomColor: String(profile.kingdomColor || '#2570e8'),
      capitalCastleId: capId,
      gold: WORLD_CONFIG.STARTING_GOLD,
      totalGold: WORLD_CONFIG.STARTING_GOLD,
      gems: WORLD_CONFIG.STARTING_GEMS,
      taxNextAt: 0,
      upgrades: { def: 0, gen: 0, atk: 0 },
      meta: createMetaState(),
      scoutedIds: new Set(),
      battlesWon: 0,
      capturedCount: 0,
      lastEconomyAt: nowMs,
      joinedAt: nowMs,
    };

    this.players.set(userId, p);
    this._logAudit('join_world', userId, 'castle', capId, { level: 1, troops: 140 }, nowMs);
    return p;
  }

  getPlayerBonuses(player) {
    return computeBonuses(player.meta, player.upgrades);
  }

  getPlayerCastles(userId) {
    const out = [];
    for (let i = 0; i < this.castles.length; i++) {
      if (this.castles[i].ownerUserId === userId) out.push(this.castles[i]);
    }
    return out;
  }

  /**
   * احتساب الاقتصاد الكسول (Lazy Economy Accrual) لكل لاعب أو للعالم بأكمله
   */
  accruePlayer(userId, nowMs = Date.now()) {
    const p = this.players.get(userId);
    if (!p) return null;
    const elapsedSec = Math.max(0, (nowMs - p.lastEconomyAt) / 1000);
    if (elapsedSec <= 0) return p;

    const bonuses = this.getPlayerBonuses(p);
    let goldPerSec = 0;
    for (let i = 0; i < this.castles.length; i++) {
      const c = this.castles[i];
      if (c.ownerUserId !== userId) continue;
      const dtSec = Math.max(0, (nowMs - c.lastAccrualAt) / 1000);
      const cap = castleTroopCap(c.type, c.level);
      if (c.troops < cap && dtSec > 0) {
        const rate = castleTroopRatePerSec(c.level) * (1 + bonuses.gen / 100);
        c.troops = Math.min(cap, c.troops + rate * dtSec);
      }
      c.lastAccrualAt = nowMs;
      goldPerSec += castleGoldRate(c.level);
    }

    const goldGain = goldPerSec * (1 + bonuses.gold / 100) * elapsedSec;
    p.gold += goldGain;
    p.totalGold += goldGain;
    p.lastEconomyAt = nowMs;
    return p;
  }

  accrueAll(nowMs = Date.now()) {
    for (const userId of this.players.keys()) {
      this.accruePlayer(userId, nowMs);
    }
  }

  /**
   * تطوير قلعة مملوكة (م1..م200) — يتحقق الخادم من الملكية والتكلفة
   */
  upgradeCastle(userId, castleId, nowMs = Date.now()) {
    const p = this.accruePlayer(userId, nowMs);
    if (!p) return { ok: false, error: 'اللاعب غير مسجل في العالم.' };

    const cid = Number(castleId);
    const castle = this.castles[cid];
    if (!castle || castle.ownerUserId !== userId) {
      this._logAudit('anti_cheat', userId, 'castle', cid, { reason: 'upgrade_not_owner' }, nowMs);
      return { ok: false, error: 'لا تملك هذه القلعة.' };
    }
    if (castle.level >= MAX_CASTLE_LEVEL) {
      return { ok: false, error: `وصلت القلعة إلى أقصى مستوى (${MAX_CASTLE_LEVEL}).` };
    }
    const cost = upgradeCostForLevel(castle.level);
    if (p.gold < cost) {
      return { ok: false, error: `الذهب غير كافٍ (${cost} مطلوب).`, requiredGold: cost, currentGold: Math.floor(p.gold) };
    }

    p.gold -= cost;
    castle.level += 1;
    this._logAudit('upgrade', userId, 'castle', cid, { newLevel: castle.level, cost }, nowMs);
    this._broadcast({ type: 'castle.updated', castle: this._publicCastle(castle, userId) });
    return {
      ok: true,
      castleId: cid,
      newLevel: castle.level,
      cost,
      remainingGold: p.gold,
    };
  }

  /**
   * جباية الضريبة (10% من الذهب الحالي — قفل 12 ساعة على الخادم)
   */
  collectTax(userId, nowMs = Date.now()) {
    const p = this.accruePlayer(userId, nowMs);
    if (!p) return { ok: false, error: 'اللاعب غير مسجل في العالم.' };

    if (nowMs < p.taxNextAt) {
      return {
        ok: false,
        error: 'الجباية لا تزال قيد الانتظار.',
        remainingMs: p.taxNextAt - nowMs,
        taxNextAt: p.taxNextAt,
      };
    }

    const amount = computeTaxAmount(p.gold);
    p.gold += amount;
    p.totalGold += amount;
    p.taxNextAt = nowMs + TAX_COOLDOWN_MS;

    this._logAudit('tax', userId, 'user', userId, { amount, taxNextAt: p.taxNextAt }, nowMs);
    return {
      ok: true,
      amount,
      gold: p.gold,
      taxNextAt: p.taxNextAt,
      cooldownMs: TAX_COOLDOWN_MS,
    };
  }

  /**
   * تطوير قطعة عتاد بالجواهر والذهب
   */
  upgradeGear(userId, gearId, nowMs = Date.now()) {
    const p = this.accruePlayer(userId, nowMs);
    if (!p) return { ok: false, error: 'اللاعب غير مسجل.' };

    const gear = gearById(gearId);
    if (!gear) return { ok: false, error: 'القطعة غير موجودة.' };

    const currentLv = p.meta.ownedGear[gearId] || 0;
    if (currentLv === 0) {
      if (p.gold < gear.cost || p.gems < gear.gemCost) {
        return { ok: false, error: 'الموارد غير كافية لاقتناء القطعة.', requiredGold: gear.cost, requiredGems: gear.gemCost };
      }
      p.gold -= gear.cost;
      p.gems -= gear.gemCost;
      p.meta.ownedGear[gearId] = 1;
      return { ok: true, gearId, level: 1, gold: p.gold, gems: p.gems };
    }

    if (currentLv >= MAX_GEAR_LEVEL) return { ok: false, error: `وصلت القطعة للحد الأقصى (${MAX_GEAR_LEVEL}).` };
    const cost = gearUpgradeCost(gear, currentLv);
    if (p.gold < cost.gold || p.gems < cost.gems) {
      return { ok: false, error: 'الذهب أو الجواهر غير كافية للتطوير.', cost };
    }
    p.gold -= cost.gold;
    p.gems -= cost.gems;
    p.meta.ownedGear[gearId] = currentLv + 1;
    return { ok: true, gearId, level: currentLv + 1, gold: p.gold, gems: p.gems };
  }

  /**
   * إرسال جيش أو كشافة (يتحقق الخادم من الملكية والجنود والمسافة عبر الجسور الـ 86)
   */
  dispatchMarch(userId, payload, nowMs = Date.now()) {
    const p = this.accruePlayer(userId, nowMs);
    if (!p) return { ok: false, error: 'اللاعب غير مسجل.' };

    const fromId = Number(payload?.fromCastleId);
    const toId = Number(payload?.toCastleId);
    const isScout = Boolean(payload?.isScout);
    const requestedTroops = Math.floor(Number(payload?.troops) || 0);
    const bridgeWaypoints = Array.isArray(payload?.bridgeWaypoints) ? payload.bridgeWaypoints : [];

    if (fromId === toId || !this.castles[fromId] || !this.castles[toId]) {
      return { ok: false, error: 'إحداثيات القلاع غير صالحة.' };
    }

    const from = this.castles[fromId];
    const to = this.castles[toId];
    if (from.ownerUserId !== userId) {
      this._logAudit('anti_cheat', userId, 'castle', fromId, { reason: 'march_not_owner' }, nowMs);
      return { ok: false, error: 'لا تملك قلعة الانطلاق.' };
    }

    const maxSendable = Math.floor(from.troops) - 1;
    const troopsSent = isScout ? 1 : requestedTroops;
    if (troopsSent < 1 || troopsSent > maxSendable) {
      return {
        ok: false,
        error: 'عدد الجنود غير كافٍ (يجب إبقاء جندي واحد على الأقل للحامية).',
        available: Math.max(0, maxSendable),
      };
    }

    // المسافة الموثوقة على الخادم تمنع تزييف زمن الوصول السريع
    const distance = computeAuthoritativeDistance(from, to, bridgeWaypoints);
    const bonuses = this.getPlayerBonuses(p);
    const travelSec = estimateTravelSeconds(distance, isScout, troopsSent, bonuses.spd);
    const arrivesAt = nowMs + Math.round(travelSec * 1000);

    from.troops -= troopsSent;

    const march = {
      id: `mrc_${nowMs}_${Math.random().toString(36).slice(2, 8)}`,
      seasonNumber: this.season.seasonNumber,
      attackerUserId: userId,
      fromCastleId: fromId,
      toCastleId: toId,
      troopsSent,
      isScout,
      isBoosted: false,
      bridgeIds: Array.isArray(payload?.bridgeIds) ? payload.bridgeIds.slice(0, 16) : [],
      distance,
      departedAt: nowMs,
      arrivesAt,
      status: 'in_flight',
      result: null,
    };
    this.marches.set(march.id, march);
    this._broadcast({
      type: 'march.dispatched',
      march: {
        id: march.id,
        attackerUserId: userId,
        fromCastleId: fromId,
        toCastleId: toId,
        isScout,
        departedAt: nowMs,
        arrivesAt,
        travelSec,
      },
    });
    return { ok: true, march, travelSec };
  }

  /**
   * حسم جميع المسيرات التي حان موعد وصولها
   */
  resolveDueMarches(nowMs = Date.now()) {
    const resolved = [];
    for (const march of this.marches.values()) {
      if (march.status !== 'in_flight' || march.arrivesAt > nowMs) continue;
      const res = this._resolveSingleMarch(march, nowMs);
      resolved.push(res);
    }
    return resolved;
  }

  _resolveSingleMarch(march, nowMs) {
    const attacker = this.players.get(march.attackerUserId);
    const target = this.castles[march.toCastleId];
    if (!attacker || !target) {
      march.status = 'cancelled';
      return { marchId: march.id, cancelled: true };
    }

    const defUserId = target.ownerUserId;
    const defender = defUserId ? this.players.get(defUserId) : null;
    if (defender) this.accruePlayer(defUserId, nowMs);

    // 1) حالة الاستكشاف
    if (march.isScout) {
      if (defUserId !== march.attackerUserId) {
        attacker.scoutedIds.add(target.id);
      }
      march.status = 'resolved';
      march.result = {
        type: 'scout',
        castleId: target.id,
        troopsRevealed: Math.floor(target.troops),
        level: target.level,
      };
      return { marchId: march.id, ...march.result };
    }

    // 2) حالة التعزيز لقلعة يملكها نفس اللاعب
    if (defUserId === march.attackerUserId) {
      target.troops += march.troopsSent;
      march.status = 'resolved';
      march.result = { type: 'reinforce', castleId: target.id, troopsNow: Math.floor(target.troops) };
      return { marchId: march.id, ...march.result };
    }

    // 3) حالة القتال الموثوق باستخدام resolveCastleCombat
    const atkBonuses = this.getPlayerBonuses(attacker);
    const defBonuses = defender ? this.getPlayerBonuses(defender) : { def: 0 };
    const atkMult = (1 + atkBonuses.atk / 100) * (march.isBoosted ? 1.3 : 1);

    const combat = resolveCastleCombat(
      march.troopsSent,
      atkMult,
      target.level,
      target.troops,
      defBonuses.def
    );

    if (combat.captured) {
      const prevOwner = target.ownerUserId;
      target.ownerUserId = march.attackerUserId;
      target.troops = combat.remainingTroops;
      target.lastAccrualAt = nowMs;
      attacker.scoutedIds.add(target.id);
      attacker.capturedCount += 1;
      attacker.battlesWon += 1;

      const goldReward = captureGoldReward(target.type, atkBonuses.gold);
      const gemReward = rollCaptureGems(
        target.type,
        prevOwner === null ? 0 : prevOwner,
        target.level,
        this.rng,
        march.attackerUserId
      );
      attacker.gold += goldReward;
      attacker.totalGold += goldReward;
      if (gemReward > 0) attacker.gems += gemReward;

      march.status = 'resolved';
      march.result = {
        type: 'battle',
        captured: true,
        castleId: target.id,
        previousOwner: prevOwner,
        newOwner: march.attackerUserId,
        remainingTroops: combat.remainingTroops,
        wallDefense: combat.wallDefense,
        goldReward,
        gemReward,
      };
      this._logAudit('capture', march.attackerUserId, 'castle', target.id, march.result, nowMs);
    } else {
      target.troops = combat.remainingTroops;
      if (defender) defender.battlesWon += 1;
      march.status = 'resolved';
      march.result = {
        type: 'battle',
        captured: false,
        castleId: target.id,
        remainingTroops: combat.remainingTroops,
        wallDefense: combat.wallDefense,
        defense: combat.defense,
        power: combat.power,
        goldReward: 0,
        gemReward: 0,
      };
    }

    this._broadcast({ type: 'march.resolved', marchId: march.id, result: march.result });
    return { marchId: march.id, ...march.result };
  }

  /* ---- النقابات الحقيقية فقط (بدون AI) ---- */

  createGuild(userId, payload, nowMs = Date.now()) {
    const p = this.players.get(userId);
    if (!p) return { ok: false, error: 'اللاعب غير مسجل.' };
    if (this.guildByUser.has(userId)) {
      return { ok: false, error: 'أنت منضم بالفعل إلى نقابة. غادرها أولاً.' };
    }

    const valid = sanitizeGuildPayload(payload);
    if (!valid.ok) return valid;

    for (const g of this.guilds.values()) {
      if (g.name.toLowerCase() === valid.guild.name.toLowerCase()) {
        return { ok: false, error: 'اسم النقابة مستخدم بالفعل.' };
      }
      if (g.tag.toLowerCase() === valid.guild.tag.toLowerCase()) {
        return { ok: false, error: 'وسم النقابة مستخدم بالفعل.' };
      }
    }

    const guild = {
      id: `g_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
      ...valid.guild,
      leaderUserId: userId,
      members: [userId],
      createdAt: nowMs,
      updatedAt: nowMs,
    };
    this.guilds.set(guild.id, guild);
    this.guildByUser.set(userId, guild.id);
    this._logAudit('guild_create', userId, 'guild', guild.id, { name: guild.name, tag: guild.tag }, nowMs);
    return { ok: true, guild };
  }

  joinGuild(userId, guildId, nowMs = Date.now()) {
    const p = this.players.get(userId);
    if (!p) return { ok: false, error: 'اللاعب غير مسجل.' };
    if (this.guildByUser.has(userId)) return { ok: false, error: 'أنت عضو في نقابة بالفعل.' };

    const g = this.guilds.get(guildId);
    if (!g) return { ok: false, error: 'النقابة غير موجودة.' };
    if (g.privacy === 'invite') return { ok: false, error: 'هذه النقابة بالدعوة فقط.' };
    if (g.members.length >= 50) return { ok: false, error: 'النقابة ممتلئة (50 عضواً).' };

    g.members.push(userId);
    g.updatedAt = nowMs;
    this.guildByUser.set(userId, g.id);
    this._logAudit('guild_join', userId, 'guild', g.id, {}, nowMs);
    return { ok: true, guild: g };
  }

  leaveGuild(userId, nowMs = Date.now()) {
    const gid = this.guildByUser.get(userId);
    if (!gid) return { ok: false, error: 'لست عضواً في أي نقابة.' };
    const g = this.guilds.get(gid);
    this.guildByUser.delete(userId);
    if (!g) return { ok: true };

    g.members = g.members.filter((m) => m !== userId);
    g.updatedAt = nowMs;
    if (g.members.length === 0) {
      this.guilds.delete(gid);
      return { ok: true, disbanded: true };
    }
    if (g.leaderUserId === userId) {
      g.leaderUserId = g.members[0];
    }
    return { ok: true, guild: g };
  }

  getUserGuild(userId) {
    const gid = this.guildByUser.get(userId);
    return gid ? (this.guilds.get(gid) || null) : null;
  }

  /* ---- لوحة الصدارة (الممالك / النقابات / المواسم) ---- */

  getLeaderboard(nowMs = Date.now()) {
    this.accrueAll(nowMs);

    const stats = new Map();
    for (const [userId, p] of this.players.entries()) {
      stats.set(userId, { castles: 0, levelSum: 0, troops: 0, player: p });
    }
    for (let i = 0; i < this.castles.length; i++) {
      const c = this.castles[i];
      if (!c.ownerUserId) continue;
      const st = stats.get(c.ownerUserId);
      if (st) {
        st.castles += 1;
        st.levelSum += c.level;
        st.troops += c.troops;
      }
    }

    const kingdoms = [];
    const byUser = new Map();
    for (const [userId, st] of stats.entries()) {
      const bonuses = this.getPlayerBonuses(st.player);
      const gearBonus = sumGearBonusPoints(bonuses);
      const g = this.getUserGuild(userId);
      const power = computeKingdomPower(st.castles, st.levelSum, st.troops, gearBonus);
      const entry = {
        userId,
        name: st.player.displayName,
        color: st.player.kingdomColor,
        guildId: g ? g.id : null,
        guildTag: g ? g.tag : '',
        castles: st.castles,
        levelSum: st.levelSum,
        troops: Math.floor(st.troops),
        gearBonus,
        power,
      };
      kingdoms.push(entry);
      byUser.set(userId, entry);
    }

    kingdoms.sort((a, b) =>
      b.power - a.power ||
      b.castles - a.castles ||
      b.troops - a.troops ||
      a.userId.localeCompare(b.userId)
    );
    kingdoms.forEach((k, idx) => { k.rank = idx + 1; });

    const guilds = [];
    for (const g of this.guilds.values()) {
      let totalPower = 0;
      let totalCastles = 0;
      let totalTroops = 0;
      for (const uid of g.members) {
        const km = byUser.get(uid);
        if (!km) continue;
        totalPower += km.power;
        totalCastles += km.castles;
        totalTroops += km.troops;
      }
      guilds.push({
        id: g.id,
        name: g.name,
        tag: g.tag,
        emblem: g.emblem,
        color: g.color,
        motto: g.motto,
        privacy: g.privacy,
        leaderUserId: g.leaderUserId,
        memberCount: g.members.length,
        castles: totalCastles,
        troops: totalTroops,
        power: totalPower,
      });
    }
    guilds.sort((a, b) =>
      b.power - a.power ||
      b.castles - a.castles ||
      b.memberCount - a.memberCount
    );
    guilds.forEach((g, idx) => { g.rank = idx + 1; });

    return {
      season: {
        seasonNumber: this.season.seasonNumber,
        startedAt: this.season.startedAt,
        endsAt: this.season.endsAt,
        remainingMs: Math.max(0, this.season.endsAt - nowMs),
        history: this.season.history,
      },
      kingdoms,
      guilds,
    };
  }

  /* ---- تصفير الموسم التلقائي كل 30 يوماً (Alarm / Check) ---- */

  async checkAndRolloverSeason(nowMs = Date.now()) {
    if (!isSeasonExpired(this.season, nowMs)) return null;
    return this.rolloverSeason(nowMs);
  }

  async rolloverSeason(nowMs = Date.now()) {
    const rankings = this.getLeaderboard(nowMs);
    const endedNum = this.season.seasonNumber;
    const record = createSeasonChampionRecord(endedNum, rankings, nowMs);
    const nextHistory = [record, ...this.season.history].slice(0, 20);

    // 1) إلغاء جميع المسيرات الجارية
    this.marches.clear();

    // 2) إعادة بناء جميع القلاع الـ 10,000 محايدة م1 من البذرة الثابتة
    this._initCastles(nowMs);

    // 3) إعادة كل لاعب (حتى لو كان يملك 100 قلعة!) إلى عاصمة واحدة 1/10,000 م1
    // مع الحفاظ على: النقابة + العتاد + التشكيلات + الجواهر + مظهر القلعة
    const userIds = Array.from(this.players.keys());
    for (const userId of userIds) {
      const p = this.players.get(userId);
      const resetVals = buildSeasonResetPlayerState(p);
      const capId = this._pickFreeCapitalCastleId();
      if (capId >= 0) {
        const cap = this.castles[capId];
        cap.ownerUserId = userId;
        cap.type = WORLD_CONFIG.CASTLE_TYPE_CAPITAL;
        cap.level = WORLD_CONFIG.STARTING_CAPITAL_LEVEL;
        cap.troops = WORLD_CONFIG.STARTING_CAPITAL_TROOPS;
        cap.isCapital = true;
        cap.lastAccrualAt = nowMs;
        p.capitalCastleId = capId;
      }
      p.gold = resetVals.gold;
      p.totalGold = resetVals.totalGold;
      p.taxNextAt = resetVals.taxNextAt;
      p.upgrades = { def: 0, gen: 0, atk: 0 };
      p.gems = resetVals.gems;
      p.meta = resetVals.meta;
      p.scoutedIds = new Set();
      p.capturedCount = 0;
      p.battlesWon = 0;
      p.lastEconomyAt = nowMs;
    }

    this.season = createFreshSeason(endedNum + 1, nowMs, nextHistory);
    await this._scheduleSeasonAlarm();
    this._logAudit('season_reset', null, 'season', this.season.seasonNumber, record, nowMs);
    this._broadcast({
      type: 'season.rollover',
      endedSeason: endedNum,
      newSeason: this.season.seasonNumber,
      endsAt: this.season.endsAt,
      champion: record,
    });
    return record;
  }

  async alarm() {
    await this.checkAndRolloverSeason(Date.now());
  }

  _publicCastle(c, viewerUserId) {
    const p = viewerUserId ? this.players.get(viewerUserId) : null;
    const isMine = c.ownerUserId === viewerUserId;
    const revealed = isMine || (p && p.scoutedIds.has(c.id));
    return {
      id: c.id,
      ownerUserId: c.ownerUserId,
      type: c.type,
      level: c.level,
      troops: revealed ? Math.floor(c.troops) : null, // إخفاء الجنود حتى يتم الاستكشاف (Anti-Leak)
      scouted: Boolean(revealed),
      x: c.x,
      z: c.z,
      biome: c.biome,
      isCapital: c.isCapital,
    };
  }

  getWorldSnapshot(userId, nowMs = Date.now()) {
    const p = this.accruePlayer(userId, nowMs);
    if (!p) return null;
    const owned = [];
    const activeMarches = [];
    for (let i = 0; i < this.castles.length; i++) {
      if (this.castles[i].ownerUserId === userId) owned.push(this._publicCastle(this.castles[i], userId));
    }
    for (const m of this.marches.values()) {
      if (m.status !== 'in_flight') continue;
      if (m.attackerUserId === userId || this.castles[m.toCastleId]?.ownerUserId === userId) {
        activeMarches.push({
          id: m.id,
          attackerUserId: m.attackerUserId,
          fromCastleId: m.fromCastleId,
          toCastleId: m.toCastleId,
          troopsSent: m.attackerUserId === userId ? m.troopsSent : null,
          isScout: m.isScout,
          departedAt: m.departedAt,
          arrivesAt: m.arrivesAt,
        });
      }
    }
    const g = this.getUserGuild(userId);
    return {
      worldConfig: WORLD_CONFIG,
      season: {
        seasonNumber: this.season.seasonNumber,
        startedAt: this.season.startedAt,
        endsAt: this.season.endsAt,
        remainingMs: Math.max(0, this.season.endsAt - nowMs),
      },
      player: {
        userId: p.userId,
        displayName: p.displayName,
        capitalCastleId: p.capitalCastleId,
        gold: Math.floor(p.gold),
        gems: p.gems,
        taxNextAt: p.taxNextAt,
        activeLoadout: p.meta.activeLoadout,
        castleTheme: p.meta.castleTheme,
        ownedGear: p.meta.ownedGear,
        loadouts: p.meta.loadouts,
        bonuses: this.getPlayerBonuses(p),
        guild: g ? { id: g.id, name: g.name, tag: g.tag, emblem: g.emblem, color: g.color } : null,
      },
      ownedCastles: owned,
      activeMarches,
      onlinePlayers: this.players.size,
      serverTime: nowMs,
    };
  }

  _broadcast(payload) {
    const raw = JSON.stringify(payload);
    for (const ws of this.sockets.keys()) {
      try {
        ws.send(raw);
      } catch (_) {
        this.sockets.delete(ws);
      }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    const nowMs = Date.now();
    await this.checkAndRolloverSeason(nowMs);
    this.resolveDueMarches(nowMs);

    if (request.headers.get('Upgrade') === 'websocket') {
      const userId = request.headers.get('x-user-id') || '';
      const displayName = decodeURIComponent(request.headers.get('x-user-name') || 'مملكة');
      if (!userId) return new Response('Unauthorized', { status: 401 });
      this.ensurePlayer(userId, { displayName }, nowMs);

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      this.sockets.set(server, { userId });
      server.send(JSON.stringify({ type: 'world.snapshot', data: this.getWorldSnapshot(userId, nowMs) }));
      const cleanup = () => this.sockets.delete(server);
      server.addEventListener('close', cleanup);
      server.addEventListener('error', cleanup);
      return new Response(null, { status: 101, webSocket: client });
    }

    if (request.method === 'POST' && url.pathname === '/ensure-player') {
      const body = await request.json();
      const p = this.ensurePlayer(body.userId, body, nowMs);
      return Response.json({ ok: true, userId: p.userId, capitalCastleId: p.capitalCastleId });
    }
    if (request.method === 'GET' && url.pathname === '/snapshot') {
      const userId = url.searchParams.get('userId') || '';
      const snap = this.getWorldSnapshot(userId, nowMs);
      return snap ? Response.json({ ok: true, ...snap }) : Response.json({ ok: false, error: 'Not found' }, { status: 404 });
    }
    if (request.method === 'POST' && url.pathname === '/action/upgrade') {
      const body = await request.json();
      const res = this.upgradeCastle(body.userId, body.castleId, nowMs);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'POST' && url.pathname === '/action/tax') {
      const body = await request.json();
      const res = this.collectTax(body.userId, nowMs);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'POST' && url.pathname === '/action/march') {
      const body = await request.json();
      const res = this.dispatchMarch(body.userId, body, nowMs);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'POST' && url.pathname === '/action/gear-upgrade') {
      const body = await request.json();
      const res = this.upgradeGear(body.userId, body.gearId, nowMs);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'POST' && url.pathname === '/guild/create') {
      const body = await request.json();
      const res = this.createGuild(body.userId, body, nowMs);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'POST' && url.pathname === '/guild/join') {
      const body = await request.json();
      const res = this.joinGuild(body.userId, body.guildId, nowMs);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'POST' && url.pathname === '/guild/leave') {
      const body = await request.json();
      const res = this.leaveGuild(body.userId, nowMs);
      return Response.json(res, { status: res.ok ? 200 : 400 });
    }
    if (request.method === 'GET' && url.pathname === '/guild/me') {
      const userId = url.searchParams.get('userId') || '';
      return Response.json({ ok: true, guild: this.getUserGuild(userId) });
    }
    if (request.method === 'GET' && url.pathname === '/leaderboard') {
      return Response.json({ ok: true, ...this.getLeaderboard(nowMs) });
    }

    return new Response('Not found', { status: 404 });
  }
}
