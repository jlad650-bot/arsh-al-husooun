/* =====================================================================
   عرش الحصون v3.5 — High-Craft Stylized 3D Cartoon Hero Commander
   Expressive face, sculpted layered armor, waving cloth cape, ornate
   rarity-matched gear, studio rim lighting, stone/gold pedestal & sparks
   ===================================================================== */
(function (global) {
  'use strict';

  var RARITY_HEX = {
    uncommon:  '#2ecc71',
    rare:      '#3898ff',
    epic:      '#b15cff',
    legendary: '#f7c138',
  };

  var RARITY_LIGHT = {
    uncommon:  '#86efac',
    rare:      '#93c5fd',
    epic:      '#e9d5ff',
    legendary: '#fef08a',
  };

  var RARITY_EMISSIVE = {
    uncommon:  '#0d4525',
    rare:      '#0c3a7a',
    epic:      '#4c1680',
    legendary: '#825205',
  };

  function mat(color, roughness, metalness, emissive, emissiveIntensity) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: roughness == null ? 0.44 : roughness,
      metalness: metalness == null ? 0.14 : metalness,
      emissive: emissive || '#000000',
      emissiveIntensity: emissiveIntensity || 0,
    });
  }

  function clearGroup(g) {
    while (g.children.length) {
      var child = g.children[0];
      g.remove(child);
      if (child.traverse) {
        child.traverse(function (n) {
          if (n.geometry && n.geometry.dispose) n.geometry.dispose();
          if (n.material && n.material.dispose) n.material.dispose();
        });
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
    if ('ACESFilmicToneMapping' in THREE) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.16;
    }
    if ('SRGBColorSpace' in THREE) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 1.56, 5.25);
    camera.lookAt(0, 1.24, 0);

    // Rich 4-light stylized portrait studio rig
    var hemi = new THREE.HemisphereLight('#d4ecff', '#3a2a1c', 1.05);
    scene.add(hemi);

    var key = new THREE.DirectionalLight('#fff2d6', 1.55);
    key.position.set(3.2, 5.4, 4.8);
    scene.add(key);

    var fill = new THREE.DirectionalLight('#6cb9ff', 0.68);
    fill.position.set(-4.2, 2.4, 2.6);
    scene.add(fill);

    var rim = new THREE.DirectionalLight('#ffd97d', 1.05);
    rim.position.set(-1.6, 4.2, -4.6);
    scene.add(rim);

    var rarityPoint = new THREE.PointLight('#3898ff', 0.55, 6.5);
    rarityPoint.position.set(0, 1.35, 1.65);
    scene.add(rarityPoint);

    // Carved 2-Tier Royal Stone & Gold Pedestal with glowing rune ring
    var pedestal = new THREE.Group();
    var plinthBot = new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.38, 0.2, 8),
      mat('#162338', 0.72, 0.22)
    );
    plinthBot.position.y = -0.2;
    pedestal.add(plinthBot);

    var plinthMid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 1.2, 0.16, 16),
      mat('#233654', 0.56, 0.28)
    );
    plinthMid.position.y = -0.05;
    pedestal.add(plinthMid);

    var topPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.05, 0.08, 32),
      mat('#334c73', 0.42, 0.32)
    );
    topPlate.position.y = 0.05;
    pedestal.add(topPlate);

    var innerGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.025, 10, 42),
      mat('#f7c138', 0.24, 0.9, '#7a5204', 0.32)
    );
    innerGold.rotation.x = Math.PI / 2;
    innerGold.position.y = 0.095;
    pedestal.add(innerGold);

    var runeRingMat = mat('#3898ff', 0.2, 0.4, '#3898ff', 0.65);
    var outerRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.11, 0.048, 12, 42),
      mat('#f5b82e', 0.24, 0.88, '#6e4904', 0.28)
    );
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = 0.03;
    pedestal.add(outerRim);

    var runeArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.018, 8, 48),
      runeRingMat
    );
    runeArc.rotation.x = Math.PI / 2;
    runeArc.position.y = 0.096;
    pedestal.add(runeArc);

    // Pedestal corner rivets/medallions
    for (var ri = 0; ri < 8; ri++) {
      var ra = (ri / 8) * Math.PI * 2;
      var riv = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 6),
        mat('#f5c542', 0.25, 0.88)
      );
      riv.position.set(Math.sin(ra) * 1.15, -0.05, Math.cos(ra) * 1.15);
      pedestal.add(riv);
    }

    // Soft layered contact shadow
    var shadowOuter = new THREE.Mesh(
      new THREE.CircleGeometry(0.82, 28),
      new THREE.MeshBasicMaterial({ color: '#030812', transparent: true, opacity: 0.34 })
    );
    shadowOuter.rotation.x = -Math.PI / 2;
    shadowOuter.position.y = 0.092;
    var shadowInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 24),
      new THREE.MeshBasicMaterial({ color: '#02060d', transparent: true, opacity: 0.48 })
    );
    shadowInner.rotation.x = -Math.PI / 2;
    shadowInner.position.y = 0.094;
    pedestal.add(shadowOuter, shadowInner);
    scene.add(pedestal);

    // Subtle rising glowing rarity sparks around hero!
    var sparkCount = 16;
    var sparkGeo = new THREE.OctahedronGeometry(0.042, 0);
    var sparkMat = new THREE.MeshBasicMaterial({ color: '#86efac', transparent: true, opacity: 0.82 });
    var sparkData = [];
    var sparkGroup = new THREE.Group();
    for (var si = 0; si < sparkCount; si++) {
      var sm = new THREE.Mesh(sparkGeo, sparkMat);
      var sd = {
        angle: (si / sparkCount) * Math.PI * 2,
        rad: 0.72 + (si % 4) * 0.14,
        speed: 0.35 + (si % 5) * 0.12,
        phase: si * 0.7,
        baseY: 0.2 + (si % 6) * 0.32,
      };
      sm.scale.setScalar(0.55 + (si % 3) * 0.3);
      sparkGroup.add(sm);
      sparkData.push({ mesh: sm, d: sd });
    }
    scene.add(sparkGroup);

    // Hero turntable root
    var root = new THREE.Group();
    root.position.y = 0.095;
    scene.add(root);

    var bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    var skinMat = mat('#f7c69c', 0.52, 0.02);
    var blushMat = new THREE.MeshBasicMaterial({ color: '#f28078', transparent: true, opacity: 0.38 });
    var tunicMat = mat('#1d4ed8', 0.58, 0.12);
    var darkClothMat = mat('#122136', 0.72, 0.12);
    var leatherMat = mat('#5c3616', 0.7, 0.1);
    var steelTrimMat = mat('#c8d4e3', 0.28, 0.84);
    var goldMat = mat('#f7c138', 0.24, 0.88, '#664303', 0.18);
    var hairMat = mat('#422613', 0.74, 0.04);

    // Legs (compact heroic stance with thigh plates)
    var legGeo = new THREE.CylinderGeometry(0.155, 0.132, 0.54, 14);
    var legL = new THREE.Mesh(legGeo, darkClothMat);
    legL.position.set(-0.21, 0.5, 0);
    legL.rotation.z = 0.06;
    var legR = new THREE.Mesh(legGeo, darkClothMat);
    legR.position.set(0.21, 0.5, 0);
    legR.rotation.z = -0.06;
    bodyGroup.add(legL, legR);

    // Heroic tapered torso core + waist
    var torsoCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.34, 0.8, 18),
      tunicMat
    );
    torsoCore.position.y = 1.08;
    bodyGroup.add(torsoCore);

    // Sculpted layered waist belt, royal buckle & side pouch
    var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.405, 0.145, 20), leatherMat);
    belt.position.y = 0.78;
    bodyGroup.add(belt);

    var buckleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.09), goldMat);
    buckleFrame.position.set(0, 0.78, 0.39);
    var buckleGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), mat('#3898ff', 0.18, 0.5, '#3898ff', 0.45));
    buckleGem.position.set(0, 0.78, 0.44);
    bodyGroup.add(buckleFrame, buckleGem);

    var pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.1), leatherMat);
    pouch.position.set(-0.37, 0.71, 0.12);
    pouch.rotation.z = 0.14;
    bodyGroup.add(pouch);

    // Heraldic royal tabard front + back with gold border
    var tabardMat = mat('#1e40af', 0.54, 0.12);
    var tabard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.075), tabardMat);
    tabard.position.set(0, 0.54, 0.33);
    tabard.rotation.x = -0.14;
    var tabardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 0.088), goldMat);
    tabardTrim.position.set(0, 0.35, 0.36);
    var tabardBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.07), tabardMat);
    tabardBack.position.set(0, 0.56, -0.32);
    tabardBack.rotation.x = 0.14;
    bodyGroup.add(tabard, tabardTrim, tabardBack);

    // Articulated Waving Royal Cape (3 curved linked segments + gold clasp!)
    var capeMat = mat('#1d4ed8', 0.62, 0.06);
    var capeRoot = new THREE.Group();
    capeRoot.position.set(0, 1.44, -0.34);
    bodyGroup.add(capeRoot);

    var capeSeg1 = new THREE.Group();
    capeRoot.add(capeSeg1);
    var cMesh1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.42, 0.065), capeMat);
    cMesh1.position.set(0, -0.18, -0.05);
    cMesh1.rotation.x = 0.26;
    capeSeg1.add(cMesh1);

    var capeSeg2 = new THREE.Group();
    capeSeg2.position.set(0, -0.36, -0.12);
    capeSeg1.add(capeSeg2);
    var cMesh2 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.44, 0.06), capeMat);
    cMesh2.position.set(0, -0.2, -0.06);
    cMesh2.rotation.x = 0.18;
    capeSeg2.add(cMesh2);

    var capeSeg3 = new THREE.Group();
    capeSeg3.position.set(0, -0.38, -0.12);
    capeSeg2.add(capeSeg3);
    var cMesh3 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.34, 0.055), capeMat);
    cMesh3.position.set(0, -0.16, -0.04);
    var cTrim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.075, 0.066), goldMat);
    cTrim.position.set(0, -0.31, -0.04);
    capeSeg3.add(cMesh3, cTrim);

    // Shoulder mantle clasps anchoring the cape!
    [-0.36, 0.36].forEach(function (cx) {
      var cl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), goldMat);
      cl.rotation.x = Math.PI / 2;
      cl.position.set(cx, 1.4, 0.36);
      bodyGroup.add(cl);
    });

    // Articulated Arms + Sculpted Gauntlets
    var armRGroup = new THREE.Group();
    armRGroup.position.set(-0.56, 1.36, 0.02);
    bodyGroup.add(armRGroup);
    var upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.115, 0.34, 12), tunicMat);
    upperArmR.position.set(-0.07, -0.15, 0.05);
    upperArmR.rotation.set(-0.35, 0, -0.24);
    var gauntletR = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.11, 0.28, 12), steelTrimMat);
    gauntletR.position.set(-0.15, -0.28, 0.21);
    gauntletR.rotation.set(-0.92, 0, -0.18);
    var fistR = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), leatherMat);
    fistR.position.set(-0.2, -0.32, 0.36);
    armRGroup.add(upperArmR, gauntletR, fistR);

    var armLGroup = new THREE.Group();
    armLGroup.position.set(0.56, 1.36, 0.02);
    bodyGroup.add(armLGroup);
    var upperArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.115, 0.34, 12), tunicMat);
    upperArmL.position.set(0.07, -0.15, 0.06);
    upperArmL.rotation.set(-0.35, 0, 0.24);
    var gauntletL = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.11, 0.28, 12), steelTrimMat);
    gauntletL.position.set(0.15, -0.27, 0.22);
    gauntletL.rotation.set(-0.88, 0, 0.18);
    var fistL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), leatherMat);
    fistL.position.set(0.2, -0.3, 0.36);
    armLGroup.add(upperArmL, gauntletL, fistL);

    // Expressive Stylized Cartoon Head
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.88, 0.04);
    bodyGroup.add(headGroup);

    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.18, 12), skinMat);
    neck.position.y = -0.34;
    headGroup.add(neck);

    var headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.415, 26, 22), skinMat);
    headMesh.scale.set(1.03, 0.98, 0.98);
    headGroup.add(headMesh);

    // Cute warm sculpted nose
    var noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mat('#efa980', 0.55, 0.0));
    noseTip.scale.set(0.95, 0.88, 1.15);
    noseTip.position.set(0, -0.04, 0.41);
    headGroup.add(noseTip);

    // Warm ears
    var earGeo = new THREE.SphereGeometry(0.09, 10, 8);
    var earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.415, -0.02, -0.02);
    var earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.415, -0.02, -0.02);
    headGroup.add(earL, earR);

    // Expressive layered eyes (sclera + sapphire iris + pupil + dual specular glints!)
    var eyeWhiteMat = mat('#ffffff', 0.15, 0.0);
    var eyeIrisMat = mat('#2563eb', 0.12, 0.08, '#1d4ed8', 0.18);
    var eyePupilMat = mat('#0a1322', 0.1, 0.0);
    [-0.15, 0.15].forEach(function (ex) {
      var ew = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), eyeWhiteMat);
      ew.scale.set(0.98, 1.18, 0.52);
      ew.position.set(ex, 0.03, 0.362);
      headGroup.add(ew);

      var iris = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), eyeIrisMat);
      iris.scale.set(0.95, 1.12, 0.48);
      iris.position.set(ex, 0.026, 0.39);
      headGroup.add(iris);

      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), eyePupilMat);
      ep.scale.set(0.95, 1.08, 0.52);
      ep.position.set(ex, 0.026, 0.405);
      headGroup.add(ep);

      var g1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeWhiteMat);
      g1.position.set(ex + 0.026, 0.064, 0.425);
      var g2 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), eyeWhiteMat);
      g2.position.set(ex - 0.02, -0.01, 0.422);
      headGroup.add(g1, g2);

      // Bold confident curved eyebrow
      var br = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.04, 0.048), hairMat);
      br.position.set(ex, 0.16, 0.372);
      br.rotation.z = ex < 0 ? -0.18 : 0.18;
      headGroup.add(br);
    });

    // Subtle rosy cheeks
    [-0.25, 0.25].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), blushMat);
      ch.scale.set(1.22, 0.62, 0.36);
      ch.position.set(cx, -0.075, 0.34);
      headGroup.add(ch);
    });

    // Confident heroic smile + styled neat cartoon mustache/goatee!
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 6, 14, Math.PI), mat('#7a3524', 0.6, 0.0));
    smile.position.set(0, -0.125, 0.385);
    smile.rotation.z = Math.PI;
    headGroup.add(smile);

    var goatee = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.13, 8), hairMat);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, -0.345, 0.31);
    var stacheL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.036, 0.045), hairMat);
    stacheL.position.set(-0.055, -0.11, 0.39);
    stacheL.rotation.z = 0.24;
    var stacheR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.036, 0.045), hairMat);
    stacheR.position.set(0.055, -0.11, 0.39);
    stacheR.rotation.z = -0.24;
    headGroup.add(goatee, stacheL, stacheR);

    // Stylized hair peeking beneath helmet visor & back
    var hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.395, 16, 12), hairMat);
    hairBack.position.set(0, 0.01, -0.1);
    var sideL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.12), hairMat);
    sideL.position.set(-0.365, -0.02, 0.14);
    var sideR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.12), hairMat);
    sideR.position.set(0.365, -0.02, 0.14);
    headGroup.add(hairBack, sideL, sideR);

    // Dynamic Swappable Equipment Sockets
    var helmetSocket = new THREE.Group();
    headGroup.add(helmetSocket);

    var armorSocket = new THREE.Group();
    bodyGroup.add(armorSocket);

    var weaponSocket = new THREE.Group();
    weaponSocket.position.set(-0.22, -0.29, 0.36);
    armRGroup.add(weaponSocket);

    var shieldSocket = new THREE.Group();
    shieldSocket.position.set(0.24, -0.23, 0.38);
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
      var metal = rar === 'uncommon' ? mat('#8e9cad', 0.3, 0.8) : mat(col, 0.24, 0.8, em, 0.3);
      var trim = rar === 'legendary' ? mat('#ffe57f', 0.18, 0.94, '#8a5c00', 0.4) : mat('#e0ba5e', 0.26, 0.86);

      // Sculpted beveled helm dome
      var dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.458, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
        metal
      );
      dome.position.set(0, 0.08, -0.01);
      helmetSocket.add(dome);

      // Brow crown band + central gem
      var rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.448, 0.046, 10, 32), trim);
      rimBand.rotation.x = Math.PI / 2;
      rimBand.position.set(0, 0.15, 0);
      helmetSocket.add(rimBand);

      var browGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.068, 0),
        mat(RARITY_LIGHT[rar], 0.14, 0.4, col, 0.72)
      );
      browGem.position.set(0, 0.175, 0.44);
      helmetSocket.add(browGem);

      // Slim sculpted nasal guard (leaves eyes brightly visible!)
      var nose = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.06), trim);
      nose.position.set(0, 0.09, 0.435);
      helmetSocket.add(nose);

      // Cheek guards peeking softly
      [-0.36, 0.36].forEach(function (cx) {
        var cg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.22), metal);
        cg.position.set(cx, -0.01, 0.16);
        cg.rotation.y = cx < 0 ? 0.3 : -0.3;
        helmetSocket.add(cg);
      });

      // Flowing crest / wings / crown based on rarity!
      if (rar === 'rare' || rar === 'epic' || rar === 'legendary') {
        var plumeMat = mat(RARITY_LIGHT[rar], 0.45, 0.12, col, 0.26);
        var holder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.14, 10), trim);
        holder.position.set(0, 0.56, -0.04);
        var p1 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.46, 10), plumeMat);
        p1.position.set(0, 0.67, -0.14);
        p1.rotation.x = -0.58;
        var p2 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.36, 8), mat(col, 0.4, 0.15, em, 0.35));
        p2.position.set(0, 0.58, -0.32);
        p2.rotation.x = -1.05;
        helmetSocket.add(holder, p1, p2);
      }
      if (rar === 'epic' || rar === 'legendary') {
        // Ornate side wings!
        [-1, 1].forEach(function (side) {
          for (var wi = 0; wi < 2; wi++) {
            var wing = new THREE.Mesh(
              new THREE.BoxGeometry(0.045, 0.36 - wi * 0.08, 0.15),
              rar === 'legendary' ? trim : mat('#f0d8ff', 0.25, 0.72, col, 0.38)
            );
            wing.position.set(side * (0.49 + wi * 0.08), 0.32 + wi * 0.06, -0.06 - wi * 0.06);
            wing.rotation.z = side * (-0.42 - wi * 0.18);
            wing.rotation.x = -0.25;
            helmetSocket.add(wing);
          }
        });
      }
      if (rar === 'legendary') {
        // Radiant Solar Crown Spikes
        for (var i = 0; i < 6; i++) {
          var a = (i / 6) * Math.PI * 2;
          var sp = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.26, 6), trim);
          sp.position.set(Math.sin(a) * 0.35, 0.36, Math.cos(a) * 0.35);
          helmetSocket.add(sp);
        }
      }
    }

    function buildArmor(g) {
      clearGroup(armorSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var plateMat = rar === 'uncommon' ? mat('#7e8fa3', 0.36, 0.76) : mat(col, 0.24, 0.78, em, 0.26);
      var trimMat = rar === 'legendary' ? mat('#ffe57f', 0.18, 0.94, '#7d5200', 0.38) : mat('#e0ba5e', 0.26, 0.85);

      // Sculpted layered breastplate + central keel ridge
      var chest = new THREE.Mesh(new THREE.CylinderGeometry(0.495, 0.39, 0.56, 18), plateMat);
      chest.position.y = 1.15;
      var keel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.12), trimMat);
      keel.position.set(0, 1.15, 0.415);
      var collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 10, 24), trimMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 1.44, 0.02);
      armorSocket.add(chest, keel, collar);

      // Glowing faceted chest emblem gem + gold bezel
      var bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.06, 8), trimMat);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(0, 1.18, 0.46);
      var gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(rar === 'legendary' ? 0.13 : 0.105, 0),
        mat(RARITY_LIGHT[rar], 0.12, 0.4, col, 0.7)
      );
      gem.position.set(0, 1.18, 0.49);
      armorSocket.add(bezel, gem);

      // Hip tasset armor skirts (side plates)
      [-0.36, 0.36].forEach(function (tx) {
        var tas = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.34), plateMat);
        tas.position.set(tx, 0.62, 0.02);
        tas.rotation.z = tx < 0 ? 0.24 : -0.24;
        var tasRim = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.05, 0.36), trimMat);
        tasRim.position.set(tx * 1.08, 0.47, 0.02);
        armorSocket.add(tas, tasRim);
      });

      // Layered multi-lame sculpted shoulder pauldrons!
      [-1, 1].forEach(function (side) {
        var sx = side * 0.57;
        var rP = rar === 'legendary' || rar === 'epic' ? 0.29 : 0.24;
        var p = new THREE.Mesh(new THREE.SphereGeometry(rP, 16, 14), plateMat);
        p.scale.set(1.12, 0.88, 1.04);
        p.position.set(sx, 1.39, 0);
        armorSocket.add(p);

        var tr = new THREE.Mesh(new THREE.TorusGeometry(rP * 0.92, 0.036, 8, 22), trimMat);
        tr.rotation.y = Math.PI / 2;
        tr.position.set(sx * 0.91, 1.33, 0);
        armorSocket.add(tr);

        var lame = new THREE.Mesh(new THREE.CylinderGeometry(rP * 0.82, rP * 0.96, 0.14, 14), plateMat);
        lame.position.set(sx * 1.05, 1.24, 0);
        lame.rotation.z = side * -0.35;
        armorSocket.add(lame);

        if (rar === 'epic' || rar === 'legendary') {
          var sp = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 6), trimMat);
          sp.position.set(sx * 1.15, 1.56, 0);
          sp.rotation.z = side * -0.45;
          armorSocket.add(sp);
        }
      });

      // Sync cape color & lighting glow cleanly to armor rarity
      capeMat.color.set(rar === 'uncommon' ? '#1d4ed8' : col);
    }

    function buildWeapon(g) {
      clearGroup(weaponSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bladeMat = rar === 'uncommon'
        ? mat('#dbe4ee', 0.2, 0.92)
        : mat(rar === 'legendary' ? '#ffe878' : '#e8f5ff', 0.14, 0.94, col, rar === 'legendary' ? 0.65 : 0.36);
      var hiltMat = mat('#5c3415', 0.65, 0.18);
      var guardMat = mat(rar === 'uncommon' ? '#d4a33b' : col, 0.24, 0.86, em, 0.32);

      var wg = new THREE.Group();
      wg.rotation.set(-0.26, 0.16, 0.34);

      if (rar === 'uncommon') {
        // Ornate steel spear with blue royal pennant!
        var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.72, 10), hiltMat);
        shaft.position.y = 0.56;
        var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.1, 10), guardMat);
        collar.position.y = 1.34;
        var tip = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.44, 4), bladeMat);
        tip.position.y = 1.58;
        tip.rotation.y = Math.PI / 4;
        var pen = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.025), mat('#2563eb', 0.55, 0.05));
        pen.position.set(0.16, 1.24, 0);
        wg.add(shaft, collar, tip, pen);
      } else if (rar === 'epic') {
        // Blazing Double-Crescent War Halberd!
        var hShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 1.8, 10), hiltMat);
        hShaft.position.y = 0.6;
        var axeL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 6, 1, false, 0, Math.PI), bladeMat);
        axeL.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
        axeL.position.set(0.2, 1.24, 0);
        var axeR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.055), guardMat);
        axeR.position.set(-0.15, 1.24, 0);
        var topTip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 4), bladeMat);
        topTip.rotation.y = Math.PI / 4;
        topTip.position.y = 1.62;
        wg.add(hShaft, axeL, axeR, topTip);
      } else {
        // Rare Falcon Broadsword OR Legendary Radiant Greatsword
        var isLeg = rar === 'legendary';
        var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.04, 0.38, 10), hiltMat);
        handle.position.y = -0.05;
        var pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), guardMat);
        pommel.position.y = -0.25;
        var guard = new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.66 : 0.48, 0.1, 0.14), guardMat);
        guard.position.y = 0.16;
        var guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), mat(RARITY_LIGHT[rar], 0.12, 0.4, col, 0.75));
        guardGem.position.set(0, 0.16, 0.08);
        var blade = new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.22 : 0.155, isLeg ? 1.44 : 1.12, 0.055), bladeMat);
        blade.position.y = isLeg ? 0.92 : 0.74;
        var fuller = new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.06 : 0.045, isLeg ? 1.05 : 0.78, 0.07), guardMat);
        fuller.position.y = isLeg ? 0.8 : 0.66;
        var bTip = new THREE.Mesh(new THREE.ConeGeometry(isLeg ? 0.155 : 0.11, isLeg ? 0.36 : 0.26, 4), bladeMat);
        bTip.rotation.y = Math.PI / 4;
        bTip.position.y = isLeg ? 1.8 : 1.42;
        wg.add(handle, pommel, guard, guardGem, blade, fuller, bTip);
      }
      weaponSocket.add(wg);
    }

    function buildShield(g) {
      clearGroup(shieldSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bodyMat = rar === 'uncommon' ? mat('#8c5626', 0.64, 0.12) : mat(col, 0.24, 0.76, em, 0.28);
      var rimMat = mat(rar === 'legendary' ? '#ffe57f' : '#d7e0eb', 0.22, 0.88, em, 0.25);

      var sg = new THREE.Group();
      sg.rotation.set(-0.08, 0.46, 0.0);

      if (rar === 'uncommon') {
        var disk = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.085, 22), bodyMat);
        disk.rotation.x = Math.PI / 2;
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.046, 10, 28), rimMat);
        var boss = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), rimMat);
        boss.position.z = 0.06;
        sg.add(disk, ring, boss);
        for (var si = 0; si < 8; si++) {
          var sa = (si / 8) * Math.PI * 2;
          var stud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), rimMat);
          stud.position.set(Math.cos(sa) * 0.34, Math.sin(sa) * 0.34, 0.055);
          sg.add(stud);
        }
      } else {
        // Ornate Kite / Imperial Crest Shield with Heraldic Cross & Gem Boss
        var plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.09), bodyMat);
        var frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.98, 0.062), rimMat);
        frame.position.z = -0.028;
        var vBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.84, 0.11), rimMat);
        var hBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.11), rimMat);
        hBar.position.y = 0.08;
        var crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), mat('#ffe685', 0.16, 0.88, '#8a5d00', 0.42));
        crest.position.set(0, 0.08, 0.085);
        sg.add(frame, plate, vBar, hBar, crest);
      }
      shieldSocket.add(sg);
    }

    function buildBoots(g) {
      clearGroup(bootsSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bMat = rar === 'uncommon' ? mat('#5e3819', 0.68, 0.12) : mat(col, 0.28, 0.72, em, 0.22);
      var cuffMat = rar === 'legendary' ? mat('#ffe57f', 0.22, 0.9) : mat('#d7b157', 0.28, 0.8);

      [-0.21, 0.21].forEach(function (bx) {
        var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.148, 0.3, 14), bMat);
        shin.position.set(bx, 0.24, 0);
        var cuff = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.032, 8, 18), cuffMat);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(bx, 0.37, 0);
        var knee = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), cuffMat);
        knee.position.set(bx, 0.4, 0.11);
        var toe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.155, 0.35), bMat);
        toe.position.set(bx, 0.08, 0.09);
        bootsSocket.add(shin, cuff, knee, toe);
      });
    }

    var orbitingGem = null;
    function buildAccessory(g) {
      clearGroup(accessorySocket);
      orbitingGem = null;
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      if (rar === 'uncommon') {
        var smallGem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.1, 0),
          mat(RARITY_LIGHT[rar], 0.14, 0.4, col, 0.65)
        );
        smallGem.position.set(0.84, 1.9, 0.25);
        accessorySocket.add(smallGem);
        orbitingGem = smallGem;
      } else {
        var ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.98, rar === 'legendary' ? 0.034 : 0.024, 10, 44),
          mat(col, 0.18, 0.6, col, 0.56)
        );
        ring.rotation.x = Math.PI * 0.45;
        ring.position.y = 1.28;
        accessorySocket.add(ring);
        var orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(rar === 'legendary' ? 0.15 : 0.115, 0),
          mat(RARITY_LIGHT[rar], 0.1, 0.4, col, 0.8)
        );
        orb.position.set(0.98, 1.4, 0);
        accessorySocket.add(orb);
        orbitingGem = orb;
      }
      outerRim.material.emissive.set(col);
      outerRim.material.emissiveIntensity = rar === 'uncommon' ? 0.2 : 0.46;
      runeRingMat.color.set(RARITY_LIGHT[rar]);
      runeRingMat.emissive.set(col);
      sparkMat.color.set(RARITY_LIGHT[rar]);
      rarityPoint.color.set(col);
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

    // Smooth touch/mouse drag horizontal turntable rotation
    var yaw = 0.24;
    var targetYaw = 0.24;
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
        yaw += (Math.sin(t * 0.52) * 0.22 + targetYaw - yaw) * 0.06;
      } else {
        yaw += (targetYaw - yaw) * 0.22;
      }
      root.rotation.y = yaw;
      bodyGroup.position.y = Math.sin(t * 2.3) * 0.032;
      headGroup.rotation.z = Math.sin(t * 1.45) * 0.032;
      // Gentle multi-segment waving cape physics!
      capeSeg1.rotation.x = 0.08 + Math.sin(t * 2.9) * 0.065;
      capeSeg2.rotation.x = 0.1 + Math.sin(t * 2.9 - 0.85) * 0.09;
      capeSeg3.rotation.x = 0.06 + Math.sin(t * 2.9 - 1.7) * 0.12;
      if (orbitingGem) {
        accessorySocket.rotation.y = t * 1.05;
        orbitingGem.rotation.y = t * 2.4;
      }
      // Subtle floating rising rarity spark particles
      for (var i = 0; i < sparkData.length; i++) {
        var sd = sparkData[i].d;
        var m = sparkData[i].mesh;
        var a = sd.angle + t * sd.speed;
        m.position.set(
          Math.cos(a) * sd.rad,
          ((sd.baseY + t * 0.28 + sd.phase) % 2.45) + 0.18,
          Math.sin(a) * sd.rad
        );
        m.rotation.y = t * 2.2 + sd.phase;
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
