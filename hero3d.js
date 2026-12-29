/* =====================================================================
   عرش الحصون v3.3 — Stylized 3D Cartoon Hero Commander & Gear Viewer
   Interactive Three.js turntable rendered inside the Equipment modal
   ===================================================================== */
(function (global) {
  'use strict';

  var RARITY_HEX = {
    uncommon:  '#2ecc71',
    rare:      '#3898ff',
    epic:      '#a855f7',
    legendary: '#f5b82e',
  };

  var RARITY_EMISSIVE = {
    uncommon:  '#0c3b20',
    rare:      '#0c3266',
    epic:      '#3e1268',
    legendary: '#734a06',
  };

  function mat(color, roughness, metalness, emissive, emissiveIntensity) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: roughness == null ? 0.45 : roughness,
      metalness: metalness == null ? 0.15 : metalness,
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
      renderer.toneMappingExposure = 1.12;
    }
    if ('SRGBColorSpace' in THREE) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 1.55, 5.1);
    camera.lookAt(0, 1.18, 0);

    // Bright cheerful stylized cartoon 3-point lighting
    var hemi = new THREE.HemisphereLight('#c8e6ff', '#2c2218', 0.95);
    scene.add(hemi);

    var key = new THREE.DirectionalLight('#fff1cf', 1.45);
    key.position.set(3.2, 5.2, 4.4);
    scene.add(key);

    var fill = new THREE.DirectionalLight('#6cb4ff', 0.55);
    fill.position.set(-4.0, 2.2, 2.2);
    scene.add(fill);

    var rim = new THREE.DirectionalLight('#ffd77a', 0.85);
    rim.position.set(-1.5, 4.0, -4.5);
    scene.add(rim);

    // Round royal stone pedestal with glowing faction trim
    var pedestal = new THREE.Group();
    var baseCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.32, 0.28, 28),
      mat('#1d2c44', 0.65, 0.28)
    );
    baseCyl.position.y = -0.14;
    pedestal.add(baseCyl);

    var topDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.12, 0.08, 28),
      mat('#2f4466', 0.5, 0.3)
    );
    topDisk.position.y = 0.03;
    pedestal.add(topDisk);

    var goldRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.13, 0.055, 10, 36),
      mat('#f5b82e', 0.28, 0.85, '#614104', 0.25)
    );
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0.04;
    pedestal.add(goldRim);

    var shadowDisk = new THREE.Mesh(
      new THREE.CircleGeometry(0.68, 24),
      new THREE.MeshBasicMaterial({ color: '#050c17', transparent: true, opacity: 0.42 })
    );
    shadowDisk.rotation.x = -Math.PI / 2;
    shadowDisk.position.y = 0.075;
    pedestal.add(shadowDisk);
    scene.add(pedestal);

    // Hero turntable root
    var root = new THREE.Group();
    root.position.y = 0.07;
    scene.add(root);

    // Body rig (animated idle breathe)
    var bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    var skinMat = mat('#f5c396', 0.58, 0.02);
    var tunicMat = mat('#1d4ed8', 0.62, 0.08);
    var darkClothMat = mat('#132238', 0.72, 0.1);
    var beltMat = mat('#5c3818', 0.75, 0.08);
    var goldMat = mat('#f5b82e', 0.28, 0.82);

    // Legs (compact chibi-heroic stance)
    var legGeo = new THREE.CylinderGeometry(0.15, 0.13, 0.54, 12);
    var legL = new THREE.Mesh(legGeo, darkClothMat);
    legL.position.set(-0.22, 0.48, 0);
    var legR = new THREE.Mesh(legGeo, darkClothMat);
    legR.position.set(0.22, 0.48, 0);
    bodyGroup.add(legL, legR);

    // Torso base & tabard skirt
    var torsoCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.36, 0.78, 16),
      tunicMat
    );
    torsoCore.position.y = 1.06;
    bodyGroup.add(torsoCore);

    var belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.4, 0.14, 16),
      beltMat
    );
    belt.position.y = 0.76;
    bodyGroup.add(belt);

    var buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 0.08),
      goldMat
    );
    buckle.position.set(0, 0.76, 0.39);
    bodyGroup.add(buckle);

    var tabard = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.34, 0.08),
      mat('#2563eb', 0.55, 0.1)
    );
    tabard.position.set(0, 0.56, 0.34);
    bodyGroup.add(tabard);

    // Royal flowing cape attached to back
    var capeGeo = new THREE.BoxGeometry(0.84, 1.06, 0.08);
    var capeMat = mat('#1d4ed8', 0.72, 0.05);
    var cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.96, -0.44);
    cape.rotation.x = 0.22;
    bodyGroup.add(cape);

    // Arms + hands (cartoon rounded gloves)
    var armRGroup = new THREE.Group();
    armRGroup.position.set(-0.56, 1.32, 0);
    bodyGroup.add(armRGroup);
    var upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.48, 10), tunicMat);
    upperArmR.position.set(-0.08, -0.2, 0.1);
    upperArmR.rotation.set(-0.55, 0, -0.28);
    armRGroup.add(upperArmR);
    var handR = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), skinMat);
    handR.position.set(-0.18, -0.32, 0.32);
    armRGroup.add(handR);

    var armLGroup = new THREE.Group();
    armLGroup.position.set(0.56, 1.32, 0);
    bodyGroup.add(armLGroup);
    var upperArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.48, 10), tunicMat);
    upperArmL.position.set(0.08, -0.2, 0.12);
    upperArmL.rotation.set(-0.52, 0, 0.28);
    armLGroup.add(upperArmL);
    var handL = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), skinMat);
    handL.position.set(0.18, -0.31, 0.34);
    armLGroup.add(handL);

    // Stylized Chibi-Heroic Head
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.82, 0.02);
    bodyGroup.add(headGroup);

    var headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), skinMat);
    headMesh.scale.set(1.04, 0.96, 1.0);
    headGroup.add(headMesh);

    // Warm ears
    var earGeo = new THREE.SphereGeometry(0.095, 10, 8);
    var earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.42, -0.02, -0.02);
    var earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.42, -0.02, -0.02);
    headGroup.add(earL, earR);

    // Expressive cartoon eyes + shiny white highlights
    var eyeWhiteMat = mat('#ffffff', 0.2, 0.0);
    var eyePupilMat = mat('#101c2e', 0.15, 0.0);
    var browMat = mat('#3d2312', 0.7, 0.0);
    [-0.155, 0.155].forEach(function (ex) {
      var ew = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), eyeWhiteMat);
      ew.scale.set(1.0, 1.15, 0.55);
      ew.position.set(ex, 0.02, 0.375);
      headGroup.add(ew);

      var ep = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), eyePupilMat);
      ep.scale.set(0.95, 1.1, 0.55);
      ep.position.set(ex, 0.015, 0.405);
      headGroup.add(ep);

      var gl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), eyeWhiteMat);
      gl.position.set(ex + 0.022, 0.048, 0.426);
      headGroup.add(gl);

      var br = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.036, 0.04), browMat);
      br.position.set(ex, 0.145, 0.38);
      br.rotation.z = ex < 0 ? -0.18 : 0.18;
      headGroup.add(br);
    });

    // Subtle rosy cartoon cheeks
    var cheekMat = new THREE.MeshBasicMaterial({ color: '#f28b82', transparent: true, opacity: 0.42 });
    [-0.25, 0.25].forEach(function (cx) {
      var ch = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), cheekMat);
      ch.scale.set(1.2, 0.65, 0.4);
      ch.position.set(cx, -0.075, 0.345);
      headGroup.add(ch);
    });

    // Determined smile / mustache trim
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 6, 12, Math.PI), browMat);
    smile.position.set(0, -0.1, 0.39);
    smile.rotation.z = Math.PI;
    headGroup.add(smile);

    // Hair tufts below helmet
    var hairMat = mat('#3d2514', 0.8, 0.0);
    var hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.39, 14, 10), hairMat);
    hairBack.position.set(0, 0.02, -0.1);
    headGroup.add(hairBack);

    // Dynamic swappable equipment sockets
    var helmetSocket = new THREE.Group();
    headGroup.add(helmetSocket);

    var armorSocket = new THREE.Group();
    bodyGroup.add(armorSocket);

    var weaponSocket = new THREE.Group();
    weaponSocket.position.set(-0.2, -0.28, 0.36);
    armRGroup.add(weaponSocket);

    var shieldSocket = new THREE.Group();
    shieldSocket.position.set(0.24, -0.24, 0.36);
    armLGroup.add(shieldSocket);

    var bootsSocket = new THREE.Group();
    bodyGroup.add(bootsSocket);

    var accessorySocket = new THREE.Group();
    root.add(accessorySocket);

    // Build gear pieces visually matching slot & rarity tier!
    function buildHelmet(g) {
      clearGroup(helmetSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var metal = rar === 'uncommon' ? mat('#8e9aa8', 0.36, 0.72) : mat(col, 0.28, 0.75, em, 0.32);

      // Rounded cartoon helm dome
      var dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.455, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
        metal
      );
      dome.position.set(0, 0.07, -0.01);
      helmetSocket.add(dome);

      // Brow rim
      var rimBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.445, 0.042, 8, 28),
        rar === 'legendary' ? mat('#ffe27a', 0.2, 0.9, '#855800', 0.4) : mat('#d7b157', 0.3, 0.8)
      );
      rimBand.rotation.x = Math.PI / 2;
      rimBand.position.set(0, 0.14, 0);
      helmetSocket.add(rimBand);

      // Noseguard
      var nose = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.06), metal);
      nose.position.set(0, 0.08, 0.43);
      helmetSocket.add(nose);

      // Tiered crest / plume / crown!
      if (rar === 'rare' || rar === 'epic' || rar === 'legendary') {
        var plumeMat = mat(col, 0.42, 0.15, em, 0.28);
        var crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), plumeMat);
        crest.position.set(0, 0.62, -0.08);
        crest.rotation.x = -0.35;
        helmetSocket.add(crest);
      }
      if (rar === 'epic' || rar === 'legendary') {
        // Crown spikes
        var spCount = rar === 'legendary' ? 6 : 4;
        for (var i = 0; i < spCount; i++) {
          var a = (i / spCount) * Math.PI * 2;
          var sp = new THREE.Mesh(
            new THREE.ConeGeometry(0.07, rar === 'legendary' ? 0.24 : 0.17, 6),
            rar === 'legendary' ? mat('#ffe27a', 0.2, 0.92, '#7d5200', 0.45) : mat('#e0b4ff', 0.25, 0.78, '#4a1d80', 0.35)
          );
          sp.position.set(Math.sin(a) * 0.35, 0.34, Math.cos(a) * 0.35);
          helmetSocket.add(sp);
        }
      }
    }

    function buildArmor(g) {
      clearGroup(armorSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var plateMat = rar === 'uncommon' ? mat('#7e8c9c', 0.42, 0.68) : mat(col, 0.3, 0.72, em, 0.26);
      var trimMat = rar === 'legendary' ? mat('#ffe27a', 0.2, 0.92, '#7a5200', 0.35) : mat('#d7b157', 0.3, 0.78);

      // Sculpted chestplate
      var chest = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.56, 16), plateMat);
      chest.position.y = 1.13;
      armorSocket.add(chest);

      // Glowing emblem gem on chest
      var gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(rar === 'legendary' ? 0.14 : 0.105, 0),
        mat(col, 0.18, 0.5, col, 0.55)
      );
      gem.position.set(0, 1.17, 0.46);
      armorSocket.add(gem);

      // Rounded cartoon shoulder pauldrons
      [-0.58, 0.58].forEach(function (sx) {
        var p = new THREE.Mesh(new THREE.SphereGeometry(rar === 'legendary' || rar === 'epic' ? 0.28 : 0.23, 14, 12), plateMat);
        p.scale.set(1.08, 0.85, 1.0);
        p.position.set(sx, 1.38, 0);
        armorSocket.add(p);

        var tr = new THREE.Mesh(new THREE.TorusGeometry(rar === 'legendary' || rar === 'epic' ? 0.25 : 0.2, 0.032, 8, 18), trimMat);
        tr.rotation.y = Math.PI / 2;
        tr.position.set(sx * 0.92, 1.33, 0);
        armorSocket.add(tr);
      });

      // Cape color sync
      capeMat.color.set(rar === 'uncommon' ? '#1d4ed8' : col);
    }

    function buildWeapon(g) {
      clearGroup(weaponSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bladeMat = rar === 'uncommon' ? mat('#cbd5e1', 0.26, 0.88) : mat(rar === 'legendary' ? '#ffe066' : '#e2f2ff', 0.18, 0.92, col, rar === 'legendary' ? 0.55 : 0.35);
      var hiltMat = mat('#6b3f18', 0.65, 0.15);
      var guardMat = mat(rar === 'uncommon' ? '#c99732' : col, 0.28, 0.82, em, 0.3);

      var wg = new THREE.Group();
      wg.rotation.set(-0.28, 0.18, 0.32);

      if (rar === 'uncommon') {
        // Spear
        var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 8), hiltMat);
        shaft.position.y = 0.55;
        var tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 6), bladeMat);
        tip.position.y = 1.5;
        wg.add(shaft, tip);
      } else if (rar === 'epic') {
        // Blazing Halberd / War Axe
        var hShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.72, 8), hiltMat);
        hShaft.position.y = 0.58;
        var axeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.06), bladeMat);
        axeBlade.position.set(0.18, 1.24, 0);
        axeBlade.rotation.z = -0.2;
        var topTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 6), bladeMat);
        topTip.position.y = 1.56;
        wg.add(hShaft, axeBlade, topTip);
      } else {
        // Rare Falcon Broadsword OR Legendary Radiant Greatsword
        var isLeg = rar === 'legendary';
        var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), hiltMat);
        handle.position.y = -0.05;
        var pommel = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), guardMat);
        pommel.position.y = -0.24;
        var guard = new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.58 : 0.42, 0.09, 0.14), guardMat);
        guard.position.y = 0.15;
        var blade = new THREE.Mesh(new THREE.BoxGeometry(isLeg ? 0.2 : 0.14, isLeg ? 1.38 : 1.08, 0.055), bladeMat);
        blade.position.y = isLeg ? 0.88 : 0.72;
        var bTip = new THREE.Mesh(new THREE.ConeGeometry(isLeg ? 0.14 : 0.1, isLeg ? 0.32 : 0.24, 4), bladeMat);
        bTip.rotation.y = Math.PI / 4;
        bTip.position.y = isLeg ? 1.72 : 1.36;
        wg.add(handle, pommel, guard, blade, bTip);
      }
      weaponSocket.add(wg);
    }

    function buildShield(g) {
      clearGroup(shieldSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bodyMat = rar === 'uncommon' ? mat('#8c5828', 0.68, 0.12) : mat(col, 0.3, 0.72, em, 0.28);
      var rimMat = mat(rar === 'legendary' ? '#ffe066' : '#cbd5e1', 0.26, 0.85, em, 0.22);

      var sg = new THREE.Group();
      sg.rotation.set(-0.08, 0.48, 0.0);

      if (rar === 'uncommon') {
        var disk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18), bodyMat);
        disk.rotation.x = Math.PI / 2;
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 24), rimMat);
        var boss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), rimMat);
        boss.position.z = 0.06;
        sg.add(disk, ring, boss);
      } else {
        // Kite / Imperial tower shield
        var plate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.09), bodyMat);
        var frame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.94, 0.06), rimMat);
        frame.position.z = -0.025;
        var crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat('#ffe685', 0.22, 0.85, '#8a5d00', 0.35));
        crest.position.z = 0.08;
        sg.add(frame, plate, crest);
      }
      shieldSocket.add(sg);
    }

    function buildBoots(g) {
      clearGroup(bootsSocket);
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      var em = RARITY_EMISSIVE[rar];
      var bMat = rar === 'uncommon' ? mat('#5e3b1f', 0.72, 0.1) : mat(col, 0.34, 0.65, em, 0.22);

      [-0.22, 0.22].forEach(function (bx) {
        var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.28, 12), bMat);
        shin.position.set(bx, 0.22, 0);
        var toe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.34), bMat);
        toe.position.set(bx, 0.08, 0.08);
        bootsSocket.add(shin, toe);
      });
    }

    var orbitingGem = null;
    function buildAccessory(g) {
      clearGroup(accessorySocket);
      orbitingGem = null;
      var rar = g ? g.rarity : 'uncommon';
      var col = RARITY_HEX[rar];
      // Floating rarity halo / orbiting relic gem around commander!
      if (rar === 'uncommon') {
        var smallGem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.095, 0),
          mat(col, 0.18, 0.4, col, 0.55)
        );
        smallGem.position.set(0.82, 1.85, 0.25);
        accessorySocket.add(smallGem);
        orbitingGem = smallGem;
      } else {
        var ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.96, rar === 'legendary' ? 0.032 : 0.022, 8, 40),
          mat(col, 0.2, 0.6, col, 0.48)
        );
        ring.rotation.x = Math.PI * 0.45;
        ring.position.y = 1.25;
        accessorySocket.add(ring);
        var orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(rar === 'legendary' ? 0.14 : 0.11, 0),
          mat(col, 0.12, 0.4, col, 0.72)
        );
        orb.position.set(0.96, 1.38, 0);
        accessorySocket.add(orb);
        orbitingGem = orb;
      }
      goldRim.material.emissive.set(col);
      goldRim.material.emissiveIntensity = rar === 'uncommon' ? 0.18 : 0.42;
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

    // Touch / Mouse drag horizontal turntable rotation
    var yaw = 0.28;
    var targetYaw = 0.28;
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
        yaw += (Math.sin(t * 0.55) * 0.28 + targetYaw - yaw) * 0.06;
      } else {
        yaw += (targetYaw - yaw) * 0.22;
      }
      root.rotation.y = yaw;
      bodyGroup.position.y = Math.sin(t * 2.4) * 0.032;
      headGroup.rotation.z = Math.sin(t * 1.4) * 0.035;
      cape.rotation.x = 0.22 + Math.sin(t * 3.1) * 0.06;
      if (orbitingGem) {
        accessorySocket.rotation.y = t * 1.1;
        orbitingGem.rotation.y = t * 2.5;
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
