/* =====================================================================
   عرش الحصون v3.2 — 10,000-Castle Real-Time 3D Continent Strategy Engine
   100% Original Code, Visuals, Audio & Arabic RTL Gameplay Systems
   ===================================================================== */
(function () {
  'use strict';

  var CG = window.ContinentGen;
  var KS = window.KingdomSystems;
  var TOTAL = CG.TOTAL_CASTLES;

  /* ---- 6 Distinct Royal Kingdoms + Neutral ---- */
  var FACTIONS = {
    0: { key: 0, name: 'محايدة', color: '#8f99a6', roofColor: '#5a636e', darkColor: '#2c333c', accent: '#d8e0e8', symbol: 'shield' },
    1: { key: 1, name: 'مملكة العز', color: '#2570e8', roofColor: '#124296', darkColor: '#09204d', accent: '#ffe07a', symbol: 'crown' },
    2: { key: 2, name: 'إمبراطورية اللهب', color: '#e53935', roofColor: '#9e1c1c', darkColor: '#4f0c0c', accent: '#ffc247', symbol: 'flame' },
    3: { key: 3, name: 'سلطنة الزمرد', color: '#18a86b', roofColor: '#0f6e45', darkColor: '#073b24', accent: '#d4ffd9', symbol: 'crescent' },
    4: { key: 4, name: 'دولة الشمس', color: '#eb9c17', roofColor: '#b06f0b', darkColor: '#5e3903', accent: '#fff4ba', symbol: 'sun' },
    5: { key: 5, name: 'عرش الأرجوان', color: '#9b51e0', roofColor: '#62279e', darkColor: '#311152', accent: '#f3d4ff', symbol: 'diamond' },
    6: { key: 6, name: 'حراس الحديد', color: '#5c7a8c', roofColor: '#374c59', darkColor: '#1b262e', accent: '#cde5f2', symbol: 'shield' },
  };
  var FACTION_HEX = [
    FACTIONS[0].color, FACTIONS[1].color, FACTIONS[2].color,
    FACTIONS[3].color, FACTIONS[4].color, FACTIONS[5].color, FACTIONS[6].color,
  ];

  var DIFF_CONFIG = {
    easy:   { aiInterval: 1.55, aiGrow: 0.85, playerGrow: 1.25 },
    normal: { aiInterval: 1.15, aiGrow: 1.0,  playerGrow: 1.05 },
    hard:   { aiInterval: 0.8,  aiGrow: 1.18, playerGrow: 0.95 },
  };

  /* ---- DOM References ---- */
  var canvas = document.getElementById('game-canvas');
  var coinLayer = document.getElementById('coin-layer');
  var titleScreen = document.getElementById('title-screen');
  var hudTop = document.getElementById('hud-top');
  var hudBottom = document.getElementById('hud-bottom');
  var minimapDrawer = document.getElementById('minimap-drawer');
  var minimapBackdrop = document.getElementById('minimap-backdrop');
  var btnToggleMinimap = document.getElementById('btn-toggle-minimap');
  var dangerVignette = document.getElementById('danger-vignette');
  var dangerAlert = document.getElementById('danger-alert');
  var worldHud = document.getElementById('world-hud');
  var worldCoordVal = document.getElementById('world-coord-val');
  var worldPinsLayer = document.getElementById('world-pins-layer');
  var minimapCanvas = document.getElementById('minimap-canvas');
  var minimapCtx = minimapCanvas.getContext('2d');
  var minimapZoomTag = document.getElementById('minimap-zoom-tag');
  var gestureHint = document.getElementById('gesture-hint');
  var toastEl = document.getElementById('toast');
  var radialMenu = document.getElementById('radial-menu');
  var cityCard = document.getElementById('city-card');
  var cityNameEl = document.getElementById('city-name');
  var cityTypeEl = document.getElementById('city-type');
  var btnCityUpgrade = document.getElementById('btn-city-upgrade');
  var btnCityInfo = document.getElementById('btn-city-info');
  var pauseOverlay = document.getElementById('pause-overlay');
  var endOverlay = document.getElementById('end-overlay');
  var goldEl = document.getElementById('gold-val');
  var gemsEl = document.getElementById('gems-val');
  var troopsEl = document.getElementById('troops-val');
  var castlesEl = document.getElementById('castles-val');
  var timerEl = document.getElementById('timer-val');
  var btnWarcry = document.getElementById('btn-warcry');
  var warcryLabel = document.getElementById('warcry-label');
  var btnSpeed = document.getElementById('btn-speed');
  var btnSound = document.getElementById('btn-sound');
  var hexLoadoutBtn = document.getElementById('hex-loadout-btn');
  var hexLoadoutIco = document.getElementById('hex-loadout-ico');
  var hexLoadoutLbl = document.getElementById('hex-loadout-lbl');

  // Modals
  var preattackOverlay = document.getElementById('preattack-overlay');
  var equipmentOverlay = document.getElementById('equipment-overlay');
  var kingdomOverlay = document.getElementById('kingdom-overlay');
  var castleInfoOverlay = document.getElementById('castle-info-overlay');
  var citiesOverlay = document.getElementById('cities-overlay');

  var audio = new window.SoundEngine();

  /* ---- Three.js Renderer & Balanced Golden-Hour Lighting ---- */
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    document.body.innerHTML = '<div style="color:#fff;padding:24px;text-align:center;font-family:sans-serif;direction:rtl">يتعذر تشغيل WebGL على هذا الجهاز. يرجى تحديث Chrome أو WebView.</div>';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if ('ACESFilmicToneMapping' in THREE) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
  }
  if ('SRGBColorSpace' in THREE) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#4b7fa8', 0.00018);

  var camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 1.5, 9800);
  var sunDir = new THREE.Vector3(0.58, 0.56, 0.42).normalize();

  var hemiLight = new THREE.HemisphereLight('#9cd0f5', '#3d301d', 0.46);
  scene.add(hemiLight);

  var sunLight = new THREE.DirectionalLight('#ffebbd', 1.38);
  sunLight.position.set(160, 175, 130);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 620;
  sunLight.shadow.camera.left = -140;
  sunLight.shadow.camera.right = 140;
  sunLight.shadow.camera.top = 140;
  sunLight.shadow.camera.bottom = -140;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);
  scene.add(sunLight.target);

  var rimLight = new THREE.DirectionalLight('#4f9ce0', 0.3);
  rimLight.position.set(-140, 85, -160);
  scene.add(rimLight);

  /* ---- Build Textures, Continent & Bridges ---- */
  var texPack = {
    stone: window.TextureFactory.createStoneTextures([198, 186, 162], '#8d806c', 'rgba(34,54,26,0.35)', 101),
    sandstone: window.TextureFactory.createStoneTextures([212, 174, 118], '#9e7a48', 'rgba(112,74,24,0.32)', 202),
    slate: window.TextureFactory.createStoneTextures([128, 134, 142], '#4d545e', 'rgba(24,34,44,0.38)', 303),
    terrainDetail: window.TextureFactory.createTerrainDetailTexture(),
    cobble: window.TextureFactory.createCobbleTexture(),
    chevron: window.TextureFactory.createChevronTexture(),
    glow: window.TextureFactory.createGlowSprite('rgba(255,250,210,1)', 'rgba(255,175,45,0.68)', 'rgba(255,110,10,0)'),
    smoke: window.TextureFactory.createGlowSprite('rgba(215,210,200,0.68)', 'rgba(140,136,130,0.38)', 'rgba(80,76,72,0)'),
    spark: window.TextureFactory.createGlowSprite('rgba(255,255,220,1)', 'rgba(255,195,55,0.85)', 'rgba(255,90,0,0)'),
  };

  var skyDome = window.WorldBuilder.createSkyDome(sunDir);
  scene.add(skyDome);

  var continent = CG.generateContinent(20261229);
  var albedoPack = CG.createContinentAlbedoTexture(continent, FACTION_HEX);
  var terrainMesh = window.WorldBuilder.createContinentMesh(continent, albedoPack.texture, texPack.terrainDetail);
  scene.add(terrainMesh);

  var pathfinder = CG.buildPathfinder(continent);

  var oceanObj = window.WorldBuilder.createOcean(continent, sunDir);
  scene.add(oceanObj.mesh);

  var natureGroup = window.WorldBuilder.createContinentNature(continent);
  scene.add(natureGroup);

  var sharedMats = window.WorldBuilder.createSharedMaterials(texPack, FACTIONS);
  var bridgesGroup = window.WorldBuilder.createBridges(continent, sharedMats);
  scene.add(bridgesGroup);

  var farCastles = window.WorldBuilder.createFarCastleInstancedLayer(continent, FACTION_HEX);
  scene.add(farCastles.mesh);
  scene.add(farCastles.capBeams);

  /* ---- Pooled High-Detail 3D Castles (LOD Tier 1) ---- */
  var DETAIL_POOL_SIZE = 132;
  var detailPool = [];
  var detailGroup = new THREE.Group();
  for (var di = 0; di < DETAIL_POOL_SIZE; di++) {
    var slot = window.WorldBuilder.createDetailedCastleSlot(sharedMats, texPack.glow);
    detailPool.push(slot);
    detailGroup.add(slot.group);
  }
  scene.add(detailGroup);

  /* ---- Pooled High-DPI Castle Floating Badges (? until scouted!) ---- */
  var BADGE_POOL_SIZE = 28;
  var badgePool = [];
  var badgeGroup = new THREE.Group();
  for (var bi = 0; bi < BADGE_POOL_SIZE; bi++) {
    var br = window.TextureFactory.createBadgeRenderer();
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: br.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }));
    sp.visible = false;
    sp.scale.set(5.4, 2.3, 1);
    sp.renderOrder = 10;
    badgePool.push({ sprite: sp, renderer: br, castleId: -1, lastKey: '' });
    badgeGroup.add(sp);
  }
  scene.add(badgeGroup);

  /* ---- Selection Halo + Red Hex Target Outline (no static castle connector roads) ---- */
  var selectHaloGeo = new THREE.RingGeometry(3.4, 4.3, 6);
  selectHaloGeo.rotateX(-Math.PI / 2);
  var selectHaloMat = new THREE.MeshBasicMaterial({ color: '#7cc6ff', side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false });
  var selectHalo = new THREE.Mesh(selectHaloGeo, selectHaloMat);
  selectHalo.visible = false;
  scene.add(selectHalo);

  var targetHexOutline = window.WorldBuilder.createTargetHexOutline();
  scene.add(targetHexOutline);

  var armyGroup = new THREE.Group();
  scene.add(armyGroup);
  var ribbonGroup = new THREE.Group();
  scene.add(ribbonGroup);
  var fxGroup = new THREE.Group();
  scene.add(fxGroup);

  var arrowGeo = new THREE.BoxGeometry(0.12, 0.12, 1.35);
  var arrowMat = new THREE.MeshBasicMaterial({ color: '#ffd966' });

  /* ---- Game State & Meta Systems ---- */
  var freshInitialWorld = true;
  var state = {
    mode: 'title',
    diff: 'normal',
    speed: 1,
    elapsed: 0,
    gold: 200,
    totalGold: 200,
    gems: 0,
    capturedCount: 0,
    battlesWon: 0,
    sendPct: 0.5,
    selectedId: -1,
    radialId: -1,
    targetId: -1,
    upgrades: { def: 0, gen: 0, atk: 0 },
    meta: KS.createMetaState(),
    warcryTimer: 0,
    warcryCooldown: 0,
    autoRotate: false,
    countsByOwner: [0, 0, 0, 0, 0, 0, 0],
    troopsByOwner: [0, 0, 0, 0, 0, 0, 0],
    goldRateByOwner: [0, 0, 0, 0, 0, 0, 0],
    aiGold: [0, 0, 200, 200, 200, 200, 200],
    armies: [],
    particles: [],
    arrows: [],
    shockwaves: [],
    dirtyOverlay: false,
    overlayTimer: 0,
    simCursor: 0,
    aiTimer: 0,
    aiCooldowns: [0, 0, 1.8, 2.2, 2.6, 3.0, 3.4],
    aiUpgradeCooldowns: [0, 0, 12, 14, 16, 18, 20],
    goldTimer: 0,
    lodTimer: 0,
    minimapTimer: 0,
    hudTimer: 0,
    activeGearSlot: 'weapon',
    activeKingdomTab: 'skills',
    citiesSort: 'level',
    citiesQuery: '',
    preattackCtx: { srcId: -1, tgtId: -1 },
    infoCastleId: -1,
    minimapOpen: false,
    dangerTimer: 0,
    dangerIsScout: false,
    dangerTargetId: -1,
    dangerMsg: '',
  };
  var heroViewer = null;

  function getTotals() {
    return KS.computeBonuses(state.meta, state.upgrades);
  }

  /* ---- Smooth Orbit + Pan Camera Controller ---- */
  var cam = {
    tx: -20,
    tz: 10,
    goalTx: -20,
    goalTz: 10,
    dist: 480,
    goalDist: 480,
    yaw: 0.48,
    goalYaw: 0.48,
    pitch: 0.94,
    goalPitch: 0.94,
    minDist: 32,
    maxDist: 4800,
  };

  function getWorldOverviewDist() {
    var aspect = Math.max(0.42, window.innerWidth / Math.max(1, window.innerHeight));
    return aspect < 0.72 ? Math.round(2220 / (aspect * 1.15)) : 2350;
  }

  function clampCamTarget() {
    cam.goalTx = Math.max(-continent.halfW + 40, Math.min(continent.halfW - 40, cam.goalTx));
    cam.goalTz = Math.max(-continent.halfD + 40, Math.min(continent.halfD - 40, cam.goalTz));
    cam.goalDist = Math.max(cam.minDist, Math.min(cam.maxDist, cam.goalDist));
    var t = Math.max(0, Math.min(1, (cam.goalDist - 58) / 1900));
    cam.goalPitch = 0.68 + t * 0.46;
  }

  function projectToScreen(wx, wy, wz) {
    var v = new THREE.Vector3(wx, wy, wz).project(camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      visible: v.z < 1 && v.z > -1,
    };
  }

  var lastWorldPinsHtml = '';
  function updateWorldOverlay() {
    var isWorld = state.mode === 'playing' && cam.dist > 540;
    worldHud.classList.toggle('hidden', !isWorld);
    worldPinsLayer.classList.toggle('hidden', !isWorld);
    if (isWorld) {
      gestureHint.classList.add('hide');
      gestureHint.classList.add('hidden');
      cityCard.classList.add('hidden');
    } else if (state.mode === 'playing' && !gestureHint.classList.contains('hide')) {
      gestureHint.classList.remove('hidden');
    }
    if (!isWorld) return;
    worldCoordVal.textContent = Math.round(cam.tx + continent.halfW) + ' ; ' + Math.round(cam.tz + continent.halfD);

    var html = '';
    Object.keys(continent.capitalIndices).forEach(function (ok) {
      var cid = continent.capitalIndices[ok];
      var sc = projectToScreen(continent.x[cid], continent.y[cid] + 5, continent.z[cid]);
      if (!sc.visible) return;
      var px = Math.max(46, Math.min(window.innerWidth - 46, Math.round(sc.x)));
      var py = Math.max(196, Math.min(window.innerHeight - 230, Math.round(sc.y)));
      var cls = ok === '1' ? 'player' : 'enemy';
      var txt = ok === '1' ? '👑 عاصمتك' : '⚑ ' + FACTIONS[Number(ok)].name.split(' ')[1];
      html += '<button type="button" class="world-pin ' + cls + '" data-cap-id="' + cid + '" style="left:' + px + 'px;top:' + py + 'px">' + txt + '</button>';
    });
    if (continent.bridges) {
      continent.bridges.forEach(function (b, idx) {
        var mx = (b.x1 + b.x2) * 0.5;
        var mz = (b.z1 + b.z2) * 0.5;
        var sc = projectToScreen(mx, 3.5, mz);
        if (!sc.visible || sc.x < 40 || sc.x > window.innerWidth - 40 || sc.y < 192 || sc.y > window.innerHeight - 235) return;
        if (idx >= 3) return;
        html += '<div class="world-pin bridge" style="left:' + Math.round(sc.x) + 'px;top:' + Math.round(sc.y) + 'px">🌉 جسر</div>';
      });
    }
    if (html !== lastWorldPinsHtml) {
      lastWorldPinsHtml = html;
      worldPinsLayer.innerHTML = html;
    }
  }

  function updateRadialMenuPosition() {
    var show = state.mode === 'playing' && state.radialId >= 0 &&
      preattackOverlay.classList.contains('hidden') &&
      equipmentOverlay.classList.contains('hidden') &&
      kingdomOverlay.classList.contains('hidden') &&
      castleInfoOverlay.classList.contains('hidden') &&
      citiesOverlay.classList.contains('hidden');
    if (!show) {
      radialMenu.classList.add('hidden');
      return;
    }
    var id = state.radialId;
    var sc = projectToScreen(continent.x[id], continent.y[id] + 3.0, continent.z[id]);
    if (!sc.visible) {
      radialMenu.classList.add('hidden');
      return;
    }
    var clampedX = Math.max(86, Math.min(window.innerWidth - 86, sc.x));
    var clampedY = Math.max(166, Math.min(window.innerHeight - 220, sc.y));
    radialMenu.style.left = Math.round(clampedX) + 'px';
    radialMenu.style.top = Math.round(clampedY) + 'px';
    radialMenu.classList.remove('hidden');

    var isEnemy = continent.owner[id] !== CG.OWNER_PLAYER;
    document.getElementById('rad-scout').style.opacity = isEnemy ? '1' : '0.45';
    document.getElementById('rad-scout').disabled = !isEnemy;
    document.getElementById('rad-attack').querySelector('.hex-lbl').textContent = isEnemy ? 'هجوم' : 'تعزيز';
  }

  function updateCamera(dt) {
    if (state.mode === 'title') {
      cam.goalYaw += dt * 0.06;
      cam.goalTx = 0;
      cam.goalTz = 0;
      cam.goalDist = getWorldOverviewDist();
      cam.goalPitch = 1.04;
    } else if (state.autoRotate) {
      cam.goalYaw += dt * 0.25;
    }
    clampCamTarget();

    var k = Math.min(1, dt * 8.5);
    cam.tx += (cam.goalTx - cam.tx) * k;
    cam.tz += (cam.goalTz - cam.tz) * k;
    cam.dist += (cam.goalDist - cam.dist) * k;
    cam.yaw += (cam.goalYaw - cam.yaw) * k;
    cam.pitch += (cam.goalPitch - cam.pitch) * k;

    var ty = Math.max(2.0, continent.getHeight(cam.tx, cam.tz));
    var horiz = Math.cos(cam.pitch) * cam.dist;
    var vert = Math.sin(cam.pitch) * cam.dist;
    camera.position.set(
      cam.tx + Math.sin(cam.yaw) * horiz,
      ty + vert,
      cam.tz + Math.cos(cam.yaw) * horiz
    );
    camera.lookAt(cam.tx, ty + 1.5, cam.tz);

    sunLight.position.set(cam.tx + 95, ty + 110, cam.tz + 75);
    sunLight.target.position.set(cam.tx, ty, cam.tz);
    sunLight.target.updateMatrixWorld();

    farCastles.capBeams.visible = cam.dist > 195;
    scene.fog.density = cam.dist > 580 ? 0.00006 : 0.00028;
    if (minimapZoomTag) {
      minimapZoomTag.textContent = cam.dist > 540 ? 'عرض القارة' : '10,000 قلعة';
    }
  }

  /* ---- Floating Gold Coin Pickup Effect ---- */
  function spawnFloatingCoins(amount, wx, wy, wz) {
    var x, y;
    if (typeof wx === 'number') {
      var sc = projectToScreen(wx, wy, wz);
      x = Math.max(50, Math.min(window.innerWidth - 50, sc.x));
      y = Math.max(120, Math.min(window.innerHeight - 140, sc.y));
    } else {
      x = window.innerWidth * (0.42 + Math.random() * 0.16);
      y = window.innerHeight * 0.52;
    }
    var el = document.createElement('div');
    el.className = 'float-coin';
    el.textContent = '+' + KS.formatCompact(amount, true) + ' 🪙';
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    coinLayer.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1180);
  }

  function spawnFloatingGems(amount, wx, wy, wz) {
    if (!amount || amount <= 0) return;
    var x, y;
    if (typeof wx === 'number') {
      var sc = projectToScreen(wx, wy, wz);
      x = Math.max(55, Math.min(window.innerWidth - 55, sc.x));
      y = Math.max(125, Math.min(window.innerHeight - 165, sc.y - 26));
    } else {
      x = window.innerWidth * 0.5;
      y = window.innerHeight * 0.45;
    }
    var el = document.createElement('div');
    el.className = 'float-gem';
    el.textContent = '+' + amount + ' 💎';
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    coinLayer.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1320);
  }

  /* ---- Collapsible Top Minimap Drawer Helper ---- */
  function setMinimapOpen(open) {
    state.minimapOpen = !!open && state.mode === 'playing';
    minimapDrawer.classList.toggle('hidden', !state.minimapOpen);
    minimapBackdrop.classList.toggle('hidden', !state.minimapOpen);
    btnToggleMinimap.classList.toggle('active', state.minimapOpen);
    if (state.minimapOpen) {
      state.radialId = -1;
      updateRadialMenuPosition();
      renderMinimap();
    }
  }

  /* ---- Red Edge Danger Warning Helper (Enemy Attack / Scout) ---- */
  function triggerIncomingWarning(toId, fromOwner, count, isScout, durSec) {
    state.dangerTimer = Math.max(state.dangerTimer, Math.max(4.8, Math.min(18, durSec || 6)));
    state.dangerIsScout = isScout && !(!state.dangerIsScout && state.dangerTimer > 0.2);
    state.dangerTargetId = toId;
    var fName = FACTIONS[fromOwner] ? FACTIONS[fromOwner].name : 'عدو';
    var cName = continent.getName(toId);
    state.dangerMsg = isScout
      ? '⚠️ تحذير: ' + fName + ' يتجسس على ' + cName
      : '🚨 هجوم قادم من ' + fName + ' (' + KS.formatCompact(count, true) + ') على ' + cName;
    dangerAlert.textContent = state.dangerMsg;
    dangerVignette.classList.toggle('scout-warn', isScout);
    dangerVignette.classList.remove('hidden');
    dangerAlert.classList.remove('hidden');
    gestureHint.classList.add('hide');
    audio.alert(isScout);
  }

  function updateDangerOverlay(dt) {
    if (state.dangerTimer > 0 && state.mode === 'playing') {
      state.dangerTimer -= dt;
      if (state.dangerTimer <= 0) {
        state.dangerTimer = 0;
        dangerVignette.classList.add('hidden');
        dangerAlert.classList.add('hidden');
      }
    } else if (state.mode !== 'playing') {
      dangerVignette.classList.add('hidden');
      dangerAlert.classList.add('hidden');
    }
  }

  /* ---- Helper: Nearest Owned Source Castle ---- */
  function findBestPlayerSource(targetId) {
    // 1. Honor explicitly selected owned castle (unrestricted long-distance attacks!)
    if (state.selectedId >= 0 && continent.owner[state.selectedId] === CG.OWNER_PLAYER && state.selectedId !== targetId && continent.troops[state.selectedId] >= 2) {
      return state.selectedId;
    }
    // 2. Strongest adjacent owned castle if any
    var best = -1, bestScore = 1e9;
    var nbrs = continent.neighborIds.subarray(continent.neighborOffsets[targetId], continent.neighborOffsets[targetId + 1]);
    for (var i = 0; i < nbrs.length; i++) {
      var nid = nbrs[i];
      if (continent.owner[nid] === CG.OWNER_PLAYER && continent.troops[nid] >= 2) {
        var score = -continent.troops[nid];
        if (score < bestScore) { bestScore = score; best = nid; }
      }
    }
    if (best >= 0) return best;
    // 3. Global fallback: closest owned castle anywhere across all 10,000 castles!
    var tx = continent.x[targetId], tz = continent.z[targetId];
    for (var cid = 0; cid < TOTAL; cid++) {
      if (cid === targetId || continent.owner[cid] !== CG.OWNER_PLAYER || continent.troops[cid] < 2) continue;
      var dx = continent.x[cid] - tx, dz = continent.z[cid] - tz;
      var d2 = dx * dx + dz * dz;
      if (d2 < bestScore) { bestScore = d2; best = cid; }
    }
    return best;
  }

  function findNearbyEnemy(srcId) {
    var nbrs = continent.neighborIds.subarray(continent.neighborOffsets[srcId], continent.neighborOffsets[srcId + 1]);
    for (var i = 0; i < nbrs.length; i++) {
      if (continent.owner[nbrs[i]] !== CG.OWNER_PLAYER) return nbrs[i];
    }
    var sx = continent.x[srcId], sz = continent.z[srcId];
    var bestId = -1, bestD2 = 1e18;
    for (var cid = 0; cid < TOTAL; cid++) {
      if (cid === srcId || continent.owner[cid] === CG.OWNER_PLAYER) continue;
      var dx = continent.x[cid] - sx, dz = continent.z[cid] - sz;
      var d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestId = cid; }
    }
    return bestId;
  }

  /* ---- Helper: Count Kingdoms ---- */
  function recountAll() {
    var c = [0, 0, 0, 0, 0, 0, 0];
    var tr = [0, 0, 0, 0, 0, 0, 0];
    var gr = [0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < TOTAL; i++) {
      var o = continent.owner[i];
      c[o]++;
      tr[o] += continent.troops[i];
      if (o !== CG.OWNER_NEUTRAL) gr[o] += KS.castleGoldRate(continent.level[i]);
    }
    state.countsByOwner = c;
    state.troopsByOwner = tr;
    state.goldRateByOwner = gr;
  }

  /* ---- Clear Dynamic FX ---- */
  function clearDynamicEntities() {
    state.armies.forEach(function (a) {
      armyGroup.remove(a.visual.group);
      a.visual.dispose();
      if (a.ribbon) { ribbonGroup.remove(a.ribbon.mesh); a.ribbon.dispose(); }
    });
    state.armies = [];
    state.particles.forEach(function (p) { fxGroup.remove(p.sprite); p.sprite.material.dispose(); });
    state.particles = [];
    state.arrows.forEach(function (ar) { fxGroup.remove(ar.mesh); });
    state.arrows = [];
    state.shockwaves.forEach(function (sw) { fxGroup.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mesh.material.dispose(); });
    state.shockwaves = [];
  }

  /* ---- Reset / Start New Battle ---- */
  function resetMatch(keepTitle) {
    clearDynamicEntities();
    closeAllModals();

    if (!freshInitialWorld) {
      continent = CG.generateContinent(20261229);
      albedoPack = CG.createContinentAlbedoTexture(continent, FACTION_HEX);
      terrainMesh.material.map = albedoPack.texture;
      terrainMesh.material.needsUpdate = true;
      pathfinder = CG.buildPathfinder(continent);
      for (var k = 0; k < TOTAL; k++) {
        farCastles.updateInstanceColor(k, continent.owner[k], continent.type[k] === 3);
      }
    }
    freshInitialWorld = false;

    state.elapsed = 0;
    state.gold = 200;
    state.totalGold = 200;
    state.gems = 0;
    state.aiGold = [0, 0, 200, 200, 200, 200, 200];
    state.capturedCount = 0;
    state.battlesWon = 0;
    state.selectedId = -1;
    state.radialId = -1;
    state.targetId = -1;
    state.upgrades = { def: 0, gen: 0, atk: 0 };
    state.meta = KS.createMetaState();
    state.warcryTimer = 0;
    state.warcryCooldown = 0;
    state.simCursor = 0;
    state.aiCooldowns = [0, 0, 1.8, 2.2, 2.6, 3.0, 3.4];
    state.aiUpgradeCooldowns = [0, 0, 12, 14, 16, 18, 20];
    lastWorldPinsHtml = '';
    state.dirtyOverlay = false;
    state.dangerTimer = 0;
    dangerVignette.classList.add('hidden');
    dangerAlert.classList.add('hidden');
    setMinimapOpen(false);
    recountAll();
    updateHexLoadoutBtn();

    if (!keepTitle) {
      state.mode = 'playing';
      titleScreen.classList.add('hidden');
      pauseOverlay.classList.add('hidden');
      endOverlay.classList.add('hidden');
      hudTop.classList.remove('hidden');
      hudBottom.classList.remove('hidden');
      gestureHint.classList.remove('hidden');
      gestureHint.classList.remove('hide');

      // Frame player's single starting capital (1/10,000) cleanly with mountains & wider spacing!
      var capId = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
      cam.goalTx = continent.x[capId];
      cam.goalTz = continent.z[capId];
      cam.tx = cam.goalTx;
      cam.tz = cam.goalTz;
      cam.goalDist = 82;
      cam.dist = 82;
      cam.goalYaw = 0.42;
      cam.yaw = 0.42;
      cam.goalPitch = 0.68;
      cam.pitch = 0.68;
      state.selectedId = capId;
      state.targetId = findNearbyEnemy(capId);
      audio.unlock();
      audio.select();
    }

    refreshLOD(true);
    updateHUD();
    renderMinimap();
  }

  /* ---- Toast Helper ---- */
  var toastTimeout = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---- VFX: Capture Burst, Fire Arrows, Shockwaves ---- */
  function spawnBurst(wx, wy, wz, colorHex, count, scale) {
    if (state.particles.length > 96) return;
    var n = count || 12;
    for (var i = 0; i < n; i++) {
      var isSmoke = i % 3 === 0;
      var mat = new THREE.SpriteMaterial({
        map: isSmoke ? texPack.smoke : texPack.spark,
        color: isSmoke ? '#e6decb' : colorHex,
        transparent: true,
        blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
      });
      var sp = new THREE.Sprite(mat);
      sp.position.set(wx, wy + 1.4, wz);
      var s = (scale || 1.2) * (0.7 + Math.random() * 0.8);
      sp.scale.set(s, s, 1);
      fxGroup.add(sp);
      var ang = Math.random() * Math.PI * 2;
      var spd = 2.5 + Math.random() * 6.5;
      state.particles.push({
        sprite: sp,
        vx: Math.cos(ang) * spd,
        vy: 3.5 + Math.random() * 6.5,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        startScale: s,
      });
    }
  }

  function spawnArrowVolley(fromId, toId, count) {
    if (state.arrows.length > 40) return;
    var fx = continent.x[fromId], fy = continent.y[fromId] + 3.2, fz = continent.z[fromId];
    var tx = continent.x[toId], ty = continent.y[toId] + 2.4, tz = continent.z[toId];
    for (var i = 0; i < count; i++) {
      var m = new THREE.Mesh(arrowGeo, arrowMat);
      fxGroup.add(m);
      state.arrows.push({
        mesh: m,
        sx: fx + (Math.random() - 0.5) * 1.4,
        sy: fy + Math.random() * 0.8,
        sz: fz + (Math.random() - 0.5) * 1.4,
        ex: tx + (Math.random() - 0.5) * 1.4,
        ey: ty + Math.random() * 0.8,
        ez: tz + (Math.random() - 0.5) * 1.4,
        arc: 4.5 + Math.random() * 3.0,
        progress: -i * 0.14,
        speed: 1.35 + Math.random() * 0.35,
      });
    }
  }

  function spawnShockwave(wx, wy, wz, colorHex, maxScale) {
    if (state.shockwaves.length > 12) return;
    var geo = new THREE.RingGeometry(0.8, 1.35, 28);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(wx, wy + 0.55, wz);
    fxGroup.add(mesh);
    state.shockwaves.push({ mesh: mesh, life: 0, maxLife: 0.65, maxScale: maxScale || 10 });
  }

  /* ---- Travel Time Estimation (Scout ~1s vs Realistic Army March Time) ---- */
  /* ---- Travel Time Estimation (v3.3.0: Significantly Slower + Scales With Army Size!) ---- */
  function estimateTravelSeconds(fromId, toId, isScout, armyCount) {
    var pathObj = pathfinder.findPath(fromId, toId);
    var dist = pathObj ? pathObj.totalLen : Math.hypot(continent.x[toId] - continent.x[fromId], continent.z[toId] - continent.z[fromId]);
    var tot = getTotals();
    var speedMult = (1 + tot.spd / 100) * (state.warcryTimer > 0 ? 1.35 : 1);
    if (isScout) {
      return Math.max(2.2, 1.4 + dist / (14.5 * speedMult));
    }
    var cnt = Math.max(1, Number(armyCount) || 1);
    var sizeSlowFactor = 1.0 + Math.log10(cnt) * 0.42 + Math.min(0.65, Math.max(0, cnt - 1) / 8000);
    var effSpeed = (4.2 * speedMult) / sizeSlowFactor;
    return Math.max(3.2, dist / effSpeed);
  }

  function formatDuration(sec) {
    if (sec >= 60) {
      var m = Math.floor(sec / 60);
      var s = Math.round(sec % 60);
      if (s === 60) { m++; s = 0; }
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    return sec.toFixed(1) + 'ث';
  }

  /* ---- Player-Defined Army / Fast Scout Dispatch ---- */
  function spawnArmy(fromId, toId, rawCount, silent, forceScout) {
    if (fromId === toId || fromId < 0 || toId < 0) return false;
    var owner = continent.owner[fromId];
    var isPlayer = owner === CG.OWNER_PLAYER;
    var isScout = (forceScout || (Math.floor(rawCount) === 1 && continent.owner[toId] !== owner));
    var send = isScout ? 1 : Math.floor(Math.min(rawCount, continent.troops[fromId] - 1));
    if (send < 1) return false;
    continent.troops[fromId] -= send;

    var boosted = isPlayer && state.warcryTimer > 0;
    var pathObj = pathfinder.findPath(fromId, toId);
    var dist = pathObj ? pathObj.totalLen : Math.hypot(continent.x[toId] - continent.x[fromId], continent.z[toId] - continent.z[fromId]);
    var travelSec = estimateTravelSeconds(fromId, toId, isScout, send);

    if (!isPlayer && continent.owner[toId] === CG.OWNER_PLAYER) {
      triggerIncomingWarning(toId, owner, send, isScout, travelSec);
    }

    var nearCam = Math.hypot(continent.x[fromId] - cam.tx, continent.z[fromId] - cam.tz) < 520;
    var targetsPlayer = continent.owner[toId] === CG.OWNER_PLAYER;
    var showVisual = isPlayer || targetsPlayer || (state.armies.length < 75 && nearCam);

    if (!showVisual) {
      setTimeout(function () {
        if (state.mode === 'playing') resolveArrival(owner, toId, send, boosted, isScout);
      }, Math.min(60000, Math.round(travelSec * 1000)));
      return true;
    }

    var visual = window.WorldBuilder.createArmyFormation(owner, send, sharedMats, boosted, isScout);
    visual.badgeRenderer.draw(send, isScout ? '#0ea5e9' : FACTIONS[owner].color, boosted);
    if (visual.timerRenderer) visual.timerRenderer.draw(travelSec, isScout);
    var sp0 = pathfinder.samplePath(pathObj, 0);
    visual.group.position.set(sp0.x, Math.max(1.2, continent.getHeight(sp0.x, sp0.z)) + 1.95, sp0.z);
    visual.group.rotation.y = Math.atan2(sp0.dx, sp0.dz);
    armyGroup.add(visual.group);

    // Animated Hairline White Chevron Route Ribbon strictly following the obstacle-avoiding path!
    var ribbon = null;
    if (isPlayer) {
      ribbon = window.WorldBuilder.createRouteRibbon(
        pathObj.pts,
        texPack.chevron, isScout, continent.getHeight
      );
      ribbonGroup.add(ribbon.mesh);
    }

    state.armies.push({
      owner: owner,
      fromId: fromId,
      toId: toId,
      count: send,
      boosted: boosted,
      isScout: isScout,
      duration: travelSec,
      elapsed: 0,
      progress: 0,
      lastSecDraw: Math.ceil(travelSec),
      pathObj: pathObj,
      visual: visual,
      ribbon: ribbon,
      bobPhase: Math.random() * 6.28,
    });

    if (continent.owner[toId] !== owner && !isScout && dist < 85) {
      spawnArrowVolley(fromId, toId, 3);
    }
    if (isPlayer && !silent) audio.march();
    return true;
  }

  function resolveArrival(owner, toId, atkCount, boosted, isScout) {
    var defOwner = continent.owner[toId];
    var tx = continent.x[toId];
    var ty = continent.y[toId];
    var tz = continent.z[toId];
    var nearCam = Math.hypot(tx - cam.tx, tz - cam.tz) < 195;

    // Fast Scout reveals enemy troop count DIRECTLY as crisp light badge (no blocking modal!)
    if (isScout && owner === CG.OWNER_PLAYER && defOwner !== CG.OWNER_PLAYER) {
      continent.scouted[toId] = 1;
      if (nearCam) {
        spawnBurst(tx, ty, tz, '#60ccff', 8, 1.15);
        spawnShockwave(tx, ty, tz, '#38bdf8', 7.5);
      }
      refreshLOD(true);
      showToast('تم كشف ' + continent.getName(toId) + ': ' + KS.formatCompact(Math.floor(continent.troops[toId]), true) + ' جندي');
      return;
    }
    if (isScout && owner !== CG.OWNER_PLAYER) {
      return;
    }

    if (defOwner === owner) {
      continent.troops[toId] += atkCount;
      if (nearCam) spawnBurst(tx, ty, tz, FACTIONS[owner].color, 5, 0.8);
      return;
    }

    var tot = getTotals();
    var atkMult = owner === CG.OWNER_PLAYER ? (1 + tot.atk / 100) * (boosted ? 1.3 : 1) : 1.0;
    var defMult = KS.castleDefenseMult(continent.level[toId]) * (defOwner === CG.OWNER_PLAYER ? (1 + tot.def / 100) : 1.0);
    var power = atkCount * atkMult;
    var defense = continent.troops[toId] * defMult;

    if (nearCam) {
      audio.clash();
      spawnBurst(tx, ty, tz, '#ffbb33', 10, 1.05);
    }

    if (power > defense) {
      var left = Math.max(1, Math.round((power - defense) / atkMult));
      var prev = defOwner;
      continent.owner[toId] = owner;
      continent.troops[toId] = left;
      continent.scouted[toId] = owner === CG.OWNER_PLAYER ? 1 : continent.scouted[toId];
      state.countsByOwner[prev]--;
      state.countsByOwner[owner]++;

      farCastles.updateInstanceColor(toId, owner, continent.type[toId] === 3);
      albedoPack.paintCastleChange(toId);
      state.dirtyOverlay = true;

      if (owner === CG.OWNER_PLAYER) {
        state.capturedCount++;
        state.battlesWon++;
        var reward = Math.round((continent.type[toId] === 3 ? 250 : continent.type[toId] === 2 ? 36 : 15) * (1 + tot.gold / 100));
        var gemReward = KS.gemsForCapture(continent.type[toId], prev, continent.level[toId]);
        state.gold += reward;
        state.totalGold += reward;
        state.gems += gemReward;
        audio.capturePlayer();
        if (nearCam) {
          spawnFloatingCoins(reward, tx, ty + 4.5, tz);
          spawnFloatingGems(gemReward, tx, ty + 5.6, tz);
        }
        if (continent.type[toId] >= 2 || gemReward >= 2) {
          showToast('تم فتح ' + continent.getName(toId) + ' (+' + KS.formatCompact(reward, true) + ' 🪙 • +' + gemReward + ' 💎)');
        }
      } else if (prev === CG.OWNER_PLAYER && nearCam) {
        audio.captureEnemy();
      }

      if (nearCam) {
        spawnBurst(tx, ty, tz, FACTIONS[owner].color, 18, 1.65);
        spawnShockwave(tx, ty, tz, FACTIONS[owner].color, 11);
      }

      for (var d = 0; d < detailPool.length; d++) {
        if (detailPool[d].getCastleId() === toId) {
          detailPool[d].bind(toId, continent, state.meta.castleTheme);
          break;
        }
      }
    } else {
      continent.troops[toId] = Math.max(0.5, (defense - power) / defMult);
      if (defOwner === CG.OWNER_PLAYER) state.battlesWon++;
    }
  }

  /* ---- Multi-Level LOD Refresh ---- */
  var hiddenFarIds = [];
  function refreshLOD(force) {
    var col = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((cam.tx + continent.halfW) / continent.cellW)));
    var row = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((cam.tz + continent.halfD) / continent.cellD)));

    if (cam.dist > 540) {
      if (hiddenFarIds.length) {
        farCastles.setFarInstancesVisible(hiddenFarIds, []);
        hiddenFarIds = [];
      }
      for (var h = 0; h < detailPool.length; h++) detailPool[h].hide();
      for (var hb = 0; hb < badgePool.length; hb++) badgePool[hb].sprite.visible = false;
      if (state.selectedId >= 0) {
        selectHalo.visible = true;
        selectHalo.position.set(continent.x[state.selectedId], continent.y[state.selectedId] + 2.4, continent.z[state.selectedId]);
        selectHalo.scale.setScalar(5.2);
      } else { selectHalo.visible = false; }
      if (state.targetId >= 0 && continent.owner[state.targetId] !== CG.OWNER_PLAYER) {
        targetHexOutline.visible = true;
        targetHexOutline.position.set(continent.x[state.targetId], continent.y[state.targetId] + 2.6, continent.z[state.targetId]);
        targetHexOutline.scale.setScalar(5.8);
      } else { targetHexOutline.visible = false; }
      return;
    }

    var searchRadius = cam.dist > 120 ? 2 : 1;
    var focusX = cam.tx - Math.sin(cam.yaw) * Math.min(34, cam.dist * 0.36);
    var focusZ = cam.tz - Math.cos(cam.yaw) * Math.min(34, cam.dist * 0.36);
    var cands = [];
    for (var dr = -searchRadius; dr <= searchRadius; dr++) {
      var nr = row + dr; if (nr < 0 || nr >= continent.gridRows) continue;
      for (var dc = -searchRadius; dc <= searchRadius; dc++) {
        var nc = col + dc; if (nc < 0 || nc >= continent.gridCols) continue;
        var list = continent.buckets[nr * continent.gridCols + nc];
        for (var i = 0; i < list.length; i++) {
          var id = list[i];
          var d2 = (continent.x[id] - focusX) * (continent.x[id] - focusX) + (continent.z[id] - focusZ) * (continent.z[id] - focusZ);
          if (d2 < 460 * 460) cands.push({ id: id, d2: d2 });
        }
      }
    }
    cands.sort(function (a, b) { return a.d2 - b.d2; });

    var maxDet = Math.min(DETAIL_POOL_SIZE, cands.length);
    var nextHidden = [];
    for (var s = 0; s < DETAIL_POOL_SIZE; s++) {
      if (s < maxDet) {
        var cid = cands[s].id;
        nextHidden.push(cid);
        if (force || detailPool[s].getCastleId() !== cid) {
          detailPool[s].bind(cid, continent, state.meta.castleTheme);
        }
      } else {
        detailPool[s].hide();
      }
    }
    var nextSet = {};
    for (var ni2 = 0; ni2 < nextHidden.length; ni2++) nextSet[nextHidden[ni2]] = 1;
    var prevSet = {};
    var toShow = [];
    for (var pi2 = 0; pi2 < hiddenFarIds.length; pi2++) {
      var pid = hiddenFarIds[pi2];
      prevSet[pid] = 1;
      if (!nextSet[pid]) toShow.push(pid);
    }
    var toHide = [];
    for (var hi2 = 0; hi2 < nextHidden.length; hi2++) {
      var hid = nextHidden[hi2];
      if (!prevSet[hid]) toHide.push(hid);
    }
    if (toShow.length || toHide.length) farCastles.setFarInstancesVisible(toShow, toHide);
    hiddenFarIds = nextHidden;

    var showBadges = cam.dist < 260;
    var maxBd = showBadges ? Math.min(BADGE_POOL_SIZE, cands.length) : 0;
    for (var b = 0; b < BADGE_POOL_SIZE; b++) {
      var bp = badgePool[b];
      if (b < maxBd) {
        var bid = cands[b].id;
        var o = continent.owner[bid];
        var t = continent.type[bid];
        var isPlayer = o === CG.OWNER_PLAYER;
        var isScouted = continent.scouted[bid] === 1;
        var tr = Math.floor(continent.troops[bid]);
        var isSel = bid === state.selectedId || bid === state.radialId;
        var isTgt = bid === state.targetId && !isPlayer;
        var key = bid + ':' + o + ':' + tr + ':' + continent.level[bid] + ':' + (isSel ? 1 : 0) + ':' + (isTgt ? 1 : 0) + ':' + (isScouted ? 1 : 0);
        if (key !== bp.lastKey) {
          bp.lastKey = key;
          bp.renderer.draw({
            color: FACTIONS[o].color,
            darkColor: FACTIONS[o].darkColor,
            troops: tr,
            level: continent.level[bid],
            type: t,
            selected: isSel,
            targetable: isTgt,
            isPlayer: isPlayer,
            scouted: isScouted,
          });
        }
        bp.castleId = bid;
        bp.sprite.visible = true;
        var lift = t === 3 ? 10.8 : t === 2 ? 7.4 : t === 1 ? 5.8 : 4.5;
        bp.sprite.position.set(continent.x[bid], continent.y[bid] + lift, continent.z[bid]);
        var bs = Math.max(3.4, Math.min(5.2, cam.dist * 0.072));
        bp.sprite.scale.set(bs, bs * 0.43, 1);
      } else {
        bp.sprite.visible = false;
        bp.castleId = -1;
      }
    }

    if (state.selectedId >= 0) {
      selectHalo.visible = true;
      selectHalo.position.set(continent.x[state.selectedId], continent.y[state.selectedId] + 0.38, continent.z[state.selectedId]);
      var sc = continent.type[state.selectedId] === 3 ? 1.65 : continent.type[state.selectedId] === 2 ? 1.15 : 0.9;
      var lvGrowth = 1.0 + Math.min(0.45, Math.log2(Math.max(1, continent.level[state.selectedId])) * 0.065);
      selectHalo.scale.setScalar(sc * lvGrowth);
    } else {
      selectHalo.visible = false;
    }

    if (state.targetId >= 0 && continent.owner[state.targetId] !== CG.OWNER_PLAYER) {
      targetHexOutline.visible = true;
      targetHexOutline.position.set(continent.x[state.targetId], continent.y[state.targetId] + 0.44, continent.z[state.targetId]);
      var tsc = continent.type[state.targetId] === 3 ? 1.55 : continent.type[state.targetId] === 2 ? 1.15 : 0.92;
      targetHexOutline.scale.setScalar(tsc);
    } else {
      targetHexOutline.visible = false;
    }
  }

  function isNeighbor(a, b) {
    var s = continent.neighborOffsets[a], e = continent.neighborOffsets[a + 1];
    for (var i = s; i < e; i++) if (continent.neighborIds[i] === b) return true;
    return false;
  }

  /* ---- Rolling Batch Simulation Across ALL 10,000 Castles ---- */
  function stepSimulation(dt) {
    var diff = DIFF_CONFIG[state.diff];
    var tot = getTotals();
    KS.stepBoosts(state.meta, dt);

    var batchSize = 1000;
    var start = state.simCursor;
    var end = Math.min(TOTAL, start + batchSize);
    var cycleDt = dt * (TOTAL / batchSize);

    for (var i = start; i < end; i++) {
      var o = continent.owner[i];
      if (o === CG.OWNER_NEUTRAL) continue;
      var lv = continent.level[i];
      var cap = KS.castleTroopCap(continent.type[i], lv);
      if (continent.troops[i] < cap) {
        var baseRate = KS.castleTroopRate(lv);
        if (o === CG.OWNER_PLAYER) baseRate *= (1 + tot.gen / 100) * diff.playerGrow;
        else baseRate *= diff.aiGrow;
        continent.troops[i] = Math.min(cap, continent.troops[i] + baseRate * cycleDt);
      }
    }
    state.simCursor = end >= TOTAL ? 0 : end;
    if (state.simCursor === 0) recountAll();

    state.goldTimer += dt;
    if (state.goldTimer >= 1.0) {
      state.goldTimer -= 1.0;
      recountAll();
      var inc = state.goldRateByOwner[CG.OWNER_PLAYER] * (1 + tot.gold / 100);
      state.gold += inc;
      state.totalGold += inc;
      for (var ag = 2; ag <= 6; ag++) {
        state.aiGold[ag] += state.goldRateByOwner[ag] || 0;
      }
    }

    for (var ao = 2; ao <= 6; ao++) {
      if (state.aiCooldowns[ao] > 0) state.aiCooldowns[ao] -= dt;
      if (state.aiUpgradeCooldowns[ao] > 0) state.aiUpgradeCooldowns[ao] -= dt;
    }
    for (var i2 = start; i2 < end; i2++) {
      var ow = continent.owner[i2];
      if (ow <= CG.OWNER_PLAYER) continue;
      // Fair AI castle upgrade using exact same +30% compounding cost table & own real gold!
      if (state.aiUpgradeCooldowns[ow] <= 0 && continent.level[i2] < KS.MAX_CASTLE_LEVEL) {
        var aiCost = KS.upgradeCostForLevel(continent.level[i2]);
        if (aiCost > 0 && state.aiGold[ow] >= aiCost && continent.type[i2] >= 2) {
          state.aiGold[ow] -= aiCost;
          continent.level[i2]++;
          state.aiUpgradeCooldowns[ow] = 10 + Math.random() * 8;
        }
      }
      if (state.aiCooldowns[ow] > 0 || continent.troops[i2] < 18) continue;
      var nbrs = continent.neighborIds.subarray(continent.neighborOffsets[i2], continent.neighborOffsets[i2 + 1]);
      var bestT = -1, bestScore = -1e9;
      for (var k = 0; k < nbrs.length; k++) {
        var nid = nbrs[k];
        if (continent.owner[nid] === ow) continue;
        var score = continent.troops[i2] - continent.troops[nid] * 1.2 + (continent.owner[nid] === CG.OWNER_NEUTRAL ? 14 : 0);
        if (score > bestScore) { bestScore = score; bestT = nid; }
      }
      if (bestT !== -1 && bestScore > 4) {
        var isAiScout = continent.owner[bestT] === CG.OWNER_PLAYER && Math.random() < 0.25;
        spawnArmy(i2, bestT, isAiScout ? 1 : continent.troops[i2] * 0.55, true, isAiScout);
        state.aiCooldowns[ow] = diff.aiInterval * (1.6 + Math.random() * 1.1);
      }
    }

    for (var ai = state.armies.length - 1; ai >= 0; ai--) {
      var ar = state.armies[ai];
      ar.elapsed += dt;
      ar.progress = ar.elapsed / Math.max(0.2, ar.duration);
      ar.bobPhase += dt * 11;
      if (ar.ribbon) ar.ribbon.tex.offset.y -= dt * 1.6;
      if (ar.progress >= 1.0) {
        armyGroup.remove(ar.visual.group);
        ar.visual.dispose();
        if (ar.ribbon) { ribbonGroup.remove(ar.ribbon.mesh); ar.ribbon.dispose(); }
        state.armies.splice(ai, 1);
        resolveArrival(ar.owner, ar.toId, ar.count, ar.boosted, ar.isScout);
      } else {
        var sp = pathfinder.samplePath(ar.pathObj, ar.progress);
        var py = Math.max(1.2, continent.getHeight(sp.x, sp.z)) + 1.95;
        ar.visual.group.position.set(sp.x, py, sp.z);
        ar.visual.group.rotation.y = Math.atan2(sp.dx, sp.dz);
        var mScale = (ar.owner === CG.OWNER_PLAYER && cam.dist > 240) ? Math.min(20.0, 1 + (cam.dist - 240) * 0.0092) : 1.0;
        ar.visual.group.scale.setScalar(mScale);
        for (var s = 0; s < ar.visual.soldiers.length; s++) {
          ar.visual.soldiers[s].position.y = Math.abs(Math.sin(ar.bobPhase + s * 1.3)) * 0.25;
        }
        if (ar.visual.timerRenderer) {
          var rem = Math.max(0, ar.duration - ar.elapsed);
          var remCeil = Math.ceil(rem);
          if (remCeil !== ar.lastSecDraw) {
            ar.lastSecDraw = remCeil;
            ar.visual.timerRenderer.draw(rem, ar.isScout);
          }
        }
      }
    }

    state.overlayTimer += dt;
    if (state.dirtyOverlay && state.overlayTimer > 0.45) {
      state.dirtyOverlay = false;
      state.overlayTimer = 0;
      albedoPack.flushOverlay();
    }

    if (state.countsByOwner[CG.OWNER_PLAYER] <= 0) endGame(false);
    else if (state.countsByOwner[CG.OWNER_PLAYER] >= TOTAL * 0.65) endGame(true);
  }

  function endGame(won) {
    state.mode = won ? 'victory' : 'defeat';
    closeAllModals();
    document.getElementById('end-badge').textContent = won ? '👑' : '⚔️';
    document.getElementById('end-title').textContent = won ? 'نصرٌ مؤزّر!' : 'سقطت المملكة';
    document.getElementById('end-sub').textContent = won ? 'وحّدت قارة الـ 10,000 قلعة تحت رايتك!' : 'أعد الكرة واقتحم الحصون من جديد!';
    document.getElementById('stat-time').textContent = formatTime(state.elapsed);
    document.getElementById('stat-captured').textContent = String(state.capturedCount);
    document.getElementById('stat-battles').textContent = String(state.battlesWon);
    document.getElementById('stat-gold').textContent = KS.formatCompact(Math.floor(state.totalGold), true);
    endOverlay.classList.remove('hidden');
    if (won) audio.victory(); else audio.defeat();
  }

  /* ---- Minimap Radar ---- */
  function renderMinimap() {
    var mw = minimapCanvas.width, mh = minimapCanvas.height;
    minimapCtx.drawImage(albedoPack.baseCanvas, 0, 0, mw, mh);
    for (var i = 0; i < TOTAL; i += 2) {
      var o = continent.owner[i];
      if (o === CG.OWNER_NEUTRAL) continue;
      var mx = ((continent.x[i] + continent.halfW) / continent.worldW) * mw;
      var my = ((continent.z[i] + continent.halfD) / continent.worldD) * mh;
      minimapCtx.fillStyle = FACTION_HEX[o];
      minimapCtx.fillRect(mx - 1, my - 1, 2.2, 2.2);
    }
    Object.keys(continent.capitalIndices).forEach(function (ok) {
      var cid = continent.capitalIndices[ok];
      var mx = ((continent.x[cid] + continent.halfW) / continent.worldW) * mw;
      var my = ((continent.z[cid] + continent.halfD) / continent.worldD) * mh;
      minimapCtx.fillStyle = ok === '1' ? '#ffe66d' : '#ffffff';
      minimapCtx.beginPath();
      minimapCtx.arc(mx, my, ok === '1' ? 3.5 : 2.5, 0, Math.PI * 2);
      minimapCtx.fill();
    });
    var cx = ((cam.tx + continent.halfW) / continent.worldW) * mw;
    var cy = ((cam.tz + continent.halfD) / continent.worldD) * mh;
    var boxW = Math.max(8, Math.min(mw, (cam.dist * 0.95 / continent.worldW) * mw));
    var boxH = Math.max(7, Math.min(mh, (cam.dist * 1.15 / continent.worldD) * mh));
    minimapCtx.strokeStyle = '#ffe875';
    minimapCtx.lineWidth = 1.6;
    minimapCtx.strokeRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
  }

  /* ---- HUD Update ---- */
  /* ---- Tax Collection: Once every 12 hours, persisted in localStorage, grants 10% of current gold ---- */
  var TAX_COOLDOWN_MS = 12 * 60 * 60 * 1000;
  var TAX_STORAGE_KEY = 'arsh_tax_next_at_v1';
  function getTaxNextAt() {
    try {
      var raw = window.localStorage.getItem(TAX_STORAGE_KEY);
      var n = raw ? Number(raw) : 0;
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch (err) {
      return 0;
    }
  }
  function setTaxNextAt(ts) {
    try {
      if (ts > 0) window.localStorage.setItem(TAX_STORAGE_KEY, String(Math.floor(ts)));
      else window.localStorage.removeItem(TAX_STORAGE_KEY);
    } catch (err) {}
  }
  function getTaxRemainingMs() {
    return Math.max(0, getTaxNextAt() - Date.now());
  }
  function formatCountdownHMS(ms) {
    var totalSec = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function updateTaxButton() {
    var btnTax = document.getElementById('btn-collect-tax');
    var taxLbl = document.getElementById('tax-lbl');
    var taxSub = document.getElementById('tax-sub');
    if (!btnTax) return;
    var rem = getTaxRemainingMs();
    if (rem > 0) {
      btnTax.disabled = true;
      btnTax.classList.add('on-cooldown');
      if (taxLbl) taxLbl.textContent = 'الجباية';
      if (taxSub) taxSub.textContent = formatCountdownHMS(rem);
    } else {
      var bonus = Math.floor(state.gold * 0.10);
      btnTax.disabled = false;
      btnTax.classList.remove('on-cooldown');
      if (taxLbl) taxLbl.textContent = 'الجباية 10%';
      if (taxSub) taxSub.textContent = '+' + KS.formatCompact(bonus, true);
    }
  }

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function updateHexLoadoutBtn() {
    var meta = KS.LOADOUT_META.find(function (m) { return m.id === state.meta.activeLoadout; }) || KS.LOADOUT_META[0];
    hexLoadoutIco.textContent = meta.icon;
    hexLoadoutLbl.textContent = meta.label;
    hexLoadoutBtn.style.background = 'linear-gradient(180deg, ' + meta.color + ' 0%, #0d1c30 100%)';
  }

  function updateHUD() {
    var pc = state.countsByOwner[CG.OWNER_PLAYER];
    goldEl.textContent = KS.formatCompact(Math.floor(state.gold), true);
    if (gemsEl) gemsEl.textContent = KS.formatCompact(Math.floor(state.gems), true);
    troopsEl.textContent = KS.formatCompact(Math.floor(state.troopsByOwner[CG.OWNER_PLAYER]), true);
    castlesEl.textContent = pc.toLocaleString('en-US') + '/10,000';
    timerEl.textContent = formatTime(state.elapsed);

    for (var fi = 1; fi <= 6; fi++) {
      var seg = document.getElementById('dom-' + fi);
      if (seg) seg.style.width = ((state.countsByOwner[fi] / TOTAL) * 100).toFixed(2) + '%';
    }

    if (state.warcryTimer > 0) {
      warcryLabel.textContent = 'فعّال ' + Math.ceil(state.warcryTimer) + 'ث';
      btnWarcry.classList.add('active-glow');
      btnWarcry.disabled = true;
    } else if (state.warcryCooldown > 0) {
      warcryLabel.textContent = Math.ceil(state.warcryCooldown) + 'ث';
      btnWarcry.classList.remove('active-glow');
      btnWarcry.disabled = true;
    } else {
      warcryLabel.textContent = 'نداء النصر';
      btnWarcry.classList.remove('active-glow');
      btnWarcry.disabled = false;
    }
    updateTaxButton();

    if (state.selectedId >= 0 && cam.dist <= 540) {
      var sid = state.selectedId;
      var ow = continent.owner[sid];
      var lv = continent.level[sid];
      var tLabel = continent.type[sid] === 3 ? 'عاصمة ملكية' : continent.type[sid] === 2 ? 'حصن منيع' : continent.type[sid] === 1 ? 'مدينة' : 'برج حراسة';
      var gRate = KS.castleGoldRate(lv);
      var tRate = KS.castleTroopRate(lv);
      var dPct = KS.castleDefenseBonusPct(lv);
      var ratesEl = document.getElementById('city-rates');
      cityCard.classList.remove('hidden');
      cityNameEl.textContent = continent.getName(sid);
      cityTypeEl.textContent = tLabel + ' • م ' + lv + ' من ' + KS.MAX_CASTLE_LEVEL + ' • ' + FACTIONS[ow].name;
      if (ratesEl) ratesEl.innerHTML = '🪙 <bdi dir="ltr">' + KS.formatRate(gRate) + '</bdi>/ث • ⚔️ <bdi dir="ltr">+' + KS.formatRate(tRate) + '</bdi>/ث • 🛡️ <bdi dir="ltr">+' + KS.formatCompact(dPct, true) + '%</bdi>';
      if (ow === CG.OWNER_PLAYER) {
        btnCityUpgrade.style.display = 'inline-block';
        if (lv < KS.MAX_CASTLE_LEVEL) {
          var uc = KS.upgradeCostForLevel(lv);
          btnCityUpgrade.disabled = false;
          btnCityUpgrade.textContent = 'ترقية (' + KS.formatCompact(uc, true) + ')';
          btnCityUpgrade.classList.toggle('can-afford', state.gold >= uc);
        } else {
          btnCityUpgrade.disabled = true;
          btnCityUpgrade.textContent = 'الحد الأقصى (' + KS.MAX_CASTLE_LEVEL + ')';
          btnCityUpgrade.classList.remove('can-afford');
        }
      } else {
        btnCityUpgrade.style.display = 'none';
      }
    } else {
      cityCard.classList.add('hidden');
    }
  }

  /* ---- Modal Helpers ---- */
  function closeAllModals() {
    preattackOverlay.classList.add('hidden');
    equipmentOverlay.classList.add('hidden');
    if (heroViewer) heroViewer.stop();
    kingdomOverlay.classList.add('hidden');
    castleInfoOverlay.classList.add('hidden');
    citiesOverlay.classList.add('hidden');
  }

  /* ---- Pre-Attack / Scout Preview Modal ---- */
  function getPreAttackSendValue() {
    var ctx = state.preattackCtx;
    var maxSend = Math.max(1, Math.floor(continent.troops[ctx.srcId] - 1));
    var slider = document.getElementById('pa-slider');
    var sv = parseInt(slider.value, 10) || 1;
    if (maxSend <= 1000) return Math.max(1, Math.min(maxSend, sv));
    if (sv <= 1) return 1;
    return Math.max(1, Math.min(maxSend, Math.round((sv / 1000) * maxSend)));
  }

  function openPreAttack(srcId, tgtId, presetVal) {
    if (srcId < 0 || tgtId < 0 || srcId === tgtId) return;
    closeAllModals();
    state.radialId = -1;
    state.targetId = tgtId;
    state.preattackCtx = { srcId: srcId, tgtId: tgtId };
    var maxSend = Math.max(1, Math.floor(continent.troops[srcId] - 1));
    var slider = document.getElementById('pa-slider');
    slider.min = '1';
    slider.max = String(Math.min(1000, maxSend));
    var initVal = typeof presetVal === 'number' ? Math.max(1, Math.min(maxSend, presetVal)) : Math.max(1, Math.round(maxSend * state.sendPct));
    slider.value = maxSend <= 1000 ? String(initVal) : String(initVal === 1 ? 1 : Math.max(2, Math.round((initVal / maxSend) * 1000)));

    document.getElementById('pa-src-name').textContent = continent.getName(srcId);
    document.getElementById('pa-src-troops').textContent = KS.formatCompact(Math.floor(continent.troops[srcId]), true);
    document.getElementById('pa-tgt-name').textContent = continent.getName(tgtId);
    document.getElementById('pa-tgt-faction').textContent = FACTIONS[continent.owner[tgtId]].name;
    var isEnemy = continent.owner[tgtId] !== CG.OWNER_PLAYER;
    var isKnown = !isEnemy || continent.scouted[tgtId] === 1;
    document.getElementById('pa-tgt-troops').textContent = isKnown ? KS.formatCompact(Math.floor(continent.troops[tgtId]), true) : '?';

    updatePreAttackPreview();
    preattackOverlay.classList.remove('hidden');
    refreshLOD(true);
  }

  function updatePreAttackPreview() {
    var srcId = state.preattackCtx.srcId;
    var tgtId = state.preattackCtx.tgtId;
    if (srcId < 0 || tgtId < 0) return;
    var val = getPreAttackSendValue();
    var isEnemy = continent.owner[tgtId] !== CG.OWNER_PLAYER;
    var isScout = isEnemy && val === 1;
    var tot = getTotals();

    document.getElementById('pa-send-count').textContent = isScout ? '1 (كشاف سريع)' : KS.formatCompact(val, true);
    var tSec = estimateTravelSeconds(srcId, tgtId, isScout, val);
    document.getElementById('pa-travel-time').textContent = '⏱️ ' + formatDuration(tSec);

    document.getElementById('pa-bonus-atk').textContent = 'هجوم +' + tot.atk + '%';
    document.getElementById('pa-bonus-spd').textContent = 'سرعة +' + tot.spd + '%';
    var defPct = KS.castleDefenseBonusPct(continent.level[tgtId]);
    document.getElementById('pa-bonus-def').textContent = 'دفاع الخصم +' + KS.formatCompact(defPct, true) + '%';

    var btn = document.getElementById('pa-confirm-btn');
    if (isScout) {
      btn.textContent = '🔭 إرسال كشافة (1 جندي • ~' + formatDuration(tSec) + ')';
      btn.classList.add('scout-mode');
    } else {
      btn.textContent = isEnemy ? '⚔️ إطلاق الهجوم (' + KS.formatCompact(val, true) + ' • ~' + formatDuration(tSec) + ')' : '🛡️ إرسال تعزيز (' + KS.formatCompact(val, true) + ')';
      btn.classList.remove('scout-mode');
    }

    // Instant red warning indicator if enemy defense exceeds selected force!
    var warnEl = document.getElementById('pa-warning');
    var warnText = document.getElementById('pa-warning-text');
    if (isEnemy && !isScout) {
      var atkPower = val * (1 + tot.atk / 100) * (state.warcryTimer > 0 ? 1.3 : 1);
      var defPower = continent.troops[tgtId] * KS.castleDefenseMult(continent.level[tgtId]);
      if (continent.scouted[tgtId] === 1 && defPower >= atkPower) {
        warnText.textContent = '⚠️ تحذير: دفاع العدو (' + KS.formatCompact(defPower, true) + ') أقوى من قوتك (' + KS.formatCompact(atkPower, true) + ')!';
        warnEl.classList.remove('hidden');
      } else if (continent.scouted[tgtId] === 0 && val < 12) {
        warnText.textContent = '⚠️ الهدف غير مستكشف! اختر (1) لإرسال كشافة سريع أو زد الجيش.';
        warnEl.classList.remove('hidden');
      } else {
        warnEl.classList.add('hidden');
      }
    } else {
      warnEl.classList.add('hidden');
    }
  }

  /* ---- Equipment & 4 Loadouts Screen ---- */
  function openEquipmentModal() {
    closeAllModals();
    state.radialId = -1;
    setMinimapOpen(false);
    if (!heroViewer && window.Hero3D) {
      var hc = document.getElementById('hero-3d-canvas');
      if (hc) heroViewer = window.Hero3D.createHeroViewer(hc);
    }
    renderEquipmentModal();
    equipmentOverlay.classList.remove('hidden');
    if (heroViewer) heroViewer.start();
  }

  function renderEquipmentModal() {
    var tabs = document.getElementById('loadout-tabs');
    tabs.innerHTML = KS.LOADOUT_META.map(function (m) {
      var active = m.id === state.meta.activeLoadout;
      return '<button class="loadout-tab ' + (active ? 'active' : '') + '" data-lo="' + m.id + '" style="' + (active ? 'background:' + m.color + ';border-color:#ffe58e' : '') + '">' + m.icon + ' ' + m.label + '</button>';
    }).join('');
    tabs.querySelectorAll('.loadout-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        state.meta.activeLoadout = b.dataset.lo;
        audio.select();
        updateHexLoadoutBtn();
        renderEquipmentModal();
      });
    });

    var tot = getTotals();
    document.getElementById('eq-stat-atk').innerHTML = '<span dir="ltr">+' + tot.atk + '%</span>';
    document.getElementById('eq-stat-def').innerHTML = '<span dir="ltr">+' + tot.def + '%</span>';
    document.getElementById('eq-stat-gen').innerHTML = '<span dir="ltr">+' + tot.gen + '%</span>';
    document.getElementById('eq-stat-spd').innerHTML = '<span dir="ltr">+' + tot.spd + '%</span>';

    var loMeta = KS.LOADOUT_META.find(function (m) { return m.id === state.meta.activeLoadout; });
    document.getElementById('hero-loadout-badge').textContent = 'طقم ' + loMeta.label;
    var eqGold = document.getElementById('eq-gold-val');
    var eqGems = document.getElementById('eq-gems-val');
    if (eqGold) eqGold.textContent = KS.formatCompact(Math.floor(state.gold), true);
    if (eqGems) eqGems.textContent = KS.formatCompact(Math.floor(state.gems), true);

    var activePresetFor3D = state.meta.loadouts[state.meta.activeLoadout];
    if (heroViewer) heroViewer.applyLoadout(activePresetFor3D, KS.gearById);

    var SLOT_SVG = {
      helmet:    '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe185" stroke-width="1.8" stroke-linejoin="round"><path d="M5 13a7 7 0 0 1 14 0v5h-4v-3H9v3H5v-5Z" fill="rgba(245,184,46,0.22)"/><path d="M12 3v4M9 13h6"/></svg>',
      armor:     '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe185" stroke-width="1.8" stroke-linejoin="round"><path d="M8 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4-3-4 2-4-2Z" fill="rgba(245,184,46,0.22)"/><path d="M12 6v14"/></svg>',
      weapon:    '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe185" stroke-width="1.8" stroke-linecap="round"><path d="M19 4 8 15"/><path d="M14 4h5v5"/><path d="M6 13l5 5"/><path d="M5 19l3-3"/></svg>',
      shield:    '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe185" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3 5 6v5c0 5 3.2 8.4 7 10 3.8-1.6 7-5 7-10V6l-7-3Z" fill="rgba(245,184,46,0.22)"/><path d="M12 7v10M8.5 11h7"/></svg>',
      boots:     '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe185" stroke-width="1.8" stroke-linejoin="round"><path d="M8 4h6v9l5 3v3H6v-5l2-3V4Z" fill="rgba(245,184,46,0.22)"/></svg>',
      accessory: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffe185" stroke-width="1.8"><circle cx="12" cy="14" r="5" fill="rgba(124,198,255,0.24)"/><path d="M9 6l3-3 3 3-3 3-3-3Z" fill="#7cc6ff" stroke="#ffe185"/></svg>',
    };

    var preset = state.meta.loadouts[state.meta.activeLoadout];
    var rightSlots = KS.SLOTS.slice(0, 3);
    var leftSlots = KS.SLOTS.slice(3, 6);
    function slotHtml(sl) {
      var gid = preset[sl.key];
      var g = KS.gearById(gid);
      var rar = KS.RARITY[g.rarity];
      var lv = state.meta.ownedGear[gid] || 1;
      var active = state.activeGearSlot === sl.key ? 'active' : '';
      return '<button class="gear-slot-box ' + active + '" data-slot="' + sl.key + '" style="border-color:' + rar.color + ';background:' + rar.bg + '">' +
        '<span class="gs-ico">' + (SLOT_SVG[sl.key] || sl.icon) + '</span>' +
        '<span class="gs-name">' + g.name + '</span>' +
        '<span class="gs-lv">م' + lv + '</span></button>';
    }
    document.getElementById('slots-right').innerHTML = rightSlots.map(slotHtml).join('');
    document.getElementById('slots-left').innerHTML = leftSlots.map(slotHtml).join('');
    document.querySelectorAll('.gear-slot-box').forEach(function (b) {
      b.addEventListener('click', function () {
        state.activeGearSlot = b.dataset.slot;
        audio.click();
        renderEquipmentModal();
      });
    });

    var slObj = KS.SLOTS.find(function (s) { return s.key === state.activeGearSlot; });
    document.getElementById('gear-drawer-title').textContent = 'قطع خانة ' + slObj.label + ' (تُفتح وتُطوَّر بجواهر القلاع 💎 + ذهب)';
    var items = KS.GEAR_CATALOG.filter(function (g) { return g.slot === state.activeGearSlot; });
    var listEl = document.getElementById('gear-list');
    listEl.innerHTML = items.map(function (g) {
      var rar = KS.RARITY[g.rarity];
      var ownedLv = state.meta.ownedGear[g.id] || 0;
      var isEq = preset[g.slot] === g.id;
      var uc = KS.gearUpgradeCost(g, ownedLv || 1);
      var btnHtml = !ownedLv
        ? '<button class="gi-action-btn" data-act="buy" data-id="' + g.id + '">فتح ' + g.gemCost + '💎 + ' + KS.formatCompact(g.cost, true) + '🪙</button>'
        : isEq
        ? (uc.maxed
          ? '<button class="gi-action-btn equipped" disabled>أقصى م' + KS.MAX_GEAR_LEVEL + '</button>'
          : '<button class="gi-action-btn" data-act="upg" data-id="' + g.id + '">تطوير ' + uc.gems + '💎 + ' + KS.formatCompact(uc.gold, true) + '🪙</button>')
        : '<button class="gi-action-btn equipped" data-act="eq" data-id="' + g.id + '">ارتداء</button>';
      var stats = [];
      if (g.atk) stats.push('هجوم +' + g.atk);
      if (g.def) stats.push('دفاع +' + g.def);
      if (g.gen) stats.push('إنتاج +' + g.gen);
      if (g.spd) stats.push('سرعة +' + g.spd);
      return '<div class="gear-item-row" style="border-color:' + rar.color + '">' +
        '<div class="gi-meta"><strong>' + g.name + ' <small style="color:' + rar.color + '">(' + rar.label + ')</small></strong><span>' + stats.join(' • ') + (ownedLv ? ' • م' + ownedLv : '') + '</span></div>' +
        btnHtml + '</div>';
    }).join('');
    listEl.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var gid = btn.dataset.id;
        var g = KS.gearById(gid);
        var act = btn.dataset.act;
        if (act === 'buy') {
          if (state.gems < g.gemCost) { audio.error(); showToast('تحتاج ' + g.gemCost + ' جوهرة تطوير (احتل القلاع لكسبها!)'); return; }
          if (state.gold < g.cost) { audio.error(); showToast('الذهب غير كافٍ (' + KS.formatCompact(g.cost, true) + ')'); return; }
          state.gems -= g.gemCost;
          state.gold -= g.cost;
          state.meta.ownedGear[gid] = 1;
          preset[g.slot] = gid;
          audio.upgrade();
          showToast('تم فتح ' + g.name);
        } else if (act === 'eq') {
          preset[g.slot] = gid;
          audio.select();
        } else if (act === 'upg') {
          var lv = state.meta.ownedGear[gid] || 1;
          var uc = KS.gearUpgradeCost(g, lv);
          if (uc.maxed) return;
          if (state.gems < uc.gems) { audio.error(); showToast('تحتاج ' + uc.gems + ' جوهرة تطوير (احتل القلاع لكسبها!)'); return; }
          if (state.gold < uc.gold) { audio.error(); showToast('الذهب غير كافٍ (' + KS.formatCompact(uc.gold, true) + ')'); return; }
          state.gems -= uc.gems;
          state.gold -= uc.gold;
          state.meta.ownedGear[gid] = lv + 1;
          audio.upgrade();
          showToast('تم تطوير ' + g.name + ' إلى م' + (lv + 1));
        }
        updateHUD();
        renderEquipmentModal();
      });
    });
  }

  /* ---- Kingdom Hub (Skill Tree, Advisors, Temple Boosts) ---- */
  function openKingdomModal(tab) {
    closeAllModals();
    state.radialId = -1;
    if (tab) state.activeKingdomTab = tab;
    renderKingdomModal();
    kingdomOverlay.classList.remove('hidden');
  }

  function renderKingdomModal() {
    document.querySelectorAll('.k-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === state.activeKingdomTab);
    });
    var container = document.getElementById('kingdom-content');
    if (state.activeKingdomTab === 'skills') {
      var branches = [
        { k: 'atk', title: '⚔️ الهجوم' },
        { k: 'def', title: '🛡️ الدفاع' },
        { k: 'gen', title: '🏰 الإنتاج' },
        { k: 'spd', title: '⚡ السرعة' },
      ];
      container.innerHTML = '<div class="skill-grid">' + branches.map(function (br) {
        var nodes = KS.SKILL_NODES.filter(function (n) { return n.branch === br.k; });
        return '<div class="skill-branch"><div class="skill-branch-title">' + br.title + '</div>' + nodes.map(function (n, idx) {
          var unlocked = !!state.meta.skills[n.id];
          var reqMet = !n.req || !!state.meta.skills[n.req];
          var conn = idx > 0 ? '<div class="skill-connector ' + (reqMet ? 'active' : '') + '"></div>' : '';
          return conn + '<button class="skill-node ' + (unlocked ? 'unlocked' : reqMet ? '' : 'locked') + '" data-skill="' + n.id + '">' +
            '<strong>' + n.name + '</strong><span>' + n.desc + (unlocked ? ' ✓' : ' • ' + n.cost + ' 🪙') + '</span></button>';
        }).join('') + '</div>';
      }).join('') + '</div>';
      container.querySelectorAll('.skill-node').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.dataset.skill;
          var n = KS.SKILL_NODES.find(function (x) { return x.id === id; });
          if (state.meta.skills[id]) return;
          if (n.req && !state.meta.skills[n.req]) { audio.error(); showToast('افتح المهارة السابقة أولاً'); return; }
          if (state.gold < n.cost) { audio.error(); showToast('الذهب غير كافٍ'); return; }
          state.gold -= n.cost;
          state.meta.skills[id] = true;
          audio.upgrade();
          showToast('تم تفعيل ' + n.name + ' (' + n.desc + ')');
          updateHUD();
          renderKingdomModal();
        });
      });
    } else if (state.activeKingdomTab === 'advisors') {
      container.innerHTML = '<div class="adv-list">' + KS.ADVISORS.map(function (a) {
        var lv = state.meta.advisors[a.id] || 0;
        var cost = a.baseCost + lv * 55;
        return '<div class="adv-card"><div class="adv-info"><strong>' + a.icon + ' ' + a.name + ' (م' + lv + ')</strong><span>' + a.role + '</span></div>' +
          '<button class="gi-action-btn" data-adv="' + a.id + '">' + (lv ? 'ترقية ' : 'تعيين ') + cost + '</button></div>';
      }).join('') + '</div>';
      container.querySelectorAll('[data-adv]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.dataset.adv;
          var a = KS.ADVISORS.find(function (x) { return x.id === id; });
          var lv = state.meta.advisors[id] || 0;
          var cost = a.baseCost + lv * 55;
          if (state.gold < cost) { audio.error(); showToast('الذهب غير كافٍ'); return; }
          state.gold -= cost;
          state.meta.advisors[id] = lv + 1;
          audio.upgrade();
          showToast(a.name + ' ارتقى إلى م' + (lv + 1));
          updateHUD();
          renderKingdomModal();
        });
      });
    } else {
      container.innerHTML = '<div class="adv-list">' + KS.TEMPLE_BOOSTS.map(function (tb) {
        var rem = Math.ceil(state.meta.boostTimers[tb.id] || 0);
        return '<div class="adv-card"><div class="adv-info"><strong>' + tb.icon + ' ' + tb.name + '</strong><span>' + tb.desc + (rem > 0 ? ' • فعّال ' + rem + 'ث' : '') + '</span></div>' +
          '<button class="gi-action-btn ' + (rem > 0 ? 'equipped' : '') + '" data-boost="' + tb.id + '">' + (rem > 0 ? 'تمديد ' : 'تفعيل ') + tb.cost + '</button></div>';
      }).join('') + '</div>';
      container.querySelectorAll('[data-boost]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.dataset.boost;
          var tb = KS.TEMPLE_BOOSTS.find(function (x) { return x.id === id; });
          if (state.gold < tb.cost) { audio.error(); showToast('الذهب غير كافٍ'); return; }
          state.gold -= tb.cost;
          state.meta.boostTimers[id] = (state.meta.boostTimers[id] || 0) + tb.duration;
          audio.warcry();
          showToast('تم تفعيل ' + tb.name);
          updateHUD();
          renderKingdomModal();
        });
      });
    }
  }

  /* ---- Castle Info & Selectable Themes Modal ---- */
  function openCastleInfoModal(cid) {
    if (cid < 0) return;
    closeAllModals();
    state.radialId = -1;
    state.infoCastleId = cid;
    var o = continent.owner[cid];
    var isPlayer = o === CG.OWNER_PLAYER;
    var isKnown = isPlayer || continent.scouted[cid] === 1;
    var lv = continent.level[cid];
    var gRate = KS.castleGoldRate(lv);
    var tRate = KS.castleTroopRate(lv);
    document.getElementById('ci-title').textContent = continent.getName(cid);
    document.getElementById('ci-owner').textContent = FACTIONS[o].name;
    document.getElementById('ci-level').textContent = 'م ' + lv + ' من ' + KS.MAX_CASTLE_LEVEL;
    document.getElementById('ci-troops').textContent = isKnown ? KS.formatCompact(Math.floor(continent.troops[cid]), true) : '?';
    document.getElementById('ci-coords').textContent = Math.round(continent.x[cid] + continent.halfW) + ' ; ' + Math.round(continent.z[cid] + continent.halfD);
    var grEl = document.getElementById('ci-gold-rate');
    var trEl = document.getElementById('ci-troop-rate');
    var dfEl = document.getElementById('ci-defense');
    if (grEl) grEl.innerHTML = '<bdi dir="ltr">' + KS.formatRate(gRate) + '</bdi> / ث';
    if (trEl) trEl.innerHTML = '<bdi dir="ltr">+' + KS.formatRate(tRate) + '</bdi> / ث';
    if (dfEl) dfEl.innerHTML = '<bdi dir="ltr">+' + KS.formatCompact(KS.castleDefenseBonusPct(lv), true) + '%</bdi>';

    var tg = document.getElementById('theme-grid');
    tg.innerHTML = KS.CASTLE_THEMES.map(function (th) {
      return '<button class="theme-btn ' + (state.meta.castleTheme === th.id ? 'active' : '') + '" data-theme="' + th.id + '">' +
        '<span class="theme-swatch" style="background:' + th.color + '"></span>' + th.name + '</button>';
    }).join('');
    tg.querySelectorAll('.theme-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.meta.castleTheme = b.dataset.theme;
        audio.select();
        refreshLOD(true);
        openCastleInfoModal(cid);
        showToast('تم تطبيق المظهر على قلاع مملكتك!');
      });
    });

    var upgBtn = document.getElementById('ci-upgrade-btn');
    if (isPlayer) {
      upgBtn.classList.remove('hidden');
      if (lv < KS.MAX_CASTLE_LEVEL) {
        var uc = KS.upgradeCostForLevel(lv);
        upgBtn.disabled = false;
        upgBtn.textContent = 'ترقية إلى م' + (lv + 1) + ' (' + KS.formatCompact(uc, true) + ' 🪙)';
      } else {
        upgBtn.disabled = true;
        upgBtn.textContent = 'وصلت للمستوى الأقصى (' + KS.MAX_CASTLE_LEVEL + ')';
      }
    } else {
      upgBtn.classList.add('hidden');
    }
    castleInfoOverlay.classList.remove('hidden');
  }

  /* ---- Searchable, Sortable Cities / Castles List Modal ---- */
  function openCitiesModal() {
    closeAllModals();
    state.radialId = -1;
    renderCitiesModal();
    citiesOverlay.classList.remove('hidden');
  }

  function renderCitiesModal() {
    var owned = [];
    var q = (state.citiesQuery || '').trim().toLowerCase();
    for (var i = 0; i < TOTAL; i++) {
      if (continent.owner[i] !== CG.OWNER_PLAYER) continue;
      var nm = continent.getName(i);
      if (q && nm.toLowerCase().indexOf(q) === -1 && String(i).indexOf(q) === -1) continue;
      owned.push({ id: i, name: nm, level: continent.level[i], troops: Math.floor(continent.troops[i]), type: continent.type[i] });
    }
    if (state.citiesSort === 'level') owned.sort(function (a, b) { return b.level - a.level || b.troops - a.troops; });
    else if (state.citiesSort === 'troops') owned.sort(function (a, b) { return b.troops - a.troops; });
    else owned.sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });

    document.getElementById('cities-count').textContent = String(state.countsByOwner[CG.OWNER_PLAYER]);
    var listEl = document.getElementById('cities-list');
    listEl.innerHTML = owned.slice(0, 60).map(function (c) {
      var tLabel = c.type === 3 ? 'عاصمة' : c.type === 2 ? 'حصن' : c.type === 1 ? 'مدينة' : 'برج';
      return '<div class="city-row" data-jump="' + c.id + '">' +
        '<div><strong>' + c.name + '</strong><small>' + tLabel + ' • م' + c.level + '/' + KS.MAX_CASTLE_LEVEL + ' • 🪙' + KS.formatRate(KS.castleGoldRate(c.level)) + '</small></div>' +
        '<div class="cr-right"><span>⚔️ ' + KS.formatCompact(c.troops, true) + '</span><small>انتقال ◂</small></div></div>';
    }).join('');
    listEl.querySelectorAll('.city-row').forEach(function (row) {
      row.addEventListener('click', function () {
        var id = Number(row.dataset.jump);
        cam.goalTx = continent.x[id];
        cam.goalTz = continent.z[id];
        cam.goalDist = 48;
        state.selectedId = id;
        state.radialId = id;
        closeAllModals();
        clampCamTarget();
        audio.select();
        refreshLOD(true);
        updateHUD();
      });
    });
  }

  /* ---- Pointer Picking via Spatial Hash Grid ---- */
  var raycaster = new THREE.Raycaster();
  var pointerNdc = new THREE.Vector2();
  var groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.5);

  function pickWorldPoint(clientX, clientY) {
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    var out = new THREE.Vector3();
    return raycaster.ray.intersectPlane(groundPlane, out);
  }

  function pickCastleAt(clientX, clientY) {
    var pt = pickWorldPoint(clientX, clientY);
    if (!pt) return -1;
    var cc = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((pt.x + continent.halfW) / continent.cellW)));
    var cr = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((pt.z + continent.halfD) / continent.cellD)));
    var bestId = -1;
    var bestD = cam.dist > 540 ? 44 : 11.5;
    for (var dr = -1; dr <= 1; dr++) {
      var nr = cr + dr; if (nr < 0 || nr >= continent.gridRows) continue;
      for (var dc = -1; dc <= 1; dc++) {
        var nc = cc + dc; if (nc < 0 || nc >= continent.gridCols) continue;
        var list = continent.buckets[nr * continent.gridCols + nc];
        for (var i = 0; i < list.length; i++) {
          var id = list[i];
          var d = Math.hypot(continent.x[id] - pt.x, continent.z[id] - pt.z);
          if (d < bestD) { bestD = d; bestId = id; }
        }
      }
    }
    return bestId;
  }

  /* ---- Touch & Mouse Controls ---- */
  var draggingCam = false;
  var lastPX = 0, lastPY = 0, downPX = 0, downPY = 0;
  var activePointers = {};
  var lastPinchDist = 0;

  canvas.addEventListener('pointerdown', function (e) {
    if (state.mode !== 'playing') return;
    audio.unlock();
    activePointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var pKeys = Object.keys(activePointers);
    if (pKeys.length === 2) {
      draggingCam = false;
      var p1 = activePointers[pKeys[0]], p2 = activePointers[pKeys[1]];
      lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      return;
    }
    downPX = lastPX = e.clientX;
    downPY = lastPY = e.clientY;
    // Dragging always pans camera smoothly (sweep/drag-to-attack gesture removed in v3.4.0)
    draggingCam = true;
  });

  canvas.addEventListener('pointermove', function (e) {
    if (state.mode !== 'playing') return;
    if (activePointers[e.pointerId]) activePointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var pKeys = Object.keys(activePointers);
    if (pKeys.length === 2) {
      var p1 = activePointers[pKeys[0]], p2 = activePointers[pKeys[1]];
      var pd = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (lastPinchDist > 5) { cam.goalDist *= lastPinchDist / Math.max(5, pd); clampCamTarget(); }
      lastPinchDist = pd;
      return;
    }
    if (draggingCam) {
      var dx = e.clientX - lastPX, dy = e.clientY - lastPY;
      var panSpeed = cam.dist * 0.0022;
      var sinY = Math.sin(cam.yaw), cosY = Math.cos(cam.yaw);
      cam.goalTx -= (dx * cosY + dy * sinY) * panSpeed;
      cam.goalTz -= (-dx * sinY + dy * cosY) * panSpeed;
      clampCamTarget();
    }
    lastPX = e.clientX; lastPY = e.clientY;
  });

  function onPointerEnd(e) {
    delete activePointers[e.pointerId];
    if (state.mode !== 'playing') return;
    var moved = Math.hypot(e.clientX - downPX, e.clientY - downPY);
    if (moved < 12) {
      var hit = pickCastleAt(e.clientX, e.clientY);
      if (hit >= 0) {
        state.radialId = hit;
        if (continent.owner[hit] === CG.OWNER_PLAYER) state.selectedId = hit;
        else state.targetId = hit;
        audio.select();
        gestureHint.classList.add('hide');
        refreshLOD(true);
        updateHUD();
      } else {
        state.radialId = -1;
        refreshLOD(true);
      }
    }
    draggingCam = false;
  }
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);

  canvas.addEventListener('wheel', function (e) {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    cam.goalDist *= e.deltaY > 0 ? 1.14 : 0.88;
    clampCamTarget();
  }, { passive: false });

  /* ---- Minimap Jump ---- */
  var draggingMini = false;
  function jumpFromMinimap(clientX, clientY) {
    var rect = minimapCanvas.getBoundingClientRect();
    var u = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    var v = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    cam.goalTx = (u - 0.5) * continent.worldW;
    cam.goalTz = (v - 0.5) * continent.worldD;
    clampCamTarget();
  }
  minimapCanvas.addEventListener('pointerdown', function (e) { e.stopPropagation(); draggingMini = true; jumpFromMinimap(e.clientX, e.clientY); });
  window.addEventListener('pointermove', function (e) { if (draggingMini) jumpFromMinimap(e.clientX, e.clientY); });
  window.addEventListener('pointerup', function () { draggingMini = false; });

  worldPinsLayer.addEventListener('click', function (e) {
    var btn = e.target.closest('.world-pin[data-cap-id]');
    if (!btn) return;
    e.stopPropagation();
    var cid = Number(btn.dataset.capId);
    if (cid < 0) return;
    state.radialId = cid;
    if (continent.owner[cid] === CG.OWNER_PLAYER) state.selectedId = cid;
    else state.targetId = cid;
    audio.select();
    refreshLOD(true);
    updateRadialMenuPosition();
    updateHUD();
  });

  /* ---- UI Button Bindings ---- */
  document.querySelectorAll('.diff-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.diff-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.diff = btn.dataset.diff;
      audio.click();
    });
  });

  document.getElementById('btn-play').addEventListener('click', function () { resetMatch(false); });
  document.getElementById('btn-replay').addEventListener('click', function () { resetMatch(false); });
  document.getElementById('btn-restart-pause').addEventListener('click', function () { resetMatch(false); });
  document.getElementById('btn-resume').addEventListener('click', function () { state.mode = 'playing'; pauseOverlay.classList.add('hidden'); audio.click(); });
  document.getElementById('btn-menu').addEventListener('click', function () {
    pauseOverlay.classList.add('hidden'); hudTop.classList.add('hidden'); hudBottom.classList.add('hidden');
    setMinimapOpen(false); gestureHint.classList.add('hidden'); cityCard.classList.add('hidden');
    radialMenu.classList.add('hidden'); worldHud.classList.add('hidden'); worldPinsLayer.classList.add('hidden');
    dangerVignette.classList.add('hidden'); dangerAlert.classList.add('hidden');
    closeAllModals();
    titleScreen.classList.remove('hidden'); state.mode = 'title'; audio.click();
  });
  document.getElementById('btn-pause').addEventListener('click', function () {
    if (state.mode === 'playing') { state.mode = 'paused'; pauseOverlay.classList.remove('hidden'); audio.click(); }
  });

  btnSpeed.addEventListener('click', function () {
    state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
    btnSpeed.textContent = state.speed + '×';
    btnSpeed.classList.toggle('active', state.speed > 1);
    audio.click();
  });
  document.getElementById('btn-rotate').addEventListener('click', function () { cam.goalYaw += Math.PI * 0.5; audio.click(); });
  btnSound.addEventListener('click', function () { btnSound.textContent = audio.toggle() ? '🔊' : '🔇'; });

  document.getElementById('btn-jump-capital').addEventListener('click', function () {
    var capId = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
    cam.goalTx = continent.x[capId]; cam.goalTz = continent.z[capId]; cam.goalDist = 82; clampCamTarget(); audio.click();
    setMinimapOpen(false);
  });
  document.getElementById('btn-jump-front').addEventListener('click', function () {
    var found = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
    for (var i = 0; i < 400; i++) {
      var rid = Math.floor(Math.random() * TOTAL);
      if (continent.owner[rid] !== CG.OWNER_PLAYER) continue;
      var nbrs = continent.neighborIds.subarray(continent.neighborOffsets[rid], continent.neighborOffsets[rid + 1]);
      for (var k = 0; k < nbrs.length; k++) {
        if (continent.owner[nbrs[k]] !== CG.OWNER_PLAYER) { found = rid; break; }
      }
      if (found) break;
    }
    cam.goalTx = continent.x[found]; cam.goalTz = continent.z[found]; cam.goalDist = 64; clampCamTarget(); audio.click();
    cam.goalTx = continent.x[found]; cam.goalTz = continent.z[found]; cam.goalDist = 82; clampCamTarget(); audio.click();
    setMinimapOpen(false);
    showToast('الانتقال إلى خط الجبهة');
  });
  document.getElementById('btn-jump-world').addEventListener('click', function () {
    var capId = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
    if (cam.goalDist > 1200) { cam.goalTx = continent.x[capId]; cam.goalTz = continent.z[capId]; cam.goalDist = 82; }
    else { cam.goalTx = 0; cam.goalTz = 0; cam.goalDist = getWorldOverviewDist(); }
    clampCamTarget(); audio.click();
    setMinimapOpen(false);
  });

  btnToggleMinimap.addEventListener('click', function (e) {
    e.stopPropagation();
    setMinimapOpen(!state.minimapOpen);
    audio.click();
  });
  document.getElementById('btn-close-minimap').addEventListener('click', function () {
    setMinimapOpen(false);
    audio.click();
  });
  minimapBackdrop.addEventListener('click', function () { setMinimapOpen(false); });
  dangerAlert.addEventListener('click', function () {
    var tid = state.dangerTargetId;
    if (tid >= 0) {
      cam.goalTx = continent.x[tid]; cam.goalTz = continent.z[tid]; cam.goalDist = 82;
      state.selectedId = tid;
      clampCamTarget();
      audio.select();
    }
  });

  // Radial 3-Hexagonal Action Menu Bindings
  document.getElementById('rad-scout').addEventListener('click', function (e) {
    e.stopPropagation();
    var tid = state.radialId;
    if (tid < 0 || continent.owner[tid] === CG.OWNER_PLAYER) return;
    var src = findBestPlayerSource(tid);
    if (src < 0) { audio.error(); showToast('لا توجد قلعة قريبة لإرسال كشافة'); return; }
    spawnArmy(src, tid, 1, false, true);
    state.radialId = -1;
    state.targetId = tid;
    var sSec = estimateTravelSeconds(src, tid, true);
    showToast('تم إرسال كشافة سريع (~' + sSec.toFixed(1) + 'ث)!');
    refreshLOD(true);
  });
  document.getElementById('rad-attack').addEventListener('click', function (e) {
    e.stopPropagation();
    var id = state.radialId;
    if (id < 0) return;
    if (continent.owner[id] !== CG.OWNER_PLAYER) {
      var src = findBestPlayerSource(id);
      if (src < 0) { audio.error(); showToast('لا توجد قلعة قريبة للهجوم'); return; }
      openPreAttack(src, id);
    } else {
      var tgt = findNearbyEnemy(id);
      if (tgt < 0) { showToast('لا يوجد خصم مجاور حالياً'); return; }
      openPreAttack(id, tgt);
    }
  });
  document.getElementById('rad-info').addEventListener('click', function (e) {
    e.stopPropagation();
    if (state.radialId >= 0) openCastleInfoModal(state.radialId);
  });

  // Pre-Attack Slider & Actions
  document.getElementById('close-preattack').addEventListener('click', function () { preattackOverlay.classList.add('hidden'); });
  document.getElementById('pa-slider').addEventListener('input', updatePreAttackPreview);
  document.querySelectorAll('.pa-qbtn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var slider = document.getElementById('pa-slider');
      var max = parseInt(slider.max, 10) || 1;
      slider.value = btn.dataset.val ? btn.dataset.val : String(Math.max(1, Math.round(max * parseFloat(btn.dataset.pct))));
      updatePreAttackPreview();
      audio.click();
    });
  });
  document.getElementById('pa-confirm-btn').addEventListener('click', function () {
    var src = state.preattackCtx.srcId;
    var tgt = state.preattackCtx.tgtId;
    var val = getPreAttackSendValue();
    var isScout = continent.owner[tgt] !== CG.OWNER_PLAYER && val === 1;
    spawnArmy(src, tgt, val, false, isScout);
    preattackOverlay.classList.add('hidden');
    state.selectedId = src;
    state.targetId = tgt;
    refreshLOD(true);
    updateHUD();
    showToast(isScout ? 'تم إرسال كشافة سريع!' : 'انطلقت القوة (' + KS.formatCompact(val, true) + ') نحو الهدف!');
  });

  // Bottom-Left Hex One-Tap Quick-Switch Loadout Button
  hexLoadoutBtn.addEventListener('click', function () {
    var order = KS.LOADOUT_META.map(function (m) { return m.id; });
    var idx = order.indexOf(state.meta.activeLoadout);
    state.meta.activeLoadout = order[(idx + 1) % order.length];
    updateHexLoadoutBtn();
    audio.select();
    var m = KS.LOADOUT_META[(idx + 1) % order.length];
    showToast('تم تبديل الطقم إلى: ' + m.icon + ' ' + m.label);
  });

  // Bottom Dock Buttons
  document.getElementById('btn-open-equip').addEventListener('click', function () { openEquipmentModal(); audio.click(); });
  document.getElementById('close-equipment').addEventListener('click', function () { equipmentOverlay.classList.add('hidden'); if (heroViewer) heroViewer.stop(); });
  document.getElementById('btn-open-kingdom').addEventListener('click', function () { openKingdomModal('skills'); audio.click(); });
  document.getElementById('close-kingdom').addEventListener('click', function () { kingdomOverlay.classList.add('hidden'); });
  document.querySelectorAll('.k-tab').forEach(function (t) {
    t.addEventListener('click', function () { state.activeKingdomTab = t.dataset.tab; renderKingdomModal(); audio.click(); });
  });
  document.getElementById('btn-open-cities').addEventListener('click', function () { openCitiesModal(); audio.click(); });
  document.getElementById('close-cities').addEventListener('click', function () { citiesOverlay.classList.add('hidden'); });
  document.getElementById('cities-search').addEventListener('input', function (e) { state.citiesQuery = e.target.value; renderCitiesModal(); });
  document.querySelectorAll('.sort-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.sort-btn').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      state.citiesSort = b.dataset.sort;
      renderCitiesModal();
    });
  });

  document.getElementById('btn-collect-tax').addEventListener('click', function () {
    var rem = getTaxRemainingMs();
    if (rem > 0) {
      audio.error();
      showToast('الجباية القادمة بعد ' + formatCountdownHMS(rem));
      updateTaxButton();
      return;
    }
    var amt = Math.floor(state.gold * 0.10);
    setTaxNextAt(Date.now() + TAX_COOLDOWN_MS);
    state.gold += amt;
    state.totalGold += amt;
    if (amt > 0) spawnFloatingCoins(amt);
    audio.upgrade();
    updateHUD();
    showToast('تم جمع جباية 10%: +' + KS.formatCompact(amt, true) + ' ذهب (تعود بعد 12 ساعة)');
  });

  document.querySelectorAll('.pct-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.pct-btn').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      state.sendPct = parseFloat(btn.dataset.pct);
      audio.click();
    });
  });

  btnWarcry.addEventListener('click', function () {
    if (state.warcryCooldown > 0 || state.warcryTimer > 0) return;
    state.warcryTimer = 10;
    state.warcryCooldown = 34;
    audio.warcry();
    spawnShockwave(continent.x[0], continent.y[0], continent.z[0], '#ffe066', 24);
    showToast('نداء النصر! سرعة وهجوم مضاعف');
  });

  btnCityInfo.addEventListener('click', function () {
    if (state.selectedId >= 0) openCastleInfoModal(state.selectedId);
  });
  document.getElementById('close-castle-info').addEventListener('click', function () { castleInfoOverlay.classList.add('hidden'); });
  document.getElementById('ci-upgrade-btn').addEventListener('click', function () {
    var sid = state.infoCastleId;
    if (sid < 0 || continent.owner[sid] !== CG.OWNER_PLAYER || continent.level[sid] >= KS.MAX_CASTLE_LEVEL) return;
    var cost = KS.upgradeCostForLevel(continent.level[sid]);
    if (state.gold < cost) { audio.error(); showToast('الذهب غير كافٍ'); return; }
    state.gold -= cost;
    continent.level[sid]++;
    recountAll();
    audio.upgrade();
    spawnShockwave(continent.x[sid], continent.y[sid], continent.z[sid], '#ffe066', 9);
    refreshLOD(true);
    openCastleInfoModal(sid);
    updateHUD();
  });

  btnCityUpgrade.addEventListener('click', function () {
    var sid = state.selectedId;
    if (sid < 0 || continent.owner[sid] !== CG.OWNER_PLAYER || continent.level[sid] >= KS.MAX_CASTLE_LEVEL) return;
    var cost = KS.upgradeCostForLevel(continent.level[sid]);
    if (state.gold < cost) { audio.error(); return; }
    state.gold -= cost;
    continent.level[sid]++;
    recountAll();
    audio.upgrade();
    spawnShockwave(continent.x[sid], continent.y[sid], continent.z[sid], '#ffe066', 9);
    refreshLOD(true);
    updateHUD();
  });

  /* ---- Resize Handler ---- */
  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ---- Main Smooth Animation Loop ---- */
  var lastTime = performance.now();
  var clockT = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    var rawDt = Math.max(0, Math.min(0.05, (now - lastTime) * 0.001));
    lastTime = now;
    clockT += rawDt;

    oceanObj.material.uniforms.uTime.value = clockT;
    if (sharedMats.dashTex) sharedMats.dashTex.offset.x -= rawDt * 0.35;

    for (var s = 0; s < detailPool.length; s++) {
      var sl = detailPool[s];
      if (!sl.group.visible) continue;
      sl.flag.rotation.y = Math.sin(clockT * 4.2 + s * 0.9) * 0.24;
      if (sl.halo) sl.halo.rotation.z = clockT * 0.7;
      if (sl.flame.visible) {
        var fsc = 1.05 + Math.sin(clockT * 11 + s) * 0.14;
        sl.flame.scale.set(fsc, fsc * 1.25, 1);
      }
    }

    if (targetHexOutline.visible) {
      targetHexOutline.rotation.y = Math.sin(clockT * 2.5) * 0.08;
    }

    for (var pi = state.particles.length - 1; pi >= 0; pi--) {
      var p = state.particles[pi];
      p.life += rawDt;
      if (p.life >= p.maxLife) { fxGroup.remove(p.sprite); p.sprite.material.dispose(); state.particles.splice(pi, 1); continue; }
      p.vy -= 9.5 * rawDt;
      p.sprite.position.x += p.vx * rawDt;
      p.sprite.position.y += p.vy * rawDt;
      p.sprite.position.z += p.vz * rawDt;
      var t = p.life / p.maxLife;
      p.sprite.material.opacity = 1 - t;
      p.sprite.scale.setScalar(p.startScale * (1 - t * 0.45));
    }

    for (var ari = state.arrows.length - 1; ari >= 0; ari--) {
      var ar = state.arrows[ari];
      ar.progress += ar.speed * rawDt;
      if (ar.progress < 0) { ar.mesh.visible = false; continue; }
      if (ar.progress >= 1.0) { fxGroup.remove(ar.mesh); state.arrows.splice(ari, 1); continue; }
      ar.mesh.visible = true;
      var u = ar.progress;
      var px = ar.sx + (ar.ex - ar.sx) * u;
      var pz = ar.sz + (ar.ez - ar.sz) * u;
      var py = ar.sy + (ar.ey - ar.sy) * u + Math.sin(u * Math.PI) * ar.arc;
      var nu = Math.min(1, u + 0.05);
      var nx = ar.sx + (ar.ex - ar.sx) * nu;
      var nz = ar.sz + (ar.ez - ar.sz) * nu;
      var ny = ar.sy + (ar.ey - ar.sy) * nu + Math.sin(nu * Math.PI) * ar.arc;
      ar.mesh.position.set(px, py, pz);
      ar.mesh.lookAt(nx, ny, nz);
    }

    for (var si = state.shockwaves.length - 1; si >= 0; si--) {
      var sw = state.shockwaves[si];
      sw.life += rawDt;
      if (sw.life >= sw.maxLife) { fxGroup.remove(sw.mesh); sw.mesh.geometry.dispose(); sw.mesh.material.dispose(); state.shockwaves.splice(si, 1); continue; }
      var st = sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1 + st * sw.maxScale);
      sw.mesh.material.opacity = (1 - st) * 0.9;
    }

    if (state.mode === 'playing') {
      var simDt = rawDt * state.speed;
      state.elapsed += simDt;
      if (state.warcryTimer > 0) state.warcryTimer = Math.max(0, state.warcryTimer - simDt);
      else if (state.warcryCooldown > 0) state.warcryCooldown = Math.max(0, state.warcryCooldown - simDt);
      stepSimulation(simDt);
    }

    updateCamera(rawDt);
    updateDangerOverlay(rawDt);
    updateRadialMenuPosition();
    updateWorldOverlay();

    state.lodTimer += rawDt;
    if (state.lodTimer >= 0.14) { state.lodTimer = 0; refreshLOD(false); }

    state.hudTimer += rawDt;
    if (state.mode === 'playing' && state.hudTimer >= 0.25) { state.hudTimer = 0; updateHUD(); }

    state.minimapTimer += rawDt;
    if (state.mode === 'playing' && state.minimapTimer >= 0.35) { state.minimapTimer = 0; renderMinimap(); }

    renderer.render(scene, camera);
  }

  /* ---- Verification & Debug Helpers ---- */
  window.__ARSH_DEBUG__ = {
    getStats: function () {
      return {
        totalCastles: continent.count,
        playerCastles: state.countsByOwner[CG.OWNER_PLAYER],
        countsByOwner: state.countsByOwner.slice(),
        mode: state.mode,
        camDist: Math.round(cam.dist),
        activeArmies: state.armies.length,
        detailSlotsVisible: detailPool.filter(function (s) { return s.group.visible; }).length,
        scoutedCount: continent.scouted.reduce(function (a, b) { return a + b; }, 0),
        bridges: (continent.bridges || []).length,
        loadout: state.meta.activeLoadout,
        bonuses: getTotals(),
        worldW: continent.worldW,
        worldD: continent.worldD,
        capitalIds: continent.capitalIndices,
      };
    },
    getKingdomCounts: function () {
      recountAll();
      return {
        total: continent.count,
        countsByOwner: state.countsByOwner.slice(),
        troopsByOwner: state.troopsByOwner.slice(),
      };
    },
    getDistantEnemyInfo: function () {
      var eid = continent.capitalIndices[CG.OWNER_CRIMSON];
      var dist = Math.hypot(continent.x[eid] - continent.x[0], continent.z[eid] - continent.z[0]);
      return {
        srcId: 0,
        tgtId: eid,
        tgtName: continent.getName(eid),
        isNeighbor: isNeighbor(0, eid),
        dist: Math.round(dist),
        attackSec: Number(estimateTravelSeconds(0, eid, false).toFixed(1)),
        scoutSec: Number(estimateTravelSeconds(0, eid, true).toFixed(1)),
      };
    },
    openPreAttackDistant: function (val) {
      var eid = continent.capitalIndices[CG.OWNER_CRIMSON];
      state.selectedId = 0;
      openPreAttack(0, eid, val || 50);
      return {
        srcId: 0,
        tgtId: eid,
        isNeighbor: isNeighbor(0, eid),
        attackSec: Number(estimateTravelSeconds(0, eid, false).toFixed(1)),
        scoutSec: Number(estimateTravelSeconds(0, eid, true).toFixed(1)),
      };
    },
    launchDistantAttackAndScout: function () {
      var cId = continent.capitalIndices[CG.OWNER_CRIMSON];
      var eId = continent.capitalIndices[CG.OWNER_EMERALD];
      state.selectedId = 0;
      state.targetId = cId;
      var okAtk = spawnArmy(0, cId, 55, true, false);
      var okSct = spawnArmy(0, eId, 1, true, true);
      // Advance visual progress slightly so armies & timers sit clearly along the arched chevron routes!
      state.armies.forEach(function (a) {
        a.elapsed = a.duration * 0.34;
        a.progress = 0.34;
      });
      cam.tx = cam.goalTx = 0;
      cam.tz = cam.goalTz = 0;
      cam.dist = cam.goalDist = getWorldOverviewDist();
      cam.yaw = cam.goalYaw = 0;
      cam.pitch = cam.goalPitch = 1.06;
      state.radialId = -1;
      closeAllModals();
      stepSimulation(0.016);
      refreshLOD(true); renderMinimap(); updateCamera(0.016); camera.updateMatrixWorld(); updateWorldOverlay(); updateRadialMenuPosition();
      renderer.render(scene, camera);
      return {
        okAtk: okAtk,
        okSct: okSct,
        activeArmies: state.armies.length,
        crimsonDist: Math.round(Math.hypot(continent.x[cId] - continent.x[0], continent.z[cId] - continent.z[0])),
        attackSec: Number(estimateTravelSeconds(0, cId, false).toFixed(1)),
        scoutSec: Number(estimateTravelSeconds(0, eId, true).toFixed(1)),
      };
    },
    stepSimSeconds: function (secs) {
      var dt = 0.1;
      var steps = Math.round(secs / dt);
      for (var i = 0; i < steps; i++) stepSimulation(dt);
      return { countsByOwner: state.countsByOwner.slice(), troopsByOwner: state.troopsByOwner.slice() };
    },
    setCamera: function (tx, tz, dist, yaw, pitch) {
      cam.tx = cam.goalTx = tx;
      cam.tz = cam.goalTz = tz;
      cam.dist = cam.goalDist = dist;
      if (typeof yaw === 'number') cam.yaw = cam.goalYaw = yaw;
      if (typeof pitch === 'number') cam.pitch = cam.goalPitch = pitch;
      refreshLOD(true); renderMinimap(); updateCamera(0.016); updateWorldOverlay(); updateRadialMenuPosition();
      renderer.render(scene, camera);
    },
    startPlaying: function () { resetMatch(false); },
    openRadialOnEnemy: function () {
      var tgt = state.targetId >= 0 ? state.targetId : findNearbyEnemy(state.selectedId >= 0 ? state.selectedId : 0);
      if (tgt >= 0) {
        state.radialId = tgt;
        state.targetId = tgt;
        var src = findBestPlayerSource(tgt);
        if (src >= 0 && continent.troops[src] >= 8) {
          var tgt2 = findNearbyEnemy(src);
          if (tgt2 >= 0 && tgt2 !== tgt) spawnArmy(src, tgt2, 9, true, false);
          else spawnArmy(src, tgt, 8, true, false);
        }
        cam.tx = cam.goalTx = continent.x[tgt];
        cam.tz = cam.goalTz = continent.z[tgt];
        cam.dist = cam.goalDist = 48;
        refreshLOD(true); updateCamera(0.016); updateRadialMenuPosition(); renderer.render(scene, camera);
      }
      return tgt;
    },
    scoutTarget: function () {
      var tid = state.targetId >= 0 ? state.targetId : findNearbyEnemy(state.selectedId >= 0 ? state.selectedId : 0);
      var src = tid >= 0 ? findBestPlayerSource(tid) : -1;
      if (src >= 0 && tid >= 0) {
        continent.scouted[tid] = 1; // Also mark immediately for instant UI badge verification if needed
        spawnArmy(src, tid, 1, false, true);
        refreshLOD(true);
      }
      return { src: src, tid: tid };
    },
    openPreAttackDemo: function (val) {
      var src = state.selectedId >= 0 ? state.selectedId : 0;
      var tgt = state.targetId >= 0 ? state.targetId : findNearbyEnemy(src);
      if (src >= 0 && tgt >= 0) {
        continent.scouted[tgt] = 1;
        continent.troops[tgt] = 35;
        openPreAttack(src, tgt, val || 10);
      }
    },
    openEquipment: function () { openEquipmentModal(); },
    openKingdom: function (tab) { openKingdomModal(tab || 'skills'); },
    openCities: function () { openCitiesModal(); },
    closeModals: function () { closeAllModals(); },
    collectTax: function () { document.getElementById('btn-collect-tax').click(); },
    goWorldOverview: function () {
      cam.tx = cam.goalTx = 0; cam.tz = cam.goalTz = 0; cam.dist = cam.goalDist = getWorldOverviewDist();
      cam.yaw = cam.goalYaw = 0; cam.pitch = cam.goalPitch = 1.06;
      state.radialId = -1;
      refreshLOD(true); renderMinimap(); updateCamera(0.016); camera.updateMatrixWorld(); updateWorldOverlay(); updateRadialMenuPosition();
      renderer.render(scene, camera);
    },
    getEconomyInfo: function (id) {
      var cid = typeof id === 'number' ? id : 0;
      var maxLv = 1;
      for (var i = 0; i < TOTAL; i++) if (continent.level[i] > maxLv) maxLv = continent.level[i];
      var lv = continent.level[cid];
      return {
        castleId: cid,
        name: continent.getName(cid),
        level: lv,
        maxLevelAll: maxLv,
        maxCap: KS.MAX_CASTLE_LEVEL,
        gold: state.gold,
        playerGoldRate: state.goldRateByOwner[CG.OWNER_PLAYER],
        goldRate: KS.castleGoldRate(lv),
        troopRate: KS.castleTroopRate(lv),
        defBonusPct: KS.castleDefenseBonusPct(lv),
        defMult: Number(KS.castleDefenseMult(lv).toFixed(2)),
        troopCap: KS.castleTroopCap(continent.type[cid], lv),
        upgradeCost: KS.upgradeCostForLevel(lv),
        troops: continent.troops[cid],
        aiGold: state.aiGold.slice(),
      };
    },
    setCastleLevelAndGold: function (id, lv, goldAmt) {
      var cid = typeof id === 'number' ? id : 0;
      continent.level[cid] = Math.max(1, Math.min(KS.MAX_CASTLE_LEVEL, Math.floor(lv)));
      if (typeof goldAmt === 'number') state.gold = goldAmt;
      recountAll();
      refreshLOD(true);
      updateHUD();
      return this.getEconomyInfo(cid);
    },
    upgradeCastleNow: function (id) {
      state.selectedId = typeof id === 'number' ? id : 0;
      btnCityUpgrade.click();
      return this.getEconomyInfo(state.selectedId);
    },
    openCastleInfo: function (id) {
      openCastleInfoModal(typeof id === 'number' ? id : 0);
    },
    getMinCastleDist: function () {
      var minD = 1e9;
      var buckets = continent.buckets, cols = continent.gridCols, rows = continent.gridRows;
      for (var r = 0; r < rows; r++) {
        for (var col = 0; col < cols; col++) {
          var list = buckets[r * cols + col];
          for (var i = 0; i < list.length; i++) {
            var a = list[i];
            for (var dr = -1; dr <= 1; dr++) {
              var nr = r + dr; if (nr < 0 || nr >= rows) continue;
              for (var dc = -1; dc <= 1; dc++) {
                var nc = col + dc; if (nc < 0 || nc >= cols) continue;
                var nlist = buckets[nr * cols + nc];
                for (var j = 0; j < nlist.length; j++) {
                  var b = nlist[j];
                  if (b <= a) continue;
                  var d = Math.hypot(continent.x[a] - continent.x[b], continent.z[a] - continent.z[b]);
                  if (d < minD) minD = d;
                }
              }
            }
          }
        }
      }
      return Number(minD.toFixed(3));
    },
    getSpeedTable: function (srcId, tgtId) {
      var s = typeof srcId === 'number' ? srcId : 0;
      var t = typeof tgtId === 'number' ? tgtId : continent.capitalIndices[CG.OWNER_CRIMSON];
      var dist = Math.hypot(continent.x[t] - continent.x[s], continent.z[t] - continent.z[s]);
      var sizes = [1, 10, 50, 100, 500, 1000, 5000];
      var out = { dist: Math.round(dist), scoutSec: Number(estimateTravelSeconds(s, t, true, 1).toFixed(2)), bySize: {} };
      sizes.forEach(function (n) {
        out.bySize[n] = Number(estimateTravelSeconds(s, t, false, n).toFixed(2));
      });
      return out;
    },
    toggleMinimap: function (open) {
      setMinimapOpen(open);
      return state.minimapOpen;
    },
    triggerEnemyWarning: function (isScout) {
      var eid = continent.capitalIndices[CG.OWNER_CRIMSON];
      continent.troops[eid] = Math.max(continent.troops[eid], 80);
      spawnArmy(eid, 0, isScout ? 1 : 45, true, !!isScout);
      var last = state.armies[state.armies.length - 1];
      if (last) { last.elapsed = last.duration * 0.25; last.progress = 0.25; }
      stepSimulation(0.016);
      refreshLOD(true); updateCamera(0.016); renderer.render(scene, camera);
      return { dangerTimer: state.dangerTimer, dangerMsg: state.dangerMsg, activeArmies: state.armies.length };
    },
    getGems: function () { return state.gems; },
    addGems: function (n) { state.gems += Number(n) || 0; updateHUD(); if (!equipmentOverlay.classList.contains('hidden')) renderEquipmentModal(); return state.gems; },
    getEquipmentState: function () {
      var g = KS.gearById('w_blade');
      return {
        gems: state.gems,
        gold: state.gold,
        activeLoadout: state.meta.activeLoadout,
        ownedGear: Object.assign({}, state.meta.ownedGear),
        sampleBladeUpgCost: KS.gearUpgradeCost(g, state.meta.ownedGear.w_blade || 1),
        rareHelmetUnlock: { gems: KS.gearById('h_azure').gemCost, gold: KS.gearById('h_azure').cost },
        hero3DReady: !!heroViewer,
      };
    },
    captureGemsTest: function () {
      var nbrs = continent.neighborIds.subarray(continent.neighborOffsets[0], continent.neighborOffsets[1]);
      var tid = nbrs[0];
      var prevOwner = continent.owner[tid];
      var beforeGems = state.gems;
      continent.troops[tid] = 1;
      resolveArrival(CG.OWNER_PLAYER, tid, 15, false, false);
      updateHUD();
      return { tid: tid, prevOwner: prevOwner, beforeGems: beforeGems, afterGems: state.gems, gained: state.gems - beforeGems };
    },
    getRoadMeshCount: function () {
      return 0;
    },
    getTaxState: function () {
      var rem = getTaxRemainingMs();
      return {
        cooldownMs: TAX_COOLDOWN_MS,
        storageKey: TAX_STORAGE_KEY,
        nextAt: getTaxNextAt(),
        remainingMs: rem,
        countdown: formatCountdownHMS(rem),
        gold: state.gold,
        preview10Pct: Math.floor(state.gold * 0.10),
        btnDisabled: !!(document.getElementById('btn-collect-tax') && document.getElementById('btn-collect-tax').disabled),
      };
    },
    clearTaxCooldownForTest: function () {
      setTaxNextAt(0);
      updateHUD();
      return this.getTaxState();
    },
    getMountainRanges: function () {
      return (continent.mountainRanges || []).map(function (r) {
        return { id: r.id, biome: r.biome, halfWidth: r.halfWidth, height: r.height, points: r.pts.length };
      });
    },
    getMinMountainCastleMargin: function () {
      var minM = 1e9;
      for (var i = 0; i < TOTAL; i++) {
        var q = continent.queryMountainDistance(continent.x[i], continent.z[i]);
        if (q.margin < minM) minM = q.margin;
      }
      return Number(minM.toFixed(2));
    },
    auditRoute: function (fromId, toId) {
      var p = pathfinder.findPath(fromId, toId);
      return pathfinder.auditPathClearance(p, fromId, toId);
    },
    launchMountainBypassDemo: function () {
      // Pick a castle strictly behind west_shield from player capital (id=0) so path unmistakably wraps around ridge + castles!
      var tgtId = -1, bestD = 1e9;
      for (var k = 1; k < TOTAL; k++) {
        var d = Math.hypot(continent.x[k] - (-330), continent.z[k] - 110);
        if (d < bestD) { bestD = d; tgtId = k; }
      }
      continent.troops[0] = Math.max(continent.troops[0], 120);
      state.selectedId = 0;
      state.targetId = tgtId;
      spawnArmy(0, tgtId, 45, true, false);
      var last = state.armies[state.armies.length - 1];
      if (last) { last.elapsed = last.duration * 0.42; last.progress = 0.42; }
      var aud = pathfinder.auditPathClearance(last ? last.pathObj : pathfinder.findPath(0, tgtId), 0, tgtId);
      // Frame the whole player capital -> west_shield mountain ridge -> curved detour -> target cleanly!
      var midX = (continent.x[0] + continent.x[tgtId]) * 0.5 + 5;
      var midZ = (continent.z[0] + continent.z[tgtId]) * 0.5 + 10;
      cam.tx = cam.goalTx = midX;
      cam.tz = cam.goalTz = midZ;
      cam.dist = cam.goalDist = 470;
      cam.yaw = cam.goalYaw = 0.1;
      cam.pitch = cam.goalPitch = 1.24;
      state.radialId = -1;
      closeAllModals();
      stepSimulation(0.016);
      refreshLOD(true); renderMinimap(); updateCamera(0.016); updateWorldOverlay(); updateRadialMenuPosition();
      renderer.render(scene, camera);
      return { fromId: 0, toId: tgtId, toName: continent.getName(tgtId), audit: aud };
    },
  };

  resetMatch(true);
  requestAnimationFrame(animate);
})();
