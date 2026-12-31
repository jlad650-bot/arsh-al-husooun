/* =====================================================================
   عرش الحصون v3.6 — Expanded Stylized Real-World 10,000-Castle Map
   7 Continents, Oceans, Real Seas, Major Winding Rivers (NO central lake),
   20 Natural Small Scattered Mountain Clusters, 6 Strait Bridges & A*
   ===================================================================== */
(function (global) {
  'use strict';

  var TOTAL_CASTLES = 10000;
  var WORLD_W = 4800;
  var WORLD_D = 2880;
  var HALF_W = WORLD_W * 0.5;
  var HALF_D = WORLD_D * 0.5;
  var MIN_CASTLE_DIST = 14.8;

  // Spatial Hash Grid for O(1) picking, culling & LOD swapping
  var GRID_COLS = 56;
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

  // Convert real-world geographic (longitude, latitude) degrees into world (x, z)
  // North = negative z, South = positive z, centered around lat 16°N for balanced framing
  var AMERICAS_LON_SHIFT = 28.0;
  var GREENLAND_LON_SHIFT = 20.0;
  var GREENLAND_LAT_SHIFT = 4.0;
  var ICELAND_LON_SHIFT = 12.0;

  function ll(lon, lat) {
    var x = (lon / 180.0) * (HALF_W * 0.96);
    var z = -((lat - 16.0) / 70.0) * (HALF_D * 0.94);
    return [x, z];
  }

  function shiftLonLat(pts, dLon, dLat) {
    var out = new Array(pts.length);
    for (var i = 0; i < pts.length; i++) out[i] = [pts[i][0] + dLon, pts[i][1] + (dLat || 0)];
    return out;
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
      [12, 33], [20, 32], [26, 31], [31.8, 31], [32.6, 27.0], [36.4, 20.0], [41.6, 12.0],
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
      [66, 25], [58, 25.5], [52.6, 27.6], [49.8, 29.7], [48.1, 29.5], [49.0, 27.4], [50.8, 25.1], [55.2, 24.4], [59.5, 22.4],
      [53, 16], [44.8, 12.0], [42.0, 17.4], [38.6, 24.0], [35.4, 28.2], [35.7, 33.0], [36, 36],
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

  var LAND_POLYS = CONTINENT_POLYS_LL.map(function (pts, idx) {
    if (idx === 0 || idx === 2 || idx === 3) return polyToWorld(shiftLonLat(pts, AMERICAS_LON_SHIFT, 0));
    if (idx === 1) return polyToWorld(shiftLonLat(pts, GREENLAND_LON_SHIFT, GREENLAND_LAT_SHIFT));
    if (idx === 7) return polyToWorld(shiftLonLat(pts, ICELAND_LON_SHIFT, 0));
    return polyToWorld(pts);
  });

  // Inland sea cutouts (Black Sea & Caspian Sea — clean crisp real seas!)
  var INLAND_SEAS_LL = [
    [[28, 42], [33, 41.5], [40, 42], [41, 44], [36, 45.5], [30, 46]],     // Black Sea
    [[48, 37], [53, 37], [54, 42], [51, 46], [47, 45], [48.5, 40]],       // Caspian Sea
  ];
  var INLAND_SEAS = INLAND_SEAS_LL.map(polyToWorld);

  // Major Real-World Rivers (winding smooth polylines in [lon, lat], plus river width in world units!)
  var RIVERS_LL = [
    { name: 'النيل',         w: 11.4, pts: [[32, 0], [31, 6], [32.5, 11], [32.6, 15.5], [31.8, 19], [32.8, 23], [31.4, 27], [31.2, 31.4]] },
    { name: 'دجلة والفرات',  w: 9.2,  pts: [[38, 38], [40.8, 36.2], [43.2, 34.4], [45.6, 32.0], [47.4, 30.8], [48.7, 29.8]] },
    { name: 'دجلة',          w: 7.8,  pts: [[41.4, 38.2], [43.2, 36.0], [44.4, 33.6], [46.2, 31.8], [47.2, 31.0]] },
    { name: 'الأمازون',      w: 14.8, pts: [[-75, -5], [-70, -3.5], [-64, -3.2], [-58, -2.5], [-52, -0.8], [-49, 0.2]] },
    { name: 'بارانا',        w: 10.2, pts: [[-49, -18], [-53, -23], [-56, -27], [-59.5, -31.5], [-58, -34.5]] },
    { name: 'المسيسيبي',     w: 11.2, pts: [[-94, 46], [-91.5, 42], [-90, 38], [-90.5, 34], [-91.2, 31], [-89.5, 29.1]] },
    { name: 'الدانوب',       w: 8.8,  pts: [[9.5, 48.2], [14.5, 48.2], [18.8, 47.4], [21.5, 44.8], [26, 44.1], [29.4, 45.2]] },
    { name: 'الفولغا',       w: 9.4,  pts: [[35, 57], [41, 56.5], [46, 55.2], [49, 52.8], [46.5, 49.0], [48.2, 46.0]] },
    { name: 'السند',         w: 9.8,  pts: [[77, 34.5], [73.2, 32.5], [70.8, 29.2], [68.4, 26.2], [67.6, 23.8]] },
    { name: 'الغانج',        w: 10.4, pts: [[79, 30.2], [81.5, 27.6], [85.2, 25.5], [88.5, 24.0], [90.4, 22.0]] },
    { name: 'اليانغتسي',     w: 11.6, pts: [[97, 31.8], [102, 29.0], [107, 29.6], [112.5, 30.2], [117.5, 30.8], [121.6, 31.2]] },
    { name: 'النهر الأصفر',  w: 9.8,  pts: [[98, 35.2], [104, 36.2], [108.5, 40.2], [111.5, 35.2], [116.5, 36.6], [119.2, 37.8]] },
    { name: 'الكونغو',       w: 11.0, pts: [[27, -4.5], [25, 0.2], [20.5, 1.5], [16.5, -1.8], [12.8, -5.8]] },
    { name: 'النيجر',        w: 9.6,  pts: [[-9, 10.5], [-4.5, 15.0], [0.2, 16.2], [4.0, 12.2], [6.4, 8.2], [6.2, 4.8]] },
    { name: 'أوبي',          w: 9.8,  pts: [[82, 52.5], [76, 56.5], [69, 61.0], [67.5, 65.5], [72.5, 68.5]] },
    { name: 'موراي',         w: 8.6,  pts: [[148, -35.8], [144.5, -35.4], [141, -34.2], [139.0, -35.5]] },
  ];

  // Expand each river smoothly with subtle meanders so channels flow organically!
  function buildWorldRivers() {
    return RIVERS_LL.map(function (rv, rIdx) {
      var isAmericasRiver = (rIdx === 3 || rIdx === 4 || rIdx === 5); // Amazon, Parana, Mississippi
      var raw = polyToWorld(isAmericasRiver ? shiftLonLat(rv.pts, AMERICAS_LON_SHIFT, 0) : rv.pts);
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
      return { x: p[0], z: p[1], r: sp[2] * 1.32, h: sp[3] };
    });
    return { id: id, biome: biome, height: height * 1.14, lobes: lobes };
  }

  var MOUNTAIN_RANGES = [
    // North America — Rockies & Sierra (3)
    clusterLL('rockies_n', 'snow',   15.5, -118 + AMERICAS_LON_SHIFT, 53, [[0, 0, 24, 1.0], [2.4, -1.6, 18, 0.72], [-2.2, 1.5, 17, 0.65]]),
    clusterLL('rockies_c', 'rock',   14.2, -109 + AMERICAS_LON_SHIFT, 41, [[0, 0, 25, 1.0], [2.2, -1.5, 18, 0.7],  [-2.0, 1.8, 17, 0.62]]),
    clusterLL('alaska_pk', 'snow',   16.0, -148 + AMERICAS_LON_SHIFT, 63, [[0, 0, 22, 1.0], [3.0, -1.0, 16, 0.72], [-2.5, 0.8, 15, 0.62]]),

    // South America — Andes (3)
    clusterLL('andes_n',   'rock',   14.5, -75 + AMERICAS_LON_SHIFT, -10, [[0, 0, 20, 1.0], [1.6, -2.0, 15, 0.7],  [-1.2, 2.2, 15, 0.64]]),
    clusterLL('andes_c',   'snow',   15.5, -69 + AMERICAS_LON_SHIFT, -22, [[0, 0, 21, 1.0], [1.5, -2.1, 16, 0.72], [-1.3, 2.0, 15, 0.64]]),
    clusterLL('andes_s',   'snow',   14.0, -71 + AMERICAS_LON_SHIFT, -39, [[0, 0, 19, 1.0], [1.2, -2.2, 14, 0.68], [-1.0, 2.2, 14, 0.6]]),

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

  // 28 Verified Transatlantic & Sea-Strait Stone Bridges (+ 28 Auto-Verified River Bridges = EXACT 56!)
  // 40 Verified Transatlantic & Sea-Strait Stone Bridges (+ 46 Auto-Verified River Bridges = EXACT 86!)
  var BRIDGES_LL = [
    // 10 Grand Transatlantic & North Atlantic Island Viaducts
    { a: [-59.0 + AMERICAS_LON_SHIFT, 51.0], b: [-8.0, 53.0],  kind: 'atlantic', major: true, label: 'جسر الأطلسي الشمالي' },
    { a: [-63.5 + AMERICAS_LON_SHIFT, 46.3], b: [-6.8, 41.0],  kind: 'atlantic', major: true, label: 'جسر الأطلسي الأوسط' },
    { a: [-76.0 + AMERICAS_LON_SHIFT, 37.5], b: [-8.5, 32.5],  kind: 'atlantic', major: true, label: 'جسر بوابة المغرب' },
    { a: [-42.0 + AMERICAS_LON_SHIFT, -4.5], b: [-14.0, 12.2], kind: 'atlantic', major: true, label: 'جسر البرازيل والسنغال' },
    { a: [-39.5 + AMERICAS_LON_SHIFT, -9.0], b: [-6.5, 7.2],   kind: 'atlantic', major: true, label: 'جسر خط الاستواء الأطلسي' },
    { a: [-42.5 + AMERICAS_LON_SHIFT, -18.5], b: [14.0, -5.0], kind: 'atlantic', major: true, label: 'جسر الأطلسي الجنوبي' },
    { a: [-49.0 + AMERICAS_LON_SHIFT, -24.0], b: [14.5, -21.0], kind: 'atlantic', major: true, label: 'جسر البرازيل وناميبيا' },
    { a: [-54.0 + AMERICAS_LON_SHIFT, -34.0], b: [18.5, -31.0], kind: 'atlantic', major: true, label: 'جسر الأرجنتين والكاب' },
    { a: [-67.0 + AMERICAS_LON_SHIFT, 58.0], b: [-47.0 + GREENLAND_LON_SHIFT, 65.0 + GREENLAND_LAT_SHIFT], kind: 'atlantic', major: true, label: 'جسر لابرادور وغرينلاند' },
    { a: [-29.0 + GREENLAND_LON_SHIFT, 70.0 + GREENLAND_LAT_SHIFT], b: [-19.0 + ICELAND_LON_SHIFT, 65.1], kind: 'atlantic', major: true, label: 'جسر غرينلاند وآيسلندا' },
    // 30 Strategic Sea-Strait & Coastal Crossings
    { a: [-5.5, 37.5],   b: [-5.5, 33.8],   kind: 'sea', major: true,  label: 'جسر جبل طارق' },
    { a: [-1.6, 51.6],   b: [1.2, 48.8],    kind: 'sea', major: false, label: 'جسر القنال' },
    { a: [-4.2, 53.0],   b: [-7.4, 53.2],   kind: 'sea', major: false, label: 'جسر البحر الأيرلندي' },
    { a: [-18.5 + ICELAND_LON_SHIFT, 65.0], b: [-4.5, 56.5], kind: 'sea', major: false, label: 'جسر آيسلندا وبريطانيا' },
    { a: [9.0, 53.0],    b: [14.2, 58.2],   kind: 'sea', major: false, label: 'جسر بحر البلطيق' },
    { a: [16.88, 59.65], b: [20.63, 59.65], kind: 'sea', major: false, label: 'جسر خليج بوثنيا' },
    { a: [26.8, 42.2],   b: [30.5, 40.5],   kind: 'sea', major: false, label: 'جسر البوسفور' },
    { a: [15.2, 41.0],   b: [21.2, 39.2],   kind: 'sea', major: false, label: 'جسر إيطاليا والبلقان' },
    { a: [9.8, 35.8],    b: [14.5, 41.0],   kind: 'sea', major: false, label: 'جسر تونس وإيطاليا' },
    { a: [2.5, 36.5],    b: [3.8, 42.8],    kind: 'sea', major: false, label: 'جسر المتوسط الغربي' },
    { a: [30.2, 30.2],   b: [37.4, 29.4],   kind: 'sea', major: true,  label: 'معبر السويس' },
    { a: [30.8, 25.5],   b: [39.5, 25.2],   kind: 'sea', major: false, label: 'جسر البحر الأحمر الشمالي' },
    { a: [34.2, 22.0],   b: [42.8, 23.4],   kind: 'sea', major: true,  label: 'جسر البحر الأحمر' },
    { a: [35.6, 17.5],   b: [43.2, 17.4],   kind: 'sea', major: false, label: 'جسر البحر الأحمر الجنوبي' },
    { a: [44.4, 14.0],   b: [40.8, 11.2],   kind: 'sea', major: false, label: 'جسر باب المندب' },
    { a: [47.5, 9.8],    b: [48.2, 16.2],   kind: 'sea', major: false, label: 'جسر خليج عدن' },
    { a: [47.81, 29.03], b: [51.56, 29.03], kind: 'sea', major: false, label: 'جسر الخليج الشمالي' },
    { a: [55.2, 28.0],   b: [56.2, 22.4],   kind: 'sea', major: true,  label: 'جسر هرمز' },
    { a: [72.6, 18.8],   b: [66.6, 25.2],   kind: 'sea', major: false, label: 'جسر بحر العرب' },
    { a: [77.8, 10.6],   b: [80.6, 8.2],    kind: 'sea', major: false, label: 'جسر سريلانكا' },
    { a: [100.8, 4.6],   b: [98.2, 1.5],    kind: 'sea', major: false, label: 'جسر ملقا' },
    { a: [102.6, -4.3],  b: [107.5, -7.2],  kind: 'sea', major: false, label: 'جسر سوندا' },
    { a: [116.5, 1.8],   b: [122.2, 14.5],  kind: 'sea', major: false, label: 'جسر بورنيو والفلبين' },
    { a: [126.5, 38.0],  b: [132.8, 33.8],  kind: 'sea', major: true,  label: 'جسر كوريا واليابان' },
    { a: [119.69, 38.34], b: [123.91, 38.34], kind: 'sea', major: false, label: 'جسر هونشو' },
    { a: [34.6, -18.5],  b: [46.0, -19.5],  kind: 'sea', major: true,  label: 'جسر موزمبيق' },
    { a: [-81.0 + AMERICAS_LON_SHIFT, 27.0], b: [-80.0 + AMERICAS_LON_SHIFT, 21.5], kind: 'sea', major: false, label: 'جسر فلوريدا وكوبا' },
    { a: [-76.5 + AMERICAS_LON_SHIFT, 20.8], b: [-74.0 + AMERICAS_LON_SHIFT, 9.8],  kind: 'sea', major: false, label: 'جسر الكاريبي' },
    { a: [141.5, -6.5],  b: [141.2, -14.2], kind: 'sea', major: true,  label: 'جسر غينيا وأستراليا' },
    { a: [146.5, -36.0], b: [146.5, -42.0], kind: 'sea', major: false, label: 'جسر تسمانيا' },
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
    var wobble = (fbm(x * 0.0085 + 2.1, z * 0.0085 - 1.4, 3) - 0.5) * 11.5;
    // Soften coastline wobble in narrow Red Sea / Suez / Hormuz straits for silky smooth channels
    var lonW = (x / (HALF_W * 0.96)) * 180.0;
    var latW = 16.0 - (z / (HALF_D * 0.94)) * 70.0;
    var narrowDamp = ((lonW > 29 && lonW < 46 && latW > 10 && latW < 33) || (lonW > 47 && lonW < 59 && latW > 22 && latW < 31)) ? 0.32 : 0.65;
    for (var i = 0; i < LAND_POLYS.length; i++) {
      var b = POLY_BOUNDS[i];
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) continue;
      var sd = polySignedDist(x, z, LAND_POLYS[i]) + wobble * narrowDamp;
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
      var coastFade = smoothstep(0.0, 15.0, sd);
      elev = Math.max(0.45, elev - rCut * coastFade * Math.max(0, elev - 0.65));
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
    if (lon > -66 + GREENLAND_LON_SHIFT && lon < -18 + GREENLAND_LON_SHIFT && lat > 58 + GREENLAND_LAT_SHIFT) return BIOME_SNOW; // Greenland
    if (elev > 16.5) return BIOME_SNOW;
    if (lon > 75 && lon < 102 && lat > 28 && lat < 38 && elev > 8.5) return BIOME_SNOW; // Tibet

    // Iconic Deserts: Sahara, Arabian Peninsula, Iran/Central Asia, Gobi, Australian Outback, SW US
    var isSahara = lon > -17 && lon < 37 && lat > 15 + n * 0.45 && lat < 33 + n * 0.35;
    var isArabia = lon > 34 && lon < 60 && lat > 12 && lat < 32;
    var isCentralAsia = lon > 52 && lon < 74 && lat > 25 && lat < 44;
    var isGobi = lon > 92 && lon < 116 && lat > 38 && lat < 45;
    var isOutback = lon > 116 && lon < 141 && lat > -32 && lat < -19;
    var isSwUS = lon > -118 + AMERICAS_LON_SHIFT && lon < -102 + AMERICAS_LON_SHIFT && lat > 26 && lat < 36;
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
      if (sd < 6.2) return -1;
      if (queryMountainDistance(px, pz).margin < 9.5) return -1;
      if (queryRiverDistance(px, pz).margin < 4.8) return -1;
      var y = sampleContinentHeight(px, pz);
      return y > 0.9 ? y : -1;
    }

    // Regular staggered land lattice for crisp balanced continental coverage
    var step = 16.8;
    for (var gz = -HALF_D + 40; gz <= HALF_D - 40; gz += step) {
      var rowOdd = Math.round(gz / step) % 2;
      for (var gx = -HALF_W + 40; gx <= HALF_W - 40; gx += step) {
        var jx = gx + (rowOdd ? step * 0.5 : 0) + (rand() - 0.5) * 3.8;
        var jz = gz + (rand() - 0.5) * 3.8;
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
    while (candX.length < TOTAL_CASTLES && fallbackD >= 11.2) {
      for (var f = 0; f < 60000 && candX.length < TOTAL_CASTLES; f++) {
        var fx = (rand() - 0.5) * WORLD_W * 0.96;
        var fz = (rand() - 0.5) * WORLD_D * 0.94;
        var fy = isGoodLandSite(fx, fz);
        if (fy > 0 && canPlaceCastle(fx, fz, fallbackD)) {
          registerCastle(fx, fz, fy);
        }
      }
      fallbackD -= 0.8;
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
      { key: OWNER_EMERALD, lon: -96 + AMERICAS_LON_SHIFT, lat: 39.0 },  // North America
      { key: OWNER_AMBER,   lon: -52 + AMERICAS_LON_SHIFT, lat: -15.0 }, // South America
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
      return { x1: pa[0], z1: pa[1], x2: pb[0], z2: pb[1], kind: br.kind || 'sea', major: !!br.major, label: br.label };
    });

    // Add 28 verified dry-bank river stone-arch bridges across ALL 16 major rivers (28 sea + 28 river = EXACT 56!)
    // Add 46 verified dry-bank river stone-arch bridges across ALL 16 major rivers (10 atlantic + 30 sea + 46 river = EXACT 86!)
    var riverBridgeTargets = [4, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2];
    WORLD_RIVERS.forEach(function (rv, rIdx) {
      var want = riverBridgeTargets[rIdx] || 1;
      var pts = rv.pts;
      if (!pts || pts.length < 4) return;
      var halfSpan = rv.w * 2.15;
      var placed = 0;
      var fracs = [0.16, 0.28, 0.40, 0.52, 0.64, 0.76, 0.88, 0.22, 0.34, 0.46, 0.58, 0.70, 0.82];
      for (var fi = 0; fi < fracs.length && placed < want; fi++) {
        var si = Math.max(1, Math.min(pts.length - 2, Math.floor(fracs[fi] * (pts.length - 1))));
        var p0 = pts[si - 1], p1 = pts[si], p2 = pts[si + 1];
        var tx = p2[0] - p0[0], tz = p2[1] - p0[1];
        var tl = Math.hypot(tx, tz) || 1;
        var nx = -tz / tl, nz = tx / tl;
        var ax = p1[0] + nx * halfSpan, az = p1[1] + nz * halfSpan;
        var bx = p1[0] - nx * halfSpan, bz = p1[1] - nz * halfSpan;
        var hA = sampleContinentHeight(ax, az);
        var hB = sampleContinentHeight(bx, bz);
        if (hA < 1.5 || hB < 1.5) continue;
        if (queryMountainDistance(ax, az).margin < 1.2 || queryMountainDistance(bx, bz).margin < 1.2) continue;
        var tooClose = false;
        for (var bi = 0; bi < bridges.length; bi++) {
          var ex = (bridges[bi].x1 + bridges[bi].x2) * 0.5;
          var ez = (bridges[bi].z1 + bridges[bi].z2) * 0.5;
          if (Math.hypot(p1[0] - ex, p1[1] - ez) < 22) { tooClose = true; break; }
        }
        if (tooClose) continue;
        bridges.push({ x1: ax, z1: az, x2: bx, z2: bz, kind: 'river', major: false, label: 'جسر ' + rv.name });
        placed++;
      }
    });

    // Precompute canonical bridge geometry metrics so 3D decks, armies & march ribbons share IDENTICAL heights!
    bridges.forEach(function (b) {
      var isRiver = b.kind === 'river';
      var isAtlantic = b.kind === 'atlantic';
      var len = Math.max(1, Math.hypot(b.x2 - b.x1, b.z2 - b.z1));
      var hA = sampleContinentHeight(b.x1, b.z1);
      var hB = sampleContinentHeight(b.x2, b.z2);
      b.len = len;
      b.baseY = isRiver
        ? Math.max(2.6, Math.max(hA, hB) + 0.55)
        : Math.max(2.4, Math.max(hA, hB) * 0.86 + (isAtlantic ? 1.85 : 1.05));
      b.archLift = isRiver
        ? Math.min(1.65, Math.max(0.75, len * 0.06))
        : (isAtlantic ? Math.min(4.8, Math.max(2.1, len * 0.018)) : Math.min(2.8, Math.max(0.95, len * 0.024)));
      b.deckTopOffset = isRiver ? 0.34 : 0.46;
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
  function getBridgeDeckY(b, t, getHeightFn) {
    var tt = Math.max(0, Math.min(1, t));
    if (typeof b.baseY === 'number' && typeof b.archLift === 'number' && typeof b.deckTopOffset === 'number') {
      return b.baseY + Math.sin(tt * Math.PI) * b.archLift + b.deckTopOffset;
    }
    var hFn = typeof getHeightFn === 'function' ? getHeightFn : sampleContinentHeight;
    var isRiver = b.kind === 'river';
    var isAtlantic = b.kind === 'atlantic';
    var len = Math.max(1, Math.hypot(b.x2 - b.x1, b.z2 - b.z1));
    var hA = hFn(b.x1, b.z1);
    var hB = hFn(b.x2, b.z2);
    var baseY = isRiver
      ? Math.max(2.6, Math.max(hA, hB) + 0.55)
      : Math.max(2.4, Math.max(hA, hB) * 0.86 + (isAtlantic ? 1.85 : 1.05));
    var archLift = isRiver
      ? Math.min(1.65, Math.max(0.75, len * 0.06))
      : (isAtlantic ? Math.min(4.8, Math.max(2.1, len * 0.018)) : Math.min(2.8, Math.max(0.95, len * 0.024)));
    var deckTopOffset = isRiver ? 0.34 : 0.46;
    return baseY + Math.sin(tt * Math.PI) * archLift + deckTopOffset;
  }

  /* ---- Strict Water/River-Blocking, Bridge-Centerline Pathfinder ---- */
  function buildPathfinder(continent) {
    var NAV_COLS = 240;
    var NAV_ROWS = 144;
    var CW = WORLD_W / NAV_COLS;
    var CH = WORLD_D / NAV_ROWS;
    var TOTAL_CELLS = NAV_COLS * NAV_ROWS;
    var blocked = new Uint8Array(TOTAL_CELLS);
    var isWater = new Uint8Array(TOTAL_CELLS);
    var cellCost = new Float32Array(TOTAL_CELLS);
    var navBridges = continent.bridges || [];

    function toCol(wx) { return Math.max(0, Math.min(NAV_COLS - 1, Math.floor((wx + HALF_W) / CW))); }
    function toRow(wz) { return Math.max(0, Math.min(NAV_ROWS - 1, Math.floor((wz + HALF_D) / CH))); }
    function colX(c) { return (c + 0.5) * CW - HALF_W; }
    function rowZ(r) { return (r + 0.5) * CH - HALF_D; }

    function isStepRiverBlocked(ax, az, bx, bz) {
      var len = Math.hypot(bx - ax, bz - az);
      var steps = Math.max(2, Math.ceil(len / 3.0));
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        if (queryRiverDistance(ax + (bx - ax) * t, az + (bz - az) * t).margin < -0.15) return true;
      }
      return false;
    }

    for (var r = 0; r < NAV_ROWS; r++) {
      var wz = (r + 0.5) * CH - HALF_D;
      for (var c = 0; c < NAV_COLS; c++) {
        var wx = (c + 0.5) * CW - HALF_W;
        var idx = r * NAV_COLS + c;
        var mq = queryMountainDistance(wx, wz);
        var sd = sampleLandSignedDist(wx, wz);
        if (mq.margin < 5.0) {
          blocked[idx] = 1;
          cellCost[idx] = 9999;
        } else if (sd < -0.5) {
          isWater[idx] = 1;
          blocked[idx] = 1;
          cellCost[idx] = 9999;
        } else {
          cellCost[idx] = 1.0;
        }
      }
    }

    // Find nearest dry walkable cell for a world point (used for bridge landings & coastal castles)
    function nearestWalkableCell(wx, wz, maxRad) {
      var bc = toCol(wx), br = toRow(wz);
      var baseIdx = br * NAV_COLS + bc;
      if (!blocked[baseIdx]) return baseIdx;
      var rad = maxRad || 3;
      var best = -1, bestD2 = 1e12;
      for (var dr = -rad; dr <= rad; dr++) {
        var nr = br + dr; if (nr < 0 || nr >= NAV_ROWS) continue;
        for (var dc = -rad; dc <= rad; dc++) {
          var nc = bc + dc; if (nc < 0 || nc >= NAV_COLS) continue;
          var idx = nr * NAV_COLS + nc;
          if (blocked[idx]) continue;
          var dx = colX(nc) - wx, dz = rowZ(nr) - wz;
          var d2 = dx * dx + dz * dz;
          if (d2 < bestD2) { bestD2 = d2; best = idx; }
        }
      }
      return best !== -1 ? best : baseIdx;
    }

    // Register directed bridge jump edges connecting exact landing cells across water/rivers
    var bridgeAdj = new Array(TOTAL_CELLS);
    var bridgeLandingCells = [];
    for (var bi = 0; bi < navBridges.length; bi++) {
      var br = navBridges[bi];
      var len = Math.max(1, br.len || Math.hypot(br.x2 - br.x1, br.z2 - br.z1));
      var cA = nearestWalkableCell(br.x1, br.z1, 4);
      var cB = nearestWalkableCell(br.x2, br.z2, 4);
      // Make sure landing cells are explicitly walkable even on narrow peninsulas
      blocked[cA] = 0; isWater[cA] = 0; cellCost[cA] = 1.0;
      blocked[cB] = 0; isWater[cB] = 0; cellCost[cB] = 1.0;
      bridgeLandingCells.push({ a: cA, b: cB });
      if (!bridgeAdj[cA]) bridgeAdj[cA] = [];
      if (!bridgeAdj[cB]) bridgeAdj[cB] = [];
      var gridCost = (len / ((CW + CH) * 0.5)) * 0.90;
      bridgeAdj[cA].push({ to: cB, bridgeIdx: bi, forward: true, cost: gridCost });
      bridgeAdj[cB].push({ to: cA, bridgeIdx: bi, forward: false, cost: gridCost });
    }

    function isSegClearMountains(ax, az, bx, bz, minMargin) {
      var len = Math.hypot(bx - ax, bz - az);
      var steps = Math.max(2, Math.ceil(len / 5.0));
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        if (queryMountainDistance(ax + (bx - ax) * t, az + (bz - az) * t).margin < minMargin) return false;
      }
      return true;
    }

    function isSegClearDirect(ax, az, bx, bz, minMargin) {
      var len = Math.hypot(bx - ax, bz - az);
      var steps = Math.max(2, Math.ceil(len / 3.5));
      for (var s = 0; s <= steps; s++) {
        var t = s / steps;
        var px = ax + (bx - ax) * t;
        var pz = az + (bz - az) * t;
        if (queryMountainDistance(px, pz).margin < minMargin) return false;
        if (sampleLandSignedDist(px, pz) < -0.5) return false;
        if (queryRiverDistance(px, pz).margin < -0.15) return false;
      }
      return true;
    }

    function runAStar(startIdx, goalIdx, allowWaterFallback) {
      if (startIdx === goalIdx) return { segments: [] };
      var ec = goalIdx % NAV_COLS;
      var er = (goalIdx / NAV_COLS) | 0;
      var gScore = new Float32Array(TOTAL_CELLS);
      var cameFrom = new Int32Array(TOTAL_CELLS);
      var cameBridge = new Int32Array(TOTAL_CELLS); // -1 = land step, >=0 = bridgeIdx
      var cameDir = new Int8Array(TOTAL_CELLS);      // 1 = a->b, 0 = b->a
      var closed = new Uint8Array(TOTAL_CELLS);
      gScore.fill(1e9);
      cameFrom.fill(-1);
      cameBridge.fill(-1);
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

      var sc0 = startIdx % NAV_COLS, sr0 = (startIdx / NAV_COLS) | 0;
      hPush(startIdx, Math.hypot(ec - sc0, er - sr0) * 0.90);
      var dirs = [
        [1, 0, 1.0], [-1, 0, 1.0], [0, 1, 1.0], [0, -1, 1.0],
        [1, 1, 1.4142], [-1, 1, 1.4142], [1, -1, 1.4142], [-1, -1, 1.4142],
      ];
      var guard = 0;
      var maxIter = allowWaterFallback ? 42000 : 52000;
      while (heapIdx.length && guard++ < maxIter) {
        var cur = hPop();
        if (closed[cur]) continue;
        if (cur === goalIdx) {
          // Reconstruct sequence of alternating land cells and explicit bridge crossings
          var rev = [];
          var k = cur;
          while (k !== -1 && k !== startIdx) {
            rev.push({
              cell: k,
              x: colX(k % NAV_COLS),
              z: rowZ((k / NAV_COLS) | 0),
              bridgeIdx: cameBridge[k],
              forward: cameDir[k] === 1,
            });
            k = cameFrom[k];
          }
          rev.reverse();
          return { steps: rev };
        }
        closed[cur] = 1;
        var cr = (cur / NAV_COLS) | 0;
        var cc = cur - cr * NAV_COLS;
        var curX = colX(cc), curZ = rowZ(cr);

        // 1) Explicit directed bridge crossings from this landing cell (straight deck traversal!)
        var bEdges = bridgeAdj[cur];
        if (bEdges) {
          for (var ei = 0; ei < bEdges.length; ei++) {
            var be = bEdges[ei];
            if (closed[be.to]) continue;
            var bg = gScore[cur] + be.cost;
            if (bg < gScore[be.to]) {
              cameFrom[be.to] = cur;
              cameBridge[be.to] = be.bridgeIdx;
              cameDir[be.to] = be.forward ? 1 : 0;
              gScore[be.to] = bg;
              var bc2 = be.to % NAV_COLS, br2 = (be.to / NAV_COLS) | 0;
              hPush(be.to, bg + Math.hypot(ec - bc2, er - br2) * 0.90);
            }
          }
        }

        // 2) Normal neighbor land steps (STRICTLY blocking mountains, water, and river crossings!)
        for (var d = 0; d < 8; d++) {
          var nc = cc + dirs[d][0];
          var nr = cr + dirs[d][1];
          if (nc < 0 || nc >= NAV_COLS || nr < 0 || nr >= NAV_ROWS) continue;
          var nIdx = nr * NAV_COLS + nc;
          if (closed[nIdx]) continue;
          var stepCost = cellCost[nIdx];
          if (nIdx !== goalIdx) {
            if (blocked[nIdx]) {
              if (allowWaterFallback && isWater[nIdx]) stepCost = 42.0;
              else continue;
            }
            var nx = colX(nc), nz = rowZ(nr);
            if (!allowWaterFallback && isStepRiverBlocked(curX, curZ, nx, nz)) continue;
            if (allowWaterFallback && isStepRiverBlocked(curX, curZ, nx, nz)) stepCost += 18.0;
          }
          if (!allowWaterFallback && dirs[d][0] !== 0 && dirs[d][1] !== 0) {
            if (blocked[cr * NAV_COLS + nc] || blocked[nr * NAV_COLS + cc]) continue;
          }
          var tentG = gScore[cur] + dirs[d][2] * stepCost;
          if (tentG < gScore[nIdx]) {
            cameFrom[nIdx] = cur;
            cameBridge[nIdx] = -1;
            cameDir[nIdx] = 0;
            gScore[nIdx] = tentG;
            hPush(nIdx, tentG + Math.hypot(ec - nc, er - nr) * 0.90);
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

    function pullLandSegment(full, fromId, toId) {
      if (full.length <= 2) return avoidCastlesOnPolyline(full, fromId, toId);
      var pulled = [full[0]];
      var anchor = 0;
      while (anchor < full.length - 1) {
        var farthest = anchor + 1;
        for (var j = full.length - 1; j > anchor + 1; j--) {
          if (isSegClearDirect(full[anchor][0], full[anchor][1], full[j][0], full[j][1], 3.8)) {
            farthest = j;
            break;
          }
        }
        pulled.push(full[farthest]);
        anchor = farthest;
      }
      return avoidCastlesOnPolyline(pulled, fromId, toId);
    }

    function groundHeightAt(px, pz) {
      return Math.max(1.2, sampleContinentHeight(px, pz)) + 1.05;
    }

    var cache = new Map();

    function findPath(fromId, toId) {
      var key = fromId + '_' + toId;
      if (cache.has(key)) return cache.get(key);

      var sx = continent.x[fromId], sz = continent.z[fromId];
      var ex = continent.x[toId], ez = continent.z[toId];
      var finalPts = [];
      var finalYs = [];
      var finalOnBridge = [];
      var bridgesUsed = [];

      function pushNode(x, z, y, onBr) {
        if (finalPts.length) {
          var last = finalPts[finalPts.length - 1];
          if (Math.hypot(x - last[0], z - last[1]) < 0.08 && !!finalOnBridge[finalOnBridge.length - 1] === !!onBr) return;
        }
        finalPts.push([x, z]);
        finalYs.push(y);
        finalOnBridge.push(onBr ? 1 : 0);
      }

      if (isSegClearDirect(sx, sz, ex, ez, 3.8)) {
        var directDodged = avoidCastlesOnPolyline([[sx, sz], [ex, ez]], fromId, toId);
        for (var di = 0; di < directDodged.length; di++) {
          pushNode(directDodged[di][0], directDodged[di][1], groundHeightAt(directDodged[di][0], directDodged[di][1]), 0);
        }
      } else {
        var startCell = nearestWalkableCell(sx, sz, 3);
        var goalCell = nearestWalkableCell(ex, ez, 3);
        var resA = runAStar(startCell, goalCell, false);
        if (!resA) resA = runAStar(startCell, goalCell, true);

        if (!resA || !resA.steps || !resA.steps.length) {
          var fb = avoidCastlesOnPolyline([[sx, sz], [ex, ez]], fromId, toId);
          for (var fi = 0; fi < fb.length; fi++) {
            pushNode(fb[fi][0], fb[fi][1], groundHeightAt(fb[fi][0], fb[fi][1]), 0);
          }
        } else {
          // Walk reconstructed steps: smooth land stretches independently, LOCK bridge centerlines verbatim!
          var landBuf = [[sx, sz]];
          var flushLand = function (endPt) {
            if (endPt) landBuf.push(endPt);
            if (landBuf.length >= 2) {
              var sm = pullLandSegment(landBuf, fromId, toId);
              for (var li = 0; li < sm.length; li++) {
                pushNode(sm[li][0], sm[li][1], groundHeightAt(sm[li][0], sm[li][1]), 0);
              }
            } else if (landBuf.length === 1) {
              pushNode(landBuf[0][0], landBuf[0][1], groundHeightAt(landBuf[0][0], landBuf[0][1]), 0);
            }
            landBuf = [];
          };

          for (var si = 0; si < resA.steps.length; si++) {
            var st = resA.steps[si];
            if (st.bridgeIdx >= 0) {
              var b = navBridges[st.bridgeIdx];
              bridgesUsed.push(st.bridgeIdx);
              var ax = st.forward ? b.x1 : b.x2;
              var az = st.forward ? b.z1 : b.z2;
              var bx = st.forward ? b.x2 : b.x1;
              var bz = st.forward ? b.z2 : b.z1;
              // Flush land segment cleanly right up to exact bridge entry abutment
              flushLand([ax, az]);
              // Inject LOCKED centerline bridge deck waypoints (zero smoothing, exact arched deck height!)
              var brSteps = Math.max(8, Math.min(20, Math.round((b.len || 40) / 10)));
              for (var bi2 = 0; bi2 <= brSteps; bi2++) {
                var u = bi2 / brSteps;
                var tBridge = st.forward ? u : (1 - u);
                var px = ax + (bx - ax) * u;
                var pz = az + (bz - az) * u;
                var py = getBridgeDeckY(b, tBridge, continent.getHeight);
                pushNode(px, pz, py, 1);
              }
              // Next land stretch starts precisely from the opposite bridge abutment
              landBuf = [[bx, bz]];
            } else {
              landBuf.push([st.x, st.z]);
            }
          }
          flushLand([ex, ez]);
        }
      }

      if (finalPts.length < 2) {
        pushNode(sx, sz, groundHeightAt(sx, sz), 0);
        pushNode(ex, ez, groundHeightAt(ex, ez), 0);
      }
      var lenInfo = buildLengthTable(finalPts);
      var res = {
        pts: finalPts,
        ys: new Float32Array(finalYs),
        onBridge: new Uint8Array(finalOnBridge),
        bridgesUsed: bridgesUsed,
        cumLen: lenInfo.cum,
        totalLen: Math.max(1, lenInfo.total),
      };
      if (cache.size >= 250) {
        var firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }
      cache.set(key, res);
      return res;
    }

    function samplePath(pathObj, progress) {
      var pts = pathObj.pts, ys = pathObj.ys, ob = pathObj.onBridge, cum = pathObj.cumLen, total = pathObj.totalLen;
      var target = Math.max(0, Math.min(1, progress)) * total;
      if (pts.length < 2) {
        return {
          x: pts[0][0],
          z: pts[0][1],
          y: ys ? ys[0] : groundHeightAt(pts[0][0], pts[0][1]),
          dx: 0,
          dz: 1,
          onBridge: ob ? ob[0] : 0,
        };
      }
      var lo = 0, hi = pts.length - 1;
      while (lo + 1 < hi) {
        var mid = (lo + hi) >> 1;
        if (cum[mid] <= target) lo = mid; else hi = mid;
      }
      var segLen = Math.max(1e-5, cum[hi] - cum[lo]);
      var u = (target - cum[lo]) / segLen;
      var sx = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * u;
      var sz = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * u;
      var sy = ys ? (ys[lo] + (ys[hi] - ys[lo]) * u) : groundHeightAt(sx, sz);
      var onB = ob ? ((ob[lo] && ob[hi]) ? 1 : 0) : 0;
      return {
        x: sx,
        z: sz,
        y: sy,
        dx: pts[hi][0] - pts[lo][0],
        dz: pts[hi][1] - pts[lo][1],
        onBridge: onB,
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
    // v4.1.0: crisper 3072px baked terrain (was 2048) so close-ups stay rich!
    var resW = 3072;
    var resH = 1843;
    var canvas = document.createElement('canvas');
    canvas.width = resW;
    canvas.height = resH;
    var ctx = canvas.getContext('2d');
    var img = ctx.createImageData(resW, resH);
    var data = img.data;

    var hW = 1536;
    var hH = 922;
    var hLo = new Float32Array(hW * hH);
    for (var hy = 0; hy < hH; hy++) {
      var wzL = ((hy / (hH - 1)) - 0.5) * WORLD_D;
      for (var hx = 0; hx < hW; hx++) {
        var wxL = ((hx / (hW - 1)) - 0.5) * WORLD_W;
        hLo[hy * hW + hx] = sampleContinentHeight(wxL, wzL);
      }
    }
    function sampleHGrid(u, v) {
      var fx = Math.max(0, Math.min(hW - 1.001, u * (hW - 1)));
      var fy = Math.max(0, Math.min(hH - 1.001, v * (hH - 1)));
      var ix = fx | 0;
      var iy = fy | 0;
      var tx = fx - ix;
      var ty = fy - iy;
      var row0 = iy * hW + ix;
      var row1 = row0 + hW;
      var a = hLo[row0] + (hLo[row0 + 1] - hLo[row0]) * tx;
      var b = hLo[row1] + (hLo[row1 + 1] - hLo[row1]) * tx;
      return a + (b - a) * ty;
    }

    var lx = 0.62, ly = 0.66, lz = 0.42;

    for (var y = 0; y < resH; y++) {
      var wz = ((y / (resH - 1)) - 0.5) * WORLD_D;
      var vy = y / (resH - 1);
      for (var x = 0; x < resW; x++) {
        var wx = ((x / (resW - 1)) - 0.5) * WORLD_W;
        var ux = x / (resW - 1);
        var idx = y * resW + x;
        var h = sampleHGrid(ux, vy);

        var du = 1.0 / (resW - 1);
        var dv = 1.0 / (resH - 1);
        var hl = sampleHGrid(ux - du * 1.6, vy);
        var hr = sampleHGrid(ux + du * 1.6, vy);
        var hd = sampleHGrid(ux, vy - dv * 1.6);
        var hu = sampleHGrid(ux, vy + dv * 1.6);

        var dx = (hl - hr) * 0.72;
        var dz = (hd - hu) * 0.72;
        var invLen = 1.0 / Math.sqrt(dx * dx + 1.0 + dz * dz);
        var nx = dx * invLen, ny = invLen, nz = dz * invLen;
        var shade = Math.max(0.44, Math.min(1.34, nx * lx + ny * ly + nz * lz));
        var grain = (noise2(wx * 0.082, wz * 0.082) - 0.5) * 26 + (noise2(wx * 0.26, wz * 0.26) - 0.5) * 16;
        var micro = (noise2(wx * 0.52 + 1.7, wz * 0.52 - 2.3) - 0.5) * 10;

        var r = 5, g = 34, b = 66;
        if (h < -0.5) {
          var midShelf = smoothstep(-8.2, -3.8, h);
          var shallow = smoothstep(-4.4, -0.5, h);
          var foamBand = smoothstep(-1.35, -0.5, h);
          var bathy = 0.5 + 0.5 * Math.sin(h * 1.8 + noise2(wx * 0.009, wz * 0.009) * 2.8);
          // Crisp vibrant cartoon stepped cobalt -> azure -> turquoise -> white foam!
          var foamStep = foamBand > 0.48 ? 1.0 : (foamBand > 0.22 ? 0.5 : 0.0);
          r = 12 + midShelf * 16 + shallow * 34 + foamStep * 176 + bathy * 4;
          g = 86 + midShelf * 76 + shallow * 78 + foamStep * 112 + bathy * 8;
          b = 188 + midShelf * 54 + shallow * 28 + foamStep * 36 + bathy * 6;
        } else if (h < 1.05) {
          var sd = smoothstep(-0.5, 1.05, h);
          // Sunny warm cream-gold cartoon beach!
          r = 236 + sd * 18 + grain * 0.14;
          g = 210 + sd * 24 + grain * 0.12;
          b = 126 + sd * 18 + grain * 0.08;
        } else {
          var lonP = (wx / (HALF_W * 0.96)) * 180.0;
          var latP = 16.0 - (wz / (HALF_D * 0.94)) * 70.0;
          var nW = (fbm(wx * 0.0034 + 7.2, wz * 0.0034 - 3.9, 3) - 0.5) * 15.0;
          var nS = (fbm(wx * 0.0048 - 2.1, wz * 0.0048 + 4.4, 2) - 0.5) * 9.5;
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
            rMask(lonP + nW * 0.4, latP + nS * 0.5, -118 + AMERICAS_LON_SHIFT, -102 + AMERICAS_LON_SHIFT, 26, 36, 5.0)
          );
          var snowW = Math.max(
            smoothstep(57.0, 66.5, latP + nW * 0.7),
            rMask(lonP, latP, -66 + GREENLAND_LON_SHIFT, -18 + GREENLAND_LON_SHIFT, 58 + GREENLAND_LAT_SHIFT, 89, 5.5),
            smoothstep(15.5, 21.0, h),
            rMask(lonP, latP, 75, 102, 28, 38, 4.5) * smoothstep(7.8, 12.0, h)
          );
          var forestW = Math.max(
            rMask(lonP + nW * 0.4, latP + nS * 0.4, -76 + AMERICAS_LON_SHIFT, -46 + AMERICAS_LON_SHIFT, -14, 7, 8.0),
            rMask(lonP + nW * 0.4, latP + nS * 0.4, 10, 32, -8, 8, 6.5),
            rMask(lonP + nW * 0.35, latP + nS * 0.35, 92, 122, -4, 24, 6.5),
            rMask(lonP + nW * 0.35, latP + nS * 0.35, -102 + AMERICAS_LON_SHIFT, -70 + AMERICAS_LON_SHIFT, 38, 56, 7.0),
            rMask(lonP + nW * 0.35, latP + nS * 0.35, 2, 42, 44, 60, 6.0)
          ) * (1 - desertW) * (1 - snowW);
          var highW = smoothstep(8.8, 13.0, h) * (1 - desertW * 0.55) * (1 - snowW);
          var slope = 1.0 - ny;
          var meadow = noise2(wx * 0.015 + 4.1, wz * 0.015 - 1.9);
          var limePatch = smoothstep(0.46, 0.82, fbm(wx * 0.019 + 3.4, wz * 0.019 - 2.7, 2));
          var soil = smoothstep(0.56, 0.85, noise2(wx * 0.028 - 2.3, wz * 0.028 + 6.1));
          var lushPatch = smoothstep(0.30, 0.76, fbm(wx * 0.011 + 1.2, wz * 0.011 - 0.8, 2));
          // Warm painterly olive-green base + sunlit lime-yellow meadows + sandy-tan earth patches
          // Vivid joyful cartoon emerald & sunny spring-lime meadow bands!
          var grassBand = Math.round((meadow * 0.6 + limePatch * 0.4) * 3) / 3;
          r = 92 + grassBand * 48 + soil * 22 + grain * 0.16;
          g = 188 + grassBand * 38 - soil * 6 + lushPatch * 14 + grain * 0.18;
          b = 62 + grassBand * 14 + soil * 6 + grain * 0.1;
          if (forestW > 0.01) {
            var canopy = noise2(wx * 0.042, wz * 0.042);
            r = r * (1 - forestW * 0.65) + (44 + canopy * 22) * (forestW * 0.65);
            g = g * (1 - forestW * 0.65) + (152 + canopy * 34) * (forestW * 0.65);
            b = b * (1 - forestW * 0.65) + (68 + canopy * 16) * (forestW * 0.65);
          }
          if (highW > 0.01) {
            var moss = noise2(wx * 0.025, wz * 0.025);
            r = r * (1 - highW) + (122 + moss * 22) * highW;
            g = g * (1 - highW) + (174 + moss * 24) * highW;
            b = b * (1 - highW) + (126 + moss * 18) * highW;
          }
          if (desertW > 0.01) {
            var dunePhase = wx * 0.044 + wz * 0.024 + fbm(wx * 0.011, wz * 0.011, 2) * 7.0;
            var dune = Math.pow(0.5 + 0.5 * Math.sin(dunePhase), 1.35);
            var ripple = 0.5 + 0.5 * Math.sin(dunePhase * 3.8 + noise2(wx * 0.06, wz * 0.06) * 2.2);
            var ridge = noise2(wx * 0.022 + 3.0, wz * 0.028);
            // Rich golden-sand cartoon dunes: warm shadow troughs -> bright sunlit crests!
            var duneBand = Math.round(dune * 3) / 3;
            r = r * (1 - desertW) + (216 + duneBand * 34 + ripple * 6) * desertW;
            g = g * (1 - desertW) + (164 + duneBand * 38 + ripple * 6) * desertW;
            b = b * (1 - desertW) + (84 + duneBand * 24 + ridge * 10) * desertW;
          }
          // Clean scattered white-blue snow patches around foothills & cooler latitudes
          var snowPatch = (1 - desertW) * smoothstep(0.62, 0.80, fbm(wx * 0.022 - 4.1, wz * 0.022 + 2.8, 2))
            * Math.max(smoothstep(42.0, 56.0, latP), smoothstep(6.2, 10.5, h));
          if (snowPatch > 0.01) {
            r = r * (1 - snowPatch * 0.88) + 246 * (snowPatch * 0.88);
            g = g * (1 - snowPatch * 0.88) + 250 * (snowPatch * 0.88);
            b = b * (1 - snowPatch * 0.88) + 255 * (snowPatch * 0.88);
          }
          if (snowW > 0.01) {
            var sn = smoothstep(0.08, 0.28, slope);
            r = r * (1 - snowW) + (248 * (1 - sn) + 166 * sn) * snowW;
            g = g * (1 - snowW) + (252 * (1 - sn) + 196 * sn) * snowW;
            b = b * (1 - snowW) + (255 * (1 - sn) + 238 * sn) * snowW;
          }
          if (slope > 0.13 && snowW < 0.5) {
            var rk = smoothstep(0.13, 0.32, slope);
            r = r * (1 - rk) + 150 * rk;
            g = g * (1 - rk) + 132 * rk;
            b = b * (1 - rk) + 104 * rk;
          }
          if (h < 2.0) {
            var cMix = 1.0 - smoothstep(1.05, 2.0, h);
            r = r * (1 - cMix * 0.48) + 240 * (cMix * 0.48);
            g = g * (1 - cMix * 0.48) + 216 * (cMix * 0.48);
            b = b * (1 - cMix * 0.48) + 132 * (cMix * 0.48);
          }
        }

        var pi = idx * 4;
        // Crisp 5-band cartoon cel shade steps for richer baked relief!
        var celShade = shade > 1.16 ? 1.12 : (shade > 1.02 ? 1.04 : (shade > 0.9 ? 1.0 : (shade > 0.74 ? 0.9 : 0.8)));
        data[pi] = Math.max(0, Math.min(255, Math.round(r * celShade)));
        data[pi + 1] = Math.max(0, Math.min(255, Math.round(g * celShade)));
        data[pi + 2] = Math.max(0, Math.min(255, Math.round(b * celShade)));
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
      ctx.strokeStyle = 'rgba(34, 168, 96, 0.55)';
      ctx.lineWidth = pxW * 2.05;
      ctx.stroke();

      // Crisp white cartoon foam edge
      ctx.strokeStyle = 'rgba(218, 250, 255, 0.92)';
      ctx.lineWidth = pxW * 1.38;
      ctx.stroke();

      // Bright cartoon turquoise channel core
      ctx.strokeStyle = 'rgba(26, 186, 255, 0.98)';
      ctx.lineWidth = Math.max(1.4, pxW * 0.92);
      ctx.stroke();

      // Bold joyful sky-white cartoon shine line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = Math.max(0.8, pxW * 0.28);
      ctx.stroke();
    });

    // Subtle shaded circular massif footprints for the 20 natural mountain clusters on map & minimap!
    MOUNTAIN_RANGES.forEach(function (rg) {
      rg.lobes.forEach(function (lb) {
        var cx = mpx(lb.x), cy = mpy(lb.z);
        var rad = Math.max(2.6, (lb.r / WORLD_W) * resW * 1.15);
        var g = ctx.createRadialGradient(cx - rad * 0.22, cy - rad * 0.22, rad * 0.08, cx, cy, rad);
        if (rg.biome === 'snow') {
          g.addColorStop(0, 'rgba(250, 254, 255, 0.98)');
          g.addColorStop(0.5, 'rgba(148, 188, 232, 0.84)');
          g.addColorStop(1, 'rgba(104, 146, 198, 0)');
        } else if (rg.biome === 'desert') {
          g.addColorStop(0, 'rgba(252, 198, 122, 0.95)');
          g.addColorStop(0.55, 'rgba(218, 126, 56, 0.86)');
          g.addColorStop(1, 'rgba(164, 82, 34, 0)');
        } else {
          g.addColorStop(0, 'rgba(226, 234, 248, 0.94)');
          g.addColorStop(0.55, 'rgba(128, 156, 196, 0.82)');
          g.addColorStop(1, 'rgba(92, 118, 156, 0)');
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
        var col = factionColors[o];
        var rad = continent.type[i] === 3 ? 9.5 : 5.4;
        octx.save();
        var rg = octx.createRadialGradient(px, py, rad * 0.15, px, py, rad);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        octx.globalAlpha = o === OWNER_PLAYER ? 0.22 : 0.24;
        octx.fillStyle = rg;
        octx.beginPath();
        octx.arc(px, py, rad, 0, Math.PI * 2);
        octx.fill();
        octx.restore();
      }
      ctx.globalAlpha = 1.0;
      ctx.drawImage(baseCopy, 0, 0);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(overlay, 0, 0);
      ctx.globalAlpha = 1.0;
      tex.needsUpdate = true;
    }

    function paintCastleChange(id) {
      var o = continent.owner[id];
      var px = mpx(continent.x[id]);
      var py = mpy(continent.z[id]);
      if (o === OWNER_NEUTRAL) octx.clearRect(px - 8, py - 8, 16, 16);
      else {
        var col = factionColors[o];
        var rad = continent.type[id] === 3 ? 9.5 : 5.4;
        octx.save();
        octx.clearRect(px - rad - 3, py - rad - 3, (rad + 3) * 2, (rad + 3) * 2);
        var rg = octx.createRadialGradient(px, py, rad * 0.15, px, py, rad);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        octx.globalAlpha = o === OWNER_PLAYER ? 0.22 : 0.24;
        octx.fillStyle = rg;
        octx.beginPath();
        octx.arc(px, py, rad, 0, Math.PI * 2);
        octx.fill();
        octx.restore();
      }
    }

    function flushOverlay() {
      ctx.globalAlpha = 1.0;
      ctx.drawImage(baseCopy, 0, 0);
      ctx.globalAlpha = 0.72;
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
    getBridgeDeckY: getBridgeDeckY,
  };
})(window);
