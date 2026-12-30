import assert from 'node:assert/strict';
import {
  WORLD_CONFIG,
  MAX_CASTLE_LEVEL,
  TAX_COOLDOWN_MS,
  SEASON_DURATION_MS,
  GEM_DROP_CHANCE,
  baseWallDefense,
  upgradeCostForLevel,
  castleGoldRate,
  castleTroopRate,
  castleTroopCap,
  resolveCastleCombat,
  rollCaptureGems,
  computeKingdomPower,
  estimateTravelSeconds,
  computeAuthoritativeDistance,
  sumGearBonusPoints,
} from '../src/rules.js';
import { WorldDurableObject } from '../src/world-do.js';
import { ChatDurableObject, CHAT_LIMITS } from '../src/chat-do.js';
import worker from '../src/index.js';

let passed = 0;
async function test(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}]: ${name}`);
}

// ---------- 1. Exact v3.19.1 Math Parity ----------
await test('Wall defense exact values (L1=70, L2=91, L3=118, L5=200, L10=742)', () => {
  assert.equal(baseWallDefense(1), 70);
  assert.equal(baseWallDefense(2), 91);
  assert.equal(baseWallDefense(3), 118);
  assert.equal(baseWallDefense(5), 200);
  assert.equal(baseWallDefense(10), 742);
  assert.equal(MAX_CASTLE_LEVEL, 200);
});

await test('Upgrade cost exact +30% compounding rounded to 10 (200 -> 260 -> 340 -> 440 -> 570)', () => {
  assert.equal(upgradeCostForLevel(1), 200);
  assert.equal(upgradeCostForLevel(2), 260);
  assert.equal(upgradeCostForLevel(3), 340);
  assert.equal(upgradeCostForLevel(4), 440);
  assert.equal(upgradeCostForLevel(5), 570);
  assert.equal(upgradeCostForLevel(10), 2120);
  assert.equal(upgradeCostForLevel(20), 29240);
  assert.equal(upgradeCostForLevel(200), 0);
});

await test('Economy rates & world constants match v3.19.1', () => {
  assert.equal(WORLD_CONFIG.WORLD_SEED, 20261229);
  assert.equal(WORLD_CONFIG.TOTAL_CASTLES, 10000);
  assert.equal(WORLD_CONFIG.TOTAL_BRIDGES, 86);
  assert.equal(
    WORLD_CONFIG.BRIDGE_BREAKDOWN.atlantic +
      WORLD_CONFIG.BRIDGE_BREAKDOWN.sea +
      WORLD_CONFIG.BRIDGE_BREAKDOWN.river,
    86
  );
  assert.equal(WORLD_CONFIG.TOTAL_TREES, 4702);
  assert.equal(castleGoldRate(1), 2);
  assert.ok(Math.abs(castleGoldRate(2) - 2.6) < 1e-9);
  assert.equal(castleTroopRate(1), 1.0);
  assert.ok(Math.abs(castleTroopRate(2) - 1.3) < 1e-9);
  assert.equal(castleTroopCap(0, 1), 160);
  assert.equal(castleTroopCap(3, 1), 400);
});

await test('Combat: <70 attack loses vs empty L1 castle; >=70 captures', () => {
  const lose = resolveCastleCombat(69, 1.0, 1, 0, 0);
  assert.equal(lose.captured, false);
  assert.equal(lose.wallDefense, 70);
  assert.equal(lose.remainingTroops, 0);

  const winExact = resolveCastleCombat(70, 1.0, 1, 0, 0);
  assert.equal(winExact.captured, true);
  assert.equal(winExact.remainingTroops, 1);

  const winOver = resolveCastleCombat(120, 1.0, 1, 20, 0);
  assert.equal(winOver.captured, true);
  assert.equal(winOver.remainingTroops, 30);
});

await test('Gem drop rate sanity around 40% across 10,000 trials', () => {
  assert.equal(GEM_DROP_CHANCE, 0.40);
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let drops = 0;
  const trials = 10000;
  for (let i = 0; i < trials; i++) {
    if (rollCaptureGems(1, 'p2', 5, rng, 'p1') > 0) drops += 1;
  }
  const rate = drops / trials;
  assert.ok(rate >= 0.37 && rate <= 0.43, `Expected ~0.40 gem drop rate, got ${rate}`);
});

await test('Bridge-aware distance floor prevents spoofed shortcuts', () => {
  const a = { x: 0, z: 0 };
  const b = { x: 100, z: 0 };
  const direct = computeAuthoritativeDistance(a, b, []);
  const viaBridge = computeAuthoritativeDistance(a, b, [{ x: 50, z: 40 }]);
  assert.equal(direct, 100);
  assert.ok(viaBridge > direct);
  const tDirect = estimateTravelSeconds(direct, false, 50, 0);
  const tBridge = estimateTravelSeconds(viaBridge, false, 50, 0);
  assert.ok(tBridge > tDirect);
  const tScout = estimateTravelSeconds(direct, true, 1, 0);
  assert.ok(tScout < tDirect);
});

// ---------- 2. WorldDurableObject: Tax, Upgrade, Combat, Guild, Leaderboard, 30-Day Season ----------
await test('12h tax cooldown awards 10% once and locks until +12h', () => {
  const t0 = 1_700_000_000_000;
  const world = new WorldDurableObject(null, {}, { nowMs: t0 });
  world.ensurePlayer('u1', { displayName: 'مملكة النور' }, t0);

  const first = world.collectTax('u1', t0);
  assert.equal(first.ok, true);
  assert.equal(first.amount, 20); // 10% of 200 starting gold
  assert.equal(first.taxNextAt, t0 + TAX_COOLDOWN_MS);

  const blocked = world.collectTax('u1', t0 + TAX_COOLDOWN_MS - 60_000);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.remainingMs >= 59_000);

  const second = world.collectTax('u1', t0 + TAX_COOLDOWN_MS);
  assert.equal(second.ok, true);
  assert.ok(second.amount > 0);
});

await test('Authoritative castle upgrade validates ownership and gold', () => {
  const t0 = 1_700_000_000_000;
  const world = new WorldDurableObject(null, {}, { nowMs: t0 });
  const p1 = world.ensurePlayer('u1', { displayName: 'العز' }, t0);
  const p2 = world.ensurePlayer('u2', { displayName: 'المجد' }, t0);

  const hijack = world.upgradeCastle('u1', p2.capitalCastleId, t0);
  assert.equal(hijack.ok, false);

  const upg1 = world.upgradeCastle('u1', p1.capitalCastleId, t0);
  assert.equal(upg1.ok, true);
  assert.equal(upg1.newLevel, 2);
  assert.equal(upg1.cost, 200);

  const broke = world.upgradeCastle('u1', p1.capitalCastleId, t0);
  assert.equal(broke.ok, false);
});

await test('Guild create/join, power aggregation, and exact leaderboard formula', () => {
  const t0 = 1_700_000_000_000;
  const world = new WorldDurableObject(null, {}, { nowMs: t0 });
  const p1 = world.ensurePlayer('u1', { displayName: 'الصقر' }, t0);
  const p2 = world.ensurePlayer('u2', { displayName: 'العقاب' }, t0);

  const created = world.createGuild('u1', { name: 'درع العرب', tag: 'درع', emblem: '🛡️', color: '#2570e8', privacy: 'open' }, t0);
  assert.equal(created.ok, true);
  const joined = world.joinGuild('u2', created.guild.id, t0);
  assert.equal(joined.ok, true);
  assert.equal(joined.guild.members.length, 2);

  // Verify exact power formula
  const lb = world.getLeaderboard(t0);
  assert.equal(lb.kingdoms.length, 2);
  assert.equal(lb.guilds.length, 1);

  const b1 = world.getPlayerBonuses(p1);
  const expectedP1 = computeKingdomPower(1, 1, 140, sumGearBonusPoints(b1));
  const k1 = lb.kingdoms.find((k) => k.userId === 'u1');
  assert.equal(k1.power, expectedP1);
  assert.equal(lb.guilds[0].power, lb.kingdoms[0].power + lb.kingdoms[1].power);
  assert.equal(lb.guilds[0].castles, 2);

  // Leaving guild works cleanly
  const left = world.leaveGuild('u2', t0);
  assert.equal(left.ok, true);
  assert.equal(world.getUserGuild('u2'), null);
  assert.ok(p2.capitalCastleId !== p1.capitalCastleId);
});

await test('30-day season rollover resets a 100-castle empire back to 1/10,000 L1 capital while preserving Guild/Gear/Gems', async () => {
  const t0 = 1_700_000_000_000;
  const world = new WorldDurableObject(null, {}, { nowMs: t0 });
  const p1 = world.ensurePlayer('u1', { displayName: 'الإمبراطور' }, t0);
  world.ensurePlayer('u2', { displayName: 'المنافس' }, t0);

  // Give u1 a guild, gems, upgraded gear, and 100 total castles!
  const gRes = world.createGuild('u1', { name: 'عرش الأبطال', tag: 'بطل' }, t0);
  assert.equal(gRes.ok, true);
  p1.gems = 77;
  p1.meta.ownedGear.w_blade = 4;
  p1.gold = 999999;

  let assigned = world.getPlayerCastles('u1').length;
  for (let i = 0; i < world.castles.length && assigned < 100; i++) {
    if (world.castles[i].ownerUserId === null) {
      world.castles[i].ownerUserId = 'u1';
      world.castles[i].level = 8;
      world.castles[i].troops = 500;
      assigned += 1;
    }
  }
  assert.equal(world.getPlayerCastles('u1').length, 100);

  // Before 30 days: no reset
  assert.equal(await world.checkAndRolloverSeason(t0 + SEASON_DURATION_MS - 1000), null);

  // At 30 days: automatic rollover
  const record = await world.checkAndRolloverSeason(t0 + SEASON_DURATION_MS);
  assert.ok(record);
  assert.equal(record.seasonNumber, 1);
  assert.equal(record.championUserId, 'u1');
  assert.equal(record.championCastles, 100);
  assert.equal(world.season.seasonNumber, 2);

  // Verify u1 is strictly back to 1/10,000 L1 capital with 140 troops & 200 gold
  const afterCastles = world.getPlayerCastles('u1');
  assert.equal(afterCastles.length, 1);
  assert.equal(afterCastles[0].level, 1);
  assert.equal(afterCastles[0].troops, 140);
  assert.equal(p1.gold, 200);
  assert.equal(p1.taxNextAt, 0);

  // Verify Guild, Gear, and Gems preserved!
  assert.equal(world.getUserGuild('u1')?.id, gRes.guild.id);
  assert.equal(p1.gems, 77);
  assert.equal(p1.meta.ownedGear.w_blade, 4);
});

// ---------- 3. ChatDurableObject: Isolation, Rate Limit, Spam Filter, Mute, Block, Buffer ----------
await test('Global vs Guild chat room isolation, rate limit, mute, block, spam filter, and bounded buffer', async () => {
  const t0 = 1_700_000_000_000;
  const chat = new ChatDurableObject(null, {});
  const u1 = { userId: 'u1', displayName: 'أحمد', guildId: 'g1', guildTag: 'درع' };
  const u2 = { userId: 'u2', displayName: 'سالم', guildId: 'g2', guildTag: 'نار' };
  const u3 = { userId: 'u3', displayName: 'فهد', guildId: 'g1', guildTag: 'درع' };

  // Global message works
  const gMsg = await chat.sendMessage(u1, { scope: 'global', text: 'السلام عليكم جميعاً' }, t0);
  assert.equal(gMsg.ok, true);

  // Guild isolation: u2 cannot send or read g1
  const crossSend = await chat.sendMessage(u2, { scope: 'guild', guildId: 'g1', text: 'تسلل' }, t0 + 2000);
  assert.equal(crossSend.ok, false);
  assert.equal(crossSend.code, 'FORBIDDEN_ROOM');
  const crossRead = chat.getHistory(u2, { scope: 'guild', guildId: 'g1' });
  assert.equal(crossRead.ok, false);
  assert.equal(crossRead.code, 'FORBIDDEN_ROOM');

  // u3 in same guild g1 can see u1's guild message
  const okGuild = await chat.sendMessage(u1, { scope: 'guild', guildId: 'g1', text: 'موعد الهجوم المساء' }, t0 + 2000);
  assert.equal(okGuild.ok, true);
  assert.equal(chat.getHistory(u3, { scope: 'guild', guildId: 'g1' }).messages.length, 1);

  // Rate limit: too fast interval
  const tooFast = await chat.sendMessage(u1, { scope: 'global', text: 'سريع جداً' }, t0 + 2500);
  assert.equal(tooFast.ok, false);
  assert.equal(tooFast.code, 'RATE_LIMIT_INTERVAL');

  // Spam link filter
  const linkSpam = await chat.sendMessage(u2, { scope: 'global', text: 'اضغط https://spam.example' }, t0 + 5000);
  assert.equal(linkSpam.ok, false);
  assert.equal(linkSpam.code, 'FILTERED');

  // Mute blocks sending
  chat.muteUser('u2', 60_000, t0 + 6000);
  const mutedSend = await chat.sendMessage(u2, { scope: 'global', text: 'هل أنا مكتوم؟' }, t0 + 7000);
  assert.equal(mutedSend.ok, false);
  assert.equal(mutedSend.code, 'MUTED');

  // Block hides messages from blocker's history
  chat.blockUser('u3', 'u1');
  assert.equal(chat.getHistory(u3, { scope: 'guild', guildId: 'g1' }).messages.length, 0);

  // Report stores cleanly
  const rep = await chat.reportMessage({
    reporterUserId: 'u3',
    targetUserId: 'u2',
    reason: 'spam',
    details: 'محاولة إرسال رابط',
  }, t0 + 8000);
  assert.equal(rep.ok, true);

  // Bounded buffer cap check
  for (let i = 0; i < CHAT_LIMITS.ROOM_BUFFER_SIZE + 25; i++) {
    await chat.sendMessage(
      { userId: `bot_${i}`, displayName: `مستخدم ${i}`, guildId: null, guildTag: '' },
      { scope: 'global', text: `رسالة اختبار رقم ${i}` },
      t0 + 20_000 + i * 2000
    );
  }
  const hist = chat.getHistory(u1, { scope: 'global', limit: 200 });
  assert.equal(hist.messages.length, CHAT_LIMITS.ROOM_BUFFER_SIZE);
});

// ---------- 4. End-to-End Worker Router Smoke Test ----------
await test('HTTP API Router end-to-end flow (health, guest auth, snapshot, tax, guild, leaderboard, chat)', async () => {
  const worldDO = new WorldDurableObject(null, {});
  const chatDO = new ChatDurableObject(null, {});
  const env = {
    ENVIRONMENT: 'test',
    ALLOW_DEV_OTP: 'true',
    SESSION_SECRET: 'test-only-local-secret',
    WORLD_DO: { idFromName: () => 'w1', get: () => worldDO },
    CHAT_DO: { idFromName: () => 'c1', get: () => chatDO },
  };

  const health = await (await worker.fetch(new Request('https://local/api/health'), env)).json();
  assert.equal(health.ok, true);
  assert.equal(health.totalCastles, 10000);
  assert.equal(health.totalBridges, 86);
  assert.equal(health.totalTrees, 4702);

  // Unauthorized blocked
  const unauth = await worker.fetch(new Request('https://local/api/world/snapshot'), env);
  assert.equal(unauth.status, 401);

  // Guest login
  const guest = await (await worker.fetch(new Request('https://local/api/auth/guest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName: 'مملكة الكويت' }),
  }), env)).json();
  assert.equal(guest.ok, true);
  assert.ok(guest.token);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${guest.token}`,
  };

  const snap = await (await worker.fetch(new Request('https://local/api/world/snapshot', { headers: authHeaders }), env)).json();
  assert.equal(snap.ok, true);
  assert.equal(snap.ownedCastles.length, 1);
  assert.equal(snap.ownedCastles[0].level, 1);

  const tax = await (await worker.fetch(new Request('https://local/api/action/tax', { method: 'POST', headers: authHeaders, body: '{}' }), env)).json();
  assert.equal(tax.ok, true);

  const guild = await (await worker.fetch(new Request('https://local/api/guilds/create', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ name: 'فرسان الخليج', tag: 'خليج' }),
  }), env)).json();
  assert.equal(guild.ok, true);

  const lb = await (await worker.fetch(new Request('https://local/api/leaderboard', { headers: authHeaders }), env)).json();
  assert.equal(lb.ok, true);
  assert.equal(lb.kingdoms.length, 1);
  assert.equal(lb.guilds.length, 1);

  const chatSend = await (await worker.fetch(new Request('https://local/api/chat/send', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ scope: 'guild', guildId: guild.guild.id, text: 'أهلاً بأعضاء النقابة!' }),
  }), env)).json();
  assert.equal(chatSend.ok, true);

  const chatHist = await (await worker.fetch(new Request(`https://local/api/chat/history?scope=guild&guildId=${guild.guild.id}`, {
    headers: authHeaders,
  }), env)).json();
  assert.equal(chatHist.ok, true);
  assert.equal(chatHist.messages.length, 1);
});

console.log(`\nALL ${passed} TESTS PASSED SUCCESSFULLY!`);
