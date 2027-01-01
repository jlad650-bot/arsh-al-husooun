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
  var introScreen = document.getElementById('intro-screen');
  var introBarFill = document.getElementById('intro-bar-fill');
  var introBarTrack = document.getElementById('intro-bar-track');
  var introPctEl = document.getElementById('intro-pct');
  var introStageEl = document.getElementById('intro-stage-text');
  var hudTop = document.getElementById('hud-top');
  var hudBottom = document.getElementById('hud-bottom');
  var topMinimapCard = document.getElementById('top-minimap-card');
  var minimapNavPop = document.getElementById('minimap-nav-pop');
  var btnPlayerAvatar = document.getElementById('btn-player-avatar');
  var avatarLoadoutDot = document.getElementById('avatar-loadout-dot');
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
  var endOverlay = document.getElementById('end-overlay');
  var goldEl = document.getElementById('gold-val');
  var gemsEl = document.getElementById('gems-val');
  var troopsEl = document.getElementById('troops-val');
  var castlesEl = document.getElementById('castles-val');
  var timerEl = document.getElementById('timer-val');
  var btnSoundEq = document.getElementById('btn-sound-eq');
  var capitalMarker = document.getElementById('capital-marker');
  var capitalMarkerArrow = document.getElementById('capital-marker-arrow');
  var capitalMarkerDist = document.getElementById('capital-marker-dist');

  // Modals
  var preattackOverlay = document.getElementById('preattack-overlay');
  var equipmentOverlay = document.getElementById('equipment-overlay');
  var castleInfoOverlay = document.getElementById('castle-info-overlay');
  var citiesOverlay = document.getElementById('cities-overlay');
  var guildsOverlay = document.getElementById('guilds-overlay');
  var rankingOverlay = document.getElementById('ranking-overlay');
  var seasonResetOverlay = document.getElementById('season-reset-overlay');
  var backpackOverlay = document.getElementById('backpack-overlay');
  var caveOverlay = document.getElementById('cave-overlay');
  var guildState = KS.loadGuildState();
  var seasonState = KS.loadSeasonState();
  var uiSocial = {
    guildTab: 'mine',
    editingGuild: false,
    confirmDisband: false,
    rankTab: 'kingdoms',
    draftEmblem: KS.GUILD_EMBLEMS[0],
    draftColor: KS.GUILD_COLORS[0],
    draftPrivacy: 'open',
  };
  var seasonCheckTimer = 0;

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
  // v4.3.0: filmic ACES tone mapping for richer, punchy cartoon colour (no blown highlights!)
  if ('ACESFilmicToneMapping' in THREE) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
  } else if ('NoToneMapping' in THREE) {
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
  }
  if ('SRGBColorSpace' in THREE) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#5589b5', 0.00013);

  var camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 1.5, 14000);
  var sunDir = new THREE.Vector3(0.58, 0.56, 0.42).normalize();

  var hemiLight = new THREE.HemisphereLight('#cfe8ff', '#5c7268', 0.98);
  scene.add(hemiLight);

  var sunLight = new THREE.DirectionalLight('#fff4d6', 1.6);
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
  sunLight.shadow.normalBias = 0.6; // v4.3.0 crisper self-shadowed cartoon relief
  scene.add(sunLight);
  scene.add(sunLight.target);

  var rimLight = new THREE.DirectionalLight('#80c8ff', 0.65);
  rimLight.position.set(-140, 85, -160);
  scene.add(rimLight);

  /* ---- Build Textures, Continent & Bridges ---- */
  var texPack = {
    stone: window.TextureFactory.createStoneTextures([198, 186, 162], '#8d806c', 'rgba(34,54,26,0.35)', 101),
    sandstone: window.TextureFactory.createStoneTextures([212, 174, 118], '#9e7a48', 'rgba(112,74,24,0.32)', 202),
    slate: window.TextureFactory.createStoneTextures([128, 134, 142], '#4d545e', 'rgba(24,34,44,0.38)', 303),
    terrainDetail: window.TextureFactory.createTerrainDetailTexture(),
    rockStrata: window.TextureFactory.createRockStrataTextures([158, 150, 138], [212, 204, 190], 707),
    waterfall: window.TextureFactory.createWaterfallTexture(),
    cloudPuff: window.TextureFactory.createCloudPuffTexture(),
    mist: window.TextureFactory.createMistTexture(),
    cobble: window.TextureFactory.createCobbleTexture(),
    contactShadow: window.TextureFactory.createContactShadowTexture(),
    dust: window.TextureFactory.createDustTexture(),
    sparkStar: window.TextureFactory.createSparkStarTexture(),
    shockwaveRing: window.TextureFactory.createShockwaveRingTexture(),
    castleHalo: window.TextureFactory.createCastleHaloTexture(),
    glow: window.TextureFactory.createGlowSprite('rgba(255,250,210,1)', 'rgba(255,175,45,0.68)', 'rgba(255,110,10,0)'),
    smoke: window.TextureFactory.createGlowSprite('rgba(215,210,200,0.68)', 'rgba(140,136,130,0.38)', 'rgba(80,76,72,0)'),
    spark: window.TextureFactory.createGlowSprite('rgba(255,255,220,1)', 'rgba(255,195,55,0.85)', 'rgba(255,90,0,0)'),
    particleDot: window.TextureFactory.createParticleDotTexture(),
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

  var riversObj = window.WorldBuilder.createRiversWater(continent, sunDir);
  scene.add(riversObj.group);

  var waterfallsObj = window.WorldBuilder.createWaterfalls(continent, texPack.waterfall, texPack.mist, texPack.rockStrata);
  scene.add(waterfallsObj.group);

  var natureObj = window.WorldBuilder.createContinentNature(continent, texPack.rockStrata);
  var natureGroup = natureObj.group;
  scene.add(natureGroup);

  var cloudsObj = window.WorldBuilder.createCloudsLayer(texPack.cloudPuff, continent);
  scene.add(cloudsObj.group);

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
  var selectHalo = new THREE.Group();
  var selectHaloGeo = new THREE.RingGeometry(3.4, 4.3, 6);
  selectHaloGeo.rotateX(-Math.PI / 2);
  var selectHaloMat = new THREE.MeshBasicMaterial({ color: '#9ee0ff', side: THREE.DoubleSide, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
  var selectHaloInner = new THREE.Mesh(selectHaloGeo, selectHaloMat);
  var selectAuraGeo = new THREE.PlaneGeometry(11.4, 11.4);
  selectAuraGeo.rotateX(-Math.PI / 2);
  var selectAuraMat = new THREE.MeshBasicMaterial({ map: texPack.castleHalo, color: '#3ea8ff', side: THREE.DoubleSide, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false });
  var selectAura = new THREE.Mesh(selectAuraGeo, selectAuraMat);
  selectAura.position.y = -0.04;
  selectHalo.add(selectAura, selectHaloInner);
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

  /* ---- Bounded Recycled Particle Pool (max 280 sprites — silky smooth on Android) ---- */
  var MAX_PARTICLES = 280;
  var particleScaleNow = 1.0; // v4.12.0: burst-count scale by graphics quality (set in applyGraphicsQuality)
  var particlePool = [];
  var particlePoolCursor = 0;
  for (var ppi = 0; ppi < MAX_PARTICLES; ppi++) {
    var pMat = new THREE.SpriteMaterial({
      map: texPack.sparkStar,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    var pSp = new THREE.Sprite(pMat);
    pSp.visible = false;
    pSp.renderOrder = 14;
    fxGroup.add(pSp);
    particlePool.push({
      sprite: pSp,
      active: false,
      kind: 'spark',
      vx: 0, vy: 0, vz: 0,
      grav: 9.5,
      drag: 0.0,
      life: 0,
      maxLife: 0.6,
      startScale: 1,
      endScale: 0.4,
      baseOpacity: 1,
    });
  }

  var MAX_SHOCKWAVES = 16;
  var shockwaveGeoShared = new THREE.PlaneGeometry(2.6, 2.6);
  shockwaveGeoShared.rotateX(-Math.PI / 2);
  var shockwavePool = [];
  var shockwaveCursor = 0;
  for (var swi = 0; swi < MAX_SHOCKWAVES; swi++) {
    var swMat = new THREE.MeshBasicMaterial({
      map: texPack.shockwaveRing,
      color: '#ffe066',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    var swMesh = new THREE.Mesh(shockwaveGeoShared, swMat);
    swMesh.visible = false;
    swMesh.renderOrder = 13;
    fxGroup.add(swMesh);
    shockwavePool.push({ mesh: swMesh, active: false, life: 0, maxLife: 0.72, startScale: 1.4, maxScale: 10 });
  }

  /* ---- Subtle Ambient Sunlit Dust Motes Drifting Across Close-Up World ---- */
  var AMBIENT_MOTE_COUNT = 64; // v4.9.0: covers Ultra particle density
  var activeMoteLimit = 28;
  var ambientMotes = [];
  for (var ami = 0; ami < AMBIENT_MOTE_COUNT; ami++) {
    var amMat = new THREE.SpriteMaterial({
      map: texPack.glow,
      color: ami % 3 === 0 ? '#ffe9a6' : '#d8f1ff',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    var amSp = new THREE.Sprite(amMat);
    var amS = 0.5 + Math.random() * 0.75;
    amSp.scale.set(amS, amS, 1);
    amSp.renderOrder = 6;
    fxGroup.add(amSp);
    ambientMotes.push({
      sprite: amSp,
      ox: (Math.random() - 0.5) * 180,
      oy: 4 + Math.random() * 28,
      oz: (Math.random() - 0.5) * 180,
      speed: 0.28 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
    });
  }

  /* ---- Graphics Quality Presets (Low / Medium / High / Ultra — persisted in localStorage) ---- */
  var GFX_KEY = 'arsh_gfx_quality_v1';
  var GFX_PRESETS = {
    // v4.9.0+v4.10.0 technique gates: pbrMaps, softShadowRadius, volumetric, sss, motionBlur+colorGrade, hdriSky boost, displacement (rock silhouettes), sandSim (animated desert ripples), volFog (height-fog density)
    low:    { label: 'منخفض', dprMax: 1.0,  shadows: false, shadowSize: 512,  envShadows: false, shadowRange: 110, drawDist: 4600,  fogScale: 1.45, treeDensity: 0.45, grassDensity: 0.25,  flowerDensity: 0.0,  reedDensity: 0.25, cloudDensity: 0.25, mistDensity: 0.0,  motes: 6,  windStrength: 0.45, bumpScale: 0.22, specBoost: 0.85, pbrMaps: false, shadowRadius: 0, volumetric: 0.0, sssStrength: 0.0, motionBlur: false, colorGrade: '', hdriBoost: 0.0, displacement: 0.0, sandSim: 0.0, volFog: 0.0, procDetail: 0.0, particleScale: 0.6 },
    medium: { label: 'متوسط', dprMax: 1.25, shadows: false, shadowSize: 512,  envShadows: false, shadowRange: 125, drawDist: 7200,  fogScale: 1.15, treeDensity: 0.72, grassDensity: 0.55, flowerDensity: 0.30, reedDensity: 0.55, cloudDensity: 0.55, mistDensity: 0.45, motes: 16, windStrength: 0.8,  bumpScale: 0.32, specBoost: 1.10, pbrMaps: false, shadowRadius: 0, volumetric: 0.0, sssStrength: 0.0, motionBlur: false, colorGrade: '', hdriBoost: 0.0, displacement: 0.0, sandSim: 0.35, volFog: 0.35, procDetail: 0.35, particleScale: 0.8 },
    high:   { label: 'عالي',  dprMax: 1.75, shadows: true,  shadowSize: 1024, envShadows: true,  shadowRange: 150, drawDist: 10500, fogScale: 1.0,  treeDensity: 1.0,  grassDensity: 0.85, flowerDensity: 0.70, reedDensity: 0.85, cloudDensity: 0.80, mistDensity: 0.80, motes: 36, windStrength: 1.0,  bumpScale: 0.50, specBoost: 1.35, pbrMaps: true, shadowRadius: 4, volumetric: 0.55, sssStrength: 0.7, motionBlur: true, colorGrade: 'saturate(1.08) contrast(1.04) brightness(1.01)', hdriBoost: 0.6, displacement: 0.55, sandSim: 0.75, volFog: 0.7, procDetail: 0.75, particleScale: 1.0 },
    ultra:  { label: 'فائق',  dprMax: 2.0,  shadows: true,  shadowSize: 2048, envShadows: true,  shadowRange: 220, drawDist: 14500, fogScale: 0.78, treeDensity: 1.0,  grassDensity: 1.0,  flowerDensity: 1.0,  reedDensity: 1.0,  cloudDensity: 1.0,  mistDensity: 1.0,  motes: 64, windStrength: 1.25, bumpScale: 0.66, specBoost: 1.65, pbrMaps: true, shadowRadius: 7, volumetric: 1.0, sssStrength: 1.0, motionBlur: true, colorGrade: 'saturate(1.12) contrast(1.06) brightness(1.03)', hdriBoost: 1.0, displacement: 1.0, sandSim: 1.0, volFog: 1.0, procDetail: 1.0, particleScale: 1.35 },
  };
  var gfxQuality = 'high';
  var volFogScale = 0; // v4.10.0 volumetric height-fog strength by quality (set in applyGraphicsQuality)
  try {
    var savedGfx = localStorage.getItem(GFX_KEY);
    if (savedGfx && GFX_PRESETS[savedGfx]) gfxQuality = savedGfx;
  } catch (e) {}

  function syncGfxQualityButtons() {
    var wrap = document.getElementById('gfx-quality-pills');
    if (!wrap) return;
    wrap.querySelectorAll('.gfx-pill').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.gfx === gfxQuality);
    });
  }

  function applyGraphicsQuality(q, save) {
    if (!GFX_PRESETS[q]) q = 'high';
    gfxQuality = q;
    var cfg = GFX_PRESETS[q];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.dprMax));
    renderer.shadowMap.enabled = !!cfg.shadows;
    sunLight.castShadow = !!cfg.shadows;
    if (cfg.shadows && (sunLight.shadow.mapSize.x !== cfg.shadowSize || sunLight.shadow.mapSize.y !== cfg.shadowSize)) {
      if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
      sunLight.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
    }
    sunLight.shadow.camera.left = -cfg.shadowRange;
    sunLight.shadow.camera.right = cfg.shadowRange;
    sunLight.shadow.camera.top = cfg.shadowRange;
    sunLight.shadow.camera.bottom = -cfg.shadowRange;
    sunLight.shadow.camera.updateProjectionMatrix();
    // v4.9.0 soft shadows: PCFSoft already on; widen the penumbra radius on High/Ultra
    if ('radius' in sunLight.shadow) sunLight.shadow.radius = cfg.shadowRadius || 0;
    renderer.shadowMap.needsUpdate = true;
    // v4.9.0: gate procedural Normal/AO sampling cost by quality (Low/Medium keep bump only)
    var pbrOn = !!cfg.pbrMaps;
    if (sharedMats && sharedMats.stone) {
      [sharedMats.stone, sharedMats.sandstone, sharedMats.slate].forEach(function (m) {
        if (!m) return;
        if (m.normalScale) m.normalScale.setScalar(pbrOn ? 0.55 : 0.0);
        m.needsUpdate = true;
      });
      if (sharedMats.factions) {
        Object.keys(sharedMats.factions).forEach(function (fk) {
          var rm = sharedMats.factions[fk] && sharedMats.factions[fk].roof;
          if (rm && rm.normalScale) { rm.normalScale.setScalar(pbrOn ? 0.5 : 0.0); rm.needsUpdate = true; }
        });
      }
    }
    // v4.9.0 volumetric light + HDRI sky boost (sky shader uniforms; High/Ultra only)
    if (skyDome && skyDome.material && skyDome.material.uniforms) {
      if (skyDome.material.uniforms.uVolumetric) skyDome.material.uniforms.uVolumetric.value = cfg.volumetric || 0;
      if (skyDome.material.uniforms.uHdriBoost) skyDome.material.uniforms.uHdriBoost.value = cfg.hdriBoost || 0;
    }
    // v4.9.0 color grade: subtle CSS grade on the WebGL canvas (High/Ultra); cleared on Low/Medium
    if (renderer && renderer.domElement) renderer.domElement.style.filter = cfg.colorGrade || '';
    var postOverlayEl = document.getElementById('post-grade-overlay');
    if (postOverlayEl) postOverlayEl.classList.toggle('on', q === 'high' || q === 'ultra');
    // v4.10.0: displacement scale (rock/mountain silhouettes, High/Ultra), animated sand ripples (desert), height-volumetric fog boost
    if (window.WorldBuilder && window.WorldBuilder.setDisplacementScale) window.WorldBuilder.setDisplacementScale(cfg.displacement || 0);
    if (terrainMesh && terrainMesh.material && terrainMesh.material.userData && terrainMesh.material.userData.shaderRef) {
      var tsh = terrainMesh.material.userData.shaderRef;
      if (tsh.uniforms.uSandSim) tsh.uniforms.uSandSim.value = cfg.sandSim || 0;
      if (tsh.uniforms.uVolFog) tsh.uniforms.uVolFog.value = cfg.volFog || 0;
      if (tsh.uniforms.uProcDetail) tsh.uniforms.uProcDetail.value = cfg.procDetail || 0;
    }
    if (scene.fog && scene.fog.isFogExp2) scene.fog.userData = scene.fog.userData || {};
    volFogScale = cfg.volFog || 0;
    // v4.12.0: terrain PBR normal gating (same quality gate as castle PBR maps)
    if (terrainMesh && terrainMesh.material && terrainMesh.material.normalScale) {
      terrainMesh.material.normalScale.setScalar(pbrOn ? 0.45 : 0.0);
      terrainMesh.material.needsUpdate = true;
    }
    // v4.12.0: particle burst density by quality (spawnBurst/spawnDustPuff scale counts)
    particleScaleNow = (typeof cfg.particleScale === 'number') ? cfg.particleScale : 1.0;

    camera.far = cfg.drawDist;
    camera.updateProjectionMatrix();

    if (terrainMesh && terrainMesh.material) terrainMesh.material.bumpScale = cfg.bumpScale;
    natureObj.setQuality(cfg);
    cloudsObj.setDensity(cfg.cloudDensity);
    waterfallsObj.setMistDensity(cfg.mistDensity);
    activeMoteLimit = cfg.motes;
    if (oceanObj && oceanObj.material && oceanObj.material.uniforms.uSpecBoost) {
      oceanObj.material.uniforms.uSpecBoost.value = cfg.specBoost;
    }
    if (save !== false) {
      try { localStorage.setItem(GFX_KEY, q); } catch (e) {}
    }
    syncGfxQualityButtons();
    applyDayNight(0);
    return cfg;
  }

  /* ---- Smooth Day / Night Atmospheric Cycle (Dawn → Day → Golden Sunset → Starlit Night) ---- */
  var DAY_CYCLE_SECONDS = 240;
  var dayTime = 0.34; // Start in crisp bright sunlit morning/day sky!
  var dayPaused = false;
  var tmpColorA = new THREE.Color();
  var tmpColorB = new THREE.Color();
  var tmpSkyRefl = new THREE.Color();
  var tmpSunCol = new THREE.Color();
  var tmpFogCol = new THREE.Color();
  var DAY_KEYS = [
    { t: 0.00, zenith: '#0b1640', mid: '#1c3470', hor: '#2f5298', sun: '#9cc4ff', fog: '#1a2f5c', cloud: '#6b86be', hemiSky: '#5d84d4', hemiGnd: '#1d2740', sunInt: 0.26, hemiInt: 0.28, rimInt: 0.14, night: 0.90, exp: 1.0 },
    { t: 0.18, zenith: '#2c48a6', mid: '#6e72c8', hor: '#ffba7a', sun: '#ffe0a0', fog: '#e6a878', cloud: '#ffdec2', hemiSky: '#ffc88c', hemiGnd: '#6b4d38', sunInt: 0.50, hemiInt: 0.38, rimInt: 0.16, night: 0.26, exp: 1.0 },
    { t: 0.34, zenith: '#1978e8', mid: '#4ab8ff', hor: '#c9efff', sun: '#fff5cc', fog: '#7ec8f2', cloud: '#ffffff', hemiSky: '#c6eaff', hemiGnd: '#4f8249', sunInt: 1.0, hemiInt: 0.74, rimInt: 0.34, night: 0.00, exp: 1.14 },
    { t: 0.56, zenith: '#1f7ee8', mid: '#56c2ff', hor: '#ffebc2', sun: '#fff2be', fog: '#8ad0f5', cloud: '#fffdf5', hemiSky: '#ccecff', hemiGnd: '#548248', sunInt: 0.98, hemiInt: 0.72, rimInt: 0.34, night: 0.00, exp: 1.16 },
    { t: 0.76, zenith: '#2e3c8c', mid: '#a864b8', hor: '#ff9954', sun: '#ffc966', fog: '#de845e', cloud: '#ffd0a6', hemiSky: '#ffab78', hemiGnd: '#59362e', sunInt: 0.80, hemiInt: 0.52, rimInt: 0.27, night: 0.20, exp: 1.10 },
    { t: 0.88, zenith: '#101d4f', mid: '#253c7c', hor: '#425898', sun: '#a8ccff', fog: '#2a3d72', cloud: '#748ec4', hemiSky: '#688ed8', hemiGnd: '#222b44', sunInt: 0.30, hemiInt: 0.30, rimInt: 0.14, night: 0.78, exp: 1.0 },
    { t: 1.00, zenith: '#0b1640', mid: '#1c3470', hor: '#2f5298', sun: '#9cc4ff', fog: '#1a2f5c', cloud: '#6b86be', hemiSky: '#5d84d4', hemiGnd: '#1d2740', sunInt: 0.26, hemiInt: 0.28, rimInt: 0.14, night: 0.90, exp: 1.0 },
  ];
  var goldenHourOn = false; // v4.12.0 Golden Hour toggle (mirrored to state.goldenHour)
  var chaseCamOn = false; // v4.12.0 Chase Camera toggle (mirrored to state.chaseCam)
  var ghPrevDayTime = null;
  var GOLDEN_SUNSET_T = 0.76; // DAY_KEYS golden sunset key
  var curCloudHex = '#f7fbff';
  var curNightAmt = 0.0;

  function lerpColorHex(out, aHex, bHex, f) {
    tmpColorA.set(aHex);
    tmpColorB.set(bHex);
    return out.copy(tmpColorA).lerp(tmpColorB, f);
  }

  function applyDayNight(dt) {
    // v4.12.0 Golden Hour: smoothly drift to the sunset key (t=0.76) and hold there; normal cycle frozen while on
    if (goldenHourOn && dt > 0) {
      var ghDelta = ((GOLDEN_SUNSET_T - dayTime + 1.5) % 1.0) - 0.5;
      dayTime = ((dayTime + ghDelta * Math.min(1, dt * 2.4)) % 1.0 + 1.0) % 1.0;
    } else if (!dayPaused && dt > 0) dayTime = (dayTime + dt / DAY_CYCLE_SECONDS) % 1.0;
    var k0 = DAY_KEYS[0], k1 = DAY_KEYS[1];
    for (var i = 0; i < DAY_KEYS.length - 1; i++) {
      if (dayTime >= DAY_KEYS[i].t && dayTime <= DAY_KEYS[i + 1].t) {
        k0 = DAY_KEYS[i];
        k1 = DAY_KEYS[i + 1];
        break;
      }
    }
    var span = Math.max(0.0001, k1.t - k0.t);
    var f = (dayTime - k0.t) / span;
    curNightAmt = k0.night + (k1.night - k0.night) * f;

    // Smooth realistic sun/moon elevation arc across sky
    var sunAngle = (dayTime - 0.17) * Math.PI * 2;
    var sunElev = Math.sin(sunAngle);
    var sunHoriz = Math.cos(sunAngle);
    sunDir.set(sunHoriz * 0.85, Math.max(0.14, Math.abs(sunElev) * 0.78 + 0.14), 0.44).normalize();
    var moonDir = new THREE.Vector3(-sunHoriz * 0.85, Math.max(0.28, 0.56 - sunElev * 0.3), -0.44).normalize();

    var skyU = skyDome.material.uniforms;
    skyU.uSunDir.value.copy(sunDir);
    skyU.uMoonDir.value.copy(moonDir);
    lerpColorHex(skyU.uZenith.value, k0.zenith, k1.zenith, f);
    lerpColorHex(skyU.uMidSky.value, k0.mid, k1.mid, f);
    lerpColorHex(skyU.uHorizon.value, k0.hor, k1.hor, f);
    lerpColorHex(tmpSunCol, k0.sun, k1.sun, f);
    skyU.uSunColor.value.copy(tmpSunCol);
    skyU.uNightAmt.value = curNightAmt;
    skyU.uTime.value = clockT;

    sunLight.color.copy(tmpSunCol);
    sunLight.intensity = k0.sunInt + (k1.sunInt - k0.sunInt) * f;
    lerpColorHex(hemiLight.color, k0.hemiSky, k1.hemiSky, f);
    lerpColorHex(hemiLight.groundColor, k0.hemiGnd, k1.hemiGnd, f);
    hemiLight.intensity = k0.hemiInt + (k1.hemiInt - k0.hemiInt) * f;
    rimLight.intensity = k0.rimInt + (k1.rimInt - k0.rimInt) * f;
    if ('toneMappingExposure' in renderer) {
      renderer.toneMappingExposure = k0.exp + (k1.exp - k0.exp) * f;
    }

    lerpColorHex(tmpFogCol, k0.fog, k1.fog, f);
    scene.fog.color.copy(tmpFogCol);

    lerpColorHex(tmpSkyRefl, k0.mid, k1.mid, f);
    var oU = oceanObj.material.uniforms;
    oU.uSunDir.value.copy(sunDir);
    oU.uSunColor.value.copy(tmpSunCol);
    oU.uSkyRefl.value.copy(tmpSkyRefl);
    oU.uFogColor.value.copy(tmpFogCol);
    oU.uNightAmt.value = curNightAmt;

    var cfg = GFX_PRESETS[gfxQuality] || GFX_PRESETS.high;
    riversObj.update(clockT, sunDir, tmpSunCol, tmpSkyRefl, curNightAmt, cfg.specBoost);

    lerpColorHex(tmpColorA, k0.cloud, k1.cloud, f);
    curCloudHex = '#' + tmpColorA.getHexString();
  }

  var gfxPillsWrap = document.getElementById('gfx-quality-pills');
  if (gfxPillsWrap) {
    gfxPillsWrap.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('.gfx-pill') : null;
      if (!btn || !btn.dataset.gfx) return;
      applyGraphicsQuality(btn.dataset.gfx, true);
      audio.select();
      showToast('جودة الرسوميات: ' + GFX_PRESETS[gfxQuality].label);
    });
  }
  var btnGoldenHour = document.getElementById('btn-golden-hour');
  if (btnGoldenHour) btnGoldenHour.addEventListener('click', function () { setGoldenHour(!goldenHourOn, false); try { audio.select(); } catch (e) {} });
  var btnChaseCam = document.getElementById('btn-chase-cam');
  if (btnChaseCam) btnChaseCam.addEventListener('click', function () { setChaseCam(!chaseCamOn, false); try { audio.select(); } catch (e) {} });
  applyGraphicsQuality(gfxQuality, false);

  /* ---- Game State & Meta Systems ---- */
  var freshInitialWorld = true;
  var state = {
    mode: 'intro',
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
    autoRotate: false,
    countsByOwner: [0, 0, 0, 0, 0, 0, 0],
    troopsByOwner: [0, 0, 0, 0, 0, 0, 0],
    goldRateByOwner: [0, 0, 0, 0, 0, 0, 0],
    aiGold: [0, 0, 200, 200, 200, 200, 200],
    armies: [],
    particles: [],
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
    citiesSort: 'level',
    citiesQuery: '',
    preattackCtx: { srcId: -1, tgtId: -1 },
    infoCastleId: -1,
    minimapOpen: false,
    dangerTimer: 0,
    dangerIsScout: false,
    dangerTargetId: -1,
    dangerMsg: '',
    // v4.11.0: backpack (speedup cards) + cave exploration (30 minutes)
    bpCards: { troops: 1, gold: 1, gems: 1 },
    bpBoosts: { troopsUntil: 0, goldUntil: 0 },
    caveExplore: null,
    caveSelIdx: -1,
    bpTab: 'gear',
    // v4.12.0: Golden Hour lighting mode + Chase Camera follow mode
    goldenHour: false,
    chaseCam: false,
    chaseArmyRef: null,
    chaseYawInit: false,
  };
  var BP_STORAGE_KEY = 'arsh_backpack_v4110';
  var GOLDEN_HOUR_KEY = 'arsh_golden_hour_v4120';
  var CHASE_CAM_KEY = 'arsh_chase_cam_v4120';
  function saveBackpackState() {
    try {
      window.localStorage.setItem(BP_STORAGE_KEY, JSON.stringify({
        cards: state.bpCards,
        boosts: state.bpBoosts,
        caveExplore: state.caveExplore,
        ownedGear: state.meta ? state.meta.ownedGear : null,
      }));
    } catch (e) {}
  }
  function loadBackpackState() {
    try {
      var raw = window.localStorage.getItem(BP_STORAGE_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && d.cards) state.bpCards = { troops: d.cards.troops || 0, gold: d.cards.gold || 0, gems: d.cards.gems || 0 };
      if (d && d.boosts) state.bpBoosts = { troopsUntil: d.boosts.troopsUntil || 0, goldUntil: d.boosts.goldUntil || 0 };
      if (d && d.caveExplore) state.caveExplore = d.caveExplore;
      if (d && d.ownedGear && state.meta) {
        for (var gid in d.ownedGear) {
          if (KS.gearById(gid)) state.meta.ownedGear[gid] = Math.max(state.meta.ownedGear[gid] || 0, d.ownedGear[gid] || 0);
        }
      }
    } catch (e) {}
  }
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
    maxDist: 7600,
  };

  function getWorldOverviewDist() {
    var aspect = Math.max(0.42, window.innerWidth / Math.max(1, window.innerHeight));
    return aspect < 0.72 ? Math.round(3380 / (aspect * 1.05)) : 3520;
  }

  function clampCamTarget() {
    cam.goalTx = Math.max(-continent.halfW + 40, Math.min(continent.halfW - 40, cam.goalTx));
    cam.goalTz = Math.max(-continent.halfD + 40, Math.min(continent.halfD - 40, cam.goalTz));
    cam.goalDist = Math.max(cam.minDist, Math.min(cam.maxDist, cam.goalDist));
    var t = Math.max(0, Math.min(1, (cam.goalDist - 58) / 1900));
    cam.goalPitch = 0.68 + t * 0.46;
  }

  /* ---- v4.12.0: Golden Hour + Chase Camera toggles (persisted; buttons in equipment modal) ---- */
  function syncTechButtons() {
    var gb = document.getElementById('btn-golden-hour');
    if (gb) { gb.classList.toggle('active', !!goldenHourOn); gb.setAttribute('aria-pressed', goldenHourOn ? 'true' : 'false'); }
    var cb = document.getElementById('btn-chase-cam');
    if (cb) { cb.classList.toggle('active', !!chaseCamOn); cb.setAttribute('aria-pressed', chaseCamOn ? 'true' : 'false'); }
    var pgo = document.getElementById('post-grade-overlay');
    if (pgo) pgo.classList.toggle('golden', !!goldenHourOn);
    if (typeof state !== 'undefined' && state) { state.goldenHour = !!goldenHourOn; state.chaseCam = !!chaseCamOn; }
  }
  function loadTechState() {
    try { if (window.localStorage.getItem(GOLDEN_HOUR_KEY) === '1') goldenHourOn = true; } catch (e) {}
    try { if (window.localStorage.getItem(CHASE_CAM_KEY) === '1') chaseCamOn = true; } catch (e) {}
    if (goldenHourOn && ghPrevDayTime === null) ghPrevDayTime = dayTime;
    syncTechButtons();
  }
  function setGoldenHour(on, silent) {
    on = !!on;
    if (on && !goldenHourOn) ghPrevDayTime = dayTime;
    if (!on && goldenHourOn && ghPrevDayTime !== null) { dayTime = ghPrevDayTime; ghPrevDayTime = null; }
    goldenHourOn = on;
    try { window.localStorage.setItem(GOLDEN_HOUR_KEY, on ? '1' : '0'); } catch (e) {}
    syncTechButtons();
    applyDayNight(0);
    if (!silent) showToast(on ? '🌅 الساعة الذهبية مفعّلة — إضاءة غروب دافئة' : 'توقفت الساعة الذهبية');
    return goldenHourOn;
  }
  function pickChaseArmy() {
    if (typeof state === 'undefined' || !state || !state.armies) return null;
    var ref = state.chaseArmyRef;
    if (ref && state.armies.indexOf(ref) >= 0 && ref.visual && ref.visual.group) return ref;
    for (var pass = 0; pass < 2; pass++) {
      for (var i = state.armies.length - 1; i >= 0; i--) {
        var a = state.armies[i];
        if (a.owner !== CG.OWNER_PLAYER || !a.visual || !a.visual.group) continue;
        if (pass === 0 && a.isScout) continue;
        state.chaseArmyRef = a;
        return a;
      }
    }
    state.chaseArmyRef = null;
    return null;
  }
  function setChaseCam(on, silent) {
    on = !!on;
    chaseCamOn = on;
    if (typeof state !== 'undefined' && state && !on) state.chaseArmyRef = null;
    try { window.localStorage.setItem(CHASE_CAM_KEY, on ? '1' : '0'); } catch (e) {}
    syncTechButtons();
    if (on) {
      var ca = pickChaseArmy();
      if (ca && ca.visual && ca.visual.group) {
        var gp = ca.visual.group.position;
        spawnBurst(gp.x, gp.y + 0.6, gp.z, '#7cc6ff', 14, 1.3);
      }
    }
    if (!silent) showToast(on ? '🎥 كاميرا المطاردة مفعّلة — حرّك إصبعك لإيقافها' : 'توقفت كاميرا المطاردة');
    return chaseCamOn;
  }
  function userTookCamera() { if (chaseCamOn) setChaseCam(false, false); }

  function projectToScreen(wx, wy, wz) {
    var v = new THREE.Vector3(wx, wy, wz).project(camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      visible: v.z < 1 && v.z > -1,
    };
  }

  var lastWorldPinsHtml = '';
  var worldModeActive = false;
  var worldPinPool = {};
  var lastAppliedNear = camera.near;
  var lastAppliedFar = camera.far;
  var lastShadowEnabled = true;

  function getOrCreateWorldPin(key, className, text, capId, titleText) {
    var el = worldPinPool[key];
    if (!el) {
      el = document.createElement(capId !== null ? 'button' : 'div');
      if (capId !== null) {
        el.type = 'button';
        el.dataset.capId = String(capId);
      }
      el.className = className;
      el.textContent = text;
      if (titleText) el.title = titleText;
      worldPinsLayer.appendChild(el);
      worldPinPool[key] = el;
    } else if (capId !== null && el.dataset.capId !== String(capId)) {
      el.dataset.capId = String(capId);
    }
    return el;
  }

  function updateWorldOverlay() {
    // Smooth hysteresis so zooming near the cutoff never strobes between world & close-up mode
    if (state.mode !== 'playing') {
      worldModeActive = false;
    } else if (!worldModeActive && cam.dist > 560) {
      worldModeActive = true;
    } else if (worldModeActive && cam.dist < 510) {
      worldModeActive = false;
    }
    var isWorld = worldModeActive;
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

    // Reuse persistent DOM pin nodes via GPU-composited translate3d (zero 60Hz innerHTML teardown/flicker!)
    var activeKeys = {};
    var placedPins = [];
    var W = window.innerWidth, H = window.innerHeight;
    Object.keys(continent.capitalIndices).forEach(function (ok) {
      var cid = continent.capitalIndices[ok];
      var sc = projectToScreen(continent.x[cid], continent.y[cid] + 5, continent.z[cid]);
      if (!sc.visible) return;
      var px = Math.max(46, Math.min(W - 46, Math.round(sc.x)));
      var py = Math.max(196, Math.min(H - 230, Math.round(sc.y)));
      placedPins.push([px, py, 64, 24]);
      var cls = ok === '1' ? 'player' : 'enemy';
      var txt = ok === '1' ? '👑 عاصمتك' : '⚑ ' + FACTIONS[Number(ok)].name.split(' ')[1];
      var key = 'cap_' + ok;
      activeKeys[key] = 1;
      var el = getOrCreateWorldPin(key, 'world-pin ' + cls, txt, cid, null);
      el.classList.remove('hidden');
      el.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0) translate(-50%,-100%)';
    });
    if (continent.bridges) {
      continent.bridges.forEach(function (b, bIdx) {
        // Show only major sea crossings & Atlantic viaducts when zoomed far out so pins stay clean & non-overlapping
        if (!b.major && b.kind !== 'atlantic') return;
        var mx = (b.x1 + b.x2) * 0.5;
        var mz = (b.z1 + b.z2) * 0.5;
        var sc = projectToScreen(mx, 3.5, mz);
        if (!sc.visible || sc.x < 28 || sc.x > W - 28 || sc.y < 182 || sc.y > H - 210) return;
        var bx = Math.round(sc.x), by = Math.round(sc.y);
        var overlaps = false;
        for (var pi = 0; pi < placedPins.length; pi++) {
          var pp = placedPins[pi];
          if (Math.abs(bx - pp[0]) < (pp[2] * 0.5 + 22) && Math.abs(by - pp[1]) < (pp[3] * 0.5 + 14)) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) return;
        placedPins.push([bx, by, 28, 16]);
        var bkey = 'br_' + bIdx;
        activeKeys[bkey] = 1;
        var bel = getOrCreateWorldPin(bkey, 'world-pin bridge', '🌉', null, b.label);
        bel.classList.remove('hidden');
        bel.style.transform = 'translate3d(' + bx + 'px,' + by + 'px,0) translate(-50%,-100%)';
      });
    }
    Object.keys(worldPinPool).forEach(function (pk) {
      if (!activeKeys[pk]) worldPinPool[pk].classList.add('hidden');
    });
    if (lastWorldPinsHtml) {
      lastWorldPinsHtml = '';
    }
  }

  /* ---- Floating Off-Screen Main Capital Directional Marker ---- */
  function updateCapitalMarker() {
    if (!capitalMarker) return;
    // Never overlap the world-view 👑 عاصمتك pin when zoomed out!
    if (state.mode !== 'playing' || worldModeActive || !equipmentOverlay.classList.contains('hidden') ||
        !citiesOverlay.classList.contains('hidden') ||
        !guildsOverlay.classList.contains('hidden') ||
        !rankingOverlay.classList.contains('hidden') ||
        !seasonResetOverlay.classList.contains('hidden') ||
        !preattackOverlay.classList.contains('hidden') || !castleInfoOverlay.classList.contains('hidden')) {
      capitalMarker.classList.add('hidden');
      return;
    }
    var capId = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
    var cx = continent.x[capId], cy = continent.y[capId] + 2.5, cz = continent.z[capId];
    var W = window.innerWidth, H = window.innerHeight;
    var proj = new THREE.Vector3(cx, cy, cz).project(camera);
    var sx = (proj.x * 0.5 + 0.5) * W;
    var sy = (-proj.y * 0.5 + 0.5) * H;
    var behind = proj.z > 1 || proj.z < -1;
    var cityCardOpen = cityCard && !cityCard.classList.contains('hidden');
    var hintVisible = gestureHint && !gestureHint.classList.contains('hidden');
    var safeTop = hintVisible ? 182 : 132, safeBottom = cityCardOpen ? 168 : 88, safeSide = 28;
    var onScreen = !behind && sx >= safeSide && sx <= W - safeSide && sy >= safeTop && sy <= H - safeBottom;
    if (onScreen) {
      capitalMarker.classList.add('hidden');
      return;
    }

    var centerX = W * 0.5, centerY = (safeTop + (H - safeBottom)) * 0.5;
    var dx = sx - centerX, dy = sy - centerY;
    if (behind) { dx = -dx; dy = -dy; }
    var len = Math.hypot(dx, dy);
    if (len < 0.001) { dx = 0; dy = -1; len = 1; }
    dx /= len; dy /= len;

    var halfBoxW = Math.max(40, W * 0.5 - 42);
    var halfBoxH = Math.max(60, (H - safeBottom - safeTop) * 0.5 - 24);
    var tx = Math.abs(dx) > 0.001 ? halfBoxW / Math.abs(dx) : 1e6;
    var ty = Math.abs(dy) > 0.001 ? halfBoxH / Math.abs(dy) : 1e6;
    var edgeT = Math.min(tx, ty);
    var px = Math.max(42, Math.min(W - 42, centerX + dx * edgeT));
    var py = Math.max(safeTop + 26, Math.min(H - safeBottom - 24, centerY + dy * edgeT));

    capitalMarker.style.transform = 'translate3d(' + Math.round(px) + 'px,' + Math.round(py) + 'px,0) translate(-50%,-50%)';
    if (capitalMarkerArrow) {
      var deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      capitalMarkerArrow.style.transform = 'translate(-50%, -50%) rotate(' + deg.toFixed(1) + 'deg) translateX(35px)';
    }
    if (capitalMarkerDist) {
      var distW = Math.round(Math.hypot(cx - cam.tx, cz - cam.tz));
      capitalMarkerDist.textContent = distW >= 1000 ? (distW / 1000).toFixed(1) + 'k' : String(distW);
    }
    capitalMarker.classList.remove('hidden');
  }

  function updateRadialMenuPosition() {
    var show = state.mode === 'playing' && state.radialId >= 0 &&
      preattackOverlay.classList.contains('hidden') &&
      equipmentOverlay.classList.contains('hidden') &&
      castleInfoOverlay.classList.contains('hidden') &&
      citiesOverlay.classList.contains('hidden') &&
      guildsOverlay.classList.contains('hidden') &&
      rankingOverlay.classList.contains('hidden') &&
      seasonResetOverlay.classList.contains('hidden');
    if (!show) {
      radialMenu.classList.add('hidden');
      return;
    }
    var id = state.radialId;
    var liftM = KS.castleGrowthMult(continent.level[id]);
    var sc = projectToScreen(continent.x[id], continent.y[id] + 2.6 * liftM, continent.z[id]);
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
    var radScout = document.getElementById('rad-scout');
    var radUpg = document.getElementById('rad-upgrade');
    var radCost = document.getElementById('rad-upg-cost');
    if (isEnemy) {
      radScout.classList.remove('hidden');
      radScout.style.opacity = '1';
      radScout.disabled = false;
      if (radUpg) radUpg.classList.add('hidden');
    } else {
      radScout.classList.add('hidden');
      if (radUpg) {
        radUpg.classList.remove('hidden');
        var lv = continent.level[id];
        var maxed = lv >= KS.MAX_CASTLE_LEVEL;
        var cost = KS.upgradeCostForLevel(lv);
        var canAfford = !maxed && state.gold >= cost;
        radUpg.classList.toggle('maxed', maxed);
        radUpg.classList.toggle('cant-afford', !maxed && !canAfford);
        radUpg.disabled = maxed;
        if (radCost) radCost.textContent = maxed ? 'أقصى' : KS.formatCompact(cost, false);
      }
    }
    document.getElementById('rad-attack').querySelector('.hex-lbl').textContent = 'هجوم';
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
    // v4.12.0 Chase Camera: follow latest player army from behind (default strategic camera untouched when off)
    if (chaseCamOn && state.mode === 'playing') {
      var chaseArmy = pickChaseArmy();
      if (chaseArmy && chaseArmy.visual && chaseArmy.visual.group) {
        var chasePos = chaseArmy.visual.group.position;
        cam.goalTx = chasePos.x;
        cam.goalTz = chasePos.z;
        cam.goalDist = 120;
        var behindYaw = chaseArmy.visual.group.rotation.y + Math.PI;
        var yawDelta = ((behindYaw - cam.goalYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        cam.goalYaw += yawDelta * Math.min(1, dt * 2.0);
      }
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

    // Keep sky dome centered on camera horizontally so it never clips at far map edges/zooms
    skyDome.position.set(cam.tx, 0, cam.tz);

    // Dynamic near/far planes: keeps far/near ratio < ~110:1 at ALL zoom levels (eliminates mobile WebGL Z-fighting!)
    var cfgF = GFX_PRESETS[gfxQuality] || GFX_PRESETS.high;
    var targetNear = Math.max(1.5, Math.min(240, cam.dist * 0.032));
    var targetFar = Math.max(9200, cam.dist * 2.5 + 3200);
    if (Math.abs(targetNear - lastAppliedNear) > lastAppliedNear * 0.015 || Math.abs(targetFar - lastAppliedFar) > lastAppliedFar * 0.015) {
      camera.near = lastAppliedNear = targetNear;
      camera.far = lastAppliedFar = targetFar;
      camera.updateProjectionMatrix();
    }

    // Texel-snap directional shadow frustum & disable close-up shadows smoothly when zoomed far out
    var wantShadow = !!cfgF.shadows && (lastShadowEnabled ? cam.dist < 540 : cam.dist < 460);
    if (wantShadow !== lastShadowEnabled) {
      lastShadowEnabled = wantShadow;
      sunLight.castShadow = wantShadow;
    }
    if (wantShadow) {
      var texelStep = (cfgF.shadowRange * 2) / Math.max(256, cfgF.shadowSize);
      var snapX = Math.round(cam.tx / texelStep) * texelStep;
      var snapZ = Math.round(cam.tz / texelStep) * texelStep;
      sunLight.position.set(snapX + sunDir.x * 165, ty + sunDir.y * 165 + 22, snapZ + sunDir.z * 165);
      sunLight.target.position.set(snapX, ty, snapZ);
      sunLight.target.updateMatrixWorld();
    }

    // Smoothly transition fog density across dist 320 -> 920 (eliminates instant 4.3x fog flash!)
    var fogT = Math.max(0, Math.min(1, (cam.dist - 320) / 600));
    fogT = fogT * fogT * (3 - 2 * fogT);
    // v4.10.0 volumetric height-fog approximation: denser low mist banks on Medium+ (volFogScale), faded at very far zoom so the world stays readable
    var volF = 1 + ((typeof volFogScale === 'number' ? volFogScale : 0) * 0.85) * (1 - fogT * 0.55);
    scene.fog.density = (0.00024 + (0.000055 - 0.00024) * fogT) * cfgF.fogScale * volF;
    farCastles.capBeams.visible = cam.dist > (farCastles.capBeams.visible ? 175 : 215);
    if (minimapZoomTag) {
      // v4.9.0: '10,000 قلعة' label removed from the minimap per user request; world-mode hint stays.
      minimapZoomTag.textContent = worldModeActive ? 'عرض القارة' : '';
      minimapZoomTag.style.display = worldModeActive ? '' : 'none';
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

  /* ---- Always-Visible Top Minimap Helper (v4.10.0: popover removed; tap jumps, drag pans) ---- */
  function setMinimapOpen(open) {
    state.minimapOpen = false; // kept for debug/compat; the 3-option popover no longer exists
    if (minimapNavPop) minimapNavPop.classList.toggle('hidden', !state.minimapOpen);
    if (topMinimapCard) topMinimapCard.setAttribute('aria-expanded', state.minimapOpen ? 'true' : 'false');
  }

  /* ---- 10-Second Animated Intro & Loading Screen Controller ---- */
  var INTRO_DURATION_MS = 10000;
  var INTRO_STAGES = [
    { at: 0,  text: 'جاري تجهيز الخريطة...' },
    { at: 28, text: 'جاري إعداد القلاع...' },
    { at: 62, text: 'جاري تجهيز القوات...' },
    { at: 90, text: 'جاهز للمعركة...' },
  ];
  var introElapsedMs = 0;
  var introDone = false;

  function applyIntroProgress(pct) {
    var p = Math.max(0, Math.min(100, pct));
    if (introBarFill) introBarFill.style.width = p.toFixed(1) + '%';
    if (introBarTrack) introBarTrack.setAttribute('aria-valuenow', String(Math.round(p)));
    if (introPctEl) introPctEl.textContent = Math.round(p) + '%';
    var stageText = INTRO_STAGES[0].text;
    for (var i = 0; i < INTRO_STAGES.length; i++) {
      if (p >= INTRO_STAGES[i].at) stageText = INTRO_STAGES[i].text;
    }
    if (introStageEl && introStageEl.textContent !== stageText) introStageEl.textContent = stageText;
  }

  function startIntro() {
    introElapsedMs = 0;
    introDone = false;
    state.mode = 'intro';
    if (introScreen) {
      introScreen.classList.remove('hidden');
      introScreen.classList.remove('fade-out');
    }
    hudTop.classList.add('hidden');
    hudBottom.classList.add('hidden');
    applyIntroProgress(0);
  }

  function finishIntroAndPlay(immediate) {
    if (introDone) return;
    introDone = true;
    applyIntroProgress(100);
    if (immediate) {
      if (introScreen) {
        introScreen.classList.add('hidden');
        introScreen.classList.remove('fade-out');
      }
      resetMatch(false);
      return;
    }
    if (introScreen) introScreen.classList.add('fade-out');
    resetMatch(false);
    setTimeout(function () {
      if (introScreen && state.mode !== 'intro') introScreen.classList.add('hidden');
    }, 480);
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
    for (var pi0 = 0; pi0 < particlePool.length; pi0++) {
      particlePool[pi0].active = false;
      particlePool[pi0].sprite.visible = false;
    }
    for (var si0 = 0; si0 < shockwavePool.length; si0++) {
      shockwavePool[si0].active = false;
      shockwavePool[si0].mesh.visible = false;
    }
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
    loadBackpackState();
    loadTechState();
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
    updateAvatarLoadoutDot();

    if (!keepTitle) {
      state.mode = 'playing';
      if (introScreen) {
        introScreen.classList.add('hidden');
        introScreen.classList.remove('fade-out');
      }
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
  /* ---- VFX: Capture Burst & Shockwaves ---- */
  function allocParticle() {
    for (var i = 0; i < MAX_PARTICLES; i++) {
      var idx = (particlePoolCursor + i) % MAX_PARTICLES;
      if (!particlePool[idx].active) {
        particlePoolCursor = (idx + 1) % MAX_PARTICLES;
        return particlePool[idx];
      }
    }
    var fallback = particlePool[particlePoolCursor];
    particlePoolCursor = (particlePoolCursor + 1) % MAX_PARTICLES;
    return fallback;
  }

  function spawnDustPuff(wx, wy, wz, count, scale) {
    var n = Math.max(1, Math.round((count || 1) * (particleScaleNow || 1)));
    for (var i = 0; i < n; i++) {
      var p = allocParticle();
      var s = (scale || 1.25) * (0.78 + Math.random() * 0.55);
      p.active = true;
      p.kind = 'dust';
      p.sprite.visible = true;
      p.sprite.material.map = texPack.dust;
      p.sprite.material.color.set(Math.random() > 0.45 ? '#e6cfa3' : '#cfb382');
      p.sprite.material.blending = THREE.NormalBlending;
      p.sprite.position.set(wx + (Math.random() - 0.5) * 1.1, wy + 0.15 + Math.random() * 0.25, wz + (Math.random() - 0.5) * 1.1);
      p.sprite.scale.set(s, s, 1);
      p.vx = (Math.random() - 0.5) * 1.3;
      p.vy = 0.55 + Math.random() * 0.9;
      p.vz = (Math.random() - 0.5) * 1.3;
      p.grav = -0.3;
      p.drag = 1.8;
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.45;
      p.startScale = s * 0.72;
      p.endScale = s * 2.15;
      p.baseOpacity = 0.58;
      p.spin = (Math.random() - 0.5) * 2.6;
      p.sprite.material.rotation = Math.random() * Math.PI * 2;
      p.sprite.material.opacity = p.baseOpacity;
    }
  }

  function spawnImpactFlash(wx, wy, wz, colorHex, scale) {
    var p = allocParticle();
    var s = scale || 5.2;
    p.active = true;
    p.kind = 'flash';
    p.sprite.visible = true;
    p.sprite.material.map = texPack.particleDot || texPack.sparkStar;
    p.sprite.material.color.set(colorHex || '#fff4b8');
    p.sprite.material.blending = THREE.AdditiveBlending;
    p.sprite.position.set(wx, wy + 1.9, wz);
    p.sprite.scale.set(s, s, 1);
    p.vx = 0; p.vy = 0.6; p.vz = 0;
    p.grav = 0; p.drag = 0;
    p.life = 0; p.maxLife = 0.34;
    p.startScale = s * 0.65;
    p.endScale = s * 1.9;
    p.baseOpacity = 0.95;
    p.spin = (Math.random() - 0.5) * 3.2;
    p.sprite.material.rotation = Math.random() * Math.PI * 2;
    p.sprite.material.opacity = p.baseOpacity;
  }

  function spawnBurst(wx, wy, wz, colorHex, count, scale) {
    var n = Math.max(1, Math.round((count || 12) * (particleScaleNow || 1)));
    for (var i = 0; i < n; i++) {
      var isSmoke = i % 3 === 0;
      var isStar = !isSmoke && i % 2 === 0;
      var p = allocParticle();
      var s = (scale || 1.35) * (isStar ? (0.9 + Math.random() * 0.9) : (0.72 + Math.random() * 0.72));
      p.active = true;
      p.kind = isSmoke ? 'smoke' : 'spark';
      p.sprite.visible = true;
      p.sprite.material.map = isSmoke ? texPack.dust : (isStar ? texPack.sparkStar : (texPack.particleDot || texPack.spark));
      p.sprite.material.color.set(isSmoke ? '#e5d9c3' : (colorHex || '#ffd659'));
      p.sprite.material.blending = isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending;
      p.sprite.position.set(wx + (Math.random() - 0.5) * 0.7, wy + 1.4 + Math.random() * 0.6, wz + (Math.random() - 0.5) * 0.7);
      p.sprite.scale.set(s, s, 1);
      var ang = Math.random() * Math.PI * 2;
      var spd = isSmoke ? (1.4 + Math.random() * 3.4) : (3.2 + Math.random() * 8.2);
      p.vx = Math.cos(ang) * spd;
      p.vy = isSmoke ? (1.8 + Math.random() * 3.2) : (4.2 + Math.random() * 7.8);
      p.vz = Math.sin(ang) * spd;
      p.grav = isSmoke ? 0.5 : 10.2;
      p.drag = isSmoke ? 1.5 : 0.45;
      p.life = 0;
      p.maxLife = isSmoke ? (0.72 + Math.random() * 0.52) : (0.5 + Math.random() * 0.48);
      p.startScale = isSmoke ? s * 0.7 : s;
      p.endScale = isSmoke ? s * 2.15 : s * 0.25;
      p.baseOpacity = isSmoke ? 0.55 : 1.0;
      p.spin = (Math.random() - 0.5) * 4.0;
      p.sprite.material.rotation = Math.random() * Math.PI * 2;
      p.sprite.material.opacity = p.baseOpacity;
    }
  }

  function spawnShockwave(wx, wy, wz, colorHex, maxScale) {
    var sw = null;
    for (var i = 0; i < MAX_SHOCKWAVES; i++) {
      var idx = (shockwaveCursor + i) % MAX_SHOCKWAVES;
      if (!shockwavePool[idx].active) {
        shockwaveCursor = (idx + 1) % MAX_SHOCKWAVES;
        sw = shockwavePool[idx];
        break;
      }
    }
    if (!sw) {
      sw = shockwavePool[shockwaveCursor];
      shockwaveCursor = (shockwaveCursor + 1) % MAX_SHOCKWAVES;
    }
    sw.active = true;
    sw.mesh.visible = true;
    sw.mesh.material.color.set(colorHex || '#ffe066');
    sw.mesh.material.opacity = 0.92;
    sw.mesh.position.set(wx, wy + 0.52, wz);
    sw.startScale = 0.75;
    sw.maxScale = (maxScale || 10) * 0.55;
    sw.mesh.scale.setScalar(sw.startScale);
    sw.life = 0;
    sw.maxLife = 0.72;
  }

  /* ---- Travel Time Estimation (Scout ~1s vs Realistic Army March Time) ---- */
  /* ---- Travel Time Estimation (v3.3.0: Significantly Slower + Scales With Army Size!) ---- */
  function estimateTravelSeconds(fromId, toId, isScout, armyCount) {
    var pathObj = pathfinder.findPath(fromId, toId);
    var dist = pathObj ? pathObj.totalLen : Math.hypot(continent.x[toId] - continent.x[fromId], continent.z[toId] - continent.z[fromId]);
    var tot = getTotals();
    var speedMult = (1 + tot.spd / 100);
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

    var boosted = false;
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
    visual.group.position.set(sp0.x, sp0.y + (sp0.onBridge ? 0.14 : 0.90), sp0.z);
    visual.group.rotation.y = Math.atan2(sp0.dx, sp0.dz);
    armyGroup.add(visual.group);

    // Sleek hairline solid route line strictly riding bridge deck centerlines & terrain!
    var ribbon = null;
    if (isPlayer) {
      ribbon = window.WorldBuilder.createRouteRibbon(
        pathObj.pts, isScout, continent.getHeight, pathObj.ys, pathObj.onBridge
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
      dustTimer: 0,
      pathObj: pathObj,
      visual: visual,
      ribbon: ribbon,
      bobPhase: Math.random() * 6.28,
    });

    if (isPlayer && !silent) audio.march();
    if (isPlayer && !silent && window.ArshOnline && window.ArshOnline.token) {
      var sFrom = window.ArshOnline.serverCapitalId;
      var sTo = ((sFrom + 1 + (toId % 900)) % 10000);
      var bIds = pathObj && Array.isArray(pathObj.bridgesUsed) ? pathObj.bridgesUsed.map(function (b) { return b && b.label ? b.label : String(b); }) : [];
      if (isScout) {
        window.ArshOnline.scout({ fromCastleId: sFrom, toCastleId: sTo, bridgeIds: bIds }).then(function (res) {
          if (res && res.ok === false && res.code !== 'NETWORK_ERROR' && res.error) showToast(res.error);
        });
      } else {
        window.ArshOnline.attack({ fromCastleId: sFrom, toCastleId: sTo, troops: send, bridgeIds: bIds }).then(function (res) {
          if (res && res.ok === false && res.code !== 'NETWORK_ERROR' && res.error) showToast(res.error);
        });
      }
    }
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
    var defGearBonus = defOwner === CG.OWNER_PLAYER ? tot.def : 0;
    var combat = KS.resolveCastleCombat(atkCount, atkMult, continent.level[toId], continent.troops[toId], defGearBonus);

    if (nearCam) {
      audio.clash();
      spawnImpactFlash(tx, ty, tz, '#fff0ad', 5.2);
      spawnBurst(tx, ty, tz, '#ffae2b', 16, 1.45);
      spawnBurst(tx, ty, tz, '#ffffff', 6, 1.15);
      spawnShockwave(tx, ty, tz, '#ffbe4a', 8.5);
    }

    if (combat.captured) {
      var left = combat.remainingTroops;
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
        var gemReward = KS.rollCaptureGems(continent.type[toId], prev, continent.level[toId]);
        state.gold += reward;
        state.totalGold += reward;
        if (gemReward > 0) state.gems += gemReward;
        audio.capturePlayer();
        if (nearCam) {
          spawnFloatingCoins(reward, tx, ty + 4.5, tz);
          if (gemReward > 0) spawnFloatingGems(gemReward, tx, ty + 5.6, tz);
        }
        if (continent.type[toId] >= 2 || gemReward >= 2) {
          var gemPart = gemReward > 0 ? ' • +' + gemReward + ' 💎' : '';
          showToast('تم فتح ' + continent.getName(toId) + ' (+' + KS.formatCompact(reward, true) + ' 🪙' + gemPart + ')');
        }
      } else if (prev === CG.OWNER_PLAYER && nearCam) {
        audio.captureEnemy();
      }

      if (nearCam) {
        spawnImpactFlash(tx, ty, tz, '#ffe994', 6.8);
        spawnBurst(tx, ty, tz, FACTIONS[owner].color, 22, 1.75);
        spawnBurst(tx, ty, tz, '#ffe066', 10, 1.4);
        spawnShockwave(tx, ty, tz, FACTIONS[owner].color, 12);
        spawnShockwave(tx, ty, tz, '#ffe066', 8.5);
      }

      for (var d = 0; d < detailPool.length; d++) {
        if (detailPool[d].getCastleId() === toId) {
          detailPool[d].bind(toId, continent, state.meta.castleTheme);
          break;
        }
      }
    } else {
      continent.troops[toId] = combat.remainingTroops;
      if (defOwner === CG.OWNER_PLAYER) state.battlesWon++;
    }
  }

  /* ---- Multi-Level LOD Refresh ---- */
  var hiddenFarIds = [];
  function refreshLOD(force) {
    var col = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((cam.tx + continent.halfW) / continent.cellW)));
    var row = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((cam.tz + continent.halfD) / continent.cellD)));

    if (worldModeActive || cam.dist > 560) {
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
        var lift = KS.BASE_BADGE_LIFT * KS.castleGrowthMult(continent.level[bid]);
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
      selectHalo.scale.setScalar(0.76 * KS.castleGrowthMult(continent.level[state.selectedId]));
    } else {
      selectHalo.visible = false;
    }

    if (state.targetId >= 0 && continent.owner[state.targetId] !== CG.OWNER_PLAYER) {
      targetHexOutline.visible = true;
      targetHexOutline.position.set(continent.x[state.targetId], continent.y[state.targetId] + 0.44, continent.z[state.targetId]);
      targetHexOutline.scale.setScalar(0.78 * KS.castleGrowthMult(continent.level[state.targetId]));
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
        var baseRate = KS.castleTroopRatePerSec(lv);
        if (o === CG.OWNER_PLAYER) baseRate *= (1 + tot.gen / 100) * diff.playerGrow * (Date.now() < state.bpBoosts.troopsUntil ? 3 : 1);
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
      var inc = state.goldRateByOwner[CG.OWNER_PLAYER] * (1 + tot.gold / 100) * (Date.now() < state.bpBoosts.goldUntil ? 3 : 1);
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
          farCastles.updateInstanceScale(i2);
          state.aiUpgradeCooldowns[ow] = 10 + Math.random() * 8;
        }
      }
      if (state.aiCooldowns[ow] > 0 || continent.troops[i2] < 18) continue;
      var nbrs = continent.neighborIds.subarray(continent.neighborOffsets[i2], continent.neighborOffsets[i2 + 1]);
      var bestT = -1, bestScore = -1e9;
      for (var k = 0; k < nbrs.length; k++) {
        var nid = nbrs[k];
        if (continent.owner[nid] === ow) continue;
        var sendEst = continent.troops[i2] * 0.55;
        var nidDef = KS.totalCastleDefense(continent.level[nid], continent.troops[nid], 0);
        if (sendEst < nidDef * 1.05) continue;
        var score = sendEst - nidDef + (continent.owner[nid] === CG.OWNER_NEUTRAL ? 12 : 0);
        if (score > bestScore) { bestScore = score; bestT = nid; }
      }
      if (bestT !== -1 && bestScore > 2) {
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
      if (ar.progress >= 1.0) {
        armyGroup.remove(ar.visual.group);
        ar.visual.dispose();
        if (ar.ribbon) { ribbonGroup.remove(ar.ribbon.mesh); ar.ribbon.dispose(); }
        state.armies.splice(ai, 1);
        resolveArrival(ar.owner, ar.toId, ar.count, ar.boosted, ar.isScout);
      } else {
        var sp = pathfinder.samplePath(ar.pathObj, ar.progress);
        var py = sp.y + (sp.onBridge ? 0.14 : 0.90);
        ar.visual.group.position.set(sp.x, py, sp.z);
        ar.visual.group.rotation.y = Math.atan2(sp.dx, sp.dz);
        var mScale = (ar.owner === CG.OWNER_PLAYER && cam.dist > 240) ? Math.min(20.0, 1 + (cam.dist - 240) * 0.0092) : 1.0;
        ar.visual.group.scale.setScalar(mScale);
        for (var s = 0; s < ar.visual.soldiers.length; s++) {
          ar.visual.soldiers[s].position.y = Math.abs(Math.sin(ar.bobPhase + s * 1.3)) * 0.25;
          // v4.3.0: gentle side-to-side marching sway!
          ar.visual.soldiers[s].rotation.z = Math.sin(ar.bobPhase * 0.5 + s * 1.3) * 0.07;
        }
        // Soft warm movement dust puffs trailing behind marching armies near the camera (NO arrows!)
        ar.dustTimer = (ar.dustTimer || 0) + dt;
        if (ar.dustTimer >= (ar.isScout ? 0.24 : 0.14)) {
          ar.dustTimer = 0;
          if (Math.hypot(sp.x - cam.tx, sp.z - cam.tz) < 280) {
            spawnDustPuff(sp.x - sp.dx * 0.8, Math.max(sp.y - 0.15, py - 0.85), sp.z - sp.dz * 0.8, ar.isScout ? 1 : 2, ar.isScout ? 0.88 : 1.35);
          }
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

  function updateAvatarLoadoutDot() {
    if (!avatarLoadoutDot) return;
    var meta = KS.LOADOUT_META.find(function (m) { return m.id === state.meta.activeLoadout; }) || KS.LOADOUT_META[0];
    avatarLoadoutDot.textContent = meta.icon;
    avatarLoadoutDot.style.background = 'linear-gradient(180deg, ' + meta.color + ' 0%, #0d1c30 100%)';
  }

  function updateHUD() {
    var pc = state.countsByOwner[CG.OWNER_PLAYER];
    goldEl.textContent = KS.formatCompact(Math.floor(state.gold), true);
    if (gemsEl) gemsEl.textContent = KS.formatCompact(Math.floor(state.gems), true);
    troopsEl.textContent = KS.formatCompact(Math.floor(state.troopsByOwner[CG.OWNER_PLAYER]), true);
    if (castlesEl) castlesEl.textContent = pc.toLocaleString('en-US') + '/10,000';
    timerEl.textContent = formatTime(state.elapsed);

    for (var fi = 1; fi <= 6; fi++) {
      var seg = document.getElementById('dom-' + fi);
      if (seg) seg.style.width = ((state.countsByOwner[fi] / TOTAL) * 100).toFixed(2) + '%';
    }

    updateTaxButton();

    if (state.selectedId >= 0 && cam.dist <= 540) {
      var sid = state.selectedId;
      var ow = continent.owner[sid];
      var lv = continent.level[sid];
      var tLabel = continent.type[sid] === 3 ? 'عاصمة ملكية' : continent.type[sid] === 2 ? 'حصن منيع' : continent.type[sid] === 1 ? 'مدينة' : 'برج حراسة';
      var gRate = KS.castleGoldRate(lv);
      var tRate = KS.castleTroopRate(lv);
      var wDef = KS.baseWallDefense(lv);
      var ratesEl = document.getElementById('city-rates');
      cityCard.classList.remove('hidden');
      cityNameEl.textContent = continent.getName(sid);
      cityTypeEl.textContent = tLabel + ' • م ' + lv + ' من ' + KS.MAX_CASTLE_LEVEL + ' • ' + FACTIONS[ow].name;
      if (ratesEl) ratesEl.innerHTML = '🪙 <bdi dir="ltr">' + KS.formatRate(gRate) + '</bdi>/ث • ⚔️ <bdi dir="ltr">+' + KS.formatRate(tRate) + '</bdi>/د • 🛡️ <bdi dir="ltr">' + KS.formatCompact(wDef, true) + '</bdi>';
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
    castleInfoOverlay.classList.add('hidden');
    citiesOverlay.classList.add('hidden');
    guildsOverlay.classList.add('hidden');
    rankingOverlay.classList.add('hidden');
    var chatOv = document.getElementById('chat-overlay');
    if (chatOv) chatOv.classList.add('hidden');
    if (backpackOverlay) backpackOverlay.classList.add('hidden');
    if (caveOverlay) caveOverlay.classList.add('hidden');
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
    var tgtFactionEl = document.getElementById('pa-tgt-faction');
    if (tgtFactionEl) tgtFactionEl.textContent = FACTIONS[continent.owner[tgtId]].name;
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

    var btn = document.getElementById('pa-confirm-btn');
    if (isScout) {
      btn.textContent = '🔭 إرسال كشافة (1 جندي • ~' + formatDuration(tSec) + ')';
      btn.classList.add('scout-mode');
    } else {
      btn.textContent = isEnemy ? '⚔️ هجوم (' + KS.formatCompact(val, true) + ' • ~' + formatDuration(tSec) + ')' : '🛡️ إرسال تعزيز (' + KS.formatCompact(val, true) + ')';
      btn.classList.remove('scout-mode');
    }

    // Instant red warning indicator if enemy defense exceeds selected force!
    var warnEl = document.getElementById('pa-warning');
    var warnText = document.getElementById('pa-warning-text');
    if (isEnemy && !isScout) {
      var atkPower = val * (1 + tot.atk / 100);
      var defPower = KS.totalCastleDefense(continent.level[tgtId], continent.troops[tgtId], 0);
      var wallOnly = KS.baseWallDefense(continent.level[tgtId]);
      if (continent.scouted[tgtId] === 1 && atkPower < defPower) {
        warnText.textContent = 'دفاع القلعة (' + KS.formatCompact(defPower, true) + ' — منها ' + KS.formatCompact(wallOnly, true) + ' سور) أقوى من قوتك (' + KS.formatCompact(atkPower, true) + ')!';
        warnEl.classList.remove('hidden');
      } else if (continent.scouted[tgtId] === 0 && atkPower < wallOnly) {
        warnText.textContent = 'أقل من دفاع السور (' + KS.formatCompact(wallOnly, true) + ')! زد الجيش أو تجسس أولاً.';
        warnEl.classList.remove('hidden');
      } else {
        warnEl.classList.add('hidden');
      }
    } else {
      warnEl.classList.add('hidden');
    }

    // Sync active quick-percentage pill inside pre-attack panel
    var maxSend = Math.max(1, Math.floor(continent.troops[srcId] - 1));
    document.querySelectorAll('.pa-qbtn').forEach(function (b) {
      if (b.dataset.pct) {
        var targetPct = parseFloat(b.dataset.pct);
        var targetVal = Math.max(1, Math.round(maxSend * targetPct));
        b.classList.toggle('active', val !== 1 && Math.abs(val - targetVal) <= Math.max(1, Math.round(maxSend * 0.015)));
      }
    });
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
    var tot = getTotals();
    var statByLoadout = { attack: tot.atk, defense: tot.def, production: tot.gen, speed: tot.spd };
    var tabs = document.getElementById('loadout-tabs');
    tabs.innerHTML = KS.LOADOUT_META.map(function (m) {
      var active = m.id === state.meta.activeLoadout;
      // v4.7.0: ONE row only — the % sits beside the word inside the same tab (no duplicate stats row)
      return '<button class="loadout-tab ' + (active ? 'active' : '') + '" data-lo="' + m.id + '" style="' + (active ? 'background:' + m.color + ';border-color:#ffe58e' : '') + '">' + m.icon + ' ' + m.label + ' <strong class="lo-pct" id="eq-stat-' + m.id + '"><bdi dir="ltr">+' + statByLoadout[m.id] + '%</bdi></strong></button>';
    }).join('');
    tabs.querySelectorAll('.loadout-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        state.meta.activeLoadout = b.dataset.lo;
        audio.select();
        updateAvatarLoadoutDot();
        renderEquipmentModal();
      });
    });


    var loMeta = KS.LOADOUT_META.find(function (m) { return m.id === state.meta.activeLoadout; });
    document.getElementById('hero-loadout-badge').textContent = 'طقم ' + loMeta.label;
    var eqGold = document.getElementById('eq-gold-val');
    var eqGems = document.getElementById('eq-gems-val');
    if (eqGold) eqGold.textContent = KS.formatCompact(Math.floor(state.gold), true);
    if (eqGems) eqGems.textContent = KS.formatCompact(Math.floor(state.gems), true);
    syncGfxQualityButtons();

    var activePresetFor3D = state.meta.loadouts[state.meta.activeLoadout];
    if (heroViewer) heroViewer.applyLoadout(activePresetFor3D, KS.gearById);

    function gearSvg(slot, mainCol, accentCol) {
      var c = mainCol || '#ffd447';
      var a = accentCol || '#52c8ff';
      if (slot === 'helmet') {
        return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M14 2c2.8 0 4.5 2.1 4.2 4.8-1.4-.4-2.8-.6-4.2-.6s-2.8.2-4.2.6C9.5 4.1 11.2 2 14 2Z" fill="' + a + '" stroke="#161e36" stroke-width="2" stroke-linejoin="round"/>' +
          '<path d="M5 16a9 9 0 0 1 18 0v6h-5.5v-4.2h-7V22H5v-6Z" fill="' + c + '" stroke="#161e36" stroke-width="2.1" stroke-linejoin="round"/>' +
          '<path d="M9 12.2a5.5 5.5 0 0 1 5-3.4" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.72"/>' +
          '<rect x="9.5" y="14.5" width="9" height="3" rx="1.2" fill="#161e36"/></svg>';
      }
      if (slot === 'armor') {
        return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M8.5 4.5 3.5 8.5l2.8 5.2 2.7-1.4V24h10V12.3l2.7 1.4 2.8-5.2-5-4-5.5 3-5.5-3Z" fill="' + c + '" stroke="#161e36" stroke-width="2.1" stroke-linejoin="round"/>' +
          '<path d="M14 7.8 18 11l-4 7.2L10 11l4-3.2Z" fill="' + a + '" stroke="#161e36" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M10.5 21h7" stroke="#161e36" stroke-width="2" stroke-linecap="round"/></svg>';
      }
      if (slot === 'weapon') {
        return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M23.5 4.5 18.2 5 9.2 14l4.8 4.8L23 9.8l.5-5.3Z" fill="' + a + '" stroke="#161e36" stroke-width="2" stroke-linejoin="round"/>' +
          '<path d="M21 7 12.2 15.8" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.75"/>' +
          '<path d="M6.8 13.8 14.2 21.2" stroke="' + c + '" stroke-width="3.6" stroke-linecap="round"/>' +
          '<path d="M6.8 13.8 14.2 21.2" stroke="#161e36" stroke-width="1.4" stroke-linecap="round"/>' +
          '<path d="M5 23l4.2-4.2" stroke="' + c + '" stroke-width="3.4" stroke-linecap="round"/></svg>';
      }
      if (slot === 'shield') {
        return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M14 3.2 5 6.8v6.8c0 5.6 3.8 9.7 9 11.4 5.2-1.7 9-5.8 9-11.4V6.8L14 3.2Z" fill="' + c + '" stroke="#161e36" stroke-width="2.1" stroke-linejoin="round"/>' +
          '<path d="M14 6.2 7.8 8.7v4.7c0 4 2.6 6.9 6.2 8.2 3.6-1.3 6.2-4.2 6.2-8.2V8.7L14 6.2Z" fill="' + a + '" stroke="#161e36" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<circle cx="14" cy="13.5" r="2.8" fill="#ffe98a" stroke="#161e36" stroke-width="1.6"/></svg>';
      }
      if (slot === 'boots') {
        return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M7.5 4h8v10.2l6.5 3.6V23H6v-6.2l1.5-2.6V4Z" fill="' + c + '" stroke="#161e36" stroke-width="2.1" stroke-linejoin="round"/>' +
          '<path d="M7.5 8h8" stroke="' + a + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<rect x="6" y="20" width="16" height="3" rx="1.2" fill="' + a + '" stroke="#161e36" stroke-width="1.5"/></svg>';
      }
      return '<svg viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="14" cy="17.2" r="6.8" fill="none" stroke="' + c + '" stroke-width="4.2"/>' +
        '<circle cx="14" cy="17.2" r="6.8" fill="none" stroke="#161e36" stroke-width="1.8"/>' +
        '<path d="M14 3.5 19.2 8.8 14 13.5 8.8 8.8 14 3.5Z" fill="' + a + '" stroke="#161e36" stroke-width="2" stroke-linejoin="round"/>' +
        '<circle cx="12.5" cy="7.5" r="1.4" fill="#ffffff"/></svg>';
    }

    var preset = state.meta.loadouts[state.meta.activeLoadout];
    var rightSlots = KS.SLOTS.slice(0, 3);
    var leftSlots = KS.SLOTS.slice(3, 6);
    function slotHtml(sl) {
      var gid = preset[sl.key];
      var g = KS.gearById(gid);
      var rar = KS.RARITY[g.rarity];
      var lv = state.meta.ownedGear[gid] || 1;
      var active = state.activeGearSlot === sl.key ? 'active' : '';
      var accentCol = g.rarity === 'legendary' ? '#ff9d2e' : g.rarity === 'epic' ? '#d094ff' : g.rarity === 'rare' ? '#5ed3ff' : '#7ef2a6';
      return '<button class="gear-slot-box rarity-' + g.rarity + ' ' + active + '" data-slot="' + sl.key + '" style="border-color:' + rar.color + ';background:' + rar.bg + '">' +
        '<span class="gs-ico">' + gearSvg(sl.key, rar.color, accentCol) + '</span>' +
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
    // v4.9.0: golden info line removed per user request — drawer title is now just the slot name.
    // Rarity drop % (90/60/30/10) still shows inside each gear card's own hint line.
    document.getElementById('gear-drawer-title').textContent = 'قطع خانة ' + slObj.label;
    var items = KS.GEAR_CATALOG.filter(function (g) { return g.slot === state.activeGearSlot; });
    var listEl = document.getElementById('gear-list');
    listEl.innerHTML = items.map(function (g) {
      var rar = KS.RARITY[g.rarity];
      var ownedLv = state.meta.ownedGear[g.id] || 0;
      var isEq = preset[g.slot] === g.id;
      var uc = KS.gearUpgradeCost(g, ownedLv || 1);
      // v4.8.0: NO side button — tapping the card itself buys/upgrades/equips!
      var dropPct = Math.round((KS.rarityDropChance ? KS.rarityDropChance(g.rarity) : 0.9) * 100);
      var hintHtml = !ownedLv
        ? 'اضغط للفتح: ' + g.gemCost + '💎 + ' + KS.formatCompact(g.cost, true) + '🪙 • فرصة الحصول ' + dropPct + '%'
        : isEq
        ? (uc.maxed
          ? 'مجهّز • أقصى مستوى م' + KS.MAX_GEAR_LEVEL
          : 'اضغط للتطوير: ' + uc.gems + '💎 + ' + KS.formatCompact(uc.gold, true) + '🪙 • فرصة الحصول ' + dropPct + '%')
        : 'اضغط للارتداء • فرصة الحصول ' + dropPct + '%';
      var stats = [];
      if (g.atk) stats.push('هجوم +' + g.atk);
      if (g.def) stats.push('دفاع +' + g.def);
      if (g.gen) stats.push('إنتاج +' + g.gen);
      if (g.spd) stats.push('سرعة +' + g.spd);
      var itemAccent = g.rarity === 'legendary' ? '#fff08a' : g.rarity === 'epic' ? '#e3b8ff' : g.rarity === 'rare' ? '#9be8ff' : '#a8f8c4';
      return '<button type="button" class="gear-item-row gi-card" data-act="' + (!ownedLv ? 'buy' : isEq ? 'upg' : 'eq') + '" data-id="' + g.id + '" style="border-color:' + rar.color + '" aria-label="' + g.name + '">' +
        '<span class="gi-lead">' +
          '<span class="gi-ico" style="background:' + rar.bg + ';border-color:' + rar.color + '">' + gearSvg(g.slot, rar.color, itemAccent) + '</span>' +
          '<span class="gi-meta"><strong>' + g.name + ' <small style="color:' + rar.color + '">(' + rar.label + ')</small></strong><span>' + stats.join(' • ') + (ownedLv ? ' • م' + ownedLv : '') + '</span><span class="gi-hint">' + hintHtml + '</span></span>' +
        '</span>' +
        (isEq ? '<span class="gi-eq-badge">مجهّز</span>' : '') +
        '</button>';
    }).join('');
    listEl.querySelectorAll('.gi-card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var gid = btn.dataset.id;
        var g = KS.gearById(gid);
        var act = btn.dataset.act;
        if (act === 'buy') {
          if (state.gems < g.gemCost) { audio.error(); showToast('تحتاج ' + g.gemCost + ' جوهرة تطوير 💎 (تُجمع من احتلال القلاع حسب الندرة: أخضر 90% • أزرق 60% • أرجواني 30% • برتقالي 10%)'); return; }
          if (state.gold < g.cost) { audio.error(); showToast('الذهب غير كافٍ (' + KS.formatCompact(g.cost, true) + ')'); return; }
          state.gems -= g.gemCost;
          state.gold -= g.cost;
          state.meta.ownedGear[gid] = 1;
          preset[g.slot] = gid;
          audio.upgrade();
          showToast('تم فتح ' + g.name);
          if (window.ArshOnline && window.ArshOnline.token) {
            window.ArshOnline.upgradeGear(gid).then(function (res) {
              if (res && res.ok === false && res.code !== 'NETWORK_ERROR' && res.error) showToast(res.error);
            });
          }
        } else if (act === 'eq') {
          preset[g.slot] = gid;
          audio.select();
        } else if (act === 'upg') {
          var lv = state.meta.ownedGear[gid] || 1;
          var uc = KS.gearUpgradeCost(g, lv);
          if (uc.maxed) return;
          if (state.gems < uc.gems) { audio.error(); showToast('تحتاج ' + uc.gems + ' جوهرة تطوير 💎 (تُجمع من احتلال القلاع حسب الندرة: أخضر 90% • أزرق 60% • أرجواني 30% • برتقالي 10%)'); return; }
          if (state.gold < uc.gold) { audio.error(); showToast('الذهب غير كافٍ (' + KS.formatCompact(uc.gold, true) + ')'); return; }
          state.gems -= uc.gems;
          state.gold -= uc.gold;
          state.meta.ownedGear[gid] = lv + 1;
          audio.upgrade();
          showToast('تم تطوير ' + g.name + ' إلى م' + (lv + 1));
          if (window.ArshOnline && window.ArshOnline.token) {
            window.ArshOnline.upgradeGear(gid).then(function (res) {
              if (res && res.ok === false && res.code !== 'NETWORK_ERROR' && res.error) showToast(res.error);
            });
          }
        }
        updateHUD();
        renderEquipmentModal();
      });
    });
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
    var pTag = isPlayer ? KS.getPlayerGuildTag(guildState) : '';
    document.getElementById('ci-owner').textContent = pTag ? (FACTIONS[o].name + ' [' + pTag + ']') : FACTIONS[o].name;
    document.getElementById('ci-level').textContent = 'م ' + lv + ' من ' + KS.MAX_CASTLE_LEVEL;
    document.getElementById('ci-troops').textContent = isKnown ? KS.formatCompact(Math.floor(continent.troops[cid]), true) : '?';
    document.getElementById('ci-coords').textContent = Math.round(continent.x[cid] + continent.halfW) + ' ; ' + Math.round(continent.z[cid] + continent.halfD);
    var grEl = document.getElementById('ci-gold-rate');
    var trEl = document.getElementById('ci-troop-rate');
    var dfEl = document.getElementById('ci-defense');
    if (grEl) grEl.innerHTML = '<bdi dir="ltr">' + KS.formatRate(gRate) + '</bdi> / ث';
    if (trEl) trEl.innerHTML = '<bdi dir="ltr">+' + KS.formatRate(tRate) + '</bdi> / د';
    if (dfEl) dfEl.innerHTML = '<bdi dir="ltr">' + KS.formatCompact(KS.baseWallDefense(lv), true) + '</bdi>';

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

  /* ---- v4.11.0: Cave Exploration (30 minutes) + Backpack ---- */
  var CAVE_EXPLORE_MS = 30 * 60 * 1000;
  var caveTimerInt = null;

  function caveRemainingMs() {
    if (!state.caveExplore) return 0;
    return Math.max(0, (state.caveExplore.endsAt || 0) - Date.now());
  }
  function fmtCountdown(ms) {
    var s = Math.ceil(ms / 1000);
    var m = Math.floor(s / 60);
    var ss = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss;
  }
  function openCaveDialog(idx) {
    state.caveSelIdx = idx;
    closeAllModals();
    state.radialId = -1;
    renderCaveDialog();
    caveOverlay.classList.remove('hidden');
    if (caveTimerInt) clearInterval(caveTimerInt);
    caveTimerInt = setInterval(function () {
      if (caveOverlay.classList.contains('hidden')) { clearInterval(caveTimerInt); caveTimerInt = null; return; }
      renderCaveDialog();
    }, 500);
  }
  function renderCaveDialog() {
    var statusEl = document.getElementById('cave-status');
    var timerEl = document.getElementById('cave-timer');
    var btn = document.getElementById('cave-action-btn');
    var rewardEl = document.getElementById('cave-reward-line');
    if (!statusEl || !btn) return;
    var ex = state.caveExplore;
    var ready = ex && ex.done && !ex.claimed;
    if (ex && !ex.claimed && !ex.done) {
      statusEl.textContent = 'يستكشف فريقك المغارة الآن… اصبر حتى ينتهي الوقت لجمع العتاد.';
      timerEl.textContent = fmtCountdown(caveRemainingMs());
      btn.textContent = 'جارٍ الاستكشاف…';
      btn.disabled = true;
      rewardEl.textContent = 'عند الانتهاء: قطعة عتاد عشوائية بنظام الندرة (أخضر 90% • أزرق 60% • أرجواني 30% • برتقالي 10%) وربما بطاقة تسريع.';
    } else if (ready) {
      statusEl.textContent = 'انتهى الاستكشاف! وجد الفريق كنز المغارة.';
      timerEl.textContent = '00:00';
      btn.textContent = 'جمع المكافأة 🎁';
      btn.disabled = false;
      rewardEl.textContent = 'اضغط «جمع المكافأة» لإضافة العتاد إلى حقيبة الظهر.';
    } else if (ex && ex.claimed) {
      statusEl.textContent = 'تم جمع مكافأة هذه المغارة. جرّب مغارة أخرى على الخريطة!';
      timerEl.textContent = '30:00';
      btn.textContent = 'تم الاستكشاف ✓';
      btn.disabled = true;
      rewardEl.textContent = 'توجد 2000 مغارة موزعة على الخريطة — ابحث عن القوس الصخري ذي البلورات المضيئة.';
    } else {
      statusEl.textContent = 'مغارة هادئة… لم تُستكشف بعد.';
      timerEl.textContent = '30:00';
      btn.textContent = 'استكشاف المغارة (30 دقيقة)';
      btn.disabled = false;
      rewardEl.textContent = 'قد تجد عتادًا بنظام الندرة: أخضر 90% • أزرق 60% • أرجواني 30% • برتقالي 10%';
    }
  }
  function startCaveExplore(idx) {
    if (state.caveExplore && !state.caveExplore.claimed) return false;
    state.caveExplore = {
      caveIdx: typeof idx === 'number' ? idx : state.caveSelIdx,
      startedAt: Date.now(),
      endsAt: Date.now() + CAVE_EXPLORE_MS,
      done: false,
      claimed: false,
      reward: null,
    };
    saveBackpackState();
    renderCaveDialog();
    showToast('بدأ استكشاف المغارة — 30 دقيقة');
    return true;
  }
  function claimCaveReward() {
    var ex = state.caveExplore;
    if (!ex || ex.claimed) return null;
    if (Date.now() < ex.endsAt) ex.done = false;
    else ex.done = true;
    if (!ex.done) return null;
    var reward = KS.rollCaveReward ? KS.rollCaveReward() : { gearId: 'w_spear', rarity: 'uncommon', card: null };
    ex.reward = reward;
    ex.claimed = true;
    var lines = [];
    if (reward.gearId) {
      var g = KS.gearById(reward.gearId);
      if (g) {
        state.meta.ownedGear[g.id] = Math.max(state.meta.ownedGear[g.id] || 0, 1);
        var rar = KS.RARITY[g.rarity] || {};
        lines.push('حصلت على ' + g.name + ' (' + (rar.label || g.rarity) + ')');
      }
    }
    if (reward.card && state.bpCards.hasOwnProperty(reward.card)) {
      state.bpCards[reward.card]++;
      var cardNames = { troops: 'بطاقة تسريع تدريب الجنود', gold: 'بطاقة تسريع إنتاج الذهب', gems: 'بطاقة جواهر مكتسبة' };
      lines.push('+' + cardNames[reward.card]);
    }
    saveBackpackState();
    showToast(lines.length ? ('🎁 ' + lines.join(' • ')) : 'تم استكشاف المغارة');
    audio.select();
    renderCaveDialog();
    return reward;
  }
  function debugCompleteCave() {
    if (!state.caveExplore) state.caveExplore = { caveIdx: state.caveSelIdx >= 0 ? state.caveSelIdx : 0, startedAt: Date.now() - CAVE_EXPLORE_MS, endsAt: Date.now() - 1, done: true, claimed: false, reward: null };
    state.caveExplore.endsAt = Date.now() - 1;
    state.caveExplore.done = true;
    saveBackpackState();
    renderCaveDialog();
    return state.caveExplore;
  }

  /* ---- Backpack UI ---- */
  var BP_CARD_DEFS = [
    { key: 'troops', ico: '⚔️', name: 'تسريع تدريب الجنود', desc: 'تدريب أسرع ×3 لمدة 5 دقائق في كل القلاع' },
    { key: 'gold', ico: '🪙', name: 'تسريع إنتاج الذهب', desc: 'إنتاج ذهب ×3 لمدة 5 دقائق' },
    { key: 'gems', ico: '💎', name: 'جواهر مكتسبة', desc: 'استخدمها لتحصل فورًا على 25 جوهرة تطوير' },
  ];
  function openBackpackModal() {
    closeAllModals();
    state.radialId = -1;
    renderBackpackModal();
    backpackOverlay.classList.remove('hidden');
  }
  function renderBackpackModal() {
    var gearTab = document.getElementById('bp-tab-gear');
    var cardsTab = document.getElementById('bp-tab-cards');
    var gearPanel = document.getElementById('bp-gear-panel');
    var cardsPanel = document.getElementById('bp-cards-panel');
    if (!gearTab) return;
    var isGear = state.bpTab !== 'cards';
    gearTab.classList.toggle('active', isGear);
    cardsTab.classList.toggle('active', !isGear);
    gearPanel.classList.toggle('hidden', !isGear);
    cardsPanel.classList.toggle('hidden', isGear);
    if (isGear) {
      var grid = document.getElementById('bp-gear-grid');
      var empty = document.getElementById('bp-gear-empty');
      var ownedIds = Object.keys(state.meta.ownedGear || {}).filter(function (id) { return KS.gearById(id); });
      // equipped set across all loadouts
      var equipped = {};
      Object.keys(state.meta.loadouts || {}).forEach(function (lo) {
        var preset = state.meta.loadouts[lo];
        Object.keys(preset).forEach(function (slot) { equipped[preset[slot]] = true; });
      });
      ownedIds.sort(function (a, b) {
        var ga = KS.gearById(a), gb = KS.gearById(b);
        var order = { legendary: 0, epic: 1, rare: 2, uncommon: 3 };
        return (order[ga.rarity] - order[gb.rarity]) || ga.slot.localeCompare(gb.slot);
      });
      grid.innerHTML = ownedIds.map(function (id) {
        var g = KS.gearById(id);
        var rar = KS.RARITY[g.rarity] || {};
        var slotMeta = null;
        (KS.SLOTS || []).forEach(function (s) { if (s.key === g.slot) slotMeta = s; });
        var lv = state.meta.ownedGear[id] || 1;
        return '<button type="button" class="bp-gear-cell" data-bp-gear="' + g.id + '" style="background:' + (rar.bg || '#334155') + '" title="' + g.name + '">' +
          (equipped[g.id] ? '<span class="bp-equipped-tag">مُجهّز</span>' : '') +
          '<span class="bp-gear-ico">' + (slotMeta ? slotMeta.icon : '🎒') + '</span>' +
          '<span class="bp-gear-name">' + g.name + '</span>' +
          '<span class="bp-gear-lv">' + (rar.label || g.rarity) + ' • م' + lv + '</span></button>';
      }).join('');
      empty.classList.toggle('hidden', ownedIds.length > 0);
      grid.querySelectorAll('[data-bp-gear]').forEach(function (cell) {
        cell.addEventListener('click', function () {
          var g = KS.gearById(cell.dataset.bpGear);
          if (!g) return;
          backpackOverlay.classList.add('hidden');
          openEquipmentModal();
          if (typeof state.activeGearSlot !== 'undefined') state.activeGearSlot = g.slot;
          renderEquipmentModal();
        });
      });
    } else {
      BP_CARD_DEFS.forEach(function (def) {
        var row = document.getElementById('bp-card-' + def.key);
        if (!row) return;
        var count = state.bpCards[def.key] || 0;
        row.innerHTML = '<div class="bp-card-info"><span class="bp-card-ico">' + def.ico + '</span>' +
          '<div class="bp-card-txt"><strong>' + def.name + '</strong><small>' + def.desc + '</small></div></div>' +
          '<div><span class="bp-card-count">×' + count + '</span> <button type="button" class="bp-use-btn" data-bp-use="' + def.key + '"' + (count > 0 ? '' : ' disabled') + '>استخدام</button></div>';
      });
      document.querySelectorAll('[data-bp-use]').forEach(function (btn) {
        btn.addEventListener('click', function () { useSpeedupCard(btn.dataset.bpUse); });
      });
      var boostLine = document.getElementById('bp-boost-line');
      var now = Date.now();
      var parts = [];
      if (state.bpBoosts.troopsUntil > now) parts.push('تدريب الجنود ×3 متبقٍ ' + fmtCountdown(state.bpBoosts.troopsUntil - now));
      if (state.bpBoosts.goldUntil > now) parts.push('إنتاج الذهب ×3 متبقٍ ' + fmtCountdown(state.bpBoosts.goldUntil - now));
      boostLine.textContent = parts.length ? ('⚡ ' + parts.join(' • ')) : '';
    }
  }
  function useSpeedupCard(kind) {
    if (!state.bpCards.hasOwnProperty(kind) || state.bpCards[kind] <= 0) return false;
    state.bpCards[kind]--;
    var now = Date.now();
    var BOOST_MS = 5 * 60 * 1000;
    if (kind === 'troops') {
      state.bpBoosts.troopsUntil = Math.max(state.bpBoosts.troopsUntil, now) + BOOST_MS;
      showToast('⚔️ تم تفعيل تسريع تدريب الجنود ×3 لمدة 5 دقائق');
    } else if (kind === 'gold') {
      state.bpBoosts.goldUntil = Math.max(state.bpBoosts.goldUntil, now) + BOOST_MS;
      showToast('🪙 تم تفعيل تسريع إنتاج الذهب ×3 لمدة 5 دقائق');
    } else if (kind === 'gems') {
      state.gems += 25;
      updateHUD();
      showToast('💎 +25 جوهرة تطوير من الحقيبة');
    }
    saveBackpackState();
    audio.select();
    renderBackpackModal();
    return true;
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

  // v4.11.0: pick a cave by screen distance (only when close enough to tap it)
  function pickCaveAt(clientX, clientY) {
    var spots = natureObj && natureObj.caveSpots ? natureObj.caveSpots : [];
    if (!spots.length || cam.dist > 420) return -1;
    var bestIdx = -1;
    var bestScore = 1e9;
    for (var i = 0; i < spots.length; i++) {
      var sp = spots[i];
      if (Math.abs(sp.x - cam.tx) > 260 || Math.abs(sp.z - cam.tz) > 260) continue;
      var sc = projectToScreen(sp.x, sp.y + 1.6 * sp.s, sp.z);
      if (!sc.visible) continue;
      var d = Math.hypot(sc.x - clientX, sc.y - clientY);
      if (d < 30 && d < bestScore) { bestScore = d; bestIdx = i; }
    }
    return bestIdx;
  }

  function pickCastleAt(clientX, clientY) {
    var pt = pickWorldPoint(clientX, clientY);
    if (!pt) return -1;
    var cc = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((pt.x + continent.halfW) / continent.cellW)));
    var cr = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((pt.z + continent.halfD) / continent.cellD)));
    var bestId = -1;
    var bestScore = 1e9;
    var isFar = cam.dist > 540;
    for (var dr = -1; dr <= 1; dr++) {
      var nr = cr + dr; if (nr < 0 || nr >= continent.gridRows) continue;
      for (var dc = -1; dc <= 1; dc++) {
        var nc = cc + dc; if (nc < 0 || nc >= continent.gridCols) continue;
        var list = continent.buckets[nr * continent.gridCols + nc];
        for (var i = 0; i < list.length; i++) {
          var id = list[i];
          var gMult = KS.castleGrowthMult(continent.level[id]);
          var footR = KS.BASE_CASTLE_FOOT_R * gMult;
          var sc = projectToScreen(continent.x[id], continent.y[id] + 1.4 * gMult, continent.z[id]);
          if (!sc.visible) continue;
          var scEdge = projectToScreen(continent.x[id] + footR, continent.y[id] + 1.4 * gMult, continent.z[id]);
          var pxFoot = Math.hypot(scEdge.x - sc.x, scEdge.y - sc.y);
          // Strict castle-sized tap hitbox — zero nearest-castle snapping onto empty ground!
          var hitPx = isFar ? Math.max(9.0, Math.min(13.5, pxFoot * 1.15)) : Math.max(pxFoot * 1.18, 12.0);
          var screenD = Math.hypot(sc.x - clientX, sc.y - clientY);
          if (screenD <= hitPx && screenD < bestScore) {
            bestScore = screenD;
            bestId = id;
          }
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
      if (lastPinchDist > 8 && pd > 8) {
        userTookCamera();
        var pinchRatio = Math.max(0.76, Math.min(1.32, lastPinchDist / pd));
        cam.goalDist *= pinchRatio;
        clampCamTarget();
      }
      lastPinchDist = pd;
      return;
    }
    if (draggingCam) {
      var dx = e.clientX - lastPX, dy = e.clientY - lastPY;
      userTookCamera();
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
    var remKeys = Object.keys(activePointers);
    if (remKeys.length < 2) lastPinchDist = 0;
    if (remKeys.length === 1) {
      // Re-anchor remaining finger so releasing a pinch never snaps/jumps the camera
      var rp = activePointers[remKeys[0]];
      lastPX = rp.x;
      lastPY = rp.y;
      draggingCam = true;
      return;
    }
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
      } else if (pickCaveAt(e.clientX, e.clientY) >= 0) {
        openCaveDialog(pickCaveAt(e.clientX, e.clientY));
        audio.select();
        gestureHint.classList.add('hide');
      } else {
        state.radialId = -1;
        state.selectedId = -1;
        refreshLOD(true);
        updateHUD();
      }
    }
    draggingCam = false;
  }
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);

  canvas.addEventListener('wheel', function (e) {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    userTookCamera();
    cam.goalDist *= e.deltaY > 0 ? 1.14 : 0.88;
    clampCamTarget();
  }, { passive: false });

  /* ---- Minimap: v4.10.0 tap = jump to tapped place (no options popover inside minimap), drag = pan camera ---- */
  var draggingMini = false;
  var miniMoved = false;
  var miniDownX = 0, miniDownY = 0;
  function jumpFromMinimap(clientX, clientY) {
    var rect = minimapCanvas.getBoundingClientRect();
    var u = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    var v = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    cam.goalTx = (u - 0.5) * continent.worldW;
    cam.goalTz = (v - 0.5) * continent.worldD;
    userTookCamera();
    clampCamTarget();
  }
  if (topMinimapCard) {
    topMinimapCard.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      draggingMini = true;
      miniMoved = false;
      miniDownX = e.clientX;
      miniDownY = e.clientY;
    });
    topMinimapCard.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        jumpFromMinimap(e.clientX || miniDownX, e.clientY || miniDownY);
        audio.click();
      }
    });
  }
  window.addEventListener('pointermove', function (e) {
    if (!draggingMini) return;
    if (Math.hypot(e.clientX - miniDownX, e.clientY - miniDownY) >= 8) {
      miniMoved = true;
      jumpFromMinimap(e.clientX, e.clientY);
    }
  });
  window.addEventListener('pointerup', function () {
    if (!draggingMini) return;
    if (!miniMoved) {
      // v4.10.0: a tap on the minimap now jumps straight to the tapped place (the 3 popover options were removed).
      jumpFromMinimap(miniDownX, miniDownY);
      audio.click();
    }
    draggingMini = false;
  });
  window.addEventListener('pointercancel', function () { draggingMini = false; });

  worldPinsLayer.addEventListener('click', function (e) {
    var btn = e.target.closest('.world-pin[data-cap-id]');
    if (!btn) return;
    e.stopPropagation();
    var cid = Number(btn.dataset.capId);
    if (cid < 0) return;
    // v4.10.0: tapping YOUR capital pin flies the camera home (close-up) instead of only opening a radial menu in world view.
    if (cid === (continent.capitalIndices[CG.OWNER_PLAYER] || 0)) {
      cam.goalTx = continent.x[cid]; cam.goalTz = continent.z[cid]; cam.goalDist = 82;
      state.selectedId = cid; state.radialId = -1;
      clampCamTarget(); audio.select(); refreshLOD(true); updateHUD(); updateCapitalMarker();
      showToast('عدت إلى عاصمتك 👑');
      return;
    }
    state.radialId = cid;
    if (continent.owner[cid] === CG.OWNER_PLAYER) state.selectedId = cid;
    else state.targetId = cid;
    audio.select();
    refreshLOD(true);
    updateRadialMenuPosition();
    updateHUD();
  });
  // v4.10.0: touch taps often start a camera drag and swallow the later click, so fire the player-capital pin on pointerdown too.
  worldPinsLayer.addEventListener('pointerdown', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.world-pin[data-cap-id]') : null;
    if (!btn) return;
    var cid = Number(btn.dataset.capId);
    if (cid !== (continent.capitalIndices[CG.OWNER_PLAYER] || 0)) return;
    e.stopPropagation(); e.preventDefault();
    cam.goalTx = continent.x[cid]; cam.goalTz = continent.z[cid]; cam.goalDist = 82;
    state.selectedId = cid; state.radialId = -1;
    clampCamTarget(); audio.select(); refreshLOD(true); updateHUD(); updateCapitalMarker();
    showToast('عدت إلى عاصمتك 👑');
  });
  // v4.10.0 fallback: some touches deliver pointerup without a usable click on the pin button.
  worldPinsLayer.addEventListener('pointerup', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.world-pin[data-cap-id]') : null;
    if (!btn) return;
    var cid = Number(btn.dataset.capId);
    if (cid !== (continent.capitalIndices[CG.OWNER_PLAYER] || 0)) return;
    e.stopPropagation();
    cam.goalTx = continent.x[cid]; cam.goalTz = continent.z[cid]; cam.goalDist = 82;
    state.selectedId = cid; state.radialId = -1;
    clampCamTarget(); audio.select(); refreshLOD(true); updateHUD(); updateCapitalMarker();
    showToast('عدت إلى عاصمتك 👑');
  });

  /* ---- UI Button Bindings ---- */
  document.getElementById('btn-replay').addEventListener('click', function () { resetMatch(false); });
  if (btnSoundEq) {
    btnSoundEq.addEventListener('click', function () {
      var on = audio.toggle();
      btnSoundEq.textContent = on ? '🔊' : '🔇';
      btnSoundEq.classList.toggle('muted', !on);
      btnSoundEq.title = on ? 'كتم الصوت' : 'تشغيل الصوت';
    });
  }
  if (capitalMarker) {
    // v4.10.0: fire on pointerdown too (capture) so a touch that starts a camera drag still returns home reliably.
    var capitalGoHome = function (e) {
      if (e) { e.stopPropagation(); e.preventDefault(); }
      var capId = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
      cam.goalTx = continent.x[capId];
      cam.goalTz = continent.z[capId];
      cam.goalDist = 82;
      state.selectedId = capId;
      state.radialId = -1;
      setMinimapOpen(false);
      clampCamTarget();
      audio.select();
      refreshLOD(true);
      updateHUD();
      updateCapitalMarker();
    };
    capitalMarker.addEventListener('pointerdown', capitalGoHome, true);
    capitalMarker.addEventListener('click', function (e) {
      e.stopPropagation();
      capitalGoHome(e);
    });
  }

  // v4.10.0: the three minimap popover jump buttons (العاصمة/الجبهة/القارة) were removed from inside the minimap per user request.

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
  var radUpgradeBtn = document.getElementById('rad-upgrade');
  if (radUpgradeBtn) {
    radUpgradeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var sid = state.radialId;
      if (sid < 0 || continent.owner[sid] !== CG.OWNER_PLAYER) return;
      upgradePlayerCastle(sid, true);
    });
  }

  // Pre-Attack Slider & Actions
  document.getElementById('close-preattack').addEventListener('click', function () { preattackOverlay.classList.add('hidden'); });
  document.getElementById('pa-slider').addEventListener('input', updatePreAttackPreview);
  document.querySelectorAll('.pa-qbtn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var slider = document.getElementById('pa-slider');
      var max = parseInt(slider.max, 10) || 1;
      if (btn.dataset.pct) {
        state.sendPct = parseFloat(btn.dataset.pct);
        slider.value = String(Math.max(1, Math.round(max * state.sendPct)));
      }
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

  // Top-Right Player Portrait Avatar -> Opens Equipment & 4 Loadouts
  if (btnPlayerAvatar) {
    btnPlayerAvatar.addEventListener('click', function () { openEquipmentModal(); audio.click(); });
  }

  // Bottom Dock Buttons (2 buttons: القلاع / الجباية)
  document.getElementById('close-equipment').addEventListener('click', function () { equipmentOverlay.classList.add('hidden'); if (heroViewer) heroViewer.stop(); });
  document.getElementById('btn-open-cities').addEventListener('click', function () { openCitiesModal(); audio.click(); });
  // v4.11.0: backpack + cave wiring
  document.getElementById('btn-open-backpack').addEventListener('click', function () { openBackpackModal(); audio.click(); });
  document.getElementById('btn-open-backpack-eq').addEventListener('click', function () { openBackpackModal(); audio.click(); });
  document.getElementById('close-backpack').addEventListener('click', function () { backpackOverlay.classList.add('hidden'); });
  document.getElementById('bp-tab-gear').addEventListener('click', function () { state.bpTab = 'gear'; renderBackpackModal(); });
  document.getElementById('bp-tab-cards').addEventListener('click', function () { state.bpTab = 'cards'; renderBackpackModal(); });
  document.getElementById('close-cave').addEventListener('click', function () { caveOverlay.classList.add('hidden'); });
  document.getElementById('cave-action-btn').addEventListener('click', function () {
    var ex = state.caveExplore;
    if (ex && ex.done && !ex.claimed) { claimCaveReward(); return; }
    if (!ex || ex.claimed) startCaveExplore(state.caveSelIdx);
  });
  document.getElementById('close-cities').addEventListener('click', function () { citiesOverlay.classList.add('hidden'); });

  /* ---- Guilds, Power Ranking & Automatic 30-Day Season System (v3.13.0) ---- */
  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function getGearBonusTotal() {
    var b = getTotals();
    return (b.atk || 0) + (b.def || 0) + (b.gen || 0) + (b.spd || 0);
  }
  function getLiveRankings() {
    return KS.buildPowerRankings(continent, FACTIONS, getGearBonusTotal(), guildState);
  }
  function medalForRank(r) {
    return r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : ('#' + r);
  }
  function updateSeasonPillUI() {
    var online = window.ArshOnline;
    var sObj = (online && online.leaderboard && online.leaderboard.season)
      || (online && online.snapshot && online.snapshot.season)
      || seasonState;
    var rem = typeof sObj.remainingMs === 'number' && sObj.endsAt
      ? Math.max(0, sObj.endsAt - Date.now())
      : Math.max(0, (sObj.endsAt || seasonState.endsAt) - Date.now());
    var pill = document.getElementById('rank-season-pill');
    if (pill) {
      pill.textContent = 'الموسم ' + (sObj.seasonNumber || seasonState.seasonNumber) + ' • يتبقى ' + KS.formatSeasonRemaining(rem);
    }
  }
  function openGuildsModal() {
    closeAllModals();
    state.radialId = -1;
    uiSocial.confirmDisband = false;
    renderGuildsModal();
    guildsOverlay.classList.remove('hidden');
    if (window.ArshOnline && window.ArshOnline.token) {
      window.ArshOnline.refreshLeaderboard().then(function () {
        if (!guildsOverlay.classList.contains('hidden')) renderGuildsModal();
      });
    }
  }
  function renderGuildsModal() {
    document.querySelectorAll('#guild-tabs .social-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.gtab === uiSocial.guildTab);
    });
    var body = document.getElementById('guild-body');
    var online = window.ArshOnline;
    var noteEl = document.getElementById('guilds-online-note');
    if (online && online.snapshot) {
      if (noteEl) noteEl.textContent = 'متصل أونلاين — نقابات لاعبين حقيقيين (' + (online.guilds ? online.guilds.length : 0) + ')';
      var myGuild = online.snapshot.player && online.snapshot.player.guild;
      var gList = Array.isArray(online.guilds) ? online.guilds : [];
      if (uiSocial.guildTab === 'browse') {
        if (gList.length === 0) {
          body.innerHTML = '<div class="season-info-card">لا توجد نقابات منشأة بعد — كن أول من ينشئ نقابة حقيقية!</div>';
          return;
        }
        body.innerHTML = '<div class="g-list">' + gList.map(function (g) {
          var isMine = myGuild && myGuild.id === g.id;
          var actHtml = isMine
            ? '<span class="g-badge leader">نقابتك</span>'
            : (!myGuild ? '<button type="button" class="g-mini-btn" data-ogact="join" data-gid="' + escapeHtml(g.id) + '">انضمام</button>' : '');
          return '<div class="g-row ' + (isMine ? 'player-row' : '') + '">' +
            '<div class="g-row-main">' +
            '<div class="guild-crest" style="width:34px;height:34px;font-size:1.1rem;background:' + escapeHtml(g.color || '#2570e8') + '33;border-color:' + escapeHtml(g.color || '#2570e8') + '">' + escapeHtml(g.emblem || '🛡️') + '</div>' +
            '<div class="g-row-text">' +
            '<strong>' + escapeHtml(g.name) + ' <span class="guild-tag" style="background:' + escapeHtml(g.color || '#2570e8') + '">[' + escapeHtml(g.tag) + ']</span></strong>' +
            '<small>الأعضاء: ' + (g.memberCount || 1) + ' • القلاع: ' + KS.formatCompact(g.castles || 0, true) + ' • القوة: ' + KS.formatCompact(g.power || 0, true) + '</small>' +
            '</div></div>' + actHtml + '</div>';
        }).join('') + '</div>';
        bindOnlineGuildEvents(body);
        return;
      }
      if (!myGuild) {
        body.innerHTML =
          '<div class="guild-form">' +
          '<div class="gf-row-2">' +
          '<div class="gf-field"><label>اسم النقابة</label><input id="gf-name" class="gf-input" maxlength="22" placeholder="مثال: فرسان الخليج"></div>' +
          '<div class="gf-field"><label>الرمز (2–4 أحرف)</label><input id="gf-tag" class="gf-input" maxlength="4" placeholder="خليج"></div>' +
          '</div>' +
          '<div class="gf-field"><label>الشعار</label><div class="gf-pick-row">' +
          KS.GUILD_EMBLEMS.map(function (em) {
            return '<button type="button" class="gf-emblem-btn ' + (uiSocial.draftEmblem === em ? 'active' : '') + '" data-emblem="' + em + '">' + em + '</button>';
          }).join('') +
          '</div></div>' +
          '<div class="gf-field"><label>لون الراية</label><div class="gf-pick-row">' +
          KS.GUILD_COLORS.map(function (cl) {
            return '<button type="button" class="gf-color-btn ' + (uiSocial.draftColor === cl ? 'active' : '') + '" data-color="' + cl + '" style="background:' + cl + '" aria-label="لون"></button>';
          }).join('') +
          '</div></div>' +
          '<div class="gf-field"><label>الوصف (اختياري)</label><input id="gf-motto" class="gf-input" maxlength="60" placeholder="شعار النقابة..."></div>' +
          '<div class="gf-field"><label>الخصوصية</label><div class="gf-privacy-row">' +
          '<button type="button" class="gf-priv-btn ' + (uiSocial.draftPrivacy === 'open' ? 'active' : '') + '" data-priv="open">مفتوحة للانضمام</button>' +
          '<button type="button" class="gf-priv-btn ' + (uiSocial.draftPrivacy === 'invite' ? 'active' : '') + '" data-priv="invite">بدعوة فقط</button>' +
          '</div></div>' +
          '<div id="gf-err" class="gf-err hidden"></div>' +
          '<button type="button" id="ogf-submit-btn" class="primary-btn" style="min-height:36px;font-size:0.84rem">إنشاء النقابة أونلاين</button>' +
          '</div>';
        bindOnlineGuildEvents(body);
        return;
      }
      var gMatch = gList.find(function (x) { return x.id === myGuild.id; }) || {};
      var isLeaderOnline = myGuild.leaderUserId && online.userId && myGuild.leaderUserId === online.userId;
      body.innerHTML =
        '<div class="guild-hero-card" style="border-color:' + escapeHtml(myGuild.color || '#2570e8') + '">' +
        '<div class="guild-crest" style="background:' + escapeHtml(myGuild.color || '#2570e8') + '33;border-color:' + escapeHtml(myGuild.color || '#2570e8') + '">' + escapeHtml(myGuild.emblem || '🛡️') + '</div>' +
        '<div class="guild-hero-info">' +
        '<div class="guild-hero-title"><span>' + escapeHtml(myGuild.name) + '</span><span class="guild-tag" style="background:' + escapeHtml(myGuild.color || '#2570e8') + '">[' + escapeHtml(myGuild.tag) + ']</span></div>' +
        (myGuild.motto ? '<div class="guild-motto">' + escapeHtml(myGuild.motto) + '</div>' : '') +
        '<div class="guild-badges">' +
        (isLeaderOnline ? '<span class="g-badge leader">👑 القائد</span>' : '<span class="g-badge">عضو حقيقي</span>') +
        '<span class="g-badge">' + (myGuild.privacy === 'invite' ? 'بدعوة فقط' : 'مفتوحة') + '</span>' +
        '</div></div></div>' +
        '<div class="guild-stats-grid">' +
        '<div class="g-stat"><strong>' + KS.formatCompact(gMatch.power || 0, true) + '</strong><span>القوة</span></div>' +
        '<div class="g-stat"><strong>' + KS.formatCompact(gMatch.castles || 0, true) + '</strong><span>القلاع</span></div>' +
        '<div class="g-stat"><strong>' + KS.formatCompact(gMatch.troops || 0, true) + '</strong><span>الجنود</span></div>' +
        '<div class="g-stat"><strong>' + (gMatch.memberCount || (myGuild.members ? myGuild.members.length : 1)) + '</strong><span>الأعضاء</span></div>' +
        '</div>' +
        '<div class="g-actions-row">' +
        '<button type="button" class="g-mini-btn" data-ogact="open-chat">💬 دردشة النقابة</button>' +
        '<button type="button" class="g-mini-btn danger" data-ogact="leave">مغادرة النقابة</button>' +
        '</div>';
      bindOnlineGuildEvents(body);
      return;
    }
    if (noteEl) noteEl.textContent = 'غير متصل بالسيرفر — وضع العرض المحلي مؤقتاً';
    var rk = getLiveRankings();
    var pg = guildState.playerGuild;
    var activeGuild = KS.getActivePlayerGuild(guildState);

    if (uiSocial.guildTab === 'browse') {
      body.innerHTML = '<div class="g-list">' + rk.guilds.map(function (g) {
        var isMine = g.isPlayerGuild;
        var isJoined = g.isJoinedByPlayer;
        var actionHtml = isMine
          ? '<span class="g-badge leader">نقابتك</span>'
          : isJoined
          ? '<button type="button" class="g-mini-btn danger" data-gact="leave-ai" data-gid="' + g.id + '">مغادرة</button>'
          : (!pg ? '<button type="button" class="g-mini-btn" data-gact="join-ai" data-gid="' + g.id + '">انضمام</button>' : '');
        return '<div class="g-row ' + ((isMine || isJoined) ? 'player-row' : '') + '">' +
          '<div class="g-row-main">' +
          '<div class="guild-crest" style="width:34px;height:34px;font-size:1.1rem;background:' + g.color + '33;border-color:' + g.color + '">' + g.emblem + '</div>' +
          '<div class="g-row-text">' +
          '<strong>' + escapeHtml(g.name) + ' <span class="guild-tag" style="background:' + g.color + '">[' + escapeHtml(g.tag) + ']</span>' + (g.isAI ? ' <span class="ai-label">(ذكاء اصطناعي)</span>' : '') + '</strong>' +
          '<small>الأعضاء: ' + g.memberCount + ' • القلاع: ' + KS.formatCompact(g.castles, true) + ' • القوة: ' + KS.formatCompact(g.power, true) + '</small>' +
          '</div></div>' + actionHtml + '</div>';
      }).join('') + '</div>';
      bindGuildBodyEvents(body);
      return;
    }

    if (!activeGuild || uiSocial.editingGuild) {
      var isEdit = !!(uiSocial.editingGuild && pg);
      var curName = isEdit ? pg.name : '';
      var curTag = isEdit ? pg.tag : '';
      var curMotto = isEdit ? pg.motto : '';
      body.innerHTML =
        '<div class="guild-form">' +
        '<div class="gf-row-2">' +
        '<div class="gf-field"><label>اسم النقابة</label><input id="gf-name" class="gf-input" maxlength="22" placeholder="مثال: فرسان الخليج" value="' + escapeHtml(curName) + '"></div>' +
        '<div class="gf-field"><label>الرمز (2–4 أحرف)</label><input id="gf-tag" class="gf-input" maxlength="4" placeholder="خليج" value="' + escapeHtml(curTag) + '"></div>' +
        '</div>' +
        '<div class="gf-field"><label>الشعار</label><div class="gf-pick-row">' +
        KS.GUILD_EMBLEMS.map(function (em) {
          return '<button type="button" class="gf-emblem-btn ' + (uiSocial.draftEmblem === em ? 'active' : '') + '" data-emblem="' + em + '">' + em + '</button>';
        }).join('') +
        '</div></div>' +
        '<div class="gf-field"><label>لون الراية</label><div class="gf-pick-row">' +
        KS.GUILD_COLORS.map(function (cl) {
          return '<button type="button" class="gf-color-btn ' + (uiSocial.draftColor === cl ? 'active' : '') + '" data-color="' + cl + '" style="background:' + cl + '" aria-label="لون"></button>';
        }).join('') +
        '</div></div>' +
        '<div class="gf-field"><label>الوصف (اختياري)</label><input id="gf-motto" class="gf-input" maxlength="60" placeholder="شعار النقابة..." value="' + escapeHtml(curMotto) + '"></div>' +
        '<div class="gf-field"><label>الخصوصية</label><div class="gf-privacy-row">' +
        '<button type="button" class="gf-priv-btn ' + (uiSocial.draftPrivacy === 'open' ? 'active' : '') + '" data-priv="open">مفتوحة للانضمام</button>' +
        '<button type="button" class="gf-priv-btn ' + (uiSocial.draftPrivacy === 'invite' ? 'active' : '') + '" data-priv="invite">بدعوة فقط</button>' +
        '</div></div>' +
        '<div id="gf-err" class="gf-err hidden"></div>' +
        '<button type="button" id="gf-submit-btn" class="primary-btn" style="min-height:36px;font-size:0.84rem">' + (isEdit ? 'حفظ التعديلات' : 'إنشاء النقابة') + '</button>' +
        (isEdit ? '<button type="button" id="gf-cancel-edit" class="g-mini-btn secondary" style="min-height:30px">إلغاء التعديل</button>' : '') +
        '</div>';
      bindGuildBodyEvents(body);
      return;
    }

    var gStats = rk.guilds.find(function (x) { return x.id === activeGuild.id; }) || {
      power: 0, castles: 0, troops: 0, memberCount: activeGuild.members.length, members: activeGuild.members,
    };
    var isLeader = !!pg;
    var privLabel = activeGuild.privacy === 'invite' ? 'بدعوة فقط' : 'مفتوحة للانضمام';
    var kByFid = {};
    rk.kingdoms.forEach(function (k) { kByFid[k.fid] = k; });

    var memberRows = gStats.members.map(function (fid) {
      var km = kByFid[fid];
      if (!km) return '';
      var canKick = isLeader && fid !== 1;
      return '<div class="g-row ' + (fid === 1 ? 'player-row' : '') + '">' +
        '<div class="g-row-main"><span class="g-dot" style="background:' + km.color + '"></span>' +
        '<div class="g-row-text"><strong>' + escapeHtml(km.name) + (fid === 1 ? ' 👑' : ' <span class="ai-label">(ذكاء اصطناعي)</span>') + '</strong>' +
        '<small>القلاع: ' + KS.formatCompact(km.castles, true) + ' • الجنود: ' + KS.formatCompact(km.troops, true) + ' • القوة: ' + KS.formatCompact(km.power, true) + '</small></div></div>' +
        (canKick ? '<button type="button" class="g-mini-btn danger" data-gact="kick" data-fid="' + fid + '">إزالة</button>' : (fid === 1 && isLeader ? '<span class="g-badge leader">القائد</span>' : '')) +
        '</div>';
    }).join('');

    var recruitHtml = '';
    if (isLeader) {
      var avail = rk.kingdoms.filter(function (k) { return k.fid !== 1 && activeGuild.members.indexOf(k.fid) === -1; });
      if (avail.length > 0) {
        recruitHtml = '<div class="g-section-title">دعوة ممالك حليفة (ذكاء اصطناعي)</div><div class="g-list">' +
          avail.map(function (k) {
            return '<div class="g-row">' +
              '<div class="g-row-main"><span class="g-dot" style="background:' + k.color + '"></span>' +
              '<div class="g-row-text"><strong>' + escapeHtml(k.name) + ' <span class="ai-label">(ذكاء اصطناعي)</span></strong>' +
              '<small>القلاع: ' + KS.formatCompact(k.castles, true) + ' • القوة: ' + KS.formatCompact(k.power, true) + '</small></div></div>' +
              '<button type="button" class="g-mini-btn" data-gact="invite" data-fid="' + k.fid + '">+ دعوة</button></div>';
          }).join('') + '</div>';
      }
    }

    var actionsHtml = isLeader
      ? '<div class="g-actions-row">' +
        '<button type="button" class="g-mini-btn secondary" data-gact="edit">تعديل النقابة</button>' +
        '<button type="button" class="g-mini-btn danger" data-gact="disband">' + (uiSocial.confirmDisband ? 'تأكيد حل النقابة؟' : 'حل النقابة') + '</button>' +
        '</div>'
      : '<button type="button" class="g-mini-btn danger" data-gact="leave-ai" data-gid="' + activeGuild.id + '">مغادرة النقابة</button>';

    body.innerHTML =
      '<div class="guild-hero-card" style="border-color:' + activeGuild.color + '">' +
      '<div class="guild-crest" style="background:' + activeGuild.color + '33;border-color:' + activeGuild.color + '">' + activeGuild.emblem + '</div>' +
      '<div class="guild-hero-info">' +
      '<div class="guild-hero-title"><span>' + escapeHtml(activeGuild.name) + '</span><span class="guild-tag" style="background:' + activeGuild.color + '">[' + escapeHtml(activeGuild.tag) + ']</span></div>' +
      (activeGuild.motto ? '<div class="guild-motto">' + escapeHtml(activeGuild.motto) + '</div>' : '') +
      '<div class="guild-badges">' +
      (isLeader ? '<span class="g-badge leader">👑 القائد</span>' : '<span class="g-badge">تحالف ذكاء اصطناعي</span>') +
      '<span class="g-badge">' + privLabel + '</span>' +
      '</div></div></div>' +
      '<div class="guild-stats-grid">' +
      '<div class="g-stat"><strong>' + KS.formatCompact(gStats.power, true) + '</strong><span>القوة</span></div>' +
      '<div class="g-stat"><strong>' + KS.formatCompact(gStats.castles, true) + '</strong><span>القلاع</span></div>' +
      '<div class="g-stat"><strong>' + KS.formatCompact(gStats.troops, true) + '</strong><span>الجنود</span></div>' +
      '<div class="g-stat"><strong>' + gStats.memberCount + '</strong><span>الأعضاء</span></div>' +
      '</div>' +
      '<div class="g-section-title">الأعضاء (' + gStats.memberCount + ')</div>' +
      '<div class="g-list">' + memberRows + '</div>' +
      recruitHtml + actionsHtml;
    bindGuildBodyEvents(body);
  }
  function bindOnlineGuildEvents(body) {
    body.querySelectorAll('.gf-emblem-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        uiSocial.draftEmblem = b.dataset.emblem;
        body.querySelectorAll('.gf-emblem-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        audio.click();
      });
    });
    body.querySelectorAll('.gf-color-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        uiSocial.draftColor = b.dataset.color;
        body.querySelectorAll('.gf-color-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        audio.click();
      });
    });
    body.querySelectorAll('.gf-priv-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        uiSocial.draftPrivacy = b.dataset.priv;
        body.querySelectorAll('.gf-priv-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        audio.click();
      });
    });
    var subBtn = body.querySelector('#ogf-submit-btn');
    if (subBtn) {
      subBtn.addEventListener('click', function () {
        var nm = (body.querySelector('#gf-name').value || '').trim().slice(0, 22);
        var tg = (body.querySelector('#gf-tag').value || '').trim().slice(0, 4);
        var mt = (body.querySelector('#gf-motto').value || '').trim().slice(0, 60);
        var errEl = body.querySelector('#gf-err');
        if (!nm) { errEl.textContent = 'أدخل اسم النقابة'; errEl.classList.remove('hidden'); audio.error(); return; }
        if (tg.length < 2) { errEl.textContent = 'الرمز يجب أن يكون من 2 إلى 4 أحرف'; errEl.classList.remove('hidden'); audio.error(); return; }
        subBtn.disabled = true;
        window.ArshOnline.createGuild({
          name: nm,
          tag: tg,
          emblem: uiSocial.draftEmblem,
          color: uiSocial.draftColor,
          motto: mt,
          privacy: uiSocial.draftPrivacy,
        }).then(function (res) {
          subBtn.disabled = false;
          if (!res || !res.ok) {
            errEl.textContent = (res && res.error) || 'تعذر إنشاء النقابة.';
            errEl.classList.remove('hidden');
            audio.error();
            return;
          }
          audio.upgrade();
          showToast('تم إنشاء نقابة ' + nm + ' [' + tg + '] أونلاين!');
          renderGuildsModal();
        });
      });
    }
    body.querySelectorAll('[data-ogact]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.dataset.ogact;
        if (act === 'join') {
          btn.disabled = true;
          window.ArshOnline.joinGuild(btn.dataset.gid).then(function (res) {
            btn.disabled = false;
            if (!res || !res.ok) {
              audio.error();
              showToast((res && res.error) || 'تعذر الانضمام للنقابة.');
              return;
            }
            audio.upgrade();
            uiSocial.guildTab = 'mine';
            showToast('انضممت إلى النقابة!');
            renderGuildsModal();
          });
        } else if (act === 'leave') {
          btn.disabled = true;
          window.ArshOnline.leaveGuild().then(function (res) {
            btn.disabled = false;
            if (!res || !res.ok) {
              audio.error();
              showToast((res && res.error) || 'تعذر مغادرة النقابة.');
              return;
            }
            audio.click();
            showToast('تمت مغادرة النقابة');
            renderGuildsModal();
          });
        } else if (act === 'open-chat') {
          openChatModal('guild');
        }
      });
    });
  }
  function bindGuildBodyEvents(body) {
    body.querySelectorAll('.gf-emblem-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        uiSocial.draftEmblem = b.dataset.emblem;
        body.querySelectorAll('.gf-emblem-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        audio.click();
      });
    });
    body.querySelectorAll('.gf-color-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        uiSocial.draftColor = b.dataset.color;
        body.querySelectorAll('.gf-color-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        audio.click();
      });
    });
    body.querySelectorAll('.gf-priv-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        uiSocial.draftPrivacy = b.dataset.priv;
        body.querySelectorAll('.gf-priv-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
        audio.click();
      });
    });
    var subBtn = body.querySelector('#gf-submit-btn');
    if (subBtn) {
      subBtn.addEventListener('click', function () {
        var nm = (body.querySelector('#gf-name').value || '').trim().slice(0, 22);
        var tg = (body.querySelector('#gf-tag').value || '').trim().slice(0, 4);
        var mt = (body.querySelector('#gf-motto').value || '').trim().slice(0, 60);
        var errEl = body.querySelector('#gf-err');
        if (!nm) { errEl.textContent = 'أدخل اسم النقابة'; errEl.classList.remove('hidden'); audio.error(); return; }
        if (tg.length < 2) { errEl.textContent = 'الرمز يجب أن يكون من 2 إلى 4 أحرف'; errEl.classList.remove('hidden'); audio.error(); return; }
        if (uiSocial.editingGuild && guildState.playerGuild) {
          guildState.playerGuild.name = nm;
          guildState.playerGuild.tag = tg;
          guildState.playerGuild.emblem = uiSocial.draftEmblem;
          guildState.playerGuild.color = uiSocial.draftColor;
          guildState.playerGuild.motto = mt;
          guildState.playerGuild.privacy = uiSocial.draftPrivacy;
          showToast('تم تحديث بيانات النقابة [' + tg + ']');
        } else {
          guildState.playerGuild = {
            id: 'pg_' + Date.now(),
            name: nm,
            tag: tg,
            emblem: uiSocial.draftEmblem,
            color: uiSocial.draftColor,
            motto: mt,
            privacy: uiSocial.draftPrivacy,
            members: [1],
          };
          guildState.joinedAiGuildId = null;
          showToast('تم إنشاء نقابة ' + nm + ' [' + tg + ']!');
        }
        uiSocial.editingGuild = false;
        KS.saveGuildState(guildState);
        audio.upgrade();
        renderGuildsModal();
      });
    }
    var cancelEdit = body.querySelector('#gf-cancel-edit');
    if (cancelEdit) {
      cancelEdit.addEventListener('click', function () {
        uiSocial.editingGuild = false;
        renderGuildsModal();
      });
    }
    body.querySelectorAll('[data-gact]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.dataset.gact;
        if (act === 'invite' && guildState.playerGuild) {
          var fid = parseInt(btn.dataset.fid, 10);
          if (fid >= 2 && fid <= 6 && guildState.playerGuild.members.indexOf(fid) === -1) {
            guildState.playerGuild.members.push(fid);
            KS.saveGuildState(guildState);
            audio.upgrade();
            showToast('انضمت ' + FACTIONS[fid].name + ' (ذكاء اصطناعي) إلى نقابتك');
            renderGuildsModal();
          }
        } else if (act === 'kick' && guildState.playerGuild) {
          var kfid = parseInt(btn.dataset.fid, 10);
          guildState.playerGuild.members = guildState.playerGuild.members.filter(function (m) { return m !== kfid; });
          KS.saveGuildState(guildState);
          audio.click();
          showToast('تمت إزالة ' + FACTIONS[kfid].name);
          renderGuildsModal();
        } else if (act === 'edit' && guildState.playerGuild) {
          uiSocial.draftEmblem = guildState.playerGuild.emblem;
          uiSocial.draftColor = guildState.playerGuild.color;
          uiSocial.draftPrivacy = guildState.playerGuild.privacy;
          uiSocial.editingGuild = true;
          renderGuildsModal();
        } else if (act === 'disband') {
          if (!uiSocial.confirmDisband) {
            uiSocial.confirmDisband = true;
            renderGuildsModal();
            return;
          }
          guildState.playerGuild = null;
          uiSocial.confirmDisband = false;
          uiSocial.editingGuild = false;
          KS.saveGuildState(guildState);
          audio.click();
          showToast('تم حل النقابة');
          renderGuildsModal();
        } else if (act === 'join-ai') {
          guildState.joinedAiGuildId = btn.dataset.gid;
          KS.saveGuildState(guildState);
          audio.upgrade();
          uiSocial.guildTab = 'mine';
          showToast('انضممت إلى التحالف');
          renderGuildsModal();
        } else if (act === 'leave-ai') {
          guildState.joinedAiGuildId = null;
          KS.saveGuildState(guildState);
          audio.click();
          showToast('تمت مغادرة التحالف');
          renderGuildsModal();
        }
      });
    });
  }

  function openRankingModal() {
    closeAllModals();
    state.radialId = -1;
    renderRankingModal();
    rankingOverlay.classList.remove('hidden');
    if (window.ArshOnline && window.ArshOnline.token) {
      window.ArshOnline.refreshLeaderboard().then(function () {
        if (!rankingOverlay.classList.contains('hidden')) renderRankingModal();
      });
    }
  }
  function renderRankingModal() {
    updateSeasonPillUI();
    document.querySelectorAll('#rank-tabs .social-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.rtab === uiSocial.rankTab);
    });
    var online = window.ArshOnline;
    if (online && online.leaderboard && Array.isArray(online.leaderboard.kingdoms)) {
      var lb = online.leaderboard;
      var lbK = lb.kingdoms || [];
      var lbG = lb.guilds || [];
      var lbS = lb.season || seasonState;
      var meRow = lbK.find(function (k) { return online.userId && k.userId === online.userId; });
      var sumElOn = document.getElementById('rank-player-summary');
      if (sumElOn) {
        sumElOn.textContent = meRow
          ? ('ترتيبك أونلاين: #' + meRow.rank + ' • القوة: ' + KS.formatCompact(meRow.power || 0, true))
          : ('لاعبون أونلاين: ' + lbK.length);
      }
      var bodyOn = document.getElementById('rank-body');
      if (uiSocial.rankTab === 'kingdoms') {
        bodyOn.innerHTML = '<div class="g-list">' + lbK.map(function (k) {
          var isMe = online.userId && k.userId === online.userId;
          var tagHtml = k.guildTag ? ' <span class="guild-tag" style="background:' + escapeHtml(k.color || '#2570e8') + '">[' + escapeHtml(k.guildTag) + ']</span>' : '';
          var rankCls = k.rank === 1 ? 'rank-top-1' : (k.rank === 2 ? 'rank-top-2' : (k.rank === 3 ? 'rank-top-3' : ''));
          return '<div class="g-row ' + rankCls + ' ' + (isMe ? 'player-row' : '') + '" data-rk-uid="' + escapeHtml(k.userId || '') + '">' +
            '<div class="g-row-main">' +
            '<span class="g-rank-num">' + medalForRank(k.rank) + '</span>' +
            '<span class="g-dot" style="background:' + escapeHtml(k.color || '#38bdf8') + '"></span>' +
            '<div class="g-row-text">' +
            '<strong>' + escapeHtml(k.name) + tagHtml + (isMe ? ' 👑' : '') + '</strong>' +
            '<small>القلاع: ' + KS.formatCompact(k.castles || 0, true) + ' • الجنود: ' + KS.formatCompact(k.troops || 0, true) + '</small>' +
            '</div></div>' +
            '<div class="g-row-right"><strong>' + KS.formatCompact(k.power || 0, true) + '</strong><small>قوة</small></div>' +
            '</div>';
        }).join('') + '</div>';
        return;
      }
      if (uiSocial.rankTab === 'guilds') {
        if (lbG.length === 0) {
          bodyOn.innerHTML = '<div class="season-info-card">لا توجد نقابات مسجلة في هذا الموسم بعد.</div>';
          return;
        }
        var myGId = online.snapshot && online.snapshot.player && online.snapshot.player.guild ? online.snapshot.player.guild.id : null;
        bodyOn.innerHTML = '<div class="g-list">' + lbG.map(function (g) {
          var gRankCls = g.rank === 1 ? 'rank-top-1' : (g.rank === 2 ? 'rank-top-2' : (g.rank === 3 ? 'rank-top-3' : ''));
          return '<div class="g-row ' + gRankCls + ' ' + (myGId && g.id === myGId ? 'player-row' : '') + '">' +
            '<div class="g-row-main">' +
            '<span class="g-rank-num">' + medalForRank(g.rank) + '</span>' +
            '<div class="guild-crest" style="width:30px;height:30px;font-size:1rem;background:' + escapeHtml(g.color || '#2570e8') + '33;border-color:' + escapeHtml(g.color || '#2570e8') + '">' + escapeHtml(g.emblem || '🛡️') + '</div>' +
            '<div class="g-row-text">' +
            '<strong>' + escapeHtml(g.name) + ' <span class="guild-tag" style="background:' + escapeHtml(g.color || '#2570e8') + '">[' + escapeHtml(g.tag) + ']</span></strong>' +
            '<small>الأعضاء: ' + (g.memberCount || 1) + ' • القلاع: ' + KS.formatCompact(g.castles || 0, true) + '</small>' +
            '</div></div>' +
            '<div class="g-row-right"><strong>' + KS.formatCompact(g.power || 0, true) + '</strong><small>قوة</small></div>' +
            '</div>';
        }).join('') + '</div>';
        return;
      }
      var sRem = Math.max(0, (lbS.endsAt || Date.now()) - Date.now());
      var sHist = Array.isArray(lbS.history) ? lbS.history : [];
      bodyOn.innerHTML =
        '<div class="season-info-card"><strong>الموسم الحالي أونلاين: ' + (lbS.seasonNumber || 1) + '</strong><br>يتبقى: ' + KS.formatSeasonRemaining(sRem) + '<br>المدن والمستويات والذهب والجنود تعود للبداية كل 30 يوماً • النقابة والعتاد والجواهر محفوظة</div>' +
        '<div class="g-section-title">سجل أبطال المواسم (' + sHist.length + ')</div>' +
        (sHist.length === 0 ? '<div class="season-info-card">لا توجد مواسم سابقة مسجلة بعد.</div>' : '<div class="g-list">' + sHist.map(function (h) {
          return '<div class="g-row"><div class="g-row-main"><span class="g-rank-num">🏆</span><div class="g-row-text"><strong>الموسم ' + h.seasonNumber + ' — ' + escapeHtml(h.championName || '') + '</strong></div></div><div class="g-row-right"><strong>' + KS.formatCompact(h.championPower || 0, true) + '</strong><small>قوة</small></div></div>';
        }).join('') + '</div>');
      return;
    }
    var rk = getLiveRankings();
    var pk = rk.playerKingdom;
    var sumEl = document.getElementById('rank-player-summary');
    if (sumEl && pk) {
      sumEl.textContent = 'ترتيبك الحالي: #' + pk.rank + ' • القوة: ' + KS.formatCompact(pk.power, true);
    }
    var body = document.getElementById('rank-body');
    if (uiSocial.rankTab === 'kingdoms') {
      body.innerHTML = '<div class="g-list">' + rk.kingdoms.map(function (k) {
        var tagHtml = k.guildTag ? ' <span class="guild-tag" style="background:' + (k.guildColor || '#2570e8') + '">[' + escapeHtml(k.guildTag) + ']</span>' : '';
        var rankCls = k.rank === 1 ? 'rank-top-1' : (k.rank === 2 ? 'rank-top-2' : (k.rank === 3 ? 'rank-top-3' : ''));
        return '<div class="g-row ' + rankCls + ' ' + (k.isPlayer ? 'player-row' : '') + '" data-rk-fid="' + k.fid + '">' +
          '<div class="g-row-main">' +
          '<span class="g-rank-num">' + medalForRank(k.rank) + '</span>' +
          '<span class="g-dot" style="background:' + k.color + '"></span>' +
          '<div class="g-row-text">' +
          '<strong>' + escapeHtml(k.name) + tagHtml + (k.isAI ? ' <span class="ai-label">(ذكاء اصطناعي)</span>' : '') + '</strong>' +
          '<small>القلاع: ' + KS.formatCompact(k.castles, true) + ' • الجنود: ' + KS.formatCompact(k.troops, true) + '</small>' +
          '</div></div>' +
          '<div class="g-row-right"><strong>' + KS.formatCompact(k.power, true) + '</strong><small>قوة</small></div>' +
          '</div>';
      }).join('') + '</div>';
      return;
    }
    if (uiSocial.rankTab === 'guilds') {
      body.innerHTML = '<div class="g-list">' + rk.guilds.map(function (g) {
        var hl = g.isPlayerGuild || g.isJoinedByPlayer;
        var gRankCls = g.rank === 1 ? 'rank-top-1' : (g.rank === 2 ? 'rank-top-2' : (g.rank === 3 ? 'rank-top-3' : ''));
        return '<div class="g-row ' + gRankCls + ' ' + (hl ? 'player-row' : '') + '">' +
          '<div class="g-row-main">' +
          '<span class="g-rank-num">' + medalForRank(g.rank) + '</span>' +
          '<div class="guild-crest" style="width:30px;height:30px;font-size:1rem;background:' + g.color + '33;border-color:' + g.color + '">' + g.emblem + '</div>' +
          '<div class="g-row-text">' +
          '<strong>' + escapeHtml(g.name) + ' <span class="guild-tag" style="background:' + g.color + '">[' + escapeHtml(g.tag) + ']</span>' + (g.isAI ? ' <span class="ai-label">(ذكاء اصطناعي)</span>' : '') + '</strong>' +
          '<small>الأعضاء: ' + g.memberCount + ' • القلاع: ' + KS.formatCompact(g.castles, true) + '</small>' +
          '</div></div>' +
          '<div class="g-row-right"><strong>' + KS.formatCompact(g.power, true) + '</strong><small>قوة</small></div>' +
          '</div>';
      }).join('') + '</div>';
      return;
    }
    var rem = Math.max(0, seasonState.endsAt - Date.now());
    var histHtml = seasonState.history.length === 0
      ? '<div class="season-info-card">لا توجد مواسم سابقة مسجلة بعد — يُحفظ بطل كل موسم هنا تلقائياً عند انتهاء الـ 30 يوماً.</div>'
      : '<div class="g-list">' + seasonState.history.map(function (h) {
          var hTag = h.guildTag ? ' <span class="guild-tag" style="background:#2570e8">[' + escapeHtml(h.guildTag) + ']</span>' : '';
          var pRec = typeof h.playerCastles === 'number' ? ' • قلاعك: ' + KS.formatCompact(h.playerCastles, true) : '';
          return '<div class="g-row">' +
            '<div class="g-row-main"><span class="g-rank-num">🏆</span>' +
            '<div class="g-row-text"><strong>الموسم ' + h.seasonNumber + ' — ' + escapeHtml(h.championName) + hTag + '</strong>' +
            '<small>' + escapeHtml(h.endedDate || '') + ' • قلاع البطل: ' + KS.formatCompact(h.championCastles, true) + pRec + '</small></div></div>' +
            '<div class="g-row-right"><strong>' + KS.formatCompact(h.championPower, true) + '</strong><small>قوة</small></div></div>';
        }).join('') + '</div>';
    body.innerHTML =
      '<div class="season-info-card"><strong>الموسم الحالي: ' + seasonState.seasonNumber + '</strong><br>يتبقى: ' + KS.formatSeasonRemaining(rem) + '<br>المدن والمستويات والذهب والجنود تعود للبداية كل 30 يوماً • النقابة والعتاد والجواهر محفوظة</div>' +
      '<div class="g-section-title">سجل أبطال المواسم (' + seasonState.history.length + ')</div>' + histHtml;
  }

  function rolloverToNewSeason(showModal) {
    var endedNum = seasonState.seasonNumber;
    var rk = getLiveRankings();
    var champ = rk.kingdoms[0] || { name: FACTIONS[1].name, fid: 1, guildTag: '', power: 0, castles: 1 };
    var playerRec = rk.playerKingdom || { castles: 1, power: 0, guildTag: '' };
    var topGuild = rk.guilds[0] || null;
    var record = {
      seasonNumber: endedNum,
      endedAt: Date.now(),
      endedDate: KS.formatSeasonDate(Date.now()),
      championName: champ.name,
      championFid: champ.fid,
      guildTag: champ.guildTag || '',
      championPower: champ.power,
      championCastles: champ.castles,
      playerCastles: playerRec.castles,
      playerPower: playerRec.power,
      topGuildName: topGuild ? topGuild.name : '',
      topGuildTag: topGuild ? topGuild.tag : '',
    };
    var newHist = [record].concat(seasonState.history || []).slice(0, 20);
    seasonState = KS.createFreshSeason(endedNum + 1, Date.now(), newHist);
    KS.saveSeasonState(seasonState);

    var keepMeta = state.meta;
    var keepGems = state.gems;
    clearDynamicEntities();
    closeAllModals();
    continent = CG.generateContinent(20261229);
    albedoPack = CG.createContinentAlbedoTexture(continent, FACTION_HEX);
    terrainMesh.material.map = albedoPack.texture;
    terrainMesh.material.needsUpdate = true;
    pathfinder = CG.buildPathfinder(continent);
    for (var k = 0; k < TOTAL; k++) {
      farCastles.updateInstanceColor(k, continent.owner[k], continent.type[k] === 3);
      farCastles.updateInstanceScale(k);
    }
    state.elapsed = 0;
    state.gold = 200;
    state.totalGold = 200;
    state.gems = keepGems;
    state.meta = keepMeta;
    state.aiGold = [0, 0, 200, 200, 200, 200, 200];
    state.capturedCount = 0;
    state.battlesWon = 0;
    var capId = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
    state.selectedId = capId;
    state.radialId = -1;
    state.targetId = findNearbyEnemy(capId);
    state.upgrades = { def: 0, gen: 0, atk: 0 };
    state.simCursor = 0;
    state.aiCooldowns = [0, 0, 1.8, 2.2, 2.6, 3.0, 3.4];
    state.aiUpgradeCooldowns = [0, 0, 12, 14, 16, 18, 20];
    state.dangerTimer = 0;
    lastWorldPinsHtml = '';
    dangerVignette.classList.add('hidden');
    dangerAlert.classList.add('hidden');
    cam.tx = cam.goalTx = continent.x[capId];
    cam.tz = cam.goalTz = continent.z[capId];
    cam.dist = cam.goalDist = 82;
    recountAll();
    refreshLOD(true);
    updateHUD();
    renderMinimap();
    updateSeasonPillUI();

    if (showModal) {
      document.getElementById('sr-title').textContent = 'انتهى الموسم ' + endedNum + ' وبدأ الموسم ' + seasonState.seasonNumber + '!';
      document.getElementById('sr-sub').textContent = 'عادت جميع القلاع الـ 10,000 إلى البداية (1/10,000 • م1) للتنافس من جديد.';
      var cTag = record.guildTag ? ' [' + escapeHtml(record.guildTag) + ']' : '';
      document.getElementById('sr-champ-box').innerHTML =
        '<strong>بطل الموسم ' + endedNum + ': ' + escapeHtml(record.championName) + cTag + '</strong><br>' +
        'القوة: ' + KS.formatCompact(record.championPower, true) + ' • القلاع: ' + KS.formatCompact(record.championCastles, true) +
        '<br>سجّلت مملكتك: ' + KS.formatCompact(record.playerCastles, true) + ' قلعة';
      seasonResetOverlay.classList.remove('hidden');
    }
    return record;
  }
  function checkSeasonExpiry(showModal) {
    if (Date.now() >= seasonState.endsAt) {
      return rolloverToNewSeason(showModal !== false);
    }
    return null;
  }

  document.getElementById('btn-open-guilds').addEventListener('click', function () { openGuildsModal(); audio.click(); });
  document.getElementById('close-guilds').addEventListener('click', function () { guildsOverlay.classList.add('hidden'); });
  document.querySelectorAll('#guild-tabs .social-tab').forEach(function (t) {
    t.addEventListener('click', function () {
      uiSocial.guildTab = t.dataset.gtab;
      uiSocial.editingGuild = false;
      uiSocial.confirmDisband = false;
      audio.click();
      renderGuildsModal();
    });
  });
  document.getElementById('btn-open-ranking').addEventListener('click', function () { openRankingModal(); audio.click(); });
  document.getElementById('close-ranking').addEventListener('click', function () { rankingOverlay.classList.add('hidden'); });
  document.querySelectorAll('#rank-tabs .social-tab').forEach(function (t) {
    t.addEventListener('click', function () {
      uiSocial.rankTab = t.dataset.rtab;
      audio.click();
      renderRankingModal();
    });
  });
  document.getElementById('rank-player-summary').addEventListener('click', function () {
    if (uiSocial.rankTab !== 'kingdoms') {
      uiSocial.rankTab = 'kingdoms';
      renderRankingModal();
    }
    var row = document.querySelector('#rank-body [data-rk-fid="1"]');
    if (row) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      row.classList.add('flash-row');
      setTimeout(function () { row.classList.remove('flash-row'); }, 1200);
    }
  });
  document.getElementById('btn-start-new-season').addEventListener('click', function () {
    seasonResetOverlay.classList.add('hidden');
    audio.upgrade();
    showToast('بدأ الموسم ' + seasonState.seasonNumber + ' — بالتوفيق!');
  });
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
    if (window.ArshOnline && window.ArshOnline.token) {
      window.ArshOnline.collectTax().then(function (res) {
        if (!res || !res.ok) {
          audio.error();
          if (res && res.taxNextAt) setTaxNextAt(res.taxNextAt);
          showToast((res && res.error) || ('الجباية القادمة بعد ' + formatCountdownHMS((res && res.remainingMs) || getTaxRemainingMs())));
          updateTaxButton();
          return;
        }
        if (typeof res.taxNextAt === 'number') setTaxNextAt(res.taxNextAt);
        if (typeof res.gold === 'number') state.gold = res.gold;
        if (res.amount > 0) spawnFloatingCoins(res.amount);
        audio.upgrade();
        updateHUD();
        showToast('تم جمع جباية 10%: +' + KS.formatCompact(res.amount || 0, true) + ' ذهب (تعود بعد 12 ساعة)');
      });
      return;
    }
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

  btnCityInfo.addEventListener('click', function () {
    if (state.selectedId >= 0) openCastleInfoModal(state.selectedId);
  });
  document.getElementById('close-castle-info').addEventListener('click', function () { castleInfoOverlay.classList.add('hidden'); });
  function upgradePlayerCastle(sid, fromRadial) {
    if (sid < 0 || continent.owner[sid] !== CG.OWNER_PLAYER) return false;
    var curLv = continent.level[sid];
    if (curLv >= KS.MAX_CASTLE_LEVEL) {
      showToast('وصلت القلعة إلى أقصى مستوى (' + KS.MAX_CASTLE_LEVEL + ')');
      return false;
    }
    var cost = KS.upgradeCostForLevel(curLv);
    if (state.gold < cost) {
      audio.error();
      showToast('الذهب غير كافٍ للتطوير (' + KS.formatCompact(cost, true) + ' 🪙)');
      return false;
    }
    var prevTier = KS.castleSizeTier(curLv);
    state.gold -= cost;
    continent.level[sid] = curLv + 1;
    var nextTier = KS.castleSizeTier(continent.level[sid]);
    farCastles.updateInstanceScale(sid);
    recountAll();
    audio.upgrade();
    var uMult = KS.castleGrowthMult(continent.level[sid]);
    spawnImpactFlash(continent.x[sid], continent.y[sid] + 1.0, continent.z[sid], '#fff2b2', 6.4 * uMult);
    spawnShockwave(continent.x[sid], continent.y[sid], continent.z[sid], '#ffe066', 10.5 * uMult);
    spawnShockwave(continent.x[sid], continent.y[sid], continent.z[sid], '#5ec2ff', 7.4 * uMult);
    spawnBurst(continent.x[sid], continent.y[sid] + 2.2, continent.z[sid], '#ffe066', 16, 1.5);
    spawnBurst(continent.x[sid], continent.y[sid] + 2.2, continent.z[sid], '#7cc6ff', 8, 1.25);
    if (fromRadial) {
      var growNote = nextTier > prevTier ? ' • 🏰 زاد حجم القلعة!' : '';
      showToast('تم تطوير ' + continent.getName(sid) + ' إلى م' + continent.level[sid] + growNote);
    }
    if (window.ArshOnline && window.ArshOnline.token) {
      window.ArshOnline.upgradeCastle(window.ArshOnline.serverCapitalId).then(function (res) {
        if (res && res.ok === false && res.code !== 'NETWORK_ERROR' && res.error) showToast(res.error);
      });
    }
    refreshLOD(true);
    updateHUD();
    updateRadialMenuPosition();
    return true;
  }

  document.getElementById('ci-upgrade-btn').addEventListener('click', function () {
    var sid = state.infoCastleId;
    if (upgradePlayerCastle(sid, false)) openCastleInfoModal(sid);
  });

  btnCityUpgrade.addEventListener('click', function () {
    upgradePlayerCastle(state.selectedId, false);
  });

  /* ---- Resize Handler ---- */
  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ---- Main Smooth Animation Loop ---- */
  var motionBlurState = { x: 0, z: 0 }; // v4.9.0 camera-velocity tracker for the motion-blur approximation
  var lastTime = performance.now();
  var clockT = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    var rawDt = Math.max(0, Math.min(0.05, (now - lastTime) * 0.001));
    lastTime = now;
    clockT += rawDt;

    oceanObj.material.uniforms.uTime.value = clockT;
    // v4.10.0 terrain sand simulation: advance time + sync quality values every frame (shader may compile after applyGraphicsQuality)
    if (terrainMesh && terrainMesh.material && terrainMesh.material.userData && terrainMesh.material.userData.shaderRef) {
      var terrSh = terrainMesh.material.userData.shaderRef;
      if (terrSh.uniforms.uTerrTime) terrSh.uniforms.uTerrTime.value = clockT;
      if (terrSh.uniforms.uSandSim) terrSh.uniforms.uSandSim.value = (GFX_PRESETS[gfxQuality] || {}).sandSim || 0;
      if (terrSh.uniforms.uVolFog) terrSh.uniforms.uVolFog.value = volFogScale || 0;
      if (terrSh.uniforms.uProcDetail) terrSh.uniforms.uProcDetail.value = (GFX_PRESETS[gfxQuality] || {}).procDetail || 0;
    }
    applyDayNight(rawDt);
    natureObj.update(clockT, sunDir);
    cloudsObj.update(rawDt, curCloudHex, curNightAmt, clockT, cam.dist);
    waterfallsObj.update(clockT, rawDt, curNightAmt);
    if (sharedMats.dashTex) sharedMats.dashTex.offset.x -= rawDt * 0.35;

    for (var s = 0; s < detailPool.length; s++) {
      var sl = detailPool[s];
      if (!sl.group.visible) continue;
      sl.flag.rotation.y = Math.sin(clockT * 4.2 + s * 0.9) * 0.24;
      if (sl.halo) sl.halo.rotation.z = clockT * 0.7;
      if (sl.auraDisc && sl.auraDisc.visible) {
        var ai = sl.getAuraInfo();
        var pulse = 0.84 + Math.sin(clockT * 2.4 + ai.phase) * 0.18;
        sl.auraMat.opacity = ai.base * pulse;
        if (sl.capGlowRing && sl.capGlowRing.visible) {
          sl.capGlowRingMat.opacity = (ai.isCap ? 0.56 : 0.42) * (0.82 + Math.sin(clockT * 3.1 + ai.phase) * 0.22);
          sl.capGlowRing.scale.setScalar(0.97 + Math.sin(clockT * 2.4 + ai.phase) * 0.045);
        }
      }
      if (sl.flame.visible) {
        var fsc = 1.05 + Math.sin(clockT * 11 + s) * 0.14;
        sl.flame.scale.set(fsc, fsc * 1.25, 1);
      }
    }

    if (selectHalo.visible) {
      selectAuraMat.opacity = 0.42 + Math.sin(clockT * 3.4) * 0.16;
      selectHaloInner.rotation.y = clockT * 0.45;
    }

    if (targetHexOutline.visible) {
      targetHexOutline.rotation.y = Math.sin(clockT * 2.5) * 0.08;
    }

    // Update subtle ambient sunlit dust motes near the camera
    var showMotes = cam.dist < 420;
    for (var mi = 0; mi < ambientMotes.length; mi++) {
      var m = ambientMotes[mi];
      m.sprite.visible = showMotes && mi < activeMoteLimit;
      if (!m.sprite.visible) continue;
      var mx = cam.tx + m.ox + Math.sin(clockT * m.speed + m.phase) * 14;
      var mz = cam.tz + m.oz + Math.cos(clockT * m.speed * 0.8 + m.phase) * 14;
      var my = Math.max(2, continent.getHeight(mx, mz)) + m.oy + Math.sin(clockT * m.speed * 1.2 + m.phase) * 2.5;
      m.sprite.position.set(mx, my, mz);
      m.sprite.material.opacity = 0.16 + 0.14 * Math.sin(clockT * 1.5 + m.phase);
    }

    // Update pooled recycled particles (dust, smoke, clash sparks, impact flashes)
    for (var pi = 0; pi < MAX_PARTICLES; pi++) {
      var p = particlePool[pi];
      if (!p.active) continue;
      p.life += rawDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      p.vy -= p.grav * rawDt;
      if (p.drag > 0) {
        var damp = Math.max(0, 1 - p.drag * rawDt);
        p.vx *= damp;
        p.vz *= damp;
      }
      p.sprite.position.x += p.vx * rawDt;
      p.sprite.position.y += p.vy * rawDt;
      p.sprite.position.z += p.vz * rawDt;
      var t = p.life / p.maxLife;
      var fade = p.kind === 'dust' || p.kind === 'smoke' ? (Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t)) : (1 - t * t);
      p.sprite.material.opacity = Math.max(0, p.baseOpacity * fade);
      p.sprite.scale.setScalar(p.startScale + (p.endScale - p.startScale) * t);
      if (p.spin) p.sprite.material.rotation += p.spin * rawDt;
    }

    // Update pooled glowing shockwave rings
    for (var si = 0; si < MAX_SHOCKWAVES; si++) {
      var sw = shockwavePool[si];
      if (!sw.active) continue;
      sw.life += rawDt;
      if (sw.life >= sw.maxLife) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      var st = sw.life / sw.maxLife;
      var ease = 1 - (1 - st) * (1 - st);
      sw.mesh.scale.setScalar(sw.startScale + ease * sw.maxScale);
      sw.mesh.material.opacity = Math.max(0, (1 - st) * 0.92);
    }

    if (state.mode === 'intro' && !introDone) {
      introElapsedMs = Math.min(INTRO_DURATION_MS, introElapsedMs + rawDt * 1000);
      var introPct = (introElapsedMs / INTRO_DURATION_MS) * 100;
      applyIntroProgress(introPct);
      // Gentle cinematic pan over the expanded world during the 10s intro
      cam.goalYaw = 0.25 + Math.sin(clockT * 0.22) * 0.32;
      if (introElapsedMs >= INTRO_DURATION_MS) {
        finishIntroAndPlay(false);
      }
    } else if (state.mode === 'playing') {
      var simDt = rawDt;
      state.elapsed += simDt;
      stepSimulation(simDt);
    }

    updateCamera(rawDt);
    // v4.9.0 motion-blur approximation (High/Ultra): brief directional-feel blur while the camera pans fast.
    // True velocity-buffer motion blur is too heavy for mobile WebGL; this is gated by quality + camera speed
    // and always removed when the camera settles, so the v3.16.2 flicker fix is unaffected.
    (function () {
      var cfgNow = GFX_PRESETS[gfxQuality] || GFX_PRESETS.high;
      if (!cfgNow.motionBlur) {
        if (renderer.domElement.style.filter && renderer.domElement.style.filter.indexOf('blur') >= 0) {
          renderer.domElement.style.filter = cfgNow.colorGrade || '';
        }
        return;
      }
      var vel = Math.abs(cam.tx - (motionBlurState.x || cam.tx)) + Math.abs(cam.tz - (motionBlurState.z || cam.tz));
      motionBlurState.x = cam.tx; motionBlurState.z = cam.tz;
      var fast = vel > 9;
      var base = cfgNow.colorGrade || '';
      var blurCss = fast ? (base ? base + ' blur(0.7px)' : 'blur(0.7px)') : base;
      if (renderer.domElement.style.filter !== blurCss) renderer.domElement.style.filter = blurCss;
    })();
    updateDangerOverlay(rawDt);
    updateRadialMenuPosition();
    updateWorldOverlay();
    updateCapitalMarker();

    state.lodTimer += rawDt;
    if (state.lodTimer >= 0.14) { state.lodTimer = 0; refreshLOD(false); }

    state.hudTimer += rawDt;
    if (state.mode === 'playing' && state.hudTimer >= 0.25) { state.hudTimer = 0; updateHUD(); }

    state.minimapTimer += rawDt;
    if (state.mode === 'playing' && state.minimapTimer >= 0.35) { state.minimapTimer = 0; renderMinimap(); }

    seasonCheckTimer += rawDt;
    if (state.mode === 'playing' && seasonCheckTimer >= 10) {
      seasonCheckTimer = 0;
      checkSeasonExpiry(true);
      if (!rankingOverlay.classList.contains('hidden')) updateSeasonPillUI();
    }

    renderer.render(scene, camera);
  }

  /* ---- Verification & Debug Helpers ---- */
  window.__ARSH_DEBUG__ = {
    setQuality: function (q) { return applyGraphicsQuality(q, true); },
    getQuality: function () { return gfxQuality; },
    getRendererInfo: function () {
      return {
        pixelRatio: renderer.getPixelRatio(),
        shadowEnabled: renderer.shadowMap.enabled,
        shadowSize: sunLight.shadow.mapSize.x,
        far: camera.far,
      };
    },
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
        nature: natureObj && natureObj.getCounts ? natureObj.getCounts() : null,
      };
    },
    getBridges: function () {
      return (continent.bridges || []).map(function (b) {
        return {
          label: b.label, kind: b.kind, major: !!b.major,
          x1: b.x1, z1: b.z1, x2: b.x2, z2: b.z2,
          h1: Number(continent.getHeight(b.x1, b.z1).toFixed(2)),
          h2: Number(continent.getHeight(b.x2, b.z2).toFixed(2)),
          len: Math.round(Math.hypot(b.x2 - b.x1, b.z2 - b.z1)),
        };
      });
    },
    findPath: function (fromId, toId) {
      return pathfinder ? pathfinder.findPath(fromId, toId) : null;
    },
    getWaterfallSites: function () {
      return waterfallsObj && waterfallsObj.sites ? waterfallsObj.sites : [];
    },
    focusWater: function () {
      var sites = waterfallsObj && waterfallsObj.sites ? waterfallsObj.sites : [];
      var site = sites[2] || sites[0];
      if (!site) return null;
      var cx = site.x + site.dirX * 26;
      var cz = site.z + site.dirZ * 26;
      cam.tx = cam.goalTx = cx;
      cam.tz = cam.goalTz = cz;
      cam.dist = cam.goalDist = 150;
      refreshLOD(true); updateCamera(0.016); updateRadialMenuPosition(); renderer.render(scene, camera);
      return { x: site.x, z: site.z, dirX: site.dirX, dirZ: site.dirZ, fallH: site.fallH };
    },
    getWaterfallOffsetY: function () {
      return texPack.waterfall ? Number(texPack.waterfall.offset.y.toFixed(4)) : null;
    },
    setDayTime: function (t) {
      dayTime = ((t % 1) + 1) % 1;
      applyDayNight(0);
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
      updateCapitalMarker();
      renderer.render(scene, camera);
    },
    getCapitalMarkerState: function () {
      if (!capitalMarker) return { exists: false };
      var r = capitalMarker.getBoundingClientRect();
      return {
        exists: true,
        visible: !capitalMarker.classList.contains('hidden'),
        distLabel: capitalMarkerDist ? capitalMarkerDist.textContent : '',
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        camTx: Math.round(cam.tx),
        camTz: Math.round(cam.tz),
        capX: Math.round(continent.x[continent.capitalIndices[CG.OWNER_PLAYER] || 0]),
        capZ: Math.round(continent.z[continent.capitalIndices[CG.OWNER_PLAYER] || 0]),
      };
    },
    startPlaying: function () { finishIntroAndPlay(true); },
    setIntroProgress: function (pct) {
      introDone = false;
      state.mode = 'intro';
      introElapsedMs = (Math.max(0, Math.min(100, pct)) / 100) * INTRO_DURATION_MS;
      hudTop.classList.add('hidden');
      hudBottom.classList.add('hidden');
      if (introScreen) {
        introScreen.classList.remove('hidden');
        introScreen.classList.remove('fade-out');
      }
      applyIntroProgress(pct);
      return { pct: Math.round(pct), stage: introStageEl ? introStageEl.textContent : '' };
    },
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
    openRadialOnOwn: function (id, goldAmt) {
      var cid = typeof id === 'number' ? id : (continent.capitalIndices[CG.OWNER_PLAYER] || 0);
      if (typeof goldAmt === 'number') state.gold = goldAmt;
      state.radialId = cid;
      state.selectedId = cid;
      cam.tx = cam.goalTx = continent.x[cid];
      cam.tz = cam.goalTz = continent.z[cid];
      cam.dist = cam.goalDist = 56;
      refreshLOD(true); updateCamera(0.016); updateHUD(); updateRadialMenuPosition(); renderer.render(scene, camera);
      return cid;
    },
    getCastleVisualMetrics: function (ids) {
      var list = Array.isArray(ids) ? ids : [0];
      return list.map(function (cid) {
        var det = null;
        for (var i = 0; i < detailPool.length; i++) {
          if (detailPool[i].getCastleId() === cid) { det = detailPool[i]; break; }
        }
        return {
          id: cid,
          name: continent.getName(cid),
          type: continent.type[cid],
          owner: continent.owner[cid],
          level: continent.level[cid],
          tier: KS.castleSizeTier(continent.level[cid]),
          growthMult: KS.castleGrowthMult(continent.level[cid]),
          expectedScale: Number(KS.castleVisualScale(continent.level[cid]).toFixed(4)),
          actualScale: det ? Number(det.group.scale.x.toFixed(4)) : null,
          x: Number(continent.x[cid].toFixed(1)),
          z: Number(continent.z[cid].toFixed(1)),
        };
      });
    },
    focusPoint: function (x, z, dist, pitch) {
      cam.tx = cam.goalTx = x;
      cam.tz = cam.goalTz = z;
      if (typeof dist === 'number') cam.dist = cam.goalDist = dist;
      if (typeof pitch === 'number') cam.pitch = cam.goalPitch = pitch;
      refreshLOD(true); updateCamera(0.016); updateRadialMenuPosition(); renderer.render(scene, camera);
    },
    getNearbyCastles: function (cid, count) {
      var cx = continent.x[cid], cz = continent.z[cid];
      var arr = [];
      for (var i = 0; i < TOTAL; i++) {
        if (i === cid) continue;
        var d = Math.hypot(continent.x[i] - cx, continent.z[i] - cz);
        if (d < 80) arr.push({ id: i, d: Number(d.toFixed(1)), type: continent.type[i], level: continent.level[i] });
      }
      arr.sort(function (a, b) { return a.d - b.d; });
      return arr.slice(0, count || 6);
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
    getCaveAnimalState: function () {
      var counts = natureObj && natureObj.getCounts ? natureObj.getCounts() : {};
      var ex = state.caveExplore;
      return {
        caves: counts.caves || 0,
        gazelles: counts.gazelles || 0,
        giraffes: counts.giraffes || 0,
        elephants: counts.elephants || 0,
        animals: counts.animals || 0,
        trees: counts.trees || 0,
        backpack: {
          cards: Object.assign({}, state.bpCards),
          boostsActive: { troops: Date.now() < state.bpBoosts.troopsUntil, gold: Date.now() < state.bpBoosts.goldUntil },
          ownedGearCount: Object.keys(state.meta.ownedGear || {}).length,
        },
        exploration: ex ? { caveIdx: ex.caveIdx, done: !!ex.done, claimed: !!ex.claimed, remainingMs: caveRemainingMs(), reward: ex.reward } : null,
        gold: Math.floor(state.gold),
        gems: state.gems,
      };
    },
    getCaveSpots: function () { return natureObj && natureObj.caveSpots ? natureObj.caveSpots : []; },
    getAnimalSpots: function (kind) {
      if (!natureObj) return [];
      if (kind === 'gazelle') return natureObj.gazelleSpots || [];
      if (kind === 'giraffe') return natureObj.giraffeSpots || [];
      if (kind === 'elephant') return natureObj.elephantSpots || [];
      return { gazelle: natureObj.gazelleSpots || [], giraffe: natureObj.giraffeSpots || [], elephant: natureObj.elephantSpots || [] };
    },
    focusCave: function (idx) {
      var spots = natureObj && natureObj.caveSpots ? natureObj.caveSpots : [];
      var i = typeof idx === 'number' && spots[idx] ? idx : 0;
      var sp = spots[i];
      if (!sp) return null;
      state.caveSelIdx = i;
      cam.tx = cam.goalTx = sp.x;
      cam.tz = cam.goalTz = sp.z;
      cam.dist = cam.goalDist = 36;
      cam.yaw = cam.goalYaw = sp.r + 0.3;
      cam.pitch = cam.goalPitch = 0.62;
      state.radialId = -1;
      closeAllModals();
      refreshLOD(true); updateCamera(0.016); renderer.render(scene, camera);
      return { idx: i, x: sp.x, y: sp.y, z: sp.z, r: sp.r, s: sp.s };
    },
    focusAnimal: function (kind, idx) {
      var spots = kind === 'giraffe' ? (natureObj.giraffeSpots || []) : kind === 'elephant' ? (natureObj.elephantSpots || []) : (natureObj.gazelleSpots || []);
      var i = typeof idx === 'number' && spots[idx] ? idx : 0;
      var sp = spots[i];
      if (!sp) return null;
      cam.tx = cam.goalTx = sp.x;
      cam.tz = cam.goalTz = sp.z;
      cam.dist = cam.goalDist = kind === 'elephant' ? 28 : kind === 'giraffe' ? 38 : 22;
      cam.yaw = cam.goalYaw = sp.r + Math.PI / 2;
      cam.pitch = cam.goalPitch = 0.55;
      state.radialId = -1;
      closeAllModals();
      refreshLOD(true); updateCamera(0.016); renderer.render(scene, camera);
      return { kind: kind, idx: i, x: sp.x, y: sp.y, z: sp.z, r: sp.r, s: sp.s };
    },
    openCaveDialog: function (idx) {
      var spots = natureObj && natureObj.caveSpots ? natureObj.caveSpots : [];
      var i = typeof idx === 'number' && spots[idx] ? idx : 0;
      this.focusCave(i);
      openCaveDialog(i);
      return { idx: i };
    },
    startCaveExplore: function () { return startCaveExplore(state.caveSelIdx); },
    completeCaveNow: function () { return debugCompleteCave(); },
    claimCave: function () { return claimCaveReward(); },
    openBackpack: function () { openBackpackModal(); },
    useCard: function (kind) { return useSpeedupCard(kind); },
    addCard: function (kind, n) {
      if (state.bpCards.hasOwnProperty(kind)) { state.bpCards[kind] += (Number(n) || 1); saveBackpackState(); }
      return Object.assign({}, state.bpCards);
    },
    openEquipment: function () { openEquipmentModal(); },
    openCities: function () { openCitiesModal(); },
    closeModals: function () { closeAllModals(); },
    openGuilds: function (tab) {
      if (tab) uiSocial.guildTab = tab;
      openGuildsModal();
    },
    openRanking: function (tab) {
      if (tab) uiSocial.rankTab = tab;
      openRankingModal();
    },
    getGuildState: function () { return guildState; },
    getSeasonState: function () { return seasonState; },
    getRankings: function () { return getLiveRankings(); },
    getWallDefenseInfo: function (id) {
      var cid = typeof id === 'number' ? id : 0;
      var lv = continent.level[cid];
      return {
        id: cid,
        level: lv,
        troops: continent.troops[cid],
        wallDefense: KS.baseWallDefense(lv),
        totalDefense: KS.totalCastleDefense(lv, continent.troops[cid], 0),
      };
    },
    grantCastlesForSeasonTest: function (count, levelVal, goldAmt) {
      var target = Math.max(1, Math.min(500, Math.floor(count || 100)));
      var lv = Math.max(1, Math.min(KS.MAX_CASTLE_LEVEL, Math.floor(levelVal || 10)));
      var owned = 0;
      for (var i = 0; i < TOTAL; i++) {
        if (continent.owner[i] === CG.OWNER_PLAYER) {
          continent.level[i] = lv;
          continent.troops[i] = Math.max(continent.troops[i], 250);
          farCastles.updateInstanceScale(i);
          owned++;
        }
      }
      for (var j = 0; j < TOTAL && owned < target; j++) {
        if (continent.owner[j] === CG.OWNER_NEUTRAL) {
          continent.owner[j] = CG.OWNER_PLAYER;
          continent.level[j] = lv;
          continent.troops[j] = 180;
          continent.scouted[j] = 1;
          farCastles.updateInstanceColor(j, CG.OWNER_PLAYER, continent.type[j] === 3);
          farCastles.updateInstanceScale(j);
          owned++;
        }
      }
      if (typeof goldAmt === 'number') state.gold = goldAmt;
      recountAll();
      refreshLOD(true);
      updateHUD();
      return { playerCastles: state.countsByOwner[CG.OWNER_PLAYER], gold: state.gold, level: lv };
    },
    checkSeasonRolloverNow: function () {
      seasonState = KS.loadSeasonState();
      return checkSeasonExpiry(true);
    },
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
        troopRatePerMin: KS.castleTroopRate(lv),
        troopRatePerSec: Number(KS.castleTroopRatePerSec(lv).toFixed(5)),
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
      farCastles.updateInstanceScale(cid);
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
    getMinimapState: function () {
      var pop = document.getElementById('minimap-nav-pop');
      var card = document.getElementById('top-minimap-card');
      return {
        hasPopover: !!pop,
        jumpButtons: document.querySelectorAll('#btn-jump-capital,#btn-jump-front,#btn-jump-world').length,
        minimapOpen: state.minimapOpen,
        zoomTagText: minimapZoomTag ? minimapZoomTag.textContent : '',
        cardLabel: card ? card.getAttribute('aria-label') : '',
        camTx: Math.round(cam.tx), camTz: Math.round(cam.tz), camDist: Math.round(cam.dist),
        goalTx: Math.round(cam.goalTx), goalTz: Math.round(cam.goalTz), goalDist: Math.round(cam.goalDist),
      };
    },
    getFogState: function () {
      var f = scene.fog;
      return {
        type: f && f.isFogExp2 ? 'FogExp2' : (f && f.isFog ? 'Fog' : 'none'),
        density: f ? Number((f.density || 0).toFixed(6)) : 0,
        volumetric: (GFX_PRESETS[gfxQuality] || {}).volumetric || 0,
        sandSim: (GFX_PRESETS[gfxQuality] || {}).sandSim || 0,
        displacement: (GFX_PRESETS[gfxQuality] || {}).displacement || 0,
        quality: gfxQuality,
      };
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
    addGold: function (n) { state.gold += Number(n) || 0; updateHUD(); if (!equipmentOverlay.classList.contains('hidden')) renderEquipmentModal(); return state.gold; },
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
        return { id: r.id, biome: r.biome, height: r.height, lobes: (r.lobes || []).length };
      });
    },
    getVisualStats: function () {
      var activeP = 0, activeSW = 0, dustN = 0, sparkN = 0;
      for (var i = 0; i < MAX_PARTICLES; i++) {
        if (particlePool[i].active) {
          activeP++;
          if (particlePool[i].kind === 'dust') dustN++;
          else if (particlePool[i].kind === 'spark' || particlePool[i].kind === 'flash') sparkN++;
        }
      }
      for (var j = 0; j < MAX_SHOCKWAVES; j++) if (shockwavePool[j].active) activeSW++;
      var capAura = false;
      for (var d = 0; d < detailPool.length; d++) {
        if (detailPool[d].getCastleId() === 0 && detailPool[d].auraDisc && detailPool[d].auraDisc.visible) capAura = true;
      }
      return {
        poolCapacity: MAX_PARTICLES,
        activeParticles: activeP,
        activeDust: dustN,
        activeSparks: sparkN,
        activeShockwaves: activeSW,
        ambientMotes: AMBIENT_MOTE_COUNT,
        capitalAuraVisible: capAura,
        exposure: renderer.toneMappingExposure,
      };
    },
    triggerCombatFxDemo: function () {
      var nbrs = continent.neighborIds.subarray(continent.neighborOffsets[0], continent.neighborOffsets[1]);
      var tid = nbrs[0];
      var mx = (continent.x[0] + continent.x[tid]) * 0.5;
      var mz = (continent.z[0] + continent.z[tid]) * 0.5;
      continent.troops[0] = Math.max(continent.troops[0], 120);
      state.selectedId = 0;
      state.targetId = tid;
      spawnArmy(0, tid, 45, true, false);
      var last = state.armies[state.armies.length - 1];
      if (last) {
        last.elapsed = last.duration * 0.45;
        last.progress = 0.45;
        var sp = pathfinder.samplePath(last.pathObj, last.progress);
        var sy = Math.max(1.2, continent.getHeight(sp.x, sp.z));
        for (var k = 0; k < 5; k++) {
          var dPt = pathfinder.samplePath(last.pathObj, Math.max(0.05, last.progress - k * 0.055));
          spawnDustPuff(dPt.x, Math.max(1.2, continent.getHeight(dPt.x, dPt.z)) + 0.15, dPt.z, 3, 1.55);
        }
        last.visual.group.position.set(sp.x, sy + 1.95, sp.z);
        last.visual.group.rotation.y = Math.atan2(sp.dx, sp.dz);
      }
      var tx = continent.x[tid], ty = continent.y[tid], tz = continent.z[tid];
      spawnImpactFlash(tx, ty, tz, '#fff0ad', 6.4);
      spawnBurst(tx, ty, tz, '#ffaa22', 26, 1.8);
      spawnBurst(tx, ty, tz, '#ffffff', 12, 1.4);
      spawnShockwave(tx, ty, tz, '#ffbe4a', 11.5);
      spawnShockwave(tx, ty, tz, '#38bdf8', 7.8);
      // Advance particle/shockwave simulation slightly so sparks fan out clearly into a starburst
      for (var step = 0; step < 6; step++) {
        var sdt = 0.036;
        for (var pi2 = 0; pi2 < MAX_PARTICLES; pi2++) {
          var pp = particlePool[pi2];
          if (!pp.active) continue;
          pp.life += sdt;
          if (pp.life >= pp.maxLife) { pp.active = false; pp.sprite.visible = false; continue; }
          pp.vy -= pp.grav * sdt;
          if (pp.drag > 0) { var dm = Math.max(0, 1 - pp.drag * sdt); pp.vx *= dm; pp.vz *= dm; }
          pp.sprite.position.x += pp.vx * sdt;
          pp.sprite.position.y += pp.vy * sdt;
          pp.sprite.position.z += pp.vz * sdt;
          var pt = pp.life / pp.maxLife;
          var pf = pp.kind === 'dust' || pp.kind === 'smoke' ? (Math.sin(Math.min(1, pt * 4) * Math.PI * 0.5) * (1 - pt)) : (1 - pt * pt);
          pp.sprite.material.opacity = Math.max(0, pp.baseOpacity * pf);
          pp.sprite.scale.setScalar(pp.startScale + (pp.endScale - pp.startScale) * pt);
        }
        for (var si2 = 0; si2 < MAX_SHOCKWAVES; si2++) {
          var sww = shockwavePool[si2];
          if (!sww.active) continue;
          sww.life += sdt;
          var stt = sww.life / sww.maxLife;
          var e2 = 1 - (1 - stt) * (1 - stt);
          sww.mesh.scale.setScalar(sww.startScale + e2 * sww.maxScale);
          sww.mesh.material.opacity = Math.max(0, (1 - stt) * 0.92);
        }
      }
      cam.tx = cam.goalTx = mx;
      cam.tz = cam.goalTz = mz;
      cam.dist = cam.goalDist = 86;
      cam.yaw = cam.goalYaw = 0.18;
      cam.pitch = cam.goalPitch = 0.80;
      state.radialId = -1;
      closeAllModals();
      refreshLOD(true);
      updateCamera(0.016);
      updateWorldOverlay();
      updateRadialMenuPosition();
      renderer.render(scene, camera);
      return this.getVisualStats();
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
      // Pick a castle strictly across the Zagros mountain cluster from the Arabian capital (id=0)!
      var zag = (continent.mountainRanges || []).find(function (r) { return r.id === 'zagros'; }) || continent.mountainRanges[0];
      var zc = zag && zag.lobes && zag.lobes[0] ? zag.lobes[0] : { x: 400, z: -200 };
      var dirX = zc.x - continent.x[0], dirZ = zc.z - continent.z[0];
      var dirL = Math.max(1, Math.hypot(dirX, dirZ));
      var aimX = zc.x + (dirX / dirL) * 70, aimZ = zc.z + (dirZ / dirL) * 70;
      var tgtId = -1, bestD = 1e9;
      for (var k = 1; k < TOTAL; k++) {
        var d = Math.hypot(continent.x[k] - aimX, continent.z[k] - aimZ);
        if (d < bestD) { bestD = d; tgtId = k; }
      }
      continent.troops[0] = Math.max(continent.troops[0], 120);
      state.selectedId = 0;
      state.targetId = tgtId;
      spawnArmy(0, tgtId, 45, true, false);
      var last = state.armies[state.armies.length - 1];
      if (last) { last.elapsed = last.duration * 0.42; last.progress = 0.42; }
      var aud = pathfinder.auditPathClearance(last ? last.pathObj : pathfinder.findPath(0, tgtId), 0, tgtId);
      var midX = (continent.x[0] + continent.x[tgtId]) * 0.5;
      var midZ = (continent.z[0] + continent.z[tgtId]) * 0.5;
      cam.tx = cam.goalTx = midX;
      cam.tz = cam.goalTz = midZ;
      cam.dist = cam.goalDist = 420;
      cam.yaw = cam.goalYaw = 0.05;
      cam.pitch = cam.goalPitch = 1.24;
      state.radialId = -1;
      closeAllModals();
      stepSimulation(0.016);
      refreshLOD(true); renderMinimap(); updateCamera(0.016); updateWorldOverlay(); updateRadialMenuPosition();
      renderer.render(scene, camera);
      return { fromId: 0, toId: tgtId, toName: continent.getName(tgtId), audit: aud };
    },
    setGraphicsQuality: function (q) {
      applyGraphicsQuality(q, true);
      renderer.render(scene, camera);
      return this.getGraphicsStats();
    },
    getGraphicsQuality: function () { return gfxQuality; },
    getGraphicsStats: function () {
      var cfg = GFX_PRESETS[gfxQuality];
      var nc = natureObj.getCounts();
      return {
        quality: gfxQuality,
        label: cfg.label,
        saved: (function () { try { return localStorage.getItem(GFX_KEY); } catch (e) { return null; } })(),
        dpr: renderer.getPixelRatio(),
        shadowsEnabled: renderer.shadowMap.enabled,
        shadowSize: sunLight.shadow.mapSize.x,
        drawDist: camera.far,
        fogDensity: Number(scene.fog.density.toFixed(6)),
        cloudsActive: cloudsObj.getCount(),
        cloudsTotal: cloudsObj.total,
        waterfallsCount: waterfallsObj.sites.length,
        riversCount: (continent.rivers || []).length,
        ambientMotesActive: activeMoteLimit,
        dayTime: Number(dayTime.toFixed(3)),
        nightAmt: Number(curNightAmt.toFixed(3)),
        nature: nc,
      };
    },
    setTimeOfDay: function (t, pauseCycle) {
      dayTime = ((Number(t) || 0) % 1 + 1) % 1;
      if (typeof pauseCycle === 'boolean') dayPaused = pauseCycle;
      applyDayNight(0);
      cloudsObj.update(0, curCloudHex, curNightAmt, clockT);
      waterfallsObj.update(clockT, 0.016, curNightAmt);
      updateCamera(0.016);
      renderer.render(scene, camera);
      return { dayTime: Number(dayTime.toFixed(3)), nightAmt: Number(curNightAmt.toFixed(3)), fogColor: '#' + scene.fog.color.getHexString(), sunIntensity: Number(sunLight.intensity.toFixed(2)) };
    },
    getTimeOfDay: function () { return Number(dayTime.toFixed(3)); },
    getTechState: function () {
      var cfgT = GFX_PRESETS[gfxQuality] || {};
      var actP = 0;
      for (var pi2 = 0; pi2 < particlePool.length; pi2++) if (particlePool[pi2].active) actP++;
      var caT = pickChaseArmy();
      var shT = (terrainMesh && terrainMesh.material && terrainMesh.material.userData) ? terrainMesh.material.userData.shaderRef : null;
      var pgoT = document.getElementById('post-grade-overlay');
      return {
        quality: gfxQuality, procDetail: cfgT.procDetail || 0,
        procUniform: (shT && shT.uniforms.uProcDetail) ? shT.uniforms.uProcDetail.value : null,
        particleScale: cfgT.particleScale || 0, particlesActive: actP,
        goldenHour: !!goldenHourOn, dayTime: Number(dayTime.toFixed(3)),
        chaseCam: !!chaseCamOn, chaseHasArmy: !!caT, chaseArmyOwner: caT ? caT.owner : null, chaseArmyTo: caT ? caT.toId : null,
        exposure: Number(renderer.toneMappingExposure.toFixed(3)),
        canvasFilter: renderer.domElement.style.filter || '',
        postOverlay: pgoT ? pgoT.classList.contains('on') : false,
        terrainNormalScale: (terrainMesh && terrainMesh.material && terrainMesh.material.normalScale) ? terrainMesh.material.normalScale.x : null,
        countsByOwner: state.countsByOwner ? state.countsByOwner.slice() : null,
        armies: state.armies.length, bridges: (continent.bridges || []).length,
        nature: natureObj && natureObj.getCounts ? natureObj.getCounts() : null,
        camDist: Math.round(cam.dist)
      };
    },
    setGoldenHour: function (on) { setGoldenHour(!!on, true); if (on) dayTime = GOLDEN_SUNSET_T; applyDayNight(0); renderer.render(scene, camera); return this.getTechState(); },
    setChaseCam: function (on) { setChaseCam(!!on, true); updateCamera(0.016); renderer.render(scene, camera); return this.getTechState(); },
    focusTerrain: function () {
      var capId = continent.capitalIndices[CG.OWNER_PLAYER] || 0;
      cam.goalTx = continent.x[capId]; cam.goalTz = continent.z[capId]; cam.goalDist = 64; cam.goalYaw = 0.7;
      clampCamTarget();
      cam.tx = cam.goalTx; cam.tz = cam.goalTz; cam.dist = cam.goalDist; cam.yaw = cam.goalYaw; cam.pitch = cam.goalPitch;
      updateCamera(0.016);
      renderer.render(scene, camera);
      return { x: continent.x[capId], z: continent.z[capId] };
    },
    spawnTestBurst: function () {
      var cyB = Math.max(2, continent.getHeight(cam.tx, cam.tz));
      spawnImpactFlash(cam.tx, cyB + 1, cam.tz, '#fff0ad', 3.6);
      spawnBurst(cam.tx, cyB + 1, cam.tz, '#ffaa22', 22, 1.35);
      spawnBurst(cam.tx, cyB + 1, cam.tz, '#7cc6ff', 16, 1.4);
      spawnDustPuff(cam.tx, cyB + 0.3, cam.tz, 8, 1.6);
      renderer.render(scene, camera);
      return this.getTechState();
    },
    focusWaterfall: function (siteId) {
      var s = waterfallsObj.sites.find(function (w) { return w.id === siteId; }) || waterfallsObj.sites[0];
      if (!s) return null;
      cam.tx = cam.goalTx = s.x + s.dirX * 7;
      cam.tz = cam.goalTz = s.z + s.dirZ * 7;
      cam.dist = cam.goalDist = 56;
      cam.yaw = cam.goalYaw = Math.atan2(s.dirX, s.dirZ) + 0.14;
      cam.pitch = cam.goalPitch = 0.28;
      state.radialId = -1;
      closeAllModals();
      refreshLOD(true);
      updateCamera(0.016);
      waterfallsObj.update(clockT + 0.4, 0.04, curNightAmt);
      cloudsObj.update(0, curCloudHex, curNightAmt, clockT);
      renderer.render(scene, camera);
      return s;
    },
    focusScenicView: function (kind) {
      // Dramatic panoramic angle showing sculpted Alps + Danube river + pine forest + 3D grass/flowers + clouds + sky!
      if (kind === 'alps_day' || kind === 'alps_sunset') {
        var s = waterfallsObj.sites.find(function (w) { return w.id === 'alps'; }) || waterfallsObj.sites[0];
        cam.tx = cam.goalTx = s.x + s.dirX * 16;
        cam.tz = cam.goalTz = s.z + s.dirZ * 16;
        cam.dist = cam.goalDist = 92;
        cam.yaw = cam.goalYaw = Math.atan2(s.dirX, s.dirZ) + 0.42;
        cam.pitch = cam.goalPitch = 0.24;
        dayTime = kind === 'alps_sunset' ? 0.76 : 0.34;
        dayPaused = true;
        applyDayNight(0);
        cloudsObj.update(0, curCloudHex, curNightAmt, clockT);
        waterfallsObj.update(clockT + 0.3, 0.04, curNightAmt);
        state.radialId = -1;
        closeAllModals();
        refreshLOD(true);
        updateCamera(0.016);
        renderer.render(scene, camera);
        return this.getGraphicsStats();
      }
      return null;
    },
    spawnBridgeDemo: function (labelPart, camDist, camPitch, camYaw) {
      var kw = labelPart || 'جسر البحر الأحمر';
      var br = (continent.bridges || []).find(function (x) { return (x.label || '') === kw; })
        || (continent.bridges || []).find(function (x) { return (x.label || '').indexOf(kw) >= 0; })
        || continent.bridges[0];
      var dx = br.x2 - br.x1, dz = br.z2 - br.z1, L = Math.max(1, Math.hypot(dx, dz));
      function nearestCastle(tx, tz) {
        var best = 0, bestD = 1e12;
        for (var i = 0; i < TOTAL; i++) {
          var d = Math.hypot(continent.x[i] - tx, continent.z[i] - tz);
          if (d < bestD) { bestD = d; best = i; }
        }
        return best;
      }
      var c1 = nearestCastle(br.x1 - (dx / L) * 26, br.z1 - (dz / L) * 26);
      var c2 = nearestCastle(br.x2 + (dx / L) * 26, br.z2 + (dz / L) * 26);
      continent.owner[c1] = CG.OWNER_PLAYER;
      continent.troops[c1] = Math.max(continent.troops[c1], 160);
      continent.owner[c2] = CG.OWNER_CRIMSON;
      continent.troops[c2] = 60;
      state.selectedId = c1;
      state.targetId = c2;
      var ok = spawnArmy(c1, c2, 55, true, false);
      var ar = state.armies[state.armies.length - 1];
      if (ar) {
        ar.elapsed = ar.duration * 0.50;
        ar.progress = 0.50;
      }
      var mx = (br.x1 + br.x2) * 0.5, mz = (br.z1 + br.z2) * 0.5;
      cam.tx = cam.goalTx = mx;
      cam.tz = cam.goalTz = mz;
      cam.dist = cam.goalDist = typeof camDist === 'number' ? camDist : 165;
      cam.yaw = cam.goalYaw = typeof camYaw === 'number' ? camYaw : 0.28;
      cam.pitch = cam.goalPitch = typeof camPitch === 'number' ? camPitch : 0.88;
      state.radialId = -1;
      closeAllModals();
      stepSimulation(0.016);
      refreshLOD(true); renderMinimap(); updateCamera(0.016); updateWorldOverlay(); updateRadialMenuPosition();
      renderer.render(scene, camera);
      var pObj = ar ? ar.pathObj : pathfinder.findPath(c1, c2);
      var bridgePts = 0, waterOff = 0;
      for (var k = 0; k < pObj.pts.length; k++) {
        if (pObj.onBridge[k]) bridgePts++;
        else if (continent.getHeight(pObj.pts[k][0], pObj.pts[k][1]) < -0.5) waterOff++;
      }
      return {
        ok: ok, bridge: br.label, from: c1, to: c2,
        pts: pObj.pts.length, bridgePts: bridgePts,
        bridgesUsed: pObj.bridgesUsed, waterOffBridge: waterOff,
        armyPos: ar ? { x: Number(ar.visual.group.position.x.toFixed(1)), y: Number(ar.visual.group.position.y.toFixed(2)), z: Number(ar.visual.group.position.z.toFixed(1)) } : null,
      };
    },
  };

  /* ---- v4.0.0 Live Global + Guild Chat & Online Sync Wiring ---- */
  var chatOverlay = document.getElementById('chat-overlay');
  var chatMessagesEl = document.getElementById('chat-messages');
  var chatErrorEl = document.getElementById('chat-error');
  var chatInputEl = document.getElementById('chat-input');
  var chatUnreadDot = document.getElementById('chat-unread-dot');
  var chatConnBadge = document.getElementById('chat-conn-badge');
  var netStatusDot = document.getElementById('net-status-dot');
  var netOfflineBanner = document.getElementById('net-offline-banner');
  var chatState = { tab: 'global', errorTimer: null };

  function updateOnlineStatusUI(st) {
    var cls = st === 'online' ? 'online' : (st === 'reconnecting' ? 'reconnecting' : 'offline');
    var lbl = st === 'online' ? 'متصل أونلاين' : (st === 'reconnecting' ? 'جاري الاتصال...' : 'غير متصل');
    if (netStatusDot) {
      netStatusDot.className = 'net-dot ' + cls;
      netStatusDot.title = lbl;
    }
    if (netOfflineBanner) {
      if (st === 'online') netOfflineBanner.classList.add('hidden');
      else {
        netOfflineBanner.textContent = st === 'reconnecting'
          ? 'جاري الاتصال بالسيرفر المباشر...'
          : 'لا يوجد اتصال بالسيرفر — جاري إعادة المحاولة...';
        netOfflineBanner.classList.remove('hidden');
      }
    }
    if (chatConnBadge) {
      chatConnBadge.className = 'chat-conn-badge ' + cls;
      chatConnBadge.textContent = lbl;
    }
  }

  function showChatError(msg) {
    if (!chatErrorEl) return;
    chatErrorEl.textContent = msg || 'حدث خطأ في الدردشة.';
    chatErrorEl.classList.remove('hidden');
    if (chatState.errorTimer) clearTimeout(chatState.errorTimer);
    chatState.errorTimer = setTimeout(function () {
      if (chatErrorEl) chatErrorEl.classList.add('hidden');
    }, 5500);
  }

  function formatChatTime(ts) {
    var d = new Date(ts || Date.now());
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    return hh + ':' + mm;
  }

  function renderChatMessages() {
    if (!chatMessagesEl) return;
    var online = window.ArshOnline;
    document.querySelectorAll('#chat-tabs .social-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.ctab === chatState.tab);
    });
    if (!online) {
      chatMessagesEl.innerHTML = '<div class="chat-empty">تعذر تهيئة الدردشة المباشرة.</div>';
      return;
    }
    var myGuild = online.snapshot && online.snapshot.player && online.snapshot.player.guild;
    if (chatState.tab === 'guild' && !myGuild) {
      chatMessagesEl.innerHTML =
        '<div class="chat-empty">انضم إلى نقابة أو أنشئ واحدة للوصول إلى دردشة النقابة الخاصة.<br>' +
        '<button type="button" class="g-mini-btn" id="chat-go-guilds">فتح النقابات</button></div>';
      var goBtn = document.getElementById('chat-go-guilds');
      if (goBtn) goBtn.addEventListener('click', function () { openGuildsModal(); });
      return;
    }
    var list = (online.chatHistory && online.chatHistory[chatState.tab]) || [];
    if (list.length === 0) {
      chatMessagesEl.innerHTML = '<div class="chat-empty">لا توجد رسائل بعد — ابدأ المحادثة الآن!</div>';
      return;
    }
    chatMessagesEl.innerHTML = list.map(function (m) {
      var mine = online.userId && m.senderUserId === online.userId;
      var tagHtml = m.senderGuildTag ? ' <span class="guild-tag" style="background:#2570e8">[' + escapeHtml(m.senderGuildTag) + ']</span>' : '';
      var actHtml = mine ? '' :
        '<div class="chat-actions">' +
          '<button type="button" class="chat-act-btn report" data-cact="report" data-mid="' + escapeHtml(m.id || '') + '" data-uid="' + escapeHtml(m.senderUserId || '') + '">إبلاغ</button>' +
          '<button type="button" class="chat-act-btn block" data-cact="block" data-uid="' + escapeHtml(m.senderUserId || '') + '">حظر</button>' +
        '</div>';
      return '<div class="chat-bubble ' + (mine ? 'mine' : '') + '">' +
        '<div class="chat-meta">' +
          '<span class="chat-sender">' + escapeHtml(m.senderName || 'قائد') + tagHtml + '</span>' +
          '<span class="chat-time">' + formatChatTime(m.createdAt) + '</span>' +
        '</div>' +
        '<div class="chat-text">' + escapeHtml(m.body || '') + '</div>' +
        actHtml +
      '</div>';
    }).join('');
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;

    chatMessagesEl.querySelectorAll('[data-cact]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.dataset.cact;
        var uid = btn.dataset.uid;
        var mid = btn.dataset.mid;
        if (act === 'block') {
          online.blockUser(uid, false).then(function () {
            showToast('تم حظر اللاعب من الدردشة');
            renderChatMessages();
          });
        } else if (act === 'report') {
          online.reportMessage({
            targetUserId: uid,
            messageId: mid,
            roomKey: online.chatRoomKeys[chatState.tab] || chatState.tab,
            reason: 'abuse',
          }).then(function (res) {
            if (res && res.ok) showToast('تم إرسال البلاغ للمراجعة');
            else showChatError((res && res.error) || 'تعذر إرسال البلاغ.');
          });
        }
      });
    });
  }

  function openChatModal(tab) {
    closeAllModals();
    state.radialId = -1;
    if (tab === 'guild' || tab === 'global') chatState.tab = tab;
    if (chatUnreadDot) chatUnreadDot.classList.add('hidden');
    if (chatErrorEl) chatErrorEl.classList.add('hidden');
    renderChatMessages();
    if (chatOverlay) chatOverlay.classList.remove('hidden');
    if (window.ArshOnline && window.ArshOnline.token) {
      window.ArshOnline.loadChatHistory(chatState.tab).then(function () {
        renderChatMessages();
      });
    }
  }

  var btnOpenChat = document.getElementById('btn-open-chat');
  if (btnOpenChat) btnOpenChat.addEventListener('click', function () { openChatModal(); audio.click(); });
  var btnCloseChat = document.getElementById('close-chat');
  if (btnCloseChat) btnCloseChat.addEventListener('click', function () { if (chatOverlay) chatOverlay.classList.add('hidden'); });
  document.querySelectorAll('#chat-tabs .social-tab').forEach(function (t) {
    t.addEventListener('click', function () {
      chatState.tab = t.dataset.ctab === 'guild' ? 'guild' : 'global';
      if (chatErrorEl) chatErrorEl.classList.add('hidden');
      audio.click();
      renderChatMessages();
      if (window.ArshOnline && window.ArshOnline.token) {
        window.ArshOnline.loadChatHistory(chatState.tab).then(function () { renderChatMessages(); });
      }
    });
  });
  var chatForm = document.getElementById('chat-form');
  if (chatForm) {
    chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = (chatInputEl ? chatInputEl.value : '').trim();
      if (!text) return;
      if (!window.ArshOnline || !window.ArshOnline.token) {
        showChatError('لا يوجد اتصال بالسيرفر حالياً.');
        return;
      }
      if (chatErrorEl) chatErrorEl.classList.add('hidden');
      window.ArshOnline.sendChat(chatState.tab, text).then(function (res) {
        if (res && res.ok === false) {
          audio.error();
          showChatError(res.error || 'تعذر إرسال الرسالة.');
          return;
        }
        if (chatInputEl) chatInputEl.value = '';
      });
    });
  }

  if (window.ArshOnline) {
    window.ArshOnline.on('status', updateOnlineStatusUI);
    window.ArshOnline.on('snapshot', function (snap) {
      if (!snap || !snap.player) return;
      if (typeof snap.player.taxNextAt === 'number') setTaxNextAt(snap.player.taxNextAt);
      if (snap.season && snap.season.endsAt) {
        seasonState.seasonNumber = snap.season.seasonNumber || seasonState.seasonNumber;
        seasonState.endsAt = snap.season.endsAt;
      }
      updateSeasonPillUI();
      updateTaxButton();
      if (!guildsOverlay.classList.contains('hidden')) renderGuildsModal();
    });
    window.ArshOnline.on('leaderboard', function () {
      if (!rankingOverlay.classList.contains('hidden')) renderRankingModal();
      if (!guildsOverlay.classList.contains('hidden')) renderGuildsModal();
    });
    window.ArshOnline.on('chat.history', function (ev) {
      if (chatOverlay && !chatOverlay.classList.contains('hidden') && ev.scope === chatState.tab) {
        renderChatMessages();
      }
    });
    window.ArshOnline.on('chat.message', function (ev) {
      if (chatOverlay && !chatOverlay.classList.contains('hidden')) {
        if (ev.scope === chatState.tab) renderChatMessages();
      } else if (chatUnreadDot && ev.message && ev.message.senderUserId !== window.ArshOnline.userId) {
        chatUnreadDot.classList.remove('hidden');
      }
    });
    window.ArshOnline.on('chat.error', function (ev) {
      audio.error();
      showChatError(ev && ev.error ? ev.error : 'تم رفض الرسالة.');
    });
    window.__ARSH_DEBUG__.openChat = function (tab) { openChatModal(tab || 'global'); };
    window.__ARSH_DEBUG__.getOnlineState = function () {
      var o = window.ArshOnline;
      return {
        status: o.status,
        userId: o.userId,
        displayName: o.displayName,
        hasToken: !!o.token,
        serverCapitalId: o.serverCapitalId,
        onlinePlayers: o.onlinePlayers,
        guild: o.snapshot && o.snapshot.player ? o.snapshot.player.guild : null,
        guildsCount: o.guilds ? o.guilds.length : 0,
        leaderboardKingdoms: o.leaderboard && o.leaderboard.kingdoms ? o.leaderboard.kingdoms.length : 0,
        chatGlobalCount: o.chatHistory.global.length,
        chatGuildCount: o.chatHistory.guild.length,
        seasonNumber: o.snapshot && o.snapshot.season ? o.snapshot.season.seasonNumber : null,
      };
    };
    window.__ARSH_DEBUG__.connectOnline = function (name) { return window.ArshOnline.connect(name); };
  }

  resetMatch(true);
  if (Date.now() >= seasonState.endsAt) {
    rolloverToNewSeason(true);
  }
  startIntro();
  if (window.ArshOnline) {
    updateOnlineStatusUI('reconnecting');
    window.ArshOnline.connect();
  }
  requestAnimationFrame(animate);
})();
