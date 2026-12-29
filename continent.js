/* =====================================================================
   عرش الحصون — 10,000-Castle Grand Continent Generator & Spatial Index
   ===================================================================== */
(function (global) {
  'use strict';

  var TOTAL_CASTLES = 10000;
  var WORLD_W = 3000;
  var WORLD_D = 2520;
  var HALF_W = WORLD_W * 0.5;
  var HALF_D = WORLD_D * 0.5;
  var MIN_CASTLE_DIST = 16.0;

  // Spatial Hash Grid for O(1) picking, culling & LOD swapping
  var GRID_COLS = 40;
  var GRID_ROWS = 34;
  var CELL_W = WORLD_W / GRID_COLS;
  var CELL_D = WORLD_D / GRID_ROWS;

  // Owner IDs
  var OWNER_NEUTRAL = 0;
  var OWNER_PLAYER = 1;
  var OWNER_CRIMSON = 2;
  var OWNER_EMERALD = 3;
  var OWNER_AMBER = 4;
  var OWNER_PURPLE = 5;
  var OWNER_IRON = 6;

  // Biome IDs
  var BIOME_PLAINS = 0;
  var BIOME_DESERT = 1;
  var BIOME_HIGHLAND = 2;
  var BIOME_SNOW = 3;

  // 7 Continuous Connected Sculpted Mountain Ranges (strictly on dry land, clear of capitals & bridges)
  var MOUNTAIN_RANGES = [
    {
      id: 'north_alpine',
      name: 'سلسلة الشمال الجليدية',
      biome: 'snow',
      halfWidth: 20,
      height: 15.5,
      pts: [[-720, -640], [-480, -785], [-210, -860], [120, -855], [390, -775], [630, -640]],
    },
    {
      id: 'east_spine',
      name: 'سلسلة الشرق الصخرية',
      biome: 'rock',
      halfWidth: 20,
      height: 14.0,
      pts: [[790, -340], [855, -165], [875, 25], [845, 215], [790, 340]],
    },
    {
      id: 'west_shield',
      name: 'سلسلة الدرع الغربي',
      biome: 'rock',
      halfWidth: 18,
      height: 13.0,
      pts: [[-525, 295], [-465, 235], [-395, 200], [-320, 215], [-270, 275]],
    },
    {
      id: 'sw_ridge',
      name: 'سلسلة الجنوب الغربي',
      biome: 'rock',
      halfWidth: 18,
      height: 12.5,
      pts: [[-760, 575], [-600, 660], [-420, 695], [-230, 670]],
    },
    {
      id: 'se_desert',
      name: 'سلسلة الرمال الحمراء',
      biome: 'desert',
      halfWidth: 19,
      height: 11.5,
      pts: [[175, 425], [335, 490], [505, 520], [645, 475]],
    },
    {
      id: 'crown_east',
      name: 'سلسلة التاج الشرقية',
      biome: 'rock',
      halfWidth: 18,
      height: 12.5,
      pts: [[380, -350], [490, -275], [545, -155], [505, -45]],
    },
    {
      id: 'far_west',
      name: 'سلسلة الحارس الغربي',
      biome: 'snow',
      halfWidth: 19,
      height: 13.5,
      pts: [[-880, -200], [-830, -25], [-795, 165], [-775, 340]],
    },
  ];

  function distPointToSegSq(px, pz, ax, az, bx, bz) {
    var abx = bx - ax, abz = bz - az;
    var lenSq = abx * abx + abz * abz;
    if (lenSq < 1e-6) {
      var dx0 = px - ax, dz0 = pz - az;
      return dx0 * dx0 + dz0 * dz0;
    }
    var t = ((px - ax) * abx + (pz - az) * abz) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    var cx = ax + abx * t;
    var cz = az + abz * t;
    var dx = px - cx, dz = pz - cz;
    return dx * dx + dz * dz;
  }

  function distPointToSeg(px, pz, ax, az, bx, bz) {
    return Math.sqrt(distPointToSegSq(px, pz, ax, az, bx, bz));
  }

  function queryMountainDistance(x, z) {
    var minDist = 1e9;
    var minMargin = 1e9;
    var nearestRange = null;
    for (var r = 0; r < MOUNTAIN_RANGES.length; r++) {
      var rg = MOUNTAIN_RANGES[r];
      var pts = rg.pts;
      for (var i = 0; i < pts.length - 1; i++) {
        var d = distPointToSeg(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        var margin = d - rg.halfWidth;
        if (margin < minMargin) {
          minMargin = margin;
          minDist = d;
          nearestRange = rg;
        }
      }
    }
    return { dist: minDist, margin: minMargin, range: nearestRange };
  }

  function castleAvoidRadius(type) {
    // Visual plinth outer radius + safe army clearance margin
    if (type === 3) return 5.8;
    if (type === 2) return 4.6;
    if (type === 1) return 3.9;
    return 3.4;
  }

  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(ix, iz) {
    var n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function noise2(x, z) {
    var ix = Math.floor(x);
    var iz = Math.floor(z);
    var fx = x - ix;
    var fz = z - iz;
    var ux = fx * fx * (3 - 2 * fx);
    var uz = fz * fz * (3 - 2 * fz);
    var a = hash2(ix, iz);
    var b = hash2(ix + 1, iz);
    var c = hash2(ix, iz + 1);
    var d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  function fbm(x, z, octaves) {
    var v = 0, amp = 0.5, freq = 1.0;
    var n = octaves || 4;
    for (var i = 0; i < n; i++) {
      v += amp * noise2(x * freq, z * freq);
      freq *= 2.04;
      amp *= 0.5;
    }
    return v;
  }

  function smoothstep(e0, e1, x) {
    var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  /* ---- Continent Heightfield & Biome Field ---- */
  function sampleContinentHeight(x, z) {
    // Normalize into reference 1040x880 design coordinates so rivers, gulf & ridges scale seamlessly!
    var sx = x * (520 / HALF_W);
    var sz = z * (440 / HALF_D);
    var nx = sx / 520;
    var nz = sz / 440;

    // Dramatic sweeping multi-lobe continent silhouette with bays & inland sea!
    var baseDist = Math.sqrt(nx * nx * 1.04 + nz * nz * 1.08);
    var coastWarp = fbm(sx * 0.0052 + 2.4, sz * 0.0052 - 1.7, 4);
    var landMask = 1.0 - smoothstep(0.62, 0.94, baseDist + (coastWarp - 0.5) * 0.34);

    // Great central turquoise inland sea (Gulf of the Crown)
    var gx = (sx + 18) / 145;
    var gz = (sz + 8) / 108;
    var gulfWarp = fbm(sx * 0.011 + 6.3, sz * 0.011 - 4.1, 3);
    var gulf = Math.sqrt(gx * gx + gz * gz) + (coastWarp - 0.5) * 0.42 + (gulfWarp - 0.5) * 0.34;
    var gulfCarve = 1.0 - smoothstep(0.32, 0.85, gulf);
    // Keep a dramatic central crown island rising inside the gulf!
    var cx = (sx + 18) / 48;
    var cz = (sz + 8) / 42;
    var crownIsland = 1.0 - smoothstep(0.30, 0.96, Math.sqrt(cx * cx + cz * cz) + (gulfWarp - 0.5) * 0.28);
    gulfCarve = Math.max(0, gulfCarve * (1.0 - crownIsland * 1.05));

    // Scenic river canyons cutting diagonally from northern peaks to gulf
    var rx1 = Math.sin(sz * 0.011 + 0.6) * 62 - 90;
    var river1 = (1.0 - smoothstep(0, 14, Math.abs(sx - rx1))) * (sz < -10 && sz > -310 ? 1 : 0);

    var hills = fbm(sx * 0.011 - 4.1, sz * 0.011 + 2.8, 4);
    var rWarpX = fbm(sx * 0.009 + 1.1, sz * 0.009 + 4.3, 3) * 48;
    var rWarpZ = fbm(sx * 0.009 - 3.7, sz * 0.009 - 1.9, 3) * 48;
    var ridgeNoise = Math.abs(fbm((sx + rWarpX) * 0.013 + 7.2, (sz + rWarpZ) * 0.013 - 3.5, 3) - 0.5) * 2.0;
    var ridge = Math.pow(Math.max(0, 1.0 - ridgeNoise), 1.65);
    var swRidgeNoise = Math.abs(fbm((sx - rWarpZ * 0.7) * 0.016 - 3.1, (sz + rWarpX * 0.7) * 0.016 + 5.7, 3) - 0.5) * 2.0;
    var swRidge = Math.pow(Math.max(0, 1.0 - swRidgeNoise), 1.9);

    // Dramatic alpine spines in north, east & scenic ridges framing the western plains
    var northRange = smoothstep(-20, -290, sz) * landMask;
    var eastRange = smoothstep(120, 390, sx) * smoothstep(-280, -20, sz) * landMask;
    var westHills = smoothstep(-80, -320, sx) * smoothstep(-10, 260, sz) * landMask * 0.58;

    var rawLand = landMask * (1.0 - gulfCarve * 0.95);
    var elev = -10.0 + smoothstep(0.05, 0.55, rawLand) * (13.5 + hills * 13.5);
    elev += ridge * 16.5 * northRange;
    elev += ridge * 11.5 * eastRange;
    elev += swRidge * 9.5 * westHills;
    elev += crownIsland * 9.5;
    elev -= river1 * 5.2;

    // Carve connected, continuous sculpted ridge spines directly into the 3D terrain mesh!
    for (var mr = 0; mr < MOUNTAIN_RANGES.length; mr++) {
      var mrg = MOUNTAIN_RANGES[mr];
      var mpts = mrg.pts;
      var bestD = 1e9;
      for (var mi = 0; mi < mpts.length - 1; mi++) {
        var md = distPointToSeg(x, z, mpts[mi][0], mpts[mi][1], mpts[mi + 1][0], mpts[mi + 1][1]);
        if (md < bestD) bestD = md;
      }
      var outer = mrg.halfWidth * 1.9;
      if (bestD < outer) {
        var tRidge = 1.0 - smoothstep(0, outer, bestD);
        var crag = 0.84 + 0.32 * noise2(x * 0.045 + mr * 3.1, z * 0.045 - mr * 1.9);
        elev += Math.pow(tRidge, 1.35) * mrg.height * crag;
      }
    }

    return elev;
  }

  function sampleBiome(x, z, elev) {
    var sx = x * (520 / HALF_W);
    var sz = z * (440 / HALF_D);
    var moisture = fbm(sx * 0.0048 + 11.3, sz * 0.0048 - 5.2, 3);
    // Northern alpine zone = Snow Peaks
    if (sz < -175 + (moisture - 0.5) * 90 && elev > 6.0) return BIOME_SNOW;
    if (elev > 17.5) return BIOME_SNOW;
    // South-East continent = Golden Desert Dunes
    if (sx > 45 + (moisture - 0.5) * 120 && sz > -40 + (moisture - 0.5) * 110) return BIOME_DESERT;
    // Elevated crags = Highlands
    if (elev > 10.6 || (sz < -90 && moisture < 0.48)) return BIOME_HIGHLAND;
    // Lush Emerald Plains
    return BIOME_PLAINS;
  }

  /* ---- Arabic Syllable Generator for Unique Regional Castle Names ---- */
  var NAME_PREFIX = ['ثغر', 'حصن', 'قلعة', 'برج', 'ربوة', 'واحة', 'معبر', 'قصر', 'دار', 'سراي', 'ذروة', 'وادي', 'مرصد', 'ميناء', 'بوابة', 'تل'];
  var NAME_CORE = ['العز', 'المجد', 'الشمس', 'الصقر', 'الزمرد', 'النسيم', 'الذهب', 'الرعد', 'الفجر', 'الياقوت', 'النخيل', 'السحاب', 'العقيق', 'النصر', 'المروة', 'الخليج', 'السندباد', 'الحرير', 'المرجان', 'البيارق', 'العنبر', 'الكرم', 'الجود', 'الرمح', 'الدُرّ', 'الأندلس', 'الطيب', 'الشهاب', 'البرد', 'القمر', 'الشموخ', 'المنار'];

  function makeCastleName(id, biome, type) {
    if (id === 0) return 'ثغر العز';
    if (type === 3) return 'عاصمة ' + NAME_CORE[id % NAME_CORE.length];
    var p = biome === BIOME_DESERT ? ['واحة', 'حصن', 'قلعة', 'بوابة'][id % 4]
      : biome === BIOME_SNOW ? ['ذروة', 'مرصد', 'قلعة', 'برج'][id % 4]
      : NAME_PREFIX[id % NAME_PREFIX.length];
    return p + ' ' + NAME_CORE[(id * 7) % NAME_CORE.length] + (type === 2 ? ' الأعلى' : '');
  }

  /* ---- Build Complete Exact 10,000-Castle Continent ---- */
  function generateContinent(seed) {
    var rand = mulberry32(seed || 20261229);

    // 1. Collect EXACTLY 10,000 real playable sites strictly on land
    //    with a hard spatial-hash minimum separation (zero touching/overlapping castles!).
    var candX = [];
    var candZ = [];
    var candY = [];

    var sepCell = MIN_CASTLE_DIST;
    var sepCols = Math.ceil(WORLD_W / sepCell) + 2;
    var sepRows = Math.ceil(WORLD_D / sepCell) + 2;
    var sepGrid = new Array(sepCols * sepRows);
    function sepKey(px, pz) {
      var sc = Math.max(0, Math.min(sepCols - 1, Math.floor((px + HALF_W) / sepCell)));
      var sr = Math.max(0, Math.min(sepRows - 1, Math.floor((pz + HALF_D) / sepCell)));
      return { c: sc, r: sr, i: sr * sepCols + sc };
    }
    function canPlaceCastle(px, pz, minD) {
      var minD2 = minD * minD;
      var k = sepKey(px, pz);
      for (var dr = -1; dr <= 1; dr++) {
        var nr = k.r + dr;
        if (nr < 0 || nr >= sepRows) continue;
        for (var dc = -1; dc <= 1; dc++) {
          var nc = k.c + dc;
          if (nc < 0 || nc >= sepCols) continue;
          var bucket = sepGrid[nr * sepCols + nc];
          if (!bucket) continue;
          for (var bi = 0; bi < bucket.length; bi++) {
            var id = bucket[bi];
            var dx = candX[id] - px;
            var dz = candZ[id] - pz;
            if (dx * dx + dz * dz < minD2) return false;
          }
        }
      }
      return true;
    }
    function registerCastle(px, pz, py) {
      var id = candX.length;
      candX.push(px);
      candZ.push(pz);
      candY.push(py);
      var k = sepKey(px, pz);
      if (!sepGrid[k.i]) sepGrid[k.i] = [];
      sepGrid[k.i].push(id);
    }

    var step = 17.4;
    for (var gz = -HALF_D + 52; gz <= HALF_D - 52; gz += step) {
      var rowOdd = Math.round(gz / step) % 2;
      for (var gx = -HALF_W + 52; gx <= HALF_W - 52; gx += step) {
        var jx = gx + (rowOdd ? step * 0.5 : 0) + (rand() - 0.5) * 4.2;
        var jz = gz + (rand() - 0.5) * 4.2;
        var y = sampleContinentHeight(jx, jz);
        if (y > 1.15 && queryMountainDistance(jx, jz).margin >= 9.0 && canPlaceCastle(jx, jz, MIN_CASTLE_DIST)) {
          registerCastle(jx, jz, y);
        }
      }
    }

    // If slightly under 10,000, top up with strictly separated random land fills (zero overlap!)
    var guard = 0;
    while (candX.length < TOTAL_CASTLES && guard < 350000) {
      guard++;
      var rx = (rand() - 0.5) * WORLD_W * 0.94;
      var rz = (rand() - 0.5) * WORLD_D * 0.94;
      var ry = sampleContinentHeight(rx, rz);
      if (ry > 0.95 && queryMountainDistance(rx, rz).margin >= 9.0 && canPlaceCastle(rx, rz, MIN_CASTLE_DIST)) {
        registerCastle(rx, rz, ry);
      }
    }
    var fallbackD = MIN_CASTLE_DIST - 1.0;
    while (candX.length < TOTAL_CASTLES && fallbackD >= 13.0) {
      for (var f = 0; f < 40000 && candX.length < TOTAL_CASTLES; f++) {
        var fx = (rand() - 0.5) * WORLD_W * 0.94;
        var fz = (rand() - 0.5) * WORLD_D * 0.94;
        var fy = sampleContinentHeight(fx, fz);
        if (fy > 0.95 && queryMountainDistance(fx, fz).margin >= 8.5 && canPlaceCastle(fx, fz, fallbackD)) {
          registerCastle(fx, fz, fy);
        }
      }
      fallbackD -= 0.75;
    }

    // Deterministically thin down to EXACTLY 10,000 well-spread castles
    var indices = new Int32Array(candX.length);
    for (var i = 0; i < candX.length; i++) indices[i] = i;
    // Fisher-Yates shuffle
    for (var s = indices.length - 1; s > 0; s--) {
      var j = Math.floor(rand() * (s + 1));
      var tmp = indices[s];
      indices[s] = indices[j];
      indices[j] = tmp;
    }

    var cx = new Float32Array(TOTAL_CASTLES);
    var cz = new Float32Array(TOTAL_CASTLES);
    var cy = new Float32Array(TOTAL_CASTLES);
    var biome = new Uint8Array(TOTAL_CASTLES);
    var owner = new Uint8Array(TOTAL_CASTLES);
    var type = new Uint8Array(TOTAL_CASTLES);
    var level = new Uint8Array(TOTAL_CASTLES);
    var troops = new Float32Array(TOTAL_CASTLES);
    var scouted = new Uint8Array(TOTAL_CASTLES);

    for (var n = 0; n < TOTAL_CASTLES; n++) {
      var pick = indices[n];
      cx[n] = candX[pick];
      cz[n] = candZ[pick];
      cy[n] = candY[pick];
      biome[n] = sampleBiome(cx[n], cz[n], cy[n]);
      owner[n] = OWNER_NEUTRAL;
      type[n] = 0; // outpost default
      level[n] = 1;
    }

    // Place Player Capital cleanly at the prime fertile South-West overlooking the Emerald Plains!
    var playerCapIdx = 0;
    var bestPlayerDist = 1e9;
    var scX = WORLD_W / 1640;
    var scZ = WORLD_D / 1380;
    var targetSeats = [
      { key: OWNER_PLAYER,  tx: -308 * scX, tz: 212 * scZ },
      { key: OWNER_CRIMSON, tx: 347 * scX,  tz: -227 * scZ },
      { key: OWNER_EMERALD, tx: -292 * scX, tz: -259 * scZ },
      { key: OWNER_AMBER,   tx: 370 * scX,  tz: 204 * scZ },
      { key: OWNER_PURPLE,  tx: 8 * scX,    tz: -384 * scZ },
      { key: OWNER_IRON,    tx: -544 * scX, tz: 8 * scZ },
    ];

    var capitalIndices = {};
    targetSeats.forEach(function (seat) {
      var bestId = -1;
      var bestD = 1e9;
      for (var k = 0; k < TOTAL_CASTLES; k++) {
        var d = Math.hypot(cx[k] - seat.tx, cz[k] - seat.tz);
        if (d < bestD) { bestD = d; bestId = k; }
      }
      if (bestId !== -1) {
        capitalIndices[seat.key] = bestId;
        if (seat.key === OWNER_PLAYER) playerCapIdx = bestId;
      }
    });

    // Guarantee ID 0 is the Player's Capital for crystal-clear bookmarking
    if (playerCapIdx !== 0) {
      var swapArr = function (arr) { var t = arr[0]; arr[0] = arr[playerCapIdx]; arr[playerCapIdx] = t; };
      swapArr(cx); swapArr(cz); swapArr(cy); swapArr(biome);
      Object.keys(capitalIndices).forEach(function (fk) {
        if (capitalIndices[fk] === 0) capitalIndices[fk] = playerCapIdx;
      });
      capitalIndices[OWNER_PLAYER] = 0;
    }

    // Start EVERY castle as neutral; distribute architectural tiers & balanced neutral garrisons!
    for (var m = 0; m < TOTAL_CASTLES; m++) {
      owner[m] = OWNER_NEUTRAL;

      // Distribute architectural tiers across the 10,000 castles!
      var rRoll = rand();
      if (rRoll > 0.945) {
        type[m] = 2; // Fortress (~550 strongholds)
        troops[m] = 14 + rand() * 10;
        level[m] = 1;
      } else if (rRoll > 0.72) {
        type[m] = 1; // Town (~2250 towns)
        troops[m] = 7 + rand() * 6;
      } else {
        type[m] = 0; // Outpost/Watchtower (~7200)
        troops[m] = 3 + rand() * 5;
      }
    }

    // STRICTLY 1 starting castle per kingdom (1/10,000 player + 1 per AI kingdom = 6 owned, 9,994 neutral!)
    targetSeats.forEach(function (seat) {
      var cid = capitalIndices[seat.key];
      owner[cid] = seat.key;
      type[cid] = 3;
      level[cid] = 1;
      troops[cid] = seat.key === OWNER_PLAYER ? 140 : 95;
    });

    // Build Spatial Hash Grid
    var buckets = new Array(GRID_COLS * GRID_ROWS);
    for (var bi = 0; bi < buckets.length; bi++) buckets[bi] = [];

    function cellOf(px, pz) {
      var col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((px + HALF_W) / CELL_W)));
      var row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((pz + HALF_D) / CELL_D)));
      return row * GRID_COLS + col;
    }

    for (var p = 0; p < TOTAL_CASTLES; p++) {
      buckets[cellOf(cx[p], cz[p])].push(p);
    }

    // Build Compact CSR Adjacency Graph (3–5 nearest neighbors within 22 units)
    var maxDeg = 5;
    var tempNbr = [];
    var neighborOffsets = new Int32Array(TOTAL_CASTLES + 1);
    var totalEdges = 0;

    for (var id = 0; id < TOTAL_CASTLES; id++) {
      neighborOffsets[id] = totalEdges;
      var ix = cx[id];
      var iz = cz[id];
      var cc = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((ix + HALF_W) / CELL_W)));
      var cr = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((iz + HALF_D) / CELL_D)));

      var cands = [];
      for (var dr = -1; dr <= 1; dr++) {
        var nr = cr + dr;
        if (nr < 0 || nr >= GRID_ROWS) continue;
        for (var dc = -1; dc <= 1; dc++) {
          var nc = cc + dc;
          if (nc < 0 || nc >= GRID_COLS) continue;
          var list = buckets[nr * GRID_COLS + nc];
          for (var li = 0; li < list.length; li++) {
            var oid = list[li];
            if (oid === id) continue;
            var dx = cx[oid] - ix;
            var dz = cz[oid] - iz;
            var d2 = dx * dx + dz * dz;
            if (d2 < 96 * 96) {
              cands.push({ id: oid, d2: d2 });
            }
          }
        }
      }
      cands.sort(function (a, b) { return a.d2 - b.d2; });
      var take = Math.min(maxDeg, cands.length);
      var rowList = [];
      for (var ti = 0; ti < take; ti++) {
        rowList.push(cands[ti].id);
      }
      tempNbr.push(rowList);
      totalEdges += take;
    }
    neighborOffsets[TOTAL_CASTLES] = totalEdges;

    var neighborIds = new Int32Array(totalEdges);
    var ptr = 0;
    for (var ei = 0; ei < TOTAL_CASTLES; ei++) {
      var rl = tempNbr[ei];
      for (var ri = 0; ri < rl.length; ri++) {
        neighborIds[ptr++] = rl[ri];
      }
    }

    // Keep all neighbors neutral (strict 1-castle start!) and softly balanced for brisk early expansion
    var pCapNeighbors = neighborIds.subarray(neighborOffsets[0], neighborOffsets[1]);
    for (var pn = 0; pn < pCapNeighbors.length; pn++) {
      var nid = pCapNeighbors[pn];
      if (owner[nid] === OWNER_NEUTRAL) {
        troops[nid] = 3 + (pn % 4);
        type[nid] = pn < 2 ? 1 : 0;
        level[nid] = 1;
      }
    }

    // Define 6 grand strategic stone bridges linking the Central Crown Island across the Gulf + river crossings!
    var bridges = [
      { x1: -28 * scX,  z1: -56 * scZ,  x2: -28 * scX,  z2: -172 * scZ, label: 'جسر الشمال الملكي' },
      { x1: -28 * scX,  z1: 41 * scZ,   x2: -28 * scX,  z2: 160 * scZ,  label: 'جسر الجنوب الذهبي' },
      { x1: -88 * scX,  z1: -13 * scZ,  x2: -249 * scX, z2: -13 * scZ,  label: 'جسر الغرب العظيم' },
      { x1: 35 * scX,   z1: -13 * scZ,  x2: 192 * scX,  z2: -13 * scZ,  label: 'جسر الشرق المنيع' },
      { x1: -155 * scX, z1: -232 * scZ, x2: -92 * scX,  z2: -232 * scZ, label: 'جسر الوادي الأخضر' },
      { x1: -114 * scX, z1: -364 * scZ, x2: -50 * scX,  z2: -364 * scZ, label: 'معبر القمم الثلجية' },
    ];

    return {
      count: TOTAL_CASTLES,
      worldW: WORLD_W,
      worldD: WORLD_D,
      halfW: HALF_W,
      halfD: HALF_D,
      minCastleDist: MIN_CASTLE_DIST,
      gridCols: GRID_COLS,
      gridRows: GRID_ROWS,
      cellW: CELL_W,
      cellD: CELL_D,
      buckets: buckets,
      cellOf: cellOf,
      x: cx,
      z: cz,
      y: cy,
      biome: biome,
      owner: owner,
      type: type,
      level: level,
      troops: troops,
      scouted: scouted,
      bridges: bridges,
      neighborOffsets: neighborOffsets,
      neighborIds: neighborIds,
      capitalIndices: capitalIndices,
      mountainRanges: MOUNTAIN_RANGES,
      queryMountainDistance: queryMountainDistance,
      castleAvoidRadius: castleAvoidRadius,
      getHeight: sampleContinentHeight,
      getBiome: sampleBiome,
      getName: function (id) { return makeCastleName(id, biome[id], type[id]); },
    };
  }

  /* ---- Fast Obstacle-Avoiding Pathfinder (Connected Mountains + All Intermediate Castles) ---- */
  function buildPathfinder(continent) {
    var NAV_COLS = 150;
    var NAV_ROWS = 126;
    var CW = WORLD_W / NAV_COLS;
    var CH = WORLD_D / NAV_ROWS;
    var TOTAL_CELLS = NAV_COLS * NAV_ROWS;
    var blocked = new Uint8Array(TOTAL_CELLS);
    var cellCost = new Float32Array(TOTAL_CELLS);

    for (var r = 0; r < NAV_ROWS; r++) {
      var wz = (r + 0.5) * CH - HALF_D;
      for (var c = 0; c < NAV_COLS; c++) {
        var wx = (c + 0.5) * CW - HALF_W;
        var idx = r * NAV_COLS + c;
        var mq = queryMountainDistance(wx, wz);
        if (mq.margin < 7.5) {
          blocked[idx] = 1;
          cellCost[idx] = 9999;
        } else {
          var h = sampleContinentHeight(wx, wz);
          // Gently prefer land over deep water, staying natural
          cellCost[idx] = h < 0.2 ? 1.38 : 1.0;
        }
      }
    }

    function toCol(wx) { return Math.max(0, Math.min(NAV_COLS - 1, Math.floor((wx + HALF_W) / CW))); }
    function toRow(wz) { return Math.max(0, Math.min(NAV_ROWS - 1, Math.floor((wz + HALF_D) / CH))); }
    function colX(c) { return (c + 0.5) * CW - HALF_W; }
    function rowZ(r) { return (r + 0.5) * CH - HALF_D; }

    function isSegClearMountains(ax, az, bx, bz, minMargin) {
      var len = Math.hypot(bx - ax, bz - az);
      var steps = Math.max(2, Math.ceil(len / 5.0));
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        if (queryMountainDistance(ax + (bx - ax) * t, az + (bz - az) * t).margin < minMargin) return false;
      }
      return true;
    }

    // Binary min-heap for sub-4ms A* across the entire 150x126 continent
    function runAStar(sc, sr, ec, er) {
      var startIdx = sr * NAV_COLS + sc;
      var goalIdx = er * NAV_COLS + ec;
      if (startIdx === goalIdx) return null;
      var gScore = new Float32Array(TOTAL_CELLS);
      var cameFrom = new Int32Array(TOTAL_CELLS);
      var closed = new Uint8Array(TOTAL_CELLS);
      gScore.fill(1e9);
      cameFrom.fill(-1);
      gScore[startIdx] = 0;

      var heapIdx = [];
      var heapF = [];
      function hPush(node, f) {
        heapIdx.push(node); heapF.push(f);
        var i = heapIdx.length - 1;
        while (i > 0) {
          var p = (i - 1) >> 1;
          if (heapF[p] <= heapF[i]) break;
          var ti = heapIdx[p]; heapIdx[p] = heapIdx[i]; heapIdx[i] = ti;
          var tf = heapF[p]; heapF[p] = heapF[i]; heapF[i] = tf;
          i = p;
        }
      }
      function hPop() {
        var top = heapIdx[0];
        var lastN = heapIdx.pop(), lastF = heapF.pop();
        if (heapIdx.length) {
          heapIdx[0] = lastN; heapF[0] = lastF;
          var i = 0, n = heapIdx.length;
          while (true) {
            var l = i * 2 + 1, r2 = l + 1, sm = i;
            if (l < n && heapF[l] < heapF[sm]) sm = l;
            if (r2 < n && heapF[r2] < heapF[sm]) sm = r2;
            if (sm === i) break;
            var ti = heapIdx[sm]; heapIdx[sm] = heapIdx[i]; heapIdx[i] = ti;
            var tf = heapF[sm]; heapF[sm] = heapF[i]; heapF[i] = tf;
            i = sm;
          }
        }
        return top;
      }

      hPush(startIdx, Math.hypot(ec - sc, er - sr));
      var dirs = [
        [1, 0, 1.0], [-1, 0, 1.0], [0, 1, 1.0], [0, -1, 1.0],
        [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142],
      ];
      var guard = 0;
      while (heapIdx.length && guard++ < 22000) {
        var cur = hPop();
        if (closed[cur]) continue;
        if (cur === goalIdx) {
          var out = [];
          var k = cur;
          while (k !== -1 && k !== startIdx) {
            out.push([colX(k % NAV_COLS), rowZ((k / NAV_COLS) | 0)]);
            k = cameFrom[k];
          }
          out.reverse();
          return out;
        }
        closed[cur] = 1;
        var cr = (cur / NAV_COLS) | 0;
        var cc = cur - cr * NAV_COLS;
        for (var d = 0; d < 8; d++) {
          var nc = cc + dirs[d][0];
          var nr = cr + dirs[d][1];
          if (nc < 0 || nc >= NAV_COLS || nr < 0 || nr >= NAV_ROWS) continue;
          var nIdx = nr * NAV_COLS + nc;
          if (closed[nIdx]) continue;
          if (nIdx !== goalIdx && blocked[nIdx]) continue;
          // Prevent diagonal corner-cutting across mountain cell edges
          if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
            if (blocked[cr * NAV_COLS + nc] || blocked[nr * NAV_COLS + cc]) continue;
          }
          var tentG = gScore[cur] + dirs[d][2] * cellCost[nIdx];
          if (tentG < gScore[nIdx]) {
            cameFrom[nIdx] = cur;
            gScore[nIdx] = tentG;
            hPush(nIdx, tentG + Math.hypot(ec - nc, er - nr));
          }
        }
      }
      return null;
    }

    function isPointClearOfCastles(px, pz, fromId, toId, pad) {
      var cc = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((px + HALF_W) / CELL_W)));
      var cr = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((pz + HALF_D) / CELL_D)));
      for (var dr = -1; dr <= 1; dr++) {
        var nr = cr + dr; if (nr < 0 || nr >= continent.gridRows) continue;
        for (var dc = -1; dc <= 1; dc++) {
          var nc = cc + dc; if (nc < 0 || nc >= continent.gridCols) continue;
          var list = continent.buckets[nr * continent.gridCols + nc];
          for (var i = 0; i < list.length; i++) {
            var id = list[i];
            if (id === fromId || id === toId) continue;
            var r = castleAvoidRadius(continent.type[id]) + (pad || 0);
            var dx = px - continent.x[id], dz = pz - continent.z[id];
            if (dx * dx + dz * dz < r * r) return false;
          }
        }
      }
      return true;
    }

    function avoidCastlesOnPolyline(pts, fromId, toId) {
      // Step 1: Multi-pass tangent detour arcs around ALL castles intersecting any segment
      var work = pts;
      for (var dp = 0; dp < 2; dp++) {
        var expanded = [work[0]];
        var anyHit = false;
        for (var i = 0; i < work.length - 1; i++) {
          var ax = work[i][0], az = work[i][1];
          var bx = work[i + 1][0], bz = work[i + 1][1];
          var abx = bx - ax, abz = bz - az;
          var ab2 = abx * abx + abz * abz;
          var segLen = Math.sqrt(ab2);
          if (segLen < 0.5) { expanded.push(work[i + 1]); continue; }

          var minX = Math.min(ax, bx) - 10, maxX = Math.max(ax, bx) + 10;
          var minZ = Math.min(az, bz) - 10, maxZ = Math.max(az, bz) + 10;
          var c0 = Math.max(0, Math.floor((minX + HALF_W) / CELL_W));
          var c1 = Math.min(continent.gridCols - 1, Math.floor((maxX + HALF_W) / CELL_W));
          var r0 = Math.max(0, Math.floor((minZ + HALF_D) / CELL_D));
          var r1 = Math.min(continent.gridRows - 1, Math.floor((maxZ + HALF_D) / CELL_D));
          var nx = -abz / segLen, nz = abx / segLen;
          var tx = abx / segLen, tz = abz / segLen;

          var hits = [];
          for (var rr = r0; rr <= r1; rr++) {
            for (var cc = c0; cc <= c1; cc++) {
              var list = continent.buckets[rr * continent.gridCols + cc];
              for (var li = 0; li < list.length; li++) {
                var id = list[li];
                if (id === fromId || id === toId) continue;
                var cx = continent.x[id], cz = continent.z[id];
                var t = ((cx - ax) * abx + (cz - az) * abz) / ab2;
                if (t < 0.0 || t > 1.0) continue;
                var px = ax + abx * t, pz = az + abz * t;
                var d = Math.hypot(cx - px, cz - pz);
                var rad = castleAvoidRadius(continent.type[id]) + 1.25;
                if (d < rad) {
                  var sideDot = (px - cx) * nx + (pz - cz) * nz;
                  hits.push({ id: id, t: t, cx: cx, cz: cz, rad: rad, sideDot: sideDot });
                }
              }
            }
          }
          hits.sort(function (a, b) { return a.t - b.t; });
          if (hits.length) anyHit = true;
          for (var hi = 0; hi < hits.length; hi++) {
            var h = hits[hi];
            var pushD = h.rad + 1.35;
            var w1x = h.cx + nx * pushD, w1z = h.cz + nz * pushD;
            var w2x = h.cx - nx * pushD, w2z = h.cz - nz * pushD;
            var m1 = queryMountainDistance(w1x, w1z).margin;
            var m2 = queryMountainDistance(w2x, w2z).margin;
            var sign = 1;
            if (m1 < 2.5 && m2 >= 2.5) sign = -1;
            else if (m2 < 2.5 && m1 >= 2.5) sign = 1;
            else if (h.sideDot < 0) sign = -1;
            else sign = 1;
            var sx = nx * sign, sz = nz * sign;
            var entryX = h.cx + sx * (pushD * 0.85) - tx * (pushD * 0.72);
            var entryZ = h.cz + sz * (pushD * 0.85) - tz * (pushD * 0.72);
            var apexX  = h.cx + sx * pushD;
            var apexZ  = h.cz + sz * pushD;
            var exitX  = h.cx + sx * (pushD * 0.85) + tx * (pushD * 0.72);
            var exitZ  = h.cz + sz * (pushD * 0.85) + tz * (pushD * 0.72);
            if (Math.hypot(entryX - ax, entryZ - az) > 1.8) expanded.push([entryX, entryZ]);
            expanded.push([apexX, apexZ]);
            if (Math.hypot(exitX - bx, exitZ - bz) > 1.8) expanded.push([exitX, exitZ]);
          }
          expanded.push(work[i + 1]);
        }
        work = expanded;
        if (!anyHit) break;
      }

      // Step 2: Densify (<= 2.2u segments) & run exact iterative repulsion off EVERY castle & mountain edge
      var cur = densifyPolyline(work, 2.2);
      var minMountainClear = 2.6;
      for (var pass = 0; pass < 8; pass++) {
        var moved = false;
        for (var vi = 1; vi < cur.length - 1; vi++) {
          var px2 = cur[vi][0], pz2 = cur[vi][1];
          // Push outside every non-endpoint castle circle
          var cc2 = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((px2 + HALF_W) / CELL_W)));
          var cr2 = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((pz2 + HALF_D) / CELL_D)));
          for (var dr2 = -1; dr2 <= 1; dr2++) {
            var nr2 = cr2 + dr2; if (nr2 < 0 || nr2 >= continent.gridRows) continue;
            for (var dc2 = -1; dc2 <= 1; dc2++) {
              var nc2 = cc2 + dc2; if (nc2 < 0 || nc2 >= continent.gridCols) continue;
              var bl = continent.buckets[nr2 * continent.gridCols + nc2];
              for (var bi2 = 0; bi2 < bl.length; bi2++) {
                var bid = bl[bi2];
                if (bid === fromId || bid === toId) continue;
                var minR = castleAvoidRadius(continent.type[bid]) + 0.55;
                var dx2 = px2 - continent.x[bid], dz2 = pz2 - continent.z[bid];
                var d2 = Math.hypot(dx2, dz2);
                if (d2 < minR) {
                  var ux = d2 > 0.01 ? dx2 / d2 : 1, uz = d2 > 0.01 ? dz2 / d2 : 0;
                  px2 = continent.x[bid] + ux * (minR + 0.15);
                  pz2 = continent.z[bid] + uz * (minR + 0.15);
                  moved = true;
                }
              }
            }
          }
          // Push outside every mountain range if repulsion nudged too close
          var mq = queryMountainDistance(px2, pz2);
          if (mq.margin < minMountainClear && mq.range) {
            var eps = 1.0;
            var gx = queryMountainDistance(px2 + eps, pz2).margin - queryMountainDistance(px2 - eps, pz2).margin;
            var gz = queryMountainDistance(px2, pz2 + eps).margin - queryMountainDistance(px2, pz2 - eps).margin;
            var gl = Math.hypot(gx, gz);
            if (gl > 1e-4) {
              var push = (minMountainClear - mq.margin) + 0.4;
              px2 += (gx / gl) * push;
              pz2 += (gz / gl) * push;
              moved = true;
            }
          }
          cur[vi][0] = px2;
          cur[vi][1] = pz2;
        }
        // Gentle Laplacian smoothing (never pulling into castles or mountains)
        if (pass < 2) {
          for (var si = 1; si < cur.length - 1; si++) {
            var sx = (cur[si - 1][0] + cur[si][0] * 2 + cur[si + 1][0]) * 0.25;
            var sz = (cur[si - 1][1] + cur[si][1] * 2 + cur[si + 1][1]) * 0.25;
            if (queryMountainDistance(sx, sz).margin >= minMountainClear && isPointClearOfCastles(sx, sz, fromId, toId, 0.35)) {
              cur[si][0] = sx;
              cur[si][1] = sz;
            }
          }
        }
        if (!moved) break;
      }

      // Step 3: Simplify collinear flat points so route ribbon geometry stays super lightweight on mobile!
      var out = [cur[0]];
      for (var qi = 1; qi < cur.length - 1; qi++) {
        var p0 = out[out.length - 1], p1 = cur[qi], p2 = cur[qi + 1];
        var segA = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        var distFromLine = distPointToSeg(p1[0], p1[1], p0[0], p0[1], p2[0], p2[1]);
        var midClear = isPointClearOfCastles((p0[0] + p2[0]) * 0.5, (p0[1] + p2[1]) * 0.5, fromId, toId, 0.2);
        if (distFromLine > 0.14 || segA > 20 || !midClear) {
          out.push(p1);
        }
      }
      out.push(cur[cur.length - 1]);
      return out;
    }

    function densifyPolyline(pts, stepDist) {
      var out = [pts[0]];
      for (var i = 0; i < pts.length - 1; i++) {
        var ax = pts[i][0], az = pts[i][1];
        var bx = pts[i + 1][0], bz = pts[i + 1][1];
        var len = Math.hypot(bx - ax, bz - az);
        var n = Math.max(1, Math.ceil(len / stepDist));
        for (var k = 1; k <= n; k++) {
          var t = k / n;
          out.push([ax + (bx - ax) * t, az + (bz - az) * t]);
        }
      }
      return out;
    }

    function buildLengthTable(pts) {
      var cum = new Float32Array(pts.length);
      var total = 0;
      for (var i = 1; i < pts.length; i++) {
        total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        cum[i] = total;
      }
      return { cum: cum, total: total };
    }

    var cache = new Map();

    function findPath(fromId, toId) {
      var key = fromId + '_' + toId;
      if (cache.has(key)) return cache.get(key);

      var sx = continent.x[fromId], sz = continent.z[fromId];
      var ex = continent.x[toId], ez = continent.z[toId];
      var basePts;

      if (isSegClearMountains(sx, sz, ex, ez, 5.5)) {
        basePts = [[sx, sz], [ex, ez]];
      } else {
        var raw = runAStar(toCol(sx), toRow(sz), toCol(ex), toRow(ez));
        var full = [[sx, sz]];
        if (raw && raw.length) {
          for (var i = 0; i < raw.length; i++) full.push(raw[i]);
        }
        full.push([ex, ez]);
        // String-pulling: keep shortest smooth taut polyline strictly outside mountains!
        var pulled = [full[0]];
        var anchor = 0;
        while (anchor < full.length - 1) {
          var farthest = anchor + 1;
          for (var j = full.length - 1; j > anchor + 1; j--) {
            if (isSegClearMountains(full[anchor][0], full[anchor][1], full[j][0], full[j][1], 5.5)) {
              farthest = j;
              break;
            }
          }
          pulled.push(full[farthest]);
          anchor = farthest;
        }
        basePts = pulled;
      }

      // Dodge every single intermediate castle cleanly along every segment!
      var dodged = avoidCastlesOnPolyline(basePts, fromId, toId);
      var lenInfo = buildLengthTable(dodged);
      var res = { pts: dodged, cumLen: lenInfo.cum, totalLen: Math.max(1, lenInfo.total) };

      if (cache.size >= 250) {
        var firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }
      cache.set(key, res);
      return res;
    }

    function samplePath(pathObj, progress) {
      var pts = pathObj.pts;
      var cum = pathObj.cumLen;
      var total = pathObj.totalLen;
      var target = Math.max(0, Math.min(1, progress)) * total;
      if (pts.length < 2) return { x: pts[0][0], z: pts[0][1], dx: 0, dz: 1 };
      var lo = 0, hi = pts.length - 1;
      while (lo + 1 < hi) {
        var mid = (lo + hi) >> 1;
        if (cum[mid] <= target) lo = mid; else hi = mid;
      }
      var segLen = Math.max(1e-5, cum[hi] - cum[lo]);
      var u = (target - cum[lo]) / segLen;
      var ax = pts[lo][0], az = pts[lo][1];
      var bx = pts[hi][0], bz = pts[hi][1];
      return { x: ax + (bx - ax) * u, z: az + (bz - az) * u, dx: bx - ax, dz: bz - az };
    }

    function auditPathClearance(pathObj, fromId, toId) {
      var dense = densifyPolyline(pathObj.pts, 2.0);
      var minMtnMargin = 1e9;
      var minCastleMargin = 1e9;
      var worstCastleId = -1;
      var mtnHits = 0, castleHits = 0;
      var srcX = continent.x[fromId], srcZ = continent.z[fromId];
      var tgtX = continent.x[toId], tgtZ = continent.z[toId];
      for (var i = 0; i < dense.length; i++) {
        var px = dense[i][0], pz = dense[i][1];
        var mq = queryMountainDistance(px, pz);
        if (mq.margin < minMtnMargin) minMtnMargin = mq.margin;
        if (mq.margin < 0) mtnHits++;
        // Check clearance against every non-endpoint castle near this point
        var cc = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((px + HALF_W) / CELL_W)));
        var cr = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((pz + HALF_D) / CELL_D)));
        for (var dr = -1; dr <= 1; dr++) {
          var nr = cr + dr; if (nr < 0 || nr >= continent.gridRows) continue;
          for (var dc = -1; dc <= 1; dc++) {
            var nc = cc + dc; if (nc < 0 || nc >= continent.gridCols) continue;
            var list = continent.buckets[nr * continent.gridCols + nc];
            for (var li = 0; li < list.length; li++) {
              var id = list[li];
              if (id === fromId || id === toId) continue;
              // Ignore tiny departure/arrival endpoint circles
              if (Math.hypot(px - srcX, pz - srcZ) < 1.2 || Math.hypot(px - tgtX, pz - tgtZ) < 1.2) continue;
              var d = Math.hypot(px - continent.x[id], pz - continent.z[id]);
              var m = d - castleAvoidRadius(continent.type[id]);
              if (m < minCastleMargin) { minCastleMargin = m; worstCastleId = id; }
              if (d < (castleAvoidRadius(continent.type[id]) - 0.5)) castleHits++;
            }
          }
        }
      }
      return {
        samples: dense.length,
        waypoints: pathObj.pts.length,
        totalLen: Number(pathObj.totalLen.toFixed(1)),
        minMountainMargin: Number(minMtnMargin.toFixed(2)),
        minCastleMargin: Number(minCastleMargin.toFixed(2)),
        worstCastleId: worstCastleId,
        mountainHits: mtnHits,
        castleHits: castleHits,
      };
    }

    return {
      findPath: findPath,
      samplePath: samplePath,
      auditPathClearance: auditPathClearance,
      clearCache: function () { cache.clear(); },
    };
  }

  /* ---- Baked High-Contrast Biome + Hillshade + Live Territory Border Map ---- */
  function createContinentAlbedoTexture(continent, factionColors) {
    var res = 768;
    var canvas = document.createElement('canvas');
    canvas.width = res;
    canvas.height = res;
    var ctx = canvas.getContext('2d');
    var img = ctx.createImageData(res, res);
    var data = img.data;

    // Precompute pixel heights for razor-sharp baked hillshade relief!
    var hGrid = new Float32Array(res * res);
    for (var py = 0; py < res; py++) {
      var wz = ((py / (res - 1)) - 0.5) * WORLD_D;
      for (var px = 0; px < res; px++) {
        var wx = ((px / (res - 1)) - 0.5) * WORLD_W;
        hGrid[py * res + px] = sampleContinentHeight(wx, wz);
      }
    }

    // Light direction from South-West golden hour
    var lx = 0.62, ly = 0.68, lz = 0.38;

    for (var y = 0; y < res; y++) {
      var wz = ((y / (res - 1)) - 0.5) * WORLD_D;
      for (var x = 0; x < res; x++) {
        var wx = ((x / (res - 1)) - 0.5) * WORLD_W;
        var idx = y * res + x;
        var h = hGrid[idx];

        var hl = hGrid[y * res + Math.max(0, x - 1)];
        var hr = hGrid[y * res + Math.min(res - 1, x + 1)];
        var hd = hGrid[Math.max(0, y - 1) * res + x];
        var hu = hGrid[Math.min(res - 1, y + 1) * res + x];

        var dx = (hl - hr) * 0.42;
        var dz = (hd - hu) * 0.42;
        var invLen = 1.0 / Math.sqrt(dx * dx + 1.0 + dz * dz);
        var nx = dx * invLen, ny = invLen, nz = dz * invLen;
        var shade = Math.max(0.45, Math.min(1.26, nx * lx + ny * ly + nz * lz));
        var grain = (noise2(wx * 0.06, wz * 0.06) - 0.5) * 18 + (noise2(wx * 0.16, wz * 0.16) - 0.5) * 12;

        var r = 10, g = 55, b = 82;
        if (h < -0.5) {
          var shallow = smoothstep(-7.5, -0.5, h);
          r = 7 + shallow * 28;
          g = 44 + shallow * 108;
          b = 76 + shallow * 92;
        } else if (h < 1.1) {
          // Crisp golden wet-to-dry sandy coastline!
          var sd = smoothstep(-0.5, 1.1, h);
          r = 152 + sd * 58;
          g = 140 + sd * 46;
          b = 96 + sd * 32;
        } else {
          var bm = sampleBiome(wx, wz, h);
          var slope = 1.0 - ny;
          if (bm === BIOME_DESERT) {
            var dune = noise2(wx * 0.022 + 3.0, wz * 0.036);
            r = 176 + dune * 28 + grain * 0.6;
            g = 130 + dune * 22 + grain * 0.45;
            b = 68 + dune * 12 + grain * 0.3;
          } else if (bm === BIOME_SNOW) {
            var sn = smoothstep(0.07, 0.28, slope);
            r = 220 * (1 - sn) + 90 * sn;
            g = 228 * (1 - sn) + 100 * sn;
            b = 238 * (1 - sn) + 116 * sn;
          } else if (bm === BIOME_HIGHLAND) {
            var moss = noise2(wx * 0.03, wz * 0.03);
            r = 66 + moss * 26 + grain * 0.55;
            g = 88 + moss * 28 + grain * 0.6;
            b = 48 + moss * 14 + grain * 0.35;
          } else {
            // Rich sunlit meadow & olive soil variation (never flat pastel green!)
            var meadow = noise2(wx * 0.022 + 4.1, wz * 0.022 - 1.9);
            var soil = smoothstep(0.55, 0.85, noise2(wx * 0.045 - 2.3, wz * 0.045 + 6.1));
            r = 36 + meadow * 32 + soil * 42 + grain * 0.45;
            g = 88 + meadow * 34 + soil * 14 + grain * 0.55;
            b = 30 + meadow * 14 + soil * 6 + grain * 0.3;
          }

          // Dramatic dark rock cliffs on steep slopes!
          if (slope > 0.14 && bm !== BIOME_SNOW) {
            var rk = smoothstep(0.14, 0.34, slope);
            r = r * (1 - rk) + 92 * rk;
            g = g * (1 - rk) + 86 * rk;
            b = b * (1 - rk) + 78 * rk;
          }
          // Soft shoreline transition near coast
          if (h < 2.2) {
            var cMix = 1.0 - smoothstep(1.1, 2.2, h);
            r = r * (1 - cMix * 0.45) + 178 * (cMix * 0.45);
            g = g * (1 - cMix * 0.45) + 162 * (cMix * 0.45);
            b = b * (1 - cMix * 0.45) + 108 * (cMix * 0.45);
          }
        }

        var pi = idx * 4;
        data[pi] = Math.max(0, Math.min(255, Math.round(r * shade)));
        data[pi + 1] = Math.max(0, Math.min(255, Math.round(g * shade)));
        data[pi + 2] = Math.max(0, Math.min(255, Math.round(b * shade)));
        data[pi + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Crisp illustrated connected mountain range crests so chains pop on world map & minimap!
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    MOUNTAIN_RANGES.forEach(function (rg) {
      var mpx = function (wx) { return ((wx + HALF_W) / WORLD_W) * res; };
      var mpy = function (wz) { return ((wz + HALF_D) / WORLD_D) * res; };
      ctx.beginPath();
      rg.pts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(mpx(pt[0]), mpy(pt[1]));
        else ctx.lineTo(mpx(pt[0]), mpy(pt[1]));
      });
      // Dark rocky base shadow
      ctx.strokeStyle = rg.biome === 'desert' ? 'rgba(110, 66, 26, 0.72)' : 'rgba(42, 48, 56, 0.78)';
      ctx.lineWidth = Math.max(6, (rg.halfWidth * 1.65 / WORLD_W) * res);
      ctx.stroke();
      // Mid stone ridge shoulder
      ctx.strokeStyle = rg.biome === 'desert' ? 'rgba(176, 120, 64, 0.85)' : 'rgba(96, 102, 112, 0.88)';
      ctx.lineWidth = Math.max(3.5, (rg.halfWidth * 0.92 / WORLD_W) * res);
      ctx.stroke();
      // Crisp highlight crest (snowy white or sun-lit sandstone)
      ctx.strokeStyle = rg.biome === 'desert' ? 'rgba(226, 186, 130, 0.92)' : 'rgba(238, 245, 252, 0.95)';
      ctx.lineWidth = Math.max(1.8, (rg.halfWidth * 0.36 / WORLD_W) * res);
      ctx.stroke();
    });
    ctx.restore();

    // Keep clean baked base copy so live territory tinting can repaint effortlessly!
    var baseCopy = document.createElement('canvas');
    baseCopy.width = res;
    baseCopy.height = res;
    baseCopy.getContext('2d').drawImage(canvas, 0, 0);

    // Overlay canvas for live faction territory washes!
    var overlay = document.createElement('canvas');
    overlay.width = res;
    overlay.height = res;
    var octx = overlay.getContext('2d');

    var tex = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;

    // Paint initial territories across all 10,000 castles onto the continent map
    function paintAllTerritories() {
      octx.clearRect(0, 0, res, res);
      for (var i = 0; i < continent.count; i++) {
        var o = continent.owner[i];
        if (o === OWNER_NEUTRAL) continue;
        var px = ((continent.x[i] + HALF_W) / WORLD_W) * res;
        var py = ((continent.z[i] + HALF_D) / WORLD_D) * res;
        octx.fillStyle = factionColors[o];
        octx.beginPath();
        octx.arc(px, py, continent.type[i] === 3 ? 6.8 : 4.1, 0, Math.PI * 2);
        octx.fill();
      }
      ctx.globalAlpha = 1.0;
      ctx.drawImage(baseCopy, 0, 0);
      ctx.globalAlpha = 0.42;
      ctx.drawImage(overlay, 0, 0);
      ctx.globalAlpha = 1.0;
      tex.needsUpdate = true;
    }

    function paintCastleChange(id) {
      var o = continent.owner[id];
      var px = ((continent.x[id] + HALF_W) / WORLD_W) * res;
      var py = ((continent.z[id] + HALF_D) / WORLD_D) * res;
      if (o === OWNER_NEUTRAL) {
        octx.clearRect(px - 4, py - 4, 8, 8);
      } else {
        octx.fillStyle = factionColors[o];
        octx.beginPath();
        octx.arc(px, py, 4.2, 0, Math.PI * 2);
        octx.fill();
      }
    }

    function flushOverlay() {
      ctx.globalAlpha = 1.0;
      ctx.drawImage(baseCopy, 0, 0);
      ctx.globalAlpha = 0.42;
      ctx.drawImage(overlay, 0, 0);
      ctx.globalAlpha = 1.0;
      tex.needsUpdate = true;
    }

    paintAllTerritories();

    return {
      texture: tex,
      baseCanvas: baseCopy,
      paintCastleChange: paintCastleChange,
      flushOverlay: flushOverlay,
      paintAllTerritories: paintAllTerritories,
    };
  }

  global.ContinentGen = {
    TOTAL_CASTLES: TOTAL_CASTLES,
    WORLD_W: WORLD_W,
    WORLD_D: WORLD_D,
    OWNER_NEUTRAL: OWNER_NEUTRAL,
    OWNER_PLAYER: OWNER_PLAYER,
    OWNER_CRIMSON: OWNER_CRIMSON,
    OWNER_EMERALD: OWNER_EMERALD,
    OWNER_AMBER: OWNER_AMBER,
    OWNER_PURPLE: OWNER_PURPLE,
    OWNER_IRON: OWNER_IRON,
    BIOME_PLAINS: BIOME_PLAINS,
    BIOME_DESERT: BIOME_DESERT,
    BIOME_HIGHLAND: BIOME_HIGHLAND,
    BIOME_SNOW: BIOME_SNOW,
    generateContinent: generateContinent,
    buildPathfinder: buildPathfinder,
    createContinentAlbedoTexture: createContinentAlbedoTexture,
  };
})(window);
