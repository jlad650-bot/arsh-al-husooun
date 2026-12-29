/* =====================================================================
   عرش الحصون v3.5 — Stylized Real-World 10,000-Castle Map Generator
   7 Continents, Oceans, Real Seas, Major Winding Rivers (NO central lake),
   20 Natural Small Scattered Mountain Clusters, 6 Strait Bridges & A*
   ===================================================================== */
(function (global) {
  'use strict';

  var TOTAL_CASTLES = 10000;
  var WORLD_W = 3600;
  var WORLD_D = 2160;
  var HALF_W = WORLD_W * 0.5;
  var HALF_D = WORLD_D * 0.5;
  var MIN_CASTLE_DIST = 11.2;

  // Spatial Hash Grid for O(1) picking, culling & LOD swapping
  var GRID_COLS = 48;
  var GRID_ROWS = 30;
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

  // Convert real-world geographic (longitude, latitude) degrees into world (x, z)
  // North = negative z, South = positive z, centered around lat 16°N for balanced framing
  function ll(lon, lat) {
    var x = (lon / 180.0) * (HALF_W * 0.96);
    var z = -((lat - 16.0) / 70.0) * (HALF_D * 0.94);
    return [x, z];
  }

  function polyToWorld(lonLatPts) {
    var out = new Array(lonLatPts.length);
    for (var i = 0; i < lonLatPts.length; i++) out[i] = ll(lonLatPts[i][0], lonLatPts[i][1]);
    return out;
  }

  // Stylized recognizable real-world continents & major islands (in [lon, lat] degrees)
  var CONTINENT_POLYS_LL = [
    // North America (Alaska, Canada, Hudson Bay hint, US East/West, Florida, Mexico, Central America)
    [
      [-167, 66], [-156, 71], [-134, 69], [-115, 68], [-98, 69], [-85, 66],
      [-80, 62], [-91, 59], [-93, 55], [-81, 52], [-77, 57], [-74, 62],
      [-64, 60], [-56, 52], [-61, 45], [-68, 44], [-71, 41], [-76, 36],
      [-81, 30], [-80, 25], [-82, 25], [-84, 30], [-90, 29], [-97, 26],
      [-96, 19], [-91, 19], [-87, 21], [-88, 16], [-83, 15], [-82, 10],
      [-78, 8], [-82, 7], [-86, 11], [-92, 15], [-104, 19], [-110, 24],
      [-113, 30], [-117, 32], [-122, 37], [-125, 43], [-125, 49], [-134, 56],
      [-146, 61], [-156, 56], [-164, 55], [-166, 61],
    ],
    // Greenland
    [
      [-52, 60], [-42, 60], [-32, 66], [-20, 72], [-18, 79], [-32, 82],
      [-52, 81], [-66, 78], [-62, 72], [-56, 66],
    ],
    // Cuba / Caribbean hint
    [[-85, 22], [-75, 20], [-74, 21.5], [-82, 23]],
    // South America (Colombia, Venezuela, Brazil, Argentina, Patagonia, Chile, Peru)
    [
      [-78, 9], [-72, 12], [-61, 9], [-51, 3], [-42, -3], [-35, -6],
      [-37, -14], [-41, -22], [-48, -26], [-53, -34], [-60, -39], [-66, -46],
      [-67, -54], [-73, -53], [-75, -43], [-72, -33], [-71, -22], [-78, -12],
      [-81, -4], [-79, 2],
    ],
    // Europe (Iberia, France, Italy, Balkans, Greece, Scandinavia, Eastern Europe -> Urals)
    [
      [-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [9, 57],
      [11, 54], [19, 55], [22, 59], [18, 60], [12, 56], [10, 59], [5, 62],
      [12, 66], [20, 70], [31, 70], [42, 67], [56, 68], [60, 62], [58, 50],
      [44, 46], [39, 44], [34, 45], [28, 46], [28, 41], [23, 37], [19, 40],
      [14, 45], [17, 40], [15, 38], [11, 43], [6, 43], [3, 42], [0, 38], [-5, 36],
    ],
    // British Isles
    [[-6, 50], [1, 51], [1.5, 53], [-2, 58], [-6, 57], [-5, 53]],
    [[-10, 52], [-6, 52], [-6, 55], [-9.5, 54.5]],
    // Iceland
    [[-24, 64], [-14, 64.5], [-15, 66.3], [-23, 66]],
    // Africa (Morocco, Mediterranean, Suez, Horn, Mozambique, Cape, Gulf of Guinea, Senegal)
    [
      [-17, 15], [-16, 21], [-12, 28], [-9, 33], [-5, 36], [2, 37], [10, 37],
      [12, 33], [20, 32], [26, 31], [32, 31], [34, 27], [38, 20], [43, 12],
      [51, 11], [48, 4], [41, -2], [40, -11], [36, -18], [33, -25],
      [27, -33], [18, -34], [15, -26], [12, -17], [13, -7], [9, -1],
      [9, 4], [2, 6], [-5, 5], [-12, 7], [-16, 12],
    ],
    // Madagascar
    [[44, -25], [47, -25], [50, -13], [48, -14], [44, -20]],
    // Asia (Turkey, Levant, Arabian Peninsula, Iran, India, Indochina, China, Korea, Siberia -> Urals)
    [
      [26, 41], [34, 42], [42, 42], [49, 40], [56, 47], [58, 62], [60, 68],
      [76, 72], [102, 76], [126, 73], [148, 71], [174, 66], [170, 60],
      [161, 56], [156, 51], [142, 55], [135, 45], [129, 39], [128, 35],
      [124, 38], [120, 39], [121, 32], [121, 25], [116, 22], [109, 20],
      [109, 13], [104, 10], [102, 13], [100, 7], [104, 2], [100, 4],
      [97, 13], [92, 22], [87, 21], [81, 15], [77, 8], [73, 15], [70, 22],
      [66, 25], [58, 25], [52, 27], [48, 30], [50, 26], [56, 24], [59, 22],
      [53, 16], [44, 12], [41, 17], [37, 24], [34, 28], [35, 33], [36, 36],
      [27, 36],
    ],
    // Sri Lanka
    [[79.5, 6], [82, 7.5], [81, 9.8], [79.5, 8.2]],
    // Japan
    [[130, 31], [134, 33], [141, 36], [145, 43], [142, 44], [138, 37], [131, 34]],
    // Sumatra & Java
    [[95, 5], [100, 1], [105, -6], [102, -5], [96, 1]],
    [[106, -6.5], [115, -7.8], [114, -8.8], [106, -7.4]],
    // Borneo
    [[109, -2], [117, -3], [119, 3], [116, 7], [111, 2]],
    // Philippines
    [[120, 13], [126, 7], [126, 13], [122, 18.5], [120, 16]],
    // New Guinea
    [[131, -2], [141, -3], [150, -9], [146, -9.5], [136, -5]],
    // Australia
    [
      [114, -22], [122, -17], [131, -12], [136, -12], [138, -16], [142, -11],
      [146, -17], [153, -26], [151, -35], [146, -38], [139, -35], [132, -32],
      [124, -33], [115, -34], [113, -26],
    ],
    // Tasmania
    [[144.8, -41], [148, -41], [147, -43.5], [145, -43]],
    // New Zealand
    [[173, -35], [178, -37], [175, -42], [170, -45], [167, -46], [169, -42], [172, -38]],
  ];

  var LAND_POLYS = CONTINENT_POLYS_LL.map(polyToWorld);

  // Inland sea cutouts (Black Sea & Caspian Sea — clean crisp real seas!)
  var INLAND_SEAS_LL = [
    [[28, 42], [33, 41.5], [40, 42], [41, 44], [36, 45.5], [30, 46]],     // Black Sea
    [[48, 37], [53, 37], [54, 42], [51, 46], [47, 45], [48.5, 40]],       // Caspian Sea
  ];
  var INLAND_SEAS = INLAND_SEAS_LL.map(polyToWorld);

  // Major Real-World Rivers (winding smooth polylines in [lon, lat], plus river width in world units!)
  var RIVERS_LL = [
    { name: 'النيل',         w: 9.0,  pts: [[32, 0], [31, 6], [32.5, 11], [32.6, 15.5], [31.8, 19], [32.8, 23], [31.4, 27], [31.2, 31.4]] },
    { name: 'دجلة والفرات',  w: 7.5,  pts: [[38, 38], [41, 36.2], [43.5, 34.2], [45.8, 31.8], [48.3, 29.8]] },
    { name: 'دجلة',          w: 6.5,  pts: [[41.5, 38.2], [43.4, 36.0], [44.5, 33.4], [47.2, 31.0]] },
    { name: 'الأمازون',      w: 11.5, pts: [[-75, -5], [-70, -3.5], [-64, -3.2], [-58, -2.5], [-52, -0.8], [-49, 0.2]] },
    { name: 'بارانا',        w: 8.0,  pts: [[-49, -18], [-53, -23], [-56, -27], [-59.5, -31.5], [-58, -34.5]] },
    { name: 'المسيسيبي',     w: 8.8,  pts: [[-94, 46], [-91.5, 42], [-90, 38], [-90.5, 34], [-91.2, 31], [-89.5, 29.1]] },
    { name: 'الدانوب',       w: 7.0,  pts: [[9.5, 48.2], [14.5, 48.2], [18.8, 47.4], [21.5, 44.8], [26, 44.1], [29.4, 45.2]] },
    { name: 'الفولغا',       w: 7.5,  pts: [[35, 57], [41, 56.5], [46, 55.2], [49, 52.8], [46.5, 49.0], [48.2, 46.0]] },
    { name: 'السند',         w: 7.8,  pts: [[77, 34.5], [73.2, 32.5], [70.8, 29.2], [68.4, 26.2], [67.6, 23.8]] },
    { name: 'الغانج',        w: 8.2,  pts: [[79, 30.2], [81.5, 27.6], [85.2, 25.5], [88.5, 24.0], [90.4, 22.0]] },
    { name: 'اليانغتسي',     w: 9.2,  pts: [[97, 31.8], [102, 29.0], [107, 29.6], [112.5, 30.2], [117.5, 30.8], [121.6, 31.2]] },
    { name: 'النهر الأصفر',  w: 7.8,  pts: [[98, 35.2], [104, 36.2], [108.5, 40.2], [111.5, 35.2], [116.5, 36.6], [119.2, 37.8]] },
    { name: 'الكونغو',       w: 8.8,  pts: [[27, -4.5], [25, 0.2], [20.5, 1.5], [16.5, -1.8], [12.8, -5.8]] },
    { name: 'النيجر',        w: 7.6,  pts: [[-9, 10.5], [-4.5, 15.0], [0.2, 16.2], [4.0, 12.2], [6.4, 8.2], [6.2, 4.8]] },
    { name: 'أوبي',          w: 7.8,  pts: [[82, 52.5], [76, 56.5], [69, 61.0], [67.5, 65.5], [72.5, 68.5]] },
    { name: 'موراي',         w: 6.8,  pts: [[148, -35.8], [144.5, -35.4], [141, -34.2], [139.0, -35.5]] },
  ];

  // Expand each river smoothly with subtle meanders so channels flow organically!
  function buildWorldRivers() {
    return RIVERS_LL.map(function (rv, rIdx) {
      var raw = polyToWorld(rv.pts);
      var smooth = [];
      for (var i = 0; i < raw.length - 1; i++) {
        var ax = raw[i][0], az = raw[i][1];
        var bx = raw[i + 1][0], bz = raw[i + 1][1];
        var segL = Math.hypot(bx - ax, bz - az);
        var nx = -(bz - az) / Math.max(1, segL);
        var nz = (bx - ax) / Math.max(1, segL);
        var steps = Math.max(4, Math.ceil(segL / 22));
        for (var k = 0; k < steps; k++) {
          var t = k / steps;
          var wave = Math.sin(t * Math.PI * 2 + rIdx * 1.3 + i * 2.1) * Math.min(11, segL * 0.08) * Math.sin(t * Math.PI);
          smooth.push([ax + (bx - ax) * t + nx * wave, az + (bz - az) * t + nz * wave]);
        }
      }
      smooth.push(raw[raw.length - 1]);
      var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      for (var j = 0; j < smooth.length; j++) {
        if (smooth[j][0] < minX) minX = smooth[j][0];
        if (smooth[j][0] > maxX) maxX = smooth[j][0];
        if (smooth[j][1] < minZ) minZ = smooth[j][1];
        if (smooth[j][1] > maxZ) maxZ = smooth[j][1];
      }
      return { name: rv.name, w: rv.w, pts: smooth, minX: minX - rv.w * 2, maxX: maxX + rv.w * 2, minZ: minZ - rv.w * 2, maxZ: maxZ + rv.w * 2 };
    });
  }
  var WORLD_RIVERS = buildWorldRivers();

  // 20 Natural Small Scattered Multi-Peak Mountain Clusters matching real-world mountain belts!
  // (compact overlapping lobes — NO worm/snake curves!)
  function clusterLL(id, biome, height, lon, lat, lobeSpecs) {
    var lobes = lobeSpecs.map(function (sp) {
      var p = ll(lon + sp[0], lat + sp[1]);
      return { x: p[0], z: p[1], r: sp[2], h: sp[3] };
    });
    return { id: id, biome: biome, height: height, lobes: lobes };
  }

  var MOUNTAIN_RANGES = [
    // North America — Rockies & Sierra (3)
    clusterLL('rockies_n', 'snow',   15.5, -118, 53, [[0, 0, 24, 1.0], [2.4, -1.6, 18, 0.72], [-2.2, 1.5, 17, 0.65]]),
    clusterLL('rockies_c', 'rock',   14.2, -109, 41, [[0, 0, 25, 1.0], [2.2, -1.5, 18, 0.7],  [-2.0, 1.8, 17, 0.62]]),
    clusterLL('alaska_pk', 'snow',   16.0, -148, 63, [[0, 0, 22, 1.0], [3.0, -1.0, 16, 0.72], [-2.5, 0.8, 15, 0.62]]),

    // South America — Andes (3)
    clusterLL('andes_n',   'rock',   14.5, -75, -10, [[0, 0, 20, 1.0], [1.6, -2.0, 15, 0.7],  [-1.2, 2.2, 15, 0.64]]),
    clusterLL('andes_c',   'snow',   15.5, -69, -22, [[0, 0, 21, 1.0], [1.5, -2.1, 16, 0.72], [-1.3, 2.0, 15, 0.64]]),
    clusterLL('andes_s',   'snow',   14.0, -71, -39, [[0, 0, 19, 1.0], [1.2, -2.2, 14, 0.68], [-1.0, 2.2, 14, 0.6]]),

    // Europe — Alps, Pyrenees & Caucasus (3)
    clusterLL('alps',      'snow',   15.2,   10, 46.5, [[0, 0, 20, 1.0], [2.6, 0.4, 15, 0.72], [-2.4, -0.5, 15, 0.65]]),
    clusterLL('scand_pk',  'snow',   13.8,   15, 64,   [[0, 0, 21, 1.0], [2.0, 2.2, 16, 0.68], [-1.8, -1.6, 15, 0.6]]),
    clusterLL('caucasus',  'snow',   14.5,   44, 42.8, [[0, 0, 19, 1.0], [2.2, -0.8, 14, 0.7], [-2.0, 0.8, 14, 0.64]]),

    // Africa — Atlas & Ethiopian Highlands & Kilimanjaro (3)
    clusterLL('atlas',     'desert', 12.2,   -4, 32,   [[0, 0, 20, 1.0], [2.5, 0.7, 15, 0.72], [-2.2, -0.8, 15, 0.64]]),
    clusterLL('ethiopia',  'rock',   13.5,   39, 9.5,  [[0, 0, 22, 1.0], [2.2, -1.4, 16, 0.72], [-2.0, 1.5, 16, 0.62]]),
    clusterLL('kiliman',   'snow',   13.8,   36, -3,   [[0, 0, 18, 1.0], [1.8, 1.4, 14, 0.68], [-1.6, -1.4, 13, 0.58]]),

    // Middle East — Asir/Hijaz & Zagros (2)
    clusterLL('asir',      'desert', 11.4,   42.5, 20.5, [[0, 0, 17, 1.0], [1.6, -1.8, 13, 0.72], [-1.2, 1.8, 13, 0.62]]),
    clusterLL('zagros',    'desert', 12.8,   52, 32,     [[0, 0, 21, 1.0], [2.4, -1.6, 15, 0.74], [-2.2, 1.6, 15, 0.64]]),

    // Asia — Himalayas, Tibet, Altai & Urals (4)
    clusterLL('himal_w',   'snow',   17.5,   79, 32.5, [[0, 0, 26, 1.0], [2.8, -1.2, 19, 0.76], [-2.6, 1.2, 18, 0.68]]),
    clusterLL('himal_e',   'snow',   18.0,   92, 29.5, [[0, 0, 27, 1.0], [2.8, 1.0, 20, 0.78],  [-2.6, -0.8, 19, 0.68]]),
    clusterLL('altai',     'snow',   15.0,   92, 48,   [[0, 0, 25, 1.0], [2.6, -1.4, 18, 0.72], [-2.4, 1.4, 17, 0.64]]),
    clusterLL('urals',     'rock',   13.8,   60, 58,   [[0, 0, 22, 1.0], [1.0, 3.0, 16, 0.7],   [-1.0, -2.8, 16, 0.62]]),

    // Australia — Great Dividing Range & Red Centre (2)
    clusterLL('aus_div',   'rock',   12.0,  149, -29,  [[0, 0, 20, 1.0], [1.0, -2.4, 15, 0.72], [-1.0, 2.2, 15, 0.64]]),
    clusterLL('aus_uluru', 'desert', 10.6,  131, -25,  [[0, 0, 18, 1.0], [2.2, 0.8, 13, 0.7],   [-2.0, -0.8, 13, 0.6]]),
  ];

  // 6 Strategic Sea-Strait Stone Bridges linking the real-world continents!
  var BRIDGES_LL = [
    { a: [-5.6, 36.1],  b: [-5.6, 35.4],  label: 'جسر جبل طارق' },
    { a: [32.3, 30.8],  b: [33.4, 30.3],  label: 'معبر السويس' },
    { a: [43.3, 12.6],  b: [42.6, 11.7],  label: 'جسر باب المندب' },
    { a: [103.5, 1.8],  b: [129.0, -13.0],label: 'معبر المحيط الهندي' },
    { a: [-167.0, 65.5],b: [173.0, 66.0], label: 'جسر بيرنغ الشمالي' },
    { a: [-2.0, 50.8],  b: [0.5, 49.4],   label: 'جسر القنال' },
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

  // Exact fast point-in-polygon + closest edge signed distance (for crisp coasts!)
  function pointInPoly(px, pz, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], zi = poly[i][1];
      var xj = poly[j][0], zj = poly[j][1];
      var intersect = ((zi > pz) !== (zj > pz)) && (px < (xj - xi) * (pz - zi) / (zj - zi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function polySignedDist(px, pz, poly) {
    var minD2 = 1e12;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var d2 = distPointToSegSq(px, pz, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
      if (d2 < minD2) minD2 = d2;
    }
    var d = Math.sqrt(minD2);
    return pointInPoly(px, pz, poly) ? d : -d;
  }

  // Precompute bounding boxes for lightning-fast heightfield evaluation
  var POLY_BOUNDS = LAND_POLYS.map(function (poly) {
    var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (var i = 0; i < poly.length; i++) {
      if (poly[i][0] < minX) minX = poly[i][0];
      if (poly[i][0] > maxX) maxX = poly[i][0];
      if (poly[i][1] < minZ) minZ = poly[i][1];
      if (poly[i][1] > maxZ) maxZ = poly[i][1];
    }
    return { minX: minX - 45, maxX: maxX + 45, minZ: minZ - 45, maxZ: maxZ + 45 };
  });

  var SEA_BOUNDS = INLAND_SEAS.map(function (poly) {
    var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (var i = 0; i < poly.length; i++) {
      if (poly[i][0] < minX) minX = poly[i][0];
      if (poly[i][0] > maxX) maxX = poly[i][0];
      if (poly[i][1] < minZ) minZ = poly[i][1];
      if (poly[i][1] > maxZ) maxZ = poly[i][1];
    }
    return { minX: minX - 24, maxX: maxX + 24, minZ: minZ - 24, maxZ: maxZ + 24 };
  });

  function queryRiverDistance(x, z) {
    var minMargin = 1e9;
    var minDist = 1e9;
    var best = null;
    for (var r = 0; r < WORLD_RIVERS.length; r++) {
      var rv = WORLD_RIVERS[r];
      if (x < rv.minX || x > rv.maxX || z < rv.minZ || z > rv.maxZ) continue;
      var pts = rv.pts;
      for (var i = 0; i < pts.length - 1; i++) {
        var d = distPointToSeg(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        var margin = d - rv.w * 0.55;
        if (margin < minMargin) {
          minMargin = margin;
          minDist = d;
          best = rv;
        }
      }
    }
    return { dist: minDist, margin: minMargin, river: best };
  }

  function queryMountainDistance(x, z) {
    var minDist = 1e9;
    var minMargin = 1e9;
    var nearestRange = null;
    for (var r = 0; r < MOUNTAIN_RANGES.length; r++) {
      var rg = MOUNTAIN_RANGES[r];
      var lobes = rg.lobes;
      for (var i = 0; i < lobes.length; i++) {
        var lb = lobes[i];
        var d = Math.hypot(x - lb.x, z - lb.z);
        var margin = d - lb.r;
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
    if (type === 3) return 5.4;
    if (type === 2) return 4.3;
    if (type === 1) return 3.6;
    return 3.1;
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

  /* ---- Real-World Heightfield & Biome Field ---- */
  function sampleLandSignedDist(x, z) {
    var best = -1e9;
    // Slight organic coastline wobble preserving crisp recognizable silhouettes!
    var wobble = (fbm(x * 0.0085 + 2.1, z * 0.0085 - 1.4, 3) - 0.5) * 14.0;
    for (var i = 0; i < LAND_POLYS.length; i++) {
      var b = POLY_BOUNDS[i];
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      var sd = polySignedDist(x, z, LAND_POLYS[i]) + wobble * 0.65;
      if (sd > best) best = sd;
    }
    // Carve Black Sea & Caspian Sea cleanly!
    if (best > -12) {
      for (var s = 0; s < INLAND_SEAS.length; s++) {
        var sb = SEA_BOUNDS[s];
        if (x < sb.minX || x > sb.maxX || z < sb.minZ || z > sb.maxZ) continue;
        var seaSD = polySignedDist(x, z, INLAND_SEAS[s]) - wobble * 0.3;
        if (seaSD > 0 && -seaSD < best) best = -seaSD;
      }
    }
    return best;
  }

  function sampleContinentHeight(x, z) {
    var sd = sampleLandSignedDist(x, z);
    var landMask = smoothstep(-10.0, 18.0, sd);
    if (landMask <= 0.001) {
      return -8.5 + smoothstep(-95.0, -10.0, sd) * 4.5;
    }
    var hills = fbm(x * 0.006 - 4.1, z * 0.006 + 2.8, 3);
    var elev = -4.0 + landMask * (6.2 + hills * 6.5);

    // Add gentle natural real-world plateau elevation (Tibet/Central Asia/Andes/Greenland)
    var lat = 16.0 - (z / (HALF_D * 0.94)) * 70.0;
    var lon = (x / (HALF_W * 0.96)) * 180.0;
    if (lon > 76 && lon < 104 && lat > 27 && lat < 39) elev += 3.5 * landMask;

    // Carve natural winding river valleys gently into land!
    var rv = queryRiverDistance(x, z);
    if (rv.river && rv.dist < rv.river.w * 1.45) {
      var rCut = 1.0 - smoothstep(rv.river.w * 0.15, rv.river.w * 1.45, rv.dist);
      elev = Math.max(0.45, elev - rCut * Math.max(0, elev - 0.65));
    }

    // Raise our 20 compact natural mountain clusters directly into the terrain mesh!
    for (var mr = 0; mr < MOUNTAIN_RANGES.length; mr++) {
      var mrg = MOUNTAIN_RANGES[mr];
      var lobes = mrg.lobes;
      var peakLift = 0;
      for (var mi = 0; mi < lobes.length; mi++) {
        var lb = lobes[mi];
        var md = Math.hypot(x - lb.x, z - lb.z);
        var outer = lb.r * 1.9;
        if (md < outer) {
          var tM = 1.0 - smoothstep(0, outer, md);
          var crag = 0.84 + 0.32 * noise2(x * 0.05 + mr * 2.7, z * 0.05 - mi * 1.9);
          var lift = Math.pow(tM, 1.45) * mrg.height * lb.h * crag;
          if (lift > peakLift) peakLift = lift;
        }
      }
      elev += peakLift;
    }

    return elev;
  }

  function sampleBiome(x, z, elev) {
    var lon = (x / (HALF_W * 0.96)) * 180.0;
    var lat = 16.0 - (z / (HALF_D * 0.94)) * 70.0;
    var n = (fbm(x * 0.0045 + 7.2, z * 0.0045 - 3.9, 3) - 0.5) * 8.0;

    // Arctic, Greenland, northern Canada, northern Siberia & extreme Andes peaks -> SNOW
    if (lat > 61 + n * 0.6) return BIOME_SNOW;
    if (lon > -66 && lon < -18 && lat > 58) return BIOME_SNOW; // Greenland
    if (elev > 16.5) return BIOME_SNOW;
    if (lon > 75 && lon < 102 && lat > 28 && lat < 38 && elev > 8.5) return BIOME_SNOW; // Tibet

    // Iconic Deserts: Sahara, Arabian Peninsula, Iran/Central Asia, Gobi, Australian Outback, SW US
    var isSahara = lon > -17 && lon < 37 && lat > 15 + n * 0.45 && lat < 33 + n * 0.35;
    var isArabia = lon > 34 && lon < 60 && lat > 12 && lat < 32;
    var isCentralAsia = lon > 52 && lon < 74 && lat > 25 && lat < 44;
    var isGobi = lon > 92 && lon < 116 && lat > 38 && lat < 45;
    var isOutback = lon > 116 && lon < 141 && lat > -32 && lat < -19;
    var isSwUS = lon > -118 && lon < -102 && lat > 26 && lat < 36;
    if (isSahara || isArabia || isCentralAsia || isGobi || isOutback || isSwUS) return BIOME_DESERT;

    // Elevated mountains / rocky highlands
    if (elev > 10.2) return BIOME_HIGHLAND;

    // Lush emerald plains, Europe, Amazon, sub-Saharan Africa, India, SE Asia, East Asia, N. America
    return BIOME_PLAINS;
  }

  /* ---- Arabic Syllable Generator for Unique Regional Castle Names ---- */
  var NAME_PREFIX = ['ثغر', 'حصن', 'قلعة', 'برج', 'ربوة', 'واحة', 'معبر', 'قصر', 'دار', 'سراي', 'ذروة', 'وادي', 'مرصد', 'ميناء', 'بوابة', 'تل'];
  var NAME_CORE = ['العز', 'المجد', 'الشمس', 'الصقر', 'الزمرد', 'النسيم', 'الذهب', 'الرعد', 'الفجر', 'الياقوت', 'النخيل', 'السحاب', 'العقيق', 'النصر', 'المروة', 'الخليج', 'السندباد', 'الحرير', 'المرجان', 'البيارق', 'العنبر', 'الكرم', 'الجود', 'الرمح', 'الدُرّ', 'الأندلس', 'الطيب', 'الشهاب', 'البرد', 'القمر', 'الشموخ', 'المنار'];

  function makeCastleName(id, biome, type) {
    if (id === 0) return 'قلب الجزيرة';
    if (type === 3) return 'عاصمة ' + NAME_CORE[id % NAME_CORE.length];
    var p = biome === BIOME_DESERT ? ['واحة', 'حصن', 'قلعة', 'بوابة'][id % 4]
      : biome === BIOME_SNOW ? ['ذروة', 'مرصد', 'قلعة', 'برج'][id % 4]
      : NAME_PREFIX[id % NAME_PREFIX.length];
    return p + ' ' + NAME_CORE[(id * 7) % NAME_CORE.length] + (type === 2 ? ' الأعلى' : '');
  }

  /* ---- Build Complete Exact 10,000-Castle Real-World Map ---- */
  function generateContinent(seed) {
    var rand = mulberry32(seed || 20261229);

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

    function isGoodLandSite(px, pz) {
      var sd = sampleLandSignedDist(px, pz);
      if (sd < 4.5) return -1;
      if (queryMountainDistance(px, pz).margin < 7.5) return -1;
      if (queryRiverDistance(px, pz).margin < 3.5) return -1;
      var y = sampleContinentHeight(px, pz);
      return y > 0.9 ? y : -1;
    }

    // Regular staggered land lattice for crisp balanced continental coverage
    var step = 12.6;
    for (var gz = -HALF_D + 30; gz <= HALF_D - 30; gz += step) {
      var rowOdd = Math.round(gz / step) % 2;
      for (var gx = -HALF_W + 30; gx <= HALF_W - 30; gx += step) {
        var jx = gx + (rowOdd ? step * 0.5 : 0) + (rand() - 0.5) * 3.0;
        var jz = gz + (rand() - 0.5) * 3.0;
        var y = isGoodLandSite(jx, jz);
        if (y > 0 && canPlaceCastle(jx, jz, MIN_CASTLE_DIST)) {
          registerCastle(jx, jz, y);
        }
      }
    }

    // Top up to strictly 10,000 dry-land castles (never in oceans, seas, mountains, or rivers!)
    var guard = 0;
    while (candX.length < TOTAL_CASTLES && guard < 450000) {
      guard++;
      var rx = (rand() - 0.5) * WORLD_W * 0.96;
      var rz = (rand() - 0.5) * WORLD_D * 0.94;
      var ry = isGoodLandSite(rx, rz);
      if (ry > 0 && canPlaceCastle(rx, rz, MIN_CASTLE_DIST)) {
        registerCastle(rx, rz, ry);
      }
    }
    var fallbackD = MIN_CASTLE_DIST - 0.9;
    while (candX.length < TOTAL_CASTLES && fallbackD >= 8.2) {
      for (var f = 0; f < 60000 && candX.length < TOTAL_CASTLES; f++) {
        var fx = (rand() - 0.5) * WORLD_W * 0.96;
        var fz = (rand() - 0.5) * WORLD_D * 0.94;
        var fy = isGoodLandSite(fx, fz);
        if (fy > 0 && canPlaceCastle(fx, fz, fallbackD)) {
          registerCastle(fx, fz, fy);
        }
      }
      fallbackD -= 0.7;
    }

    // Deterministically pick EXACTLY 10,000 castles
    var indices = new Int32Array(candX.length);
    for (var i = 0; i < candX.length; i++) indices[i] = i;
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
      type[n] = 0;
      level[n] = 1;
    }

    // Place 6 Kingdom Capitals across iconic REAL-WORLD regions!
    var capSeatsLL = [
      { key: OWNER_PLAYER,  lon: 46,   lat: 24.5 },  // Arabian Peninsula (قلب الجزيرة)
      { key: OWNER_CRIMSON, lon: 10,   lat: 50.0 },  // Central Europe
      { key: OWNER_EMERALD, lon: -96,  lat: 39.0 },  // North America
      { key: OWNER_AMBER,   lon: -52,  lat: -15.0 }, // South America
      { key: OWNER_PURPLE,  lon: 112,  lat: 33.0 },  // East Asia
      { key: OWNER_IRON,    lon: 141,  lat: -27.0 }, // Australia
    ];

    var playerCapIdx = 0;
    var capitalIndices = {};
    capSeatsLL.forEach(function (seat) {
      var pt = ll(seat.lon, seat.lat);
      var bestId = -1, bestD = 1e9;
      for (var k = 0; k < TOTAL_CASTLES; k++) {
        var d = Math.hypot(cx[k] - pt[0], cz[k] - pt[1]);
        if (d < bestD) { bestD = d; bestId = k; }
      }
      if (bestId !== -1) {
        capitalIndices[seat.key] = bestId;
        if (seat.key === OWNER_PLAYER) playerCapIdx = bestId;
      }
    });

    // Guarantee ID 0 is the Player's Capital!
    if (playerCapIdx !== 0) {
      var swapArr = function (arr) { var t = arr[0]; arr[0] = arr[playerCapIdx]; arr[playerCapIdx] = t; };
      swapArr(cx); swapArr(cz); swapArr(cy); swapArr(biome);
      Object.keys(capitalIndices).forEach(function (fk) {
        if (capitalIndices[fk] === 0) capitalIndices[fk] = playerCapIdx;
      });
      capitalIndices[OWNER_PLAYER] = 0;
    }

    // Start EVERY castle neutral; distribute architectural tiers cleanly
    for (var m = 0; m < TOTAL_CASTLES; m++) {
      owner[m] = OWNER_NEUTRAL;
      var rRoll = rand();
      if (rRoll > 0.945) {
        type[m] = 2;
        troops[m] = 14 + rand() * 10;
        level[m] = 1;
      } else if (rRoll > 0.72) {
        type[m] = 1;
        troops[m] = 7 + rand() * 6;
      } else {
        type[m] = 0;
        troops[m] = 3 + rand() * 5;
      }
    }

    // STRICTLY 1 starting castle per kingdom (1/10,000 player + 1 per AI = 6 owned, 9,994 neutral!)
    capSeatsLL.forEach(function (seat) {
      var cid = capitalIndices[seat.key];
      owner[cid] = seat.key;
      type[cid] = 3;
      level[cid] = 1;
      troops[cid] = seat.key === OWNER_PLAYER ? 140 : 95;
    });

    // Spatial Hash Grid
    var buckets = new Array(GRID_COLS * GRID_ROWS);
    for (var bi = 0; bi < buckets.length; bi++) buckets[bi] = [];
    function cellOf(px, pz) {
      var col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((px + HALF_W) / CELL_W)));
      var row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((pz + HALF_D) / CELL_D)));
      return row * GRID_COLS + col;
    }
    for (var p = 0; p < TOTAL_CASTLES; p++) buckets[cellOf(cx[p], cz[p])].push(p);

    // Compact CSR Adjacency Graph (3–5 nearest neighbors)
    var maxDeg = 5;
    var tempNbr = [];
    var neighborOffsets = new Int32Array(TOTAL_CASTLES + 1);
    var totalEdges = 0;
    for (var id = 0; id < TOTAL_CASTLES; id++) {
      neighborOffsets[id] = totalEdges;
      var ix = cx[id], iz = cz[id];
      var cc = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((ix + HALF_W) / CELL_W)));
      var cr = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((iz + HALF_D) / CELL_D)));
      var cands = [];
      for (var dr = -1; dr <= 1; dr++) {
        var nr = cr + dr; if (nr < 0 || nr >= GRID_ROWS) continue;
        for (var dc = -1; dc <= 1; dc++) {
          var nc = cc + dc; if (nc < 0 || nc >= GRID_COLS) continue;
          var list = buckets[nr * GRID_COLS + nc];
          for (var li = 0; li < list.length; li++) {
            var oid = list[li];
            if (oid === id) continue;
            var d2 = (cx[oid] - ix) * (cx[oid] - ix) + (cz[oid] - iz) * (cz[oid] - iz);
            if (d2 < 105 * 105) cands.push({ id: oid, d2: d2 });
          }
        }
      }
      cands.sort(function (a, b) { return a.d2 - b.d2; });
      var take = Math.min(maxDeg, cands.length);
      var rowList = [];
      for (var ti = 0; ti < take; ti++) rowList.push(cands[ti].id);
      tempNbr.push(rowList);
      totalEdges += take;
    }
    neighborOffsets[TOTAL_CASTLES] = totalEdges;

    var neighborIds = new Int32Array(totalEdges);
    var ptr = 0;
    for (var ei = 0; ei < TOTAL_CASTLES; ei++) {
      var rl = tempNbr[ei];
      for (var ri = 0; ri < rl.length; ri++) neighborIds[ptr++] = rl[ri];
    }

    var pCapNeighbors = neighborIds.subarray(neighborOffsets[0], neighborOffsets[1]);
    for (var pn = 0; pn < pCapNeighbors.length; pn++) {
      var nid = pCapNeighbors[pn];
      if (owner[nid] === OWNER_NEUTRAL) {
        troops[nid] = 3 + (pn % 4);
        type[nid] = pn < 2 ? 1 : 0;
        level[nid] = 1;
      }
    }

    var bridges = BRIDGES_LL.map(function (br) {
      var pa = ll(br.a[0], br.a[1]);
      var pb = ll(br.b[0], br.b[1]);
      return { x1: pa[0], z1: pa[1], x2: pb[0], z2: pb[1], label: br.label };
    });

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
      rivers: WORLD_RIVERS,
      neighborOffsets: neighborOffsets,
      neighborIds: neighborIds,
      capitalIndices: capitalIndices,
      mountainRanges: MOUNTAIN_RANGES,
      queryMountainDistance: queryMountainDistance,
      queryRiverDistance: queryRiverDistance,
      castleAvoidRadius: castleAvoidRadius,
      getHeight: sampleContinentHeight,
      getBiome: sampleBiome,
      getName: function (id) { return makeCastleName(id, biome[id], type[id]); },
    };
  }

  /* ---- Fast Obstacle-Avoiding Pathfinder (Mountain Clusters + All Intermediate Castles) ---- */
  function buildPathfinder(continent) {
    var NAV_COLS = 180;
    var NAV_ROWS = 108;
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
        if (mq.margin < 5.5) {
          blocked[idx] = 1;
          cellCost[idx] = 9999;
        } else {
          var sd = sampleLandSignedDist(wx, wz);
          cellCost[idx] = sd < 0 ? 1.85 : 1.0;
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
      while (heapIdx.length && guard++ < 26000) {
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

          var minX = Math.min(ax, bx) - 9, maxX = Math.max(ax, bx) + 9;
          var minZ = Math.min(az, bz) - 9, maxZ = Math.max(az, bz) + 9;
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
                var rad = castleAvoidRadius(continent.type[id]) + 1.1;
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
            var pushD = h.rad + 1.25;
            var w1x = h.cx + nx * pushD, w1z = h.cz + nz * pushD;
            var w2x = h.cx - nx * pushD, w2z = h.cz - nz * pushD;
            var m1 = queryMountainDistance(w1x, w1z).margin;
            var m2 = queryMountainDistance(w2x, w2z).margin;
            var sign = 1;
            if (m1 < 2.2 && m2 >= 2.2) sign = -1;
            else if (m2 < 2.2 && m1 >= 2.2) sign = 1;
            else if (h.sideDot < 0) sign = -1;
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

      var cur = densifyPolyline(work, 2.4);
      var minMountainClear = 2.4;
      for (var pass = 0; pass < 8; pass++) {
        var moved = false;
        for (var vi = 1; vi < cur.length - 1; vi++) {
          var px2 = cur[vi][0], pz2 = cur[vi][1];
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
                var minR = castleAvoidRadius(continent.type[bid]) + 0.5;
                var dx2 = px2 - continent.x[bid], dz2 = pz2 - continent.z[bid];
                var d2 = Math.hypot(dx2, dz2);
                if (d2 < minR) {
                  var ux = d2 > 0.01 ? dx2 / d2 : 1, uz = d2 > 0.01 ? dz2 / d2 : 0;
                  px2 = continent.x[bid] + ux * (minR + 0.12);
                  pz2 = continent.z[bid] + uz * (minR + 0.12);
                  moved = true;
                }
              }
            }
          }
          var mq = queryMountainDistance(px2, pz2);
          if (mq.margin < minMountainClear && mq.range) {
            var eps = 1.0;
            var gx = queryMountainDistance(px2 + eps, pz2).margin - queryMountainDistance(px2 - eps, pz2).margin;
            var gz = queryMountainDistance(px2, pz2 + eps).margin - queryMountainDistance(px2, pz2 - eps).margin;
            var gl = Math.hypot(gx, gz);
            if (gl > 1e-4) {
              var push = (minMountainClear - mq.margin) + 0.35;
              px2 += (gx / gl) * push;
              pz2 += (gz / gl) * push;
              moved = true;
            }
          }
          cur[vi][0] = px2;
          cur[vi][1] = pz2;
        }
        if (pass < 2) {
          for (var si = 1; si < cur.length - 1; si++) {
            var sx = (cur[si - 1][0] + cur[si][0] * 2 + cur[si + 1][0]) * 0.25;
            var sz = (cur[si - 1][1] + cur[si][1] * 2 + cur[si + 1][1]) * 0.25;
            if (queryMountainDistance(sx, sz).margin >= minMountainClear && isPointClearOfCastles(sx, sz, fromId, toId, 0.3)) {
              cur[si][0] = sx;
              cur[si][1] = sz;
            }
          }
        }
        if (!moved) break;
      }

      var out = [cur[0]];
      for (var qi = 1; qi < cur.length - 1; qi++) {
        var p0 = out[out.length - 1], p1 = cur[qi], p2 = cur[qi + 1];
        var segA = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        var distFromLine = distPointToSeg(p1[0], p1[1], p0[0], p0[1], p2[0], p2[1]);
        var midClear = isPointClearOfCastles((p0[0] + p2[0]) * 0.5, (p0[1] + p2[1]) * 0.5, fromId, toId, 0.2);
        if (distFromLine > 0.16 || segA > 22 || !midClear) out.push(p1);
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

      if (isSegClearMountains(sx, sz, ex, ez, 4.5)) {
        basePts = [[sx, sz], [ex, ez]];
      } else {
        var raw = runAStar(toCol(sx), toRow(sz), toCol(ex), toRow(ez));
        var full = [[sx, sz]];
        if (raw && raw.length) {
          for (var i = 0; i < raw.length; i++) full.push(raw[i]);
        }
        full.push([ex, ez]);
        var pulled = [full[0]];
        var anchor = 0;
        while (anchor < full.length - 1) {
          var farthest = anchor + 1;
          for (var j = full.length - 1; j > anchor + 1; j--) {
            if (isSegClearMountains(full[anchor][0], full[anchor][1], full[j][0], full[j][1], 4.5)) {
              farthest = j;
              break;
            }
          }
          pulled.push(full[farthest]);
          anchor = farthest;
        }
        basePts = pulled;
      }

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
      var pts = pathObj.pts, cum = pathObj.cumLen, total = pathObj.totalLen;
      var target = Math.max(0, Math.min(1, progress)) * total;
      if (pts.length < 2) return { x: pts[0][0], z: pts[0][1], dx: 0, dz: 1 };
      var lo = 0, hi = pts.length - 1;
      while (lo + 1 < hi) {
        var mid = (lo + hi) >> 1;
        if (cum[mid] <= target) lo = mid; else hi = mid;
      }
      var segLen = Math.max(1e-5, cum[hi] - cum[lo]);
      var u = (target - cum[lo]) / segLen;
      return {
        x: pts[lo][0] + (pts[hi][0] - pts[lo][0]) * u,
        z: pts[lo][1] + (pts[hi][1] - pts[lo][1]) * u,
        dx: pts[hi][0] - pts[lo][0],
        dz: pts[hi][1] - pts[lo][1],
      };
    }

    function auditPathClearance(pathObj, fromId, toId) {
      var dense = densifyPolyline(pathObj.pts, 2.0);
      var minMtnMargin = 1e9, minCastleMargin = 1e9, worstCastleId = -1;
      var mtnHits = 0, castleHits = 0;
      var srcX = continent.x[fromId], srcZ = continent.z[fromId];
      var tgtX = continent.x[toId], tgtZ = continent.z[toId];
      for (var i = 0; i < dense.length; i++) {
        var px = dense[i][0], pz = dense[i][1];
        var mq = queryMountainDistance(px, pz);
        if (mq.margin < minMtnMargin) minMtnMargin = mq.margin;
        if (mq.margin < 0) mtnHits++;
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

    return { findPath: findPath, samplePath: samplePath, auditPathClearance: auditPathClearance, clearCache: function () { cache.clear(); } };
  }

  /* ---- Baked High-Contrast Real-World Atlas Texture (Continents, Seas, Winding Rivers & Peaks) ---- */
  function createContinentAlbedoTexture(continent, factionColors) {
    var resW = 1024;
    var resH = 614;
    var canvas = document.createElement('canvas');
    canvas.width = resW;
    canvas.height = resH;
    var ctx = canvas.getContext('2d');
    var img = ctx.createImageData(resW, resH);
    var data = img.data;

    var hGrid = new Float32Array(resW * resH);
    for (var py = 0; py < resH; py++) {
      var wz = ((py / (resH - 1)) - 0.5) * WORLD_D;
      for (var px = 0; px < resW; px++) {
        var wx = ((px / (resW - 1)) - 0.5) * WORLD_W;
        hGrid[py * resW + px] = sampleContinentHeight(wx, wz);
      }
    }

    var lx = 0.62, ly = 0.68, lz = 0.38;

    for (var y = 0; y < resH; y++) {
      var wz = ((y / (resH - 1)) - 0.5) * WORLD_D;
      for (var x = 0; x < resW; x++) {
        var wx = ((x / (resW - 1)) - 0.5) * WORLD_W;
        var idx = y * resW + x;
        var h = hGrid[idx];

        var hl = hGrid[y * resW + Math.max(0, x - 1)];
        var hr = hGrid[y * resW + Math.min(resW - 1, x + 1)];
        var hd = hGrid[Math.max(0, y - 1) * resW + x];
        var hu = hGrid[Math.min(resH - 1, y + 1) * resW + x];

        var dx = (hl - hr) * 0.42;
        var dz = (hd - hu) * 0.42;
        var invLen = 1.0 / Math.sqrt(dx * dx + 1.0 + dz * dz);
        var nx = dx * invLen, ny = invLen, nz = dz * invLen;
        var shade = Math.max(0.5, Math.min(1.24, nx * lx + ny * ly + nz * lz));
        var grain = (noise2(wx * 0.055, wz * 0.055) - 0.5) * 16 + (noise2(wx * 0.14, wz * 0.14) - 0.5) * 10;

        var r = 8, g = 46, b = 78;
        if (h < -0.5) {
          var shallow = smoothstep(-7.5, -0.5, h);
          r = 6 + shallow * 28;
          g = 42 + shallow * 112;
          b = 76 + shallow * 98;
        } else if (h < 1.05) {
          var sd = smoothstep(-0.5, 1.05, h);
          r = 160 + sd * 52;
          g = 148 + sd * 42;
          b = 102 + sd * 28;
        } else {
          var lonP = (wx / (HALF_W * 0.96)) * 180.0;
          var latP = 16.0 - (wz / (HALF_D * 0.94)) * 70.0;
          var nW = (fbm(wx * 0.0042 + 7.2, wz * 0.0042 - 3.9, 3) - 0.5) * 14.0;
          var nS = (fbm(wx * 0.006 - 2.1, wz * 0.006 + 4.4, 2) - 0.5) * 9.0;
          var rMask = function (lon, lat, lo0, lo1, la0, la1, feather) {
            var mx = smoothstep(lo0 - feather, lo0 + feather, lon) * (1 - smoothstep(lo1 - feather, lo1 + feather, lon));
            var my = smoothstep(la0 - feather, la0 + feather, lat) * (1 - smoothstep(la1 - feather, la1 + feather, lat));
            return mx * my;
          };
          var desertW = Math.max(
            rMask(lonP + nW * 0.5, latP + nS * 0.6, -18, 37, 15.5, 33.5, 7.0),
            rMask(lonP + nW * 0.4, latP + nS * 0.5, 33, 60, 12.5, 32.5, 6.5),
            rMask(lonP + nW * 0.4, latP + nS * 0.5, 50, 74, 25, 44, 6.5),
            rMask(lonP + nW * 0.4, latP + nS * 0.5, 92, 116, 38, 45, 5.5),
            rMask(lonP + nW * 0.4, latP + nS * 0.5, 116, 141, -32, -19, 6.0),
            rMask(lonP + nW * 0.4, latP + nS * 0.5, -118, -102, 26, 36, 5.0)
          );
          var snowW = Math.max(
            smoothstep(57.0, 66.5, latP + nW * 0.7),
            rMask(lonP, latP, -66, -18, 58, 85, 5.5),
            smoothstep(14.5, 19.5, h),
            rMask(lonP, latP, 75, 102, 28, 38, 4.5) * smoothstep(7.5, 11.5, h)
          );
          var highW = smoothstep(8.8, 12.8, h) * (1 - desertW * 0.6) * (1 - snowW);
          var slope = 1.0 - ny;
          var meadow = noise2(wx * 0.02 + 4.1, wz * 0.02 - 1.9);
          var soil = smoothstep(0.56, 0.86, noise2(wx * 0.042 - 2.3, wz * 0.042 + 6.1));
          r = 42 + meadow * 30 + soil * 36 + grain * 0.42;
          g = 104 + meadow * 34 + soil * 14 + grain * 0.5;
          b = 38 + meadow * 14 + soil * 6 + grain * 0.28;
          if (highW > 0.01) {
            var moss = noise2(wx * 0.03, wz * 0.03);
            r = r * (1 - highW) + (72 + moss * 26 + grain * 0.5) * highW;
            g = g * (1 - highW) + (94 + moss * 28 + grain * 0.55) * highW;
            b = b * (1 - highW) + (54 + moss * 14 + grain * 0.32) * highW;
          }
          if (desertW > 0.01) {
            var dune = noise2(wx * 0.02 + 3.0, wz * 0.032);
            r = r * (1 - desertW) + (192 + dune * 26 + grain * 0.55) * desertW;
            g = g * (1 - desertW) + (148 + dune * 22 + grain * 0.42) * desertW;
            b = b * (1 - desertW) + (84 + dune * 12 + grain * 0.3) * desertW;
          }
          if (snowW > 0.01) {
            var sn = smoothstep(0.08, 0.3, slope);
            r = r * (1 - snowW) + (228 * (1 - sn) + 98 * sn) * snowW;
            g = g * (1 - snowW) + (236 * (1 - sn) + 108 * sn) * snowW;
            b = b * (1 - snowW) + (246 * (1 - sn) + 124 * sn) * snowW;
          }
          if (slope > 0.14 && snowW < 0.5) {
            var rk = smoothstep(0.14, 0.34, slope);
            r = r * (1 - rk) + 98 * rk;
            g = g * (1 - rk) + 90 * rk;
            b = b * (1 - rk) + 80 * rk;
          }
          if (h < 2.0) {
            var cMix = 1.0 - smoothstep(1.05, 2.0, h);
            r = r * (1 - cMix * 0.4) + 184 * (cMix * 0.4);
            g = g * (1 - cMix * 0.4) + 168 * (cMix * 0.4);
            b = b * (1 - cMix * 0.4) + 114 * (cMix * 0.4);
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

    // Paint natural winding blue real-world rivers blending gently into terrain banks!
    var mpx = function (wx) { return ((wx + HALF_W) / WORLD_W) * resW; };
    var mpy = function (wz) { return ((wz + HALF_D) / WORLD_D) * resH; };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    WORLD_RIVERS.forEach(function (rv) {
      var pxW = Math.max(1.8, (rv.w / WORLD_W) * resW);
      // Soft fertile green/sand riverbank blend
      ctx.beginPath();
      rv.pts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(mpx(pt[0]), mpy(pt[1]));
        else ctx.lineTo(mpx(pt[0]), mpy(pt[1]));
      });
      ctx.strokeStyle = 'rgba(46, 128, 92, 0.48)';
      ctx.lineWidth = pxW * 2.15;
      ctx.stroke();

      // Shallow turquoise edge
      ctx.strokeStyle = 'rgba(30, 152, 186, 0.85)';
      ctx.lineWidth = pxW * 1.25;
      ctx.stroke();

      // Deep cerulean flowing channel core
      ctx.strokeStyle = 'rgba(20, 112, 178, 0.96)';
      ctx.lineWidth = Math.max(1.2, pxW * 0.72);
      ctx.stroke();
    });

    // Subtle shaded circular massif footprints for the 20 natural mountain clusters on map & minimap!
    MOUNTAIN_RANGES.forEach(function (rg) {
      rg.lobes.forEach(function (lb) {
        var cx = mpx(lb.x), cy = mpy(lb.z);
        var rad = Math.max(2.6, (lb.r / WORLD_W) * resW * 1.15);
        var g = ctx.createRadialGradient(cx - rad * 0.22, cy - rad * 0.22, rad * 0.08, cx, cy, rad);
        if (rg.biome === 'snow') {
          g.addColorStop(0, 'rgba(245, 250, 255, 0.96)');
          g.addColorStop(0.5, 'rgba(130, 144, 162, 0.84)');
          g.addColorStop(1, 'rgba(66, 78, 94, 0)');
        } else if (rg.biome === 'desert') {
          g.addColorStop(0, 'rgba(222, 180, 122, 0.92)');
          g.addColorStop(0.55, 'rgba(164, 108, 56, 0.82)');
          g.addColorStop(1, 'rgba(112, 68, 30, 0)');
        } else {
          g.addColorStop(0, 'rgba(176, 172, 164, 0.92)');
          g.addColorStop(0.55, 'rgba(98, 94, 86, 0.84)');
          g.addColorStop(1, 'rgba(54, 52, 46, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    ctx.restore();

    var baseCopy = document.createElement('canvas');
    baseCopy.width = resW;
    baseCopy.height = resH;
    baseCopy.getContext('2d').drawImage(canvas, 0, 0);

    var overlay = document.createElement('canvas');
    overlay.width = resW;
    overlay.height = resH;
    var octx = overlay.getContext('2d');

    var tex = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;

    function paintAllTerritories() {
      octx.clearRect(0, 0, resW, resH);
      for (var i = 0; i < continent.count; i++) {
        var o = continent.owner[i];
        if (o === OWNER_NEUTRAL) continue;
        var px = mpx(continent.x[i]);
        var py = mpy(continent.z[i]);
        octx.fillStyle = factionColors[o];
        octx.beginPath();
        octx.arc(px, py, continent.type[i] === 3 ? 7.5 : 4.2, 0, Math.PI * 2);
        octx.fill();
      }
      ctx.globalAlpha = 1.0;
      ctx.drawImage(baseCopy, 0, 0);
      ctx.globalAlpha = 0.44;
      ctx.drawImage(overlay, 0, 0);
      ctx.globalAlpha = 1.0;
      tex.needsUpdate = true;
    }

    function paintCastleChange(id) {
      var o = continent.owner[id];
      var px = mpx(continent.x[id]);
      var py = mpy(continent.z[id]);
      if (o === OWNER_NEUTRAL) octx.clearRect(px - 4, py - 4, 8, 8);
      else {
        octx.fillStyle = factionColors[o];
        octx.beginPath();
        octx.arc(px, py, 4.2, 0, Math.PI * 2);
        octx.fill();
      }
    }

    function flushOverlay() {
      ctx.globalAlpha = 1.0;
      ctx.drawImage(baseCopy, 0, 0);
      ctx.globalAlpha = 0.44;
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
