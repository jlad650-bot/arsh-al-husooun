/* =====================================================================
   عرش الحصون v3.19.0 — Chunky Cel-Shaded 3D Cartoon Commander & Gear
   100% Original Stylized Cartoon Art: Stepped Toon Shading, Crisp Dark
   Ink Outlines, Expressive Face, Chunky Rarity-Matched Equipment & Halo
   ===================================================================== */
(function (global) {
  'use strict';

  var INK_HEX = '#161e36';

  var RARITY_HEX = {
    uncommon:  '#2ee57d',
    rare:      '#38b2ff',
    epic:      '#c464ff',
    legendary: '#ffd02e',
  };

  var RARITY_DARK = {
    uncommon:  '#12964f',
    rare:      '#1464c9',
    epic:      '#7426b8',
    legendary: '#cf7d0a',
  };

  var RARITY_LIGHT = {
    uncommon:  '#a7f3c8',
    rare:      '#bae6ff',
    epic:      '#f0d0ff',
    legendary: '#fff59d',
  };

  var RARITY_EMISSIVE = {
    uncommon:  '#0d4f28',
    rare:      '#0c468f',
    epic:      '#54198c',
    legendary: '#995c00',
  };

  /* ---- Shared Crisp Nearest-Filter Stepped Toon Ramp ---- */
  function makeToonRamp(levels) {
    var w = levels.length;
    var data = new Uint8Array(w * 4);
    for (var i = 0; i < w; i++) {
      var v = levels[i];
      data[i * 4] = v;
      data[i * 4 + 1] = v;
      data[i * 4 + 2] = Math.min(255, v + (i === 0 ? 14 : 0)); // cool shadow tint!
      data[i * 4 + 3] = 255;
    }
    var tex = new THREE.DataTexture(data, w, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  var sharedRamp3 = null;
  var sharedRamp4 = null;
  function getRamp3() {
    if (!sharedRamp3) {
      sharedRamp3 = (global.TextureFactory && global.TextureFactory.getToonRamp3)
        ? global.TextureFactory.getToonRamp3()
        : makeToonRamp([138, 208, 255]);
    }
    return sharedRamp3;
  }
  function getRamp4() {
    if (!sharedRamp4) {
      sharedRamp4 = (global.TextureFactory && global.TextureFactory.getToonRamp4)
        ? global.TextureFactory.getToonRamp4()
        : makeToonRamp([118, 174, 224, 255]);
    }
    return sharedRamp4;
  }

  /* ---- Shared Toon Material & Crisp Dark-Ink Outline Hull ---- */
  function toonMat(color, opts) {
    opts = opts || {};
    return new THREE.MeshToonMaterial({
      color: color,
      gradientMap: opts.ramp3 ? getRamp3() : getRamp4(),
      emissive: opts.emissive || '#000000',
      emissiveIntensity: opts.emissiveIntensity || 0,
      side: opts.side || THREE.FrontSide,
    });
  }

  function makeInkMat(colorHex) {
    return new THREE.MeshBasicMaterial({
      color: colorHex || INK_HEX,
      side: THREE.BackSide,
    });
  }

  // Adds a crisp uniform inverted-hull cartoon ink outline child directly onto a mesh!
  function addInk(mesh, scaleX, scaleY, scaleZ, colorHex) {
    var sx = scaleX || 1.075;
    var sy = (scaleY == null) ? sx : scaleY;
    var sz = (scaleZ == null) ? sx : scaleZ;
    var hull = new THREE.Mesh(mesh.geometry, makeInkMat(colorHex));
    hull.scale.set(sx, sy, sz);
    mesh.add(hull);
    return mesh;
  }

  function clearGroup(g) {
    while (g.children.length) {
      var child = g.children[0];
      g.remove(child);
      if (child.traverse) {
        var geos = [];
        child.traverse(function (n) {
          if (n.geometry && geos.indexOf(n.geometry) === -1) geos.push(n.geometry);
          if (n.material && n.material.dispose) n.material.dispose();
        });
        for (var i = 0; i < geos.length; i++) {
          if (geos[i].dispose) geos[i].dispose();
        }
      }
    }
  }

  function createHeroViewer(canvas) {
    var renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch (e) {
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if ('SRGBColorSpace' in THREE) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    if ('NoToneMapping' in THREE) {
      renderer.toneMapping = THREE.NoToneMapping;
    }

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 1.54, 5.15);
    camera.lookAt(0, 1.28, 0);

    // Punchy bright cartoon 3-light rig for razor-sharp stepped shadow bands!
    var hemi = new THREE.HemisphereLight('#f0f8ff', '#4b6aa8', 0.72);
    scene.add(hemi);

    var key = new THREE.DirectionalLight('#fff8dc', 1.08);
    key.position.set(3.4, 5.2, 4.8);
    scene.add(key);

    var rim = new THREE.DirectionalLight('#7cc8ff', 0.48);
    rim.position.set(-3.2, 3.0, -3.6);
    scene.add(rim);

    // v4.7.0: warm gold fill from front-low so face/armor read glossy & vivid!
    var fill = new THREE.DirectionalLight('#ffe2a8', 0.38);
    fill.position.set(-1.6, 1.2, 4.2);
    scene.add(fill);

    // Bright cartoon rarity halo disc behind hero for instant pop!
    var bgDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.52, 32),
      new THREE.MeshBasicMaterial({ color: '#1c4d96', transparent: true, opacity: 0.44, depthWrite: false })
    );
    bgDisc.position.set(0, 1.38, -1.65);
    scene.add(bgDisc);

    var bgRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.052, 8, 40),
      new THREE.MeshBasicMaterial({ color: '#70d0ff', transparent: true, opacity: 0.72 })
    );
    bgRing.position.set(0, 1.38, -1.62);
    scene.add(bgRing);

    // Chunky Toy-Kingdom Cel-Shaded Pedestal with Dark Ink Outline!
    var pedestal = new THREE.Group();
    var plinthBot = addInk(new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.38, 0.24, 10),
      toonMat('#2b4a7d', { ramp3: true })
    ), 1.055, 1.12, 1.055);
    plinthBot.position.y = -0.18;
    pedestal.add(plinthBot);

    var plinthMid = addInk(new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.2, 0.18, 20),
      toonMat('#3e6fb3', { ramp3: true })
    ), 1.05, 1.1, 1.05);
    plinthMid.position.y = -0.02;
    pedestal.add(plinthMid);

    var topPlate = addInk(new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.04, 0.09, 28),
      toonMat('#6aa8e8', { ramp3: true })
    ), 1.04, 1.16, 1.04);
    topPlate.position.y = 0.08;
    pedestal.add(topPlate);

    var goldRimMat = toonMat('#ffd036', { emissive: '#a86400', emissiveIntensity: 0.22 });
    var outerRim = addInk(new THREE.Mesh(
      new THREE.TorusGeometry(1.09, 0.062, 10, 32),
      goldRimMat
    ), 1.045, 1.045, 1.26);
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = 0.05;
    pedestal.add(outerRim);

    var runeRingMat = new THREE.MeshBasicMaterial({ color: '#8ad8ff' });
    var runeArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.032, 8, 36),
      runeRingMat
    );
    runeArc.rotation.x = Math.PI / 2;
    runeArc.position.y = 0.132;
    pedestal.add(runeArc);

    for (var ri = 0; ri < 8; ri++) {
      var ra = (ri / 8) * Math.PI * 2;
      var riv = addInk(new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 10, 8),
        toonMat('#ffe052')
      ), 1.24);
      riv.position.set(Math.sin(ra) * 1.15, -0.01, Math.cos(ra) * 1.15);
      pedestal.add(riv);
    }

    var shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      new THREE.MeshBasicMaterial({ color: '#14264a', transparent: true, opacity: 0.45 })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.13;
    pedestal.add(shadowDisc);
    scene.add(pedestal);

    // Floating 4-point cartoon sparkles around hero!
    var sparkCount = 18;
    var sparkGeo = new THREE.OctahedronGeometry(0.08, 0);
    var sparkMat = new THREE.MeshBasicMaterial({ color: '#fff59d' });
    var sparkData = [];
    var sparkGroup = new THREE.Group();
    for (var si = 0; si < sparkCount; si++) {
      var sm = addInk(new THREE.Mesh(sparkGeo, sparkMat), 1.32);
      sm.scale.set(0.7, 1.35, 0.7);
      var sd = {
        angle: (si / sparkCount) * Math.PI * 2,
        rad: 0.84 + (si % 3) * 0.16,
        speed: 0.45 + (si % 4) * 0.14,
        phase: si * 0.8,
        baseY: 0.25 + (si % 5) * 0.36,
      };
      sparkGroup.add(sm);
      sparkData.push({ mesh: sm, d: sd, baseScale: 0.62 + (si % 3) * 0.24 });
    }
    scene.add(sparkGroup);

    var root = new THREE.Group();
    root.position.y = 0.125;
    scene.add(root);

    var bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    var skinMat = toonMat('#ffcca0');
    var skinShadeMat = toonMat('#f2a577');
    var blushMat = new THREE.MeshBasicMaterial({ color: '#ff6f7d', transparent: true, opacity: 0.64 });
    var tunicMat = toonMat('#2563eb');
    var tabardMat = toonMat('#1d4ed8');
    var darkClothMat = toonMat('#24385c');
    var leatherMat = toonMat('#854c20');
    var steelMat = toonMat('#dbeafe');
    var goldMat = toonMat('#ffd23b', { emissive: '#945a00', emissiveIntensity: 0.2 });
    var hairMat = toonMat('#5a3014');

    // Chunky Heroic Legs
    var legGeo = new THREE.CylinderGeometry(0.17, 0.148, 0.5, 14);
    var legL = addInk(new THREE.Mesh(legGeo, darkClothMat), 1.12, 1.06, 1.12);
    legL.position.set(-0.22, 0.48, 0);
    legL.rotation.z = 0.06;
    var legR = addInk(new THREE.Mesh(legGeo, darkClothMat), 1.12, 1.06, 1.12);
    legR.position.set(0.22, 0.48, 0);
    legR.rotation.z = -0.06;
    bodyGroup.add(legL, legR);

    // Chunky Tapered Cartoon Torso — v4.6.0: broader shoulders read stronger!
    var torsoCore = addInk(new THREE.Mesh(
      new THREE.CylinderGeometry(0.50, 0.36, 0.72, 18),
      tunicMat
    ), 1.08, 1.06, 1.08);
    torsoCore.position.y = 1.04;
    bodyGroup.add(torsoCore);

    // Chunky Waist Belt, Big Gold Buckle & Side Pouch
    var belt = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.42, 0.16, 18), leatherMat), 1.08, 1.15, 1.08);
    belt.position.y = 0.76;
    bodyGroup.add(belt);

    var buckleFrame = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.11), goldMat), 1.14, 1.16, 1.24);
    buckleFrame.position.set(0, 0.76, 0.41);
    var buckleGem = addInk(new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), new THREE.MeshBasicMaterial({ color: '#47c8ff' })), 1.22);
    buckleGem.position.set(0, 0.76, 0.47);
    bodyGroup.add(buckleFrame, buckleGem);

    var pouch = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.18, 0.12), leatherMat), 1.16);
    pouch.position.set(-0.39, 0.68, 0.14);
    pouch.rotation.z = 0.16;
    bodyGroup.add(pouch);

    // v4.6.0: gleaming gold chest emblem on the tabard front!
    var chestEmblem = addInk(new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat), 1.18);
    chestEmblem.scale.set(1, 1.3, 0.55);
    chestEmblem.position.set(0, 1.08, 0.46);
    bodyGroup.add(chestEmblem);

    // Bold Heraldic Royal Tabard Front + Back with Thick Gold Hem
    var tabard = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.085), tabardMat), 1.1, 1.08, 1.3);
    tabard.position.set(0, 0.52, 0.34);
    tabard.rotation.x = -0.15;
    var tabardTrim = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.1), goldMat), 1.09, 1.22, 1.25);
    tabardTrim.position.set(0, 0.34, 0.37);
    var tabardStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.095), goldMat);
    tabardStripe.position.set(0, 0.54, 0.345);
    tabardStripe.rotation.x = -0.15;
    var tabardBack = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.08), tabardMat), 1.1, 1.08, 1.3);
    tabardBack.position.set(0, 0.54, -0.32);
    tabardBack.rotation.x = 0.15;
    bodyGroup.add(tabard, tabardTrim, tabardStripe, tabardBack);

    // Dynamic Bouncy 3-Segment Cartoon Royal Cape with Bold Outline!
    var capeMat = toonMat('#e11d48');
    var capeRoot = new THREE.Group();
    capeRoot.position.set(0, 1.40, -0.35);
    bodyGroup.add(capeRoot);

    var capeSeg1 = new THREE.Group();
    capeRoot.add(capeSeg1);
    var cMesh1 = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.085), capeMat), 1.08, 1.08, 1.36);
    cMesh1.position.set(0, -0.18, -0.05);
    cMesh1.rotation.x = 0.28;
    capeSeg1.add(cMesh1);

    var capeSeg2 = new THREE.Group();
    capeSeg2.position.set(0, -0.36, -0.12);
    capeSeg1.add(capeSeg2);
    var cMesh2 = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.44, 0.08), capeMat), 1.07, 1.08, 1.38);
    cMesh2.position.set(0, -0.2, -0.06);
    cMesh2.rotation.x = 0.2;
    capeSeg2.add(cMesh2);

    var capeSeg3 = new THREE.Group();
    capeSeg3.position.set(0, -0.38, -0.12);
    capeSeg2.add(capeSeg3);
    var cMesh3 = addInk(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.34, 0.075), capeMat), 1.06, 1.09, 1.42);
    cMesh3.position.set(0, -0.16, -0.04);
    var cTrim = addInk(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.09, 0.088), goldMat), 1.06, 1.24, 1.36);
    cTrim.position.set(0, -0.30, -0.04);
    capeSeg3.add(cMesh3, cTrim);

    [-0.36, 0.36].forEach(function (cx) {
      var cl = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.08, 12), goldMat), 1.18, 1.26, 1.18);
      cl.rotation.x = Math.PI / 2;
      cl.position.set(cx, 1.34, 0.37);
      bodyGroup.add(cl);
    });

    // v4.6.0: chunky gold shoulder pauldrons!
    [-0.56, 0.56].forEach(function (sx) {
      var pauldron = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat), 1.1);
      pauldron.scale.set(1.05, 0.9, 1.05);
      pauldron.position.set(sx, 1.36, 0.02);
      bodyGroup.add(pauldron);
    });

    // Chunky Expressive Cartoon Arms, Oversized Gauntlets & Heroic Fists!
    var armRGroup = new THREE.Group();
    armRGroup.position.set(-0.58, 1.30, 0.02);
    bodyGroup.add(armRGroup);
    var upperArmR = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.32, 12), tunicMat), 1.15, 1.08, 1.15);
    upperArmR.position.set(-0.07, -0.15, 0.05);
    upperArmR.rotation.set(-0.35, 0, -0.26);
    var gauntletR = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.132, 0.28, 12), steelMat), 1.15, 1.1, 1.15);
    gauntletR.position.set(-0.16, -0.27, 0.22);
    gauntletR.rotation.set(-0.92, 0, -0.18);
    var fistR = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), leatherMat), 1.17);
    fistR.position.set(-0.22, -0.31, 0.38);
    armRGroup.add(upperArmR, gauntletR, fistR);

    var armLGroup = new THREE.Group();
    armLGroup.position.set(0.58, 1.30, 0.02);
    bodyGroup.add(armLGroup);
    var upperArmL = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.32, 12), tunicMat), 1.15, 1.08, 1.15);
    upperArmL.position.set(0.07, -0.15, 0.06);
    upperArmL.rotation.set(-0.35, 0, 0.26);
    var gauntletL = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.132, 0.28, 12), steelMat), 1.15, 1.1, 1.15);
    gauntletL.position.set(0.16, -0.26, 0.22);
    gauntletL.rotation.set(-0.88, 0, 0.18);
    var fistL = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), leatherMat), 1.17);
    fistL.position.set(0.22, -0.29, 0.38);
    armLGroup.add(upperArmL, gauntletL, fistL);

    // ---- LARGE, SUPER EXPRESSIVE MOBILE-CARTOON HEAD ----
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.88, 0.05);
    bodyGroup.add(headGroup);

    var neck = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.18, 12), skinShadeMat), 1.12);
    neck.position.y = -0.37;
    headGroup.add(neck);

    var headMesh = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 20), skinMat), 1.065);
    headMesh.scale.set(1.08, 1.0, 0.99);
    headGroup.add(headMesh);

    var noseTip = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), skinShadeMat), 1.24);
    noseTip.scale.set(1.0, 0.88, 1.15);
    noseTip.position.set(0, -0.055, 0.505);
    headGroup.add(noseTip);

    var earGeo = new THREE.SphereGeometry(0.12, 10, 8);
    var earL = addInk(new THREE.Mesh(earGeo, skinMat), 1.2);
    earL.position.set(-0.525, -0.02, -0.02);
    var earR = addInk(new THREE.Mesh(earGeo, skinMat), 1.2);
    earR.position.set(0.525, -0.02, -0.02);
    headGroup.add(earL, earR);

    var eyeLashMat = new THREE.MeshBasicMaterial({ color: '#10182f' });
    var eyeWhiteMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    var eyeIrisMat = new THREE.MeshBasicMaterial({ color: '#1d82ff' });
    var eyePupilMat = new THREE.MeshBasicMaterial({ color: '#0c1428' });
    [-0.185, 0.185].forEach(function (ex) {
      var rimE = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), eyeLashMat);
      rimE.scale.set(1.0, 1.18, 0.45);
      rimE.position.set(ex, 0.04, 0.422);
      headGroup.add(rimE);

      var ew = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), eyeWhiteMat);
      ew.scale.set(0.98, 1.14, 0.52);
      ew.position.set(ex, 0.036, 0.436);
      headGroup.add(ew);

      var iris = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), eyeIrisMat);
      iris.scale.set(0.96, 1.1, 0.5);
      iris.position.set(ex, 0.03, 0.468);
      headGroup.add(iris);

      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), eyePupilMat);
      ep.scale.set(0.96, 1.08, 0.52);
      ep.position.set(ex, 0.03, 0.486);
      headGroup.add(ep);

      var g1 = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 6), eyeWhiteMat);
      g1.position.set(ex + 0.032, 0.078, 0.51);
      var g2 = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), eyeWhiteMat);
      g2.position.set(ex - 0.026, -0.015, 0.506);
      headGroup.add(g1, g2);

      var br = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.055, 0.055), hairMat), 1.12, 1.2, 1.15);
      br.position.set(ex, 0.20, 0.438);
      br.rotation.z = ex < 0 ? -0.18 : 0.18;
      headGroup.add(br);
    });

    [-0.325, 0.325].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), blushMat);
      ch.scale.set(1.24, 0.65, 0.35);
      ch.position.set(cx, -0.095, 0.405);
      headGroup.add(ch);
    });

    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.02, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: '#8f3020' }));
    smile.position.set(0, -0.158, 0.455);
    smile.rotation.z = Math.PI;
    var teeth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.042, 0.03), eyeWhiteMat);
    teeth.position.set(0, -0.185, 0.455);
    headGroup.add(smile, teeth);

    var goatee = addInk(new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.16, 8), hairMat), 1.18, 1.12, 1.18);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, -0.40, 0.36);
    var stacheL = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.048, 0.055), hairMat), 1.14);
    stacheL.position.set(-0.072, -0.132, 0.468);
    stacheL.rotation.z = 0.25;
    var stacheR = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.048, 0.055), hairMat), 1.14);
    stacheR.position.set(0.072, -0.132, 0.468);
    stacheR.rotation.z = -0.25;
    headGroup.add(goatee, stacheL, stacheR);

    var hairBack = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.49, 16, 12), hairMat), 1.07);
    hairBack.position.set(0, 0.01, -0.12);
    var sideL = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.16), hairMat), 1.14);
    sideL.position.set(-0.46, -0.02, 0.16);
    var sideR = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.16), hairMat), 1.14);
    sideR.position.set(0.46, -0.02, 0.16);
    headGroup.add(hairBack, sideL, sideR);

    var helmetSocket = new THREE.Group();
    headGroup.add(helmetSocket);

    var armorSocket = new THREE.Group();
    bodyGroup.add(armorSocket);

    var weaponSocket = new THREE.Group();
    weaponSocket.position.set(-0.24, -0.28, 0.38);
    armRGroup.add(weaponSocket);

    var shieldSocket = new THREE.Group();
    shieldSocket.position.set(0.28, -0.20, 0.42);
    armLGroup.add(shieldSocket);

    var bootsSocket = new THREE.Group();
    bodyGroup.add(bootsSocket);

    var accessorySocket = new THREE.Group();
    root.add(accessorySocket);

    function buildHelmet(g) {
      clearGroup(helmetSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var metal = rar === 'uncommon'
        ? toonMat('#99b5d6')
        : toonMat(col, { emissive: em, emissiveIntensity: 0.22 });
      var trim = rar === 'legendary'
        ? toonMat('#ffe85e', { emissive: '#b87600', emissiveIntensity: 0.28 })
        : toonMat('#ffd23f');

      var dome = addInk(new THREE.Mesh(
        new THREE.SphereGeometry(0.565, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        metal
      ), 1.07);
      dome.position.set(0, 0.11, -0.01);
      helmetSocket.add(dome);

      var rimBand = addInk(new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.062, 10, 28), trim), 1.05, 1.05, 1.25);
      rimBand.rotation.x = Math.PI / 2;
      rimBand.position.set(0, 0.18, 0);
      helmetSocket.add(rimBand);

      var browGem = addInk(new THREE.Mesh(
        new THREE.OctahedronGeometry(0.092, 0),
        new THREE.MeshBasicMaterial({ color: RARITY_LIGHT[rar] })
      ), 1.26);
      browGem.position.set(0, 0.21, 0.535);
      helmetSocket.add(browGem);

      var nose = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.075), trim), 1.2);
      nose.position.set(0, 0.11, 0.52);
      helmetSocket.add(nose);

      [-0.45, 0.45].forEach(function (cx) {
        var cg = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.26), metal), 1.12);
        cg.position.set(cx, -0.01, 0.17);
        cg.rotation.y = cx < 0 ? 0.3 : -0.3;
        helmetSocket.add(cg);
      });

      if (rar === 'uncommon') {
        var miniHolder = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 10), trim), 1.16);
        miniHolder.position.set(0, 0.65, -0.04);
        var miniPlume = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), toonMat('#ff4d6d')), 1.14);
        miniPlume.scale.set(0.85, 1.15, 1.35);
        miniPlume.position.set(0, 0.78, -0.14);
        helmetSocket.add(miniHolder, miniPlume);
      } else {
        var plumeMat = toonMat(rar === 'rare' ? '#ff4757' : RARITY_LIGHT[rar], { emissive: col, emissiveIntensity: 0.25 });
        var holder = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.16, 10), trim), 1.16);
        holder.position.set(0, 0.65, -0.04);
        var p1 = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), plumeMat), 1.14);
        p1.scale.set(0.85, 1.25, 1.35);
        p1.position.set(0, 0.81, -0.12);
        var p2 = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.155, 10, 8), toonMat(rar === 'rare' ? '#ff6b81' : col)), 1.15);
        p2.scale.set(0.8, 1.1, 1.45);
        p2.position.set(0, 0.71, -0.34);
        helmetSocket.add(holder, p1, p2);
      }
      if (rar === 'epic' || rar === 'legendary') {
        [-1, 1].forEach(function (side) {
          for (var wi = 0; wi < 2; wi++) {
            var wing = addInk(new THREE.Mesh(
              new THREE.BoxGeometry(0.068, 0.42 - wi * 0.08, 0.19),
              rar === 'legendary' ? trim : toonMat('#f3e8ff', { emissive: col, emissiveIntensity: 0.26 })
            ), 1.22, 1.1, 1.14);
            wing.position.set(side * (0.58 + wi * 0.09), 0.36 + wi * 0.08, -0.06 - wi * 0.08);
            wing.rotation.z = side * (-0.42 - wi * 0.2);
            wing.rotation.x = -0.22;
            helmetSocket.add(wing);
          }
        });
      }
      if (rar === 'legendary') {
        for (var i = 0; i < 6; i++) {
          var a = (i / 6) * Math.PI * 2;
          var sp = addInk(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.32, 6), trim), 1.22, 1.12, 1.22);
          sp.position.set(Math.sin(a) * 0.41, 0.42, Math.cos(a) * 0.41);
          helmetSocket.add(sp);
        }
      }
    }

    function buildArmor(g) {
      clearGroup(armorSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var plateMat = rar === 'uncommon'
        ? toonMat('#8ba8c9')
        : toonMat(col, { emissive: em, emissiveIntensity: 0.2 });
      var trimMat = rar === 'legendary'
        ? toonMat('#ffe85e', { emissive: '#a86b00', emissiveIntensity: 0.25 })
        : toonMat('#ffd23f');

      var chest = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.405, 0.56, 18), plateMat), 1.07, 1.07, 1.07);
      chest.position.y = 1.11;
      var keel = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.54, 0.14), trimMat), 1.16);
      keel.position.set(0, 1.11, 0.43);
      var collar = addInk(new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.075, 10, 22), trimMat), 1.08, 1.08, 1.25);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 1.40, 0.02);
      armorSocket.add(chest, keel, collar);

      var bezel = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.18, 0.075, 8), trimMat), 1.14, 1.25, 1.14);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(0, 1.15, 0.48);
      var gem = addInk(new THREE.Mesh(
        new THREE.OctahedronGeometry(rar === 'legendary' ? 0.15 : 0.12, 0),
        new THREE.MeshBasicMaterial({ color: RARITY_LIGHT[rar] })
      ), 1.22);
      gem.position.set(0, 1.15, 0.52);
      armorSocket.add(bezel, gem);

      [-0.39, 0.39].forEach(function (tx) {
        var tas = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.32, 0.36), plateMat), 1.14, 1.1, 1.1);
        tas.position.set(tx, 0.60, 0.02);
        tas.rotation.z = tx < 0 ? 0.25 : -0.25;
        var tasRim = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.065, 0.39), trimMat), 1.12, 1.2, 1.08);
        tasRim.position.set(tx * 1.08, 0.45, 0.02);
        armorSocket.add(tas, tasRim);
      });

      [-1, 1].forEach(function (side) {
        var sx = side * 0.60;
        var rP = rar === 'legendary' || rar === 'epic' ? 0.33 : 0.285;
        var p = addInk(new THREE.Mesh(new THREE.SphereGeometry(rP, 16, 14), plateMat), 1.11);
        p.scale.set(1.12, 0.90, 1.05);
        p.position.set(sx, 1.35, 0);
        armorSocket.add(p);

        var tr = addInk(new THREE.Mesh(new THREE.TorusGeometry(rP * 0.94, 0.048, 8, 20), trimMat), 1.08);
        tr.rotation.y = Math.PI / 2;
        tr.position.set(sx * 0.90, 1.29, 0);
        armorSocket.add(tr);

        var lame = addInk(new THREE.Mesh(new THREE.CylinderGeometry(rP * 0.84, rP * 0.98, 0.16, 14), plateMat), 1.1, 1.14, 1.1);
        lame.position.set(sx * 1.05, 1.19, 0);
        lame.rotation.z = side * -0.35;
        armorSocket.add(lame);

        if (rar === 'epic' || rar === 'legendary') {
          var sp = addInk(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.3, 6), trimMat), 1.22, 1.12, 1.22);
          sp.position.set(sx * 1.18, 1.56, 0);
          sp.rotation.z = side * -0.46;
          armorSocket.add(sp);
        }
      });

      capeMat.color.set(rar === 'uncommon' ? '#e11d48' : col);
    }

    function buildWeapon(g) {
      clearGroup(weaponSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bladeMat = rar === 'uncommon'
        ? toonMat('#eaf4ff')
        : toonMat(rar === 'legendary' ? '#fff066' : '#f0f9ff', { emissive: col, emissiveIntensity: rar === 'legendary' ? 0.38 : 0.22 });
      var hiltMat = toonMat('#854c20');
      var guardMat = toonMat(rar === 'uncommon' ? '#ffd23f' : col, { emissive: em, emissiveIntensity: 0.2 });

      var wg = new THREE.Group();
      wg.rotation.set(-0.24, 0.16, 0.32);

      if (rar === 'uncommon') {
        var shaft = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 1.72, 10), hiltMat), 1.28, 1.03, 1.28);
        shaft.position.y = 0.56;
        var collar = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.14, 10), guardMat), 1.2, 1.16, 1.2);
        collar.position.y = 1.32;
        var tip = addInk(new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.52, 4), bladeMat), 1.2, 1.12, 1.2);
        tip.position.y = 1.60;
        tip.rotation.y = Math.PI / 4;
        var pen = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.045), toonMat('#2563eb')), 1.1, 1.14, 1.5);
        pen.position.set(0.20, 1.22, 0);
        wg.add(shaft, collar, tip, pen);
      } else if (rar === 'epic') {
        var hShaft = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.064, 1.84, 10), hiltMat), 1.26, 1.03, 1.26);
        hShaft.position.y = 0.62;
        var axeL = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.075, 6, 1, false, 0, Math.PI), bladeMat), 1.12, 1.38, 1.12);
        axeL.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
        axeL.position.set(0.24, 1.28, 0);
        var axeR = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 0.08), guardMat), 1.14, 1.16, 1.3);
        axeR.position.set(-0.18, 1.28, 0);
        var topTip = addInk(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 4), bladeMat), 1.2, 1.12, 1.2);
        topTip.rotation.y = Math.PI / 4;
        topTip.position.y = 1.70;
        wg.add(hShaft, axeL, axeR, topTip);
      } else {
        var isLeg = rar === 'legendary';
        var handle = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.42, 10), hiltMat), 1.24, 1.08, 1.24);
        handle.position.y = -0.05;
        var pommel = addInk(new THREE.Mesh(new THREE.OctahedronGeometry(isLeg ? 0.14 : 0.118, 0), guardMat), 1.2);
        pommel.position.y = -0.28;
        var guard = addInk(new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.78 : 0.58, 0.14, 0.17), guardMat), 1.1, 1.2, 1.18);
        guard.position.y = 0.18;
        var guardGem = addInk(new THREE.Mesh(new THREE.OctahedronGeometry(isLeg ? 0.105 : 0.088, 0), new THREE.MeshBasicMaterial({ color: RARITY_LIGHT[rar] })), 1.24);
        guardGem.position.set(0, 0.18, 0.11);
        var blade = addInk(new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.30 : 0.22, isLeg ? 1.48 : 1.16, 0.085), bladeMat), 1.13, 1.04, 1.38);
        blade.position.y = isLeg ? 0.96 : 0.78;
        var fuller = new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.095 : 0.072, isLeg ? 1.06 : 0.8, 0.102), guardMat);
        fuller.position.y = isLeg ? 0.82 : 0.70;
        var bTip = addInk(new THREE.Mesh(new THREE.ConeGeometry(isLeg ? 0.21 : 0.155, isLeg ? 0.40 : 0.30, 4), bladeMat), 1.18, 1.14, 1.18);
        bTip.rotation.y = Math.PI / 4;
        bTip.position.y = isLeg ? 1.88 : 1.49;
        wg.add(handle, pommel, guard, guardGem, blade, fuller, bTip);
      }
      weaponSocket.add(wg);
    }

    function buildShield(g) {
      clearGroup(shieldSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bodyMat = rar === 'uncommon'
        ? toonMat('#b86f30')
        : toonMat(col, { emissive: em, emissiveIntensity: 0.22 });
      var rimMat = toonMat(rar === 'legendary' ? '#ffe85e' : '#e6f0ff');

      var sg = new THREE.Group();
      sg.rotation.set(-0.08, 0.42, 0.0);

      if (rar === 'uncommon') {
        var disk = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.11, 20), bodyMat), 1.08, 1.24, 1.08);
        disk.rotation.x = Math.PI / 2;
        var ring = addInk(new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.062, 10, 24), rimMat), 1.07, 1.07, 1.22);
        var boss = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), toonMat('#ffd23f')), 1.18);
        boss.position.z = 0.08;
        sg.add(disk, ring, boss);
        for (var si = 0; si < 8; si++) {
          var sa = (si / 8) * Math.PI * 2;
          var stud = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.044, 6, 6), rimMat), 1.28);
          stud.position.set(Math.cos(sa) * 0.37, Math.sin(sa) * 0.37, 0.07);
          sg.add(stud);
        }
      } else {
        var frame = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.04, 0.095), rimMat), 1.09, 1.07, 1.28);
        frame.position.z = -0.02;
        var plate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.90, 0.115), bodyMat);
        var vBar = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.86, 0.135), rimMat);
        var hBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.115, 0.135), rimMat);
        hBar.position.y = 0.08;
        var crest = addInk(new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: RARITY_LIGHT[rar] })), 1.2);
        crest.position.set(0, 0.08, 0.11);
        sg.add(frame, plate, vBar, hBar, crest);
      }
      shieldSocket.add(sg);
    }

    function buildBoots(g) {
      clearGroup(bootsSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bMat = rar === 'uncommon' ? toonMat('#854c20') : toonMat(col, { emissive: em, emissiveIntensity: 0.2 });
      var cuffMat = rar === 'legendary' ? toonMat('#ffe85e') : toonMat('#ffd23f');

      [-0.22, 0.22].forEach(function (bx) {
        var shin = addInk(new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.165, 0.29, 14), bMat), 1.12, 1.08, 1.12);
        shin.position.set(bx, 0.23, 0);
        var cuff = addInk(new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.044, 8, 16), cuffMat), 1.12, 1.12, 1.28);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(bx, 0.36, 0);
        var knee = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), cuffMat), 1.2);
        knee.position.set(bx, 0.39, 0.13);
        // v4.7.0: gleaming gold toe-cap so boots read chunky & polished!
        var toeCap = addInk(new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), cuffMat), 1.16);
        toeCap.scale.set(1.02, 0.72, 0.8);
        toeCap.position.set(bx, 0.10, 0.30);
        var toe = addInk(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.185, 0.40), bMat), 1.13, 1.15, 1.1);
        toe.position.set(bx, 0.09, 0.11);
        bootsSocket.add(shin, cuff, knee, toe, toeCap);
      });
    }

    var orbitingGem = null;
    function buildAccessory(g) {
      clearGroup(accessorySocket);
      orbitingGem = null;
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var lt = RARITY_LIGHT[rar];
      var dk = RARITY_DARK[rar];

      if (rar === 'uncommon') {
        var smallGem = addInk(new THREE.Mesh(
          new THREE.OctahedronGeometry(0.125, 0),
          new THREE.MeshBasicMaterial({ color: lt })
        ), 1.24);
        smallGem.position.set(0.88, 1.92, 0.28);
        accessorySocket.add(smallGem);
        orbitingGem = smallGem;
      } else {
        var ring = addInk(new THREE.Mesh(
          new THREE.TorusGeometry(1.02, rar === 'legendary' ? 0.044 : 0.032, 10, 38),
          new THREE.MeshBasicMaterial({ color: col })
        ), 1.03, 1.03, 1.35);
        ring.rotation.x = Math.PI * 0.45;
        ring.position.y = 1.30;
        accessorySocket.add(ring);
        var orb = addInk(new THREE.Mesh(
          new THREE.OctahedronGeometry(rar === 'legendary' ? 0.18 : 0.14, 0),
          new THREE.MeshBasicMaterial({ color: lt })
        ), 1.22);
        orb.position.set(1.02, 1.44, 0);
        accessorySocket.add(orb);
        orbitingGem = orb;
      }
      bgDisc.material.color.set(dk);
      bgRing.material.color.set(lt);
      runeRingMat.color.set(lt);
      sparkMat.color.set(rar === 'legendary' ? '#fff59d' : lt);
    }

    function applyLoadout(preset, gearById) {
      buildHelmet(gearById(preset.helmet));
      buildArmor(gearById(preset.armor));
      buildWeapon(gearById(preset.weapon));
      buildShield(gearById(preset.shield));
      buildBoots(gearById(preset.boots));
      buildAccessory(gearById(preset.accessory));
      renderOnce();
    }

    var yaw = 0.22;
    var targetYaw = 0.22;
    var dragging = false;
    var lastX = 0;

    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      lastX = e.clientX;
      e.stopPropagation();
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      lastX = e.clientX;
      targetYaw += dx * 0.015;
    });
    window.addEventListener('pointerup', function () { dragging = false; });

    function resize() {
      var w = Math.max(120, canvas.clientWidth || 164);
      var h = Math.max(140, canvas.clientHeight || 196);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    var rafId = null;
    var active = false;
    var t0 = performance.now();

    function renderOnce() {
      resize();
      renderer.render(scene, camera);
    }

    function loop(now) {
      if (!active) return;
      rafId = requestAnimationFrame(loop);
      var t = (now - t0) * 0.001;
      if (!dragging) {
        yaw += (Math.sin(t * 0.65) * 0.22 + targetYaw - yaw) * 0.07;
      } else {
        yaw += (targetYaw - yaw) * 0.24;
      }
      root.rotation.y = yaw;
      var bounce = Math.sin(t * 3.1);
      bodyGroup.position.y = bounce * 0.042;
      bodyGroup.scale.set(1.0 - bounce * 0.012, 1.0 + bounce * 0.016, 1.0 - bounce * 0.012);
      headGroup.rotation.z = Math.sin(t * 1.8) * 0.048;
      headGroup.rotation.x = Math.sin(t * 3.1 - 0.4) * 0.028;
      capeSeg1.rotation.x = 0.09 + Math.sin(t * 3.2) * 0.08;
      capeSeg2.rotation.x = 0.12 + Math.sin(t * 3.2 - 0.85) * 0.11;
      capeSeg3.rotation.x = 0.08 + Math.sin(t * 3.2 - 1.7) * 0.14;
      if (orbitingGem) {
        accessorySocket.rotation.y = t * 1.25;
        orbitingGem.rotation.y = t * 2.8;
      }
      for (var i = 0; i < sparkData.length; i++) {
        var sd = sparkData[i].d;
        var m = sparkData[i].mesh;
        var a = sd.angle + t * sd.speed;
        var pulse = 0.72 + 0.35 * Math.sin(t * 4.5 + sd.phase);
        m.position.set(
          Math.cos(a) * sd.rad,
          ((sd.baseY + t * 0.32 + sd.phase) % 2.55) + 0.22,
          Math.sin(a) * sd.rad
        );
        m.scale.set(sparkData[i].baseScale * 0.7 * pulse, sparkData[i].baseScale * 1.3 * pulse, sparkData[i].baseScale * 0.7 * pulse);
        m.rotation.y = t * 2.8 + sd.phase;
      }
      renderer.render(scene, camera);
    }

    return {
      applyLoadout: applyLoadout,
      start: function () {
        if (active) { renderOnce(); return; }
        active = true;
        resize();
        rafId = requestAnimationFrame(loop);
      },
      stop: function () {
        active = false;
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      },
      renderOnce: renderOnce,
      setYaw: function (y) { yaw = targetYaw = y; root.rotation.y = y; renderOnce(); },
    };
  }

  global.Hero3D = { createHeroViewer: createHeroViewer };
})(window);
