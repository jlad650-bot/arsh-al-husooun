/* =====================================================================
   عرش الحصون — High-Contrast 10,000-Castle 3D Continent World & LOD Engine
   ===================================================================== */
(function (global) {
  'use strict';

  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---- Golden-Hour Dramatic Sky Dome ---- */
  function createSkyDome(sunDir) {
    var geo = new THREE.SphereGeometry(7200, 32, 20);
    var mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: { value: sunDir.clone().normalize() },
        uZenith: { value: new THREE.Color('#133d7a') },
        uMidSky: { value: new THREE.Color('#3b82c4') },
        uHorizon: { value: new THREE.Color('#f7c686') },
        uSunColor: { value: new THREE.Color('#ffe9a6') },
      },
      vertexShader: [
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uSunDir;',
        'uniform vec3 uZenith;',
        'uniform vec3 uMidSky;',
        'uniform vec3 uHorizon;',
        'uniform vec3 uSunColor;',
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec3 dir = normalize(vWorldPos);',
        '  float h = clamp(dir.y, 0.0, 1.0);',
        '  vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.0, 0.25, h));',
        '  sky = mix(sky, uZenith, smoothstep(0.22, 0.85, h));',
        '  float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);',
        '  sky += uSunColor * pow(sunAmt, 7.0) * 0.36;',
        '  sky += vec3(1.0, 0.96, 0.82) * pow(sunAmt, 200.0) * 1.5;',
        '  if (dir.y < 0.0) sky = mix(uHorizon, vec3(0.06, 0.22, 0.38), smoothstep(0.0, -0.35, dir.y));',
        '  gl_FragColor = vec4(sky, 1.0);',
        '}',
      ].join('\n'),
    });
    return new THREE.Mesh(geo, mat);
  }

  /* ---- Continent Terrain Mesh with Live Baked Relief + Territory Borders ---- */
  function createContinentMesh(continent, albedoTex, detailBumpTex) {
    var segX = 160;
    var segZ = 136;
    var geo = new THREE.PlaneGeometry(continent.worldW, continent.worldD, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var z = pos.getZ(i);
      pos.setY(i, continent.getHeight(x, z));
    }
    geo.computeVertexNormals();

    var mat = new THREE.MeshStandardMaterial({
      map: albedoTex,
      bumpMap: detailBumpTex,
      bumpScale: 0.22,
      roughness: 0.86,
      metalness: 0.04,
    });

    var mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  /* ---- Rich Deep-Sapphire to Jewel-Turquoise Animated Ocean Shader ---- */
  function createOcean(continent, sunDir) {
    var res = 128;
    var data = new Uint8Array(res * res * 4);
    for (var iz = 0; iz < res; iz++) {
      var z = ((iz / (res - 1)) - 0.5) * continent.worldD;
      for (var ix = 0; ix < res; ix++) {
        var x = ((ix / (res - 1)) - 0.5) * continent.worldW;
        var h = continent.getHeight(x, z);
        var val = Math.max(0, Math.min(255, Math.round(((h + 10) / 28) * 255)));
        var idx = (iz * res + ix) * 4;
        data[idx] = val;
        data[idx + 1] = val;
        data[idx + 2] = val;
        data[idx + 3] = 255;
      }
    }
    var hm = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
    hm.minFilter = THREE.LinearFilter;
    hm.magFilter = THREE.LinearFilter;
    hm.needsUpdate = true;

    var geo = new THREE.PlaneGeometry(14800, 14800, 1, 1);
    geo.rotateX(-Math.PI / 2);

    var mat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uHeightMap: { value: hm },
        uSpan: { value: new THREE.Vector2(continent.worldW, continent.worldD) },
        uSunDir: { value: sunDir.clone().normalize() },
        uDeepColor: { value: new THREE.Color('#062a48') },
        uMidColor: { value: new THREE.Color('#0c5e80') },
        uShallowColor: { value: new THREE.Color('#1ea9ad') },
        uFoamColor: { value: new THREE.Color('#e8f8ff') },
      },
      vertexShader: [
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform sampler2D uHeightMap;',
        'uniform vec2 uSpan;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uDeepColor;',
        'uniform vec3 uMidColor;',
        'uniform vec3 uShallowColor;',
        'uniform vec3 uFoamColor;',
        'varying vec3 vWorldPos;',
        'float wave(vec2 p) {',
        '  float w = sin(p.x * 0.08 + uTime * 1.1) * cos(p.y * 0.07 - uTime * 0.85);',
        '  w += 0.45 * sin(p.x * 0.21 - p.y * 0.18 + uTime * 1.6);',
        '  w += 0.22 * cos(p.x * 0.52 + p.y * 0.44 - uTime * 2.2);',
        '  return w;',
        '}',
        'void main() {',
        '  vec2 uv = (vWorldPos.xz / uSpan) + 0.5;',
        '  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);',
        '  float h = inside > 0.5 ? texture2D(uHeightMap, uv).r : 0.0;',
        '  float w0 = wave(vWorldPos.xz);',
        '  float wx = wave(vWorldPos.xz + vec2(2.2, 0.0));',
        '  float wz = wave(vWorldPos.xz + vec2(0.0, 2.2));',
        '  vec3 nrm = normalize(vec3((w0 - wx) * 0.35, 1.0, (w0 - wz) * 0.35));',
        '  vec3 viewDir = normalize(cameraPosition - vWorldPos);',
        '  float fresnel = pow(1.0 - max(dot(nrm, viewDir), 0.0), 3.0);',
        '  vec3 col = mix(uDeepColor, uMidColor, smoothstep(0.08, 0.30, h));',
        '  col = mix(col, uShallowColor, smoothstep(0.28, 0.39, h));',
        '  vec3 skyRefl = mix(vec3(0.28, 0.62, 0.88), vec3(1.0, 0.82, 0.56), fresnel);',
        '  col = mix(col, skyRefl, fresnel * 0.38);',
        '  vec3 halfV = normalize(normalize(uSunDir) + viewDir);',
        '  float spec = pow(max(dot(nrm, halfV), 0.0), 90.0);',
        '  col += vec3(1.0, 0.92, 0.72) * spec * 1.25;',
        '  float shore = smoothstep(0.32, 0.37, h) * (1.0 - smoothstep(0.39, 0.44, h));',
        '  float rip = 0.5 + 0.5 * sin(h * 110.0 - uTime * 2.4 + w0 * 1.6);',
        '  float foam = shore * smoothstep(0.45, 0.86, rip) + smoothstep(0.365, 0.39, h) * 0.55;',
        '  col = mix(col, uFoamColor, clamp(foam, 0.0, 0.9));',
        '  float distFade = clamp(length(vWorldPos.xz) / 2850.0, 0.0, 1.0);',
        '  col = mix(col, vec3(0.55, 0.74, 0.88), distFade * distFade * 0.7);',
        '  gl_FragColor = vec4(col, 0.94);',
        '}',
      ].join('\n'),
    });

    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.25;
    return { mesh: mesh, material: mat };
  }

  /* ---- Biome-Matched Instanced Forests & Rocks Across the Continent ---- */
  function createContinentNature(continent) {
    var group = new THREE.Group();
    var rand = mulberry32(99123);

    // Helper: ensure trees/mountains keep clean breathing room away from every castle!
    function isClearOfCastles(x, z, minDist) {
      var cc = Math.max(0, Math.min(continent.gridCols - 1, Math.floor((x + continent.halfW) / continent.cellW)));
      var cr = Math.max(0, Math.min(continent.gridRows - 1, Math.floor((z + continent.halfD) / continent.cellD)));
      var minD2 = minDist * minDist;
      for (var dr = -1; dr <= 1; dr++) {
        var nr = cr + dr; if (nr < 0 || nr >= continent.gridRows) continue;
        for (var dc = -1; dc <= 1; dc++) {
          var nc = cc + dc; if (nc < 0 || nc >= continent.gridCols) continue;
          var list = continent.buckets[nr * continent.gridCols + nc];
          for (var li = 0; li < list.length; li++) {
            var id = list[li];
            var dx = continent.x[id] - x;
            var dz = continent.z[id] - z;
            if (dx * dx + dz * dz < minD2) return false;
          }
        }
      }
      return true;
    }

    var pineSpots = [];
    var palmSpots = [];
    var snowPineSpots = [];
    var rockSpots = [];
    var shrubSpots = [];
    var peakSpots = [];
    var snowPeakSpots = [];
    var mesaSpots = [];

    // 1. Continuous Connected Sculpted Mountain Chains (saddles + main peaks + side shoulder spurs!)
    var ranges = continent.mountainRanges || [];
    for (var ri = 0; ri < ranges.length; ri++) {
      var rg = ranges[ri];
      var rpts = rg.pts;
      for (var si = 0; si < rpts.length - 1; si++) {
        var ax = rpts[si][0], az = rpts[si][1];
        var bx = rpts[si + 1][0], bz = rpts[si + 1][1];
        var segLen = Math.hypot(bx - ax, bz - az);
        var nx = -(bz - az) / Math.max(1, segLen);
        var nz = (bx - ax) / Math.max(1, segLen);
        var count = Math.max(5, Math.ceil(segLen / 11.5));
        for (var k = 0; k <= count; k++) {
          var t = k / count;
          var wobble = (rand() - 0.5) * 4.5;
          var px = ax + (bx - ax) * t + nx * wobble;
          var pz = az + (bz - az) * t + nz * wobble;
          var py = continent.getHeight(px, pz) - 1.4;
          var isEnd = (si === 0 && k === 0) || (si === rpts.length - 2 && k === count);
          var tall = isEnd ? 0.82 : (1.15 + Math.sin((t + si * 0.7) * Math.PI * 2) * 0.25 + rand() * 0.45);
          var span = (rg.halfWidth / 12.5) * (isEnd ? 0.85 : (1.05 + rand() * 0.28));
          var rec = { x: px, y: py, z: pz, s: span, h: tall, r: Math.atan2(bx - ax, bz - az) + (rand() - 0.5) * 0.5 };
          if (rg.biome === 'snow') snowPeakSpots.push(rec);
          else if (rg.biome === 'desert') mesaSpots.push(rec);
          else peakSpots.push(rec);

          // Connecting lower rocky shoulder spurs along both flanks so the range reads as one solid ridge wall!
          if (k % 2 === 1 && !isEnd) {
            [-1, 1].forEach(function (side) {
              var off = (rg.halfWidth * 0.48 + rand() * 2.5) * side;
              var sx = px + nx * off;
              var sz = pz + nz * off;
              var sy = continent.getHeight(sx, sz) - 1.6;
              var sRec = { x: sx, y: sy, z: sz, s: span * 0.78, h: tall * (0.58 + rand() * 0.2), r: rand() * Math.PI * 2 };
              if (rg.biome === 'snow') snowPeakSpots.push(sRec);
              else if (rg.biome === 'desert') mesaSpots.push(sRec);
              else peakSpots.push(sRec);
            });
          }
        }
      }
    }

    var pCapX = continent.x[0], pCapZ = continent.z[0];

    // 2. Natural Forest Clusters, Layered Trees, Shrubs & Boulder Outcrops!
    for (var c = 0; c < 650; c++) {
      var gx = (rand() - 0.5) * continent.worldW * 0.92;
      var gz = (rand() - 0.5) * continent.worldD * 0.92;
      var gy = continent.getHeight(gx, gz);
      if (gy < 1.35) continue;
      var gb = continent.getBiome(gx, gz, gy);
      var members = gb === 1 ? 3 : 7;
      for (var k = 0; k < members; k++) {
        var ang = rand() * Math.PI * 2;
        var rad = rand() * (gb === 1 ? 10 : 16);
        var x = gx + Math.cos(ang) * rad;
        var z = gz + Math.sin(ang) * rad;
        var y = continent.getHeight(x, z);
        if (y < 1.35) continue;
        if (!isClearOfCastles(x, z, 6.2)) continue;
        if (continent.queryMountainDistance && continent.queryMountainDistance(x, z).margin < 1.5) continue;
        var b = continent.getBiome(x, z, y);
        var s = 0.5 + rand() * 0.52;
        var rot = rand() * Math.PI * 2;
        if (b === 1) {
          if (rand() < 0.42) palmSpots.push({ x: x, y: y, z: z, s: s, r: rot });
          else rockSpots.push({ x: x, y: y, z: z, s: s * 1.1, r: rot });
        } else if (b === 3) {
          if (y < 18.5 && rand() < 0.65) snowPineSpots.push({ x: x, y: y, z: z, s: s * 1.05, r: rot });
          else rockSpots.push({ x: x, y: y, z: z, s: s * 1.45, r: rot });
        } else if (b === 2) {
          if (rand() < 0.6) pineSpots.push({ x: x, y: y, z: z, s: s * 1.08, r: rot });
          else if (rand() < 0.65) rockSpots.push({ x: x, y: y, z: z, s: s * 1.25, r: rot });
          else shrubSpots.push({ x: x, y: y, z: z, s: s * 0.85, r: rot });
        } else {
          var rPick = rand();
          if (rPick < 0.64) pineSpots.push({ x: x, y: y, z: z, s: s, r: rot });
          else if (rPick < 0.86) shrubSpots.push({ x: x, y: y, z: z, s: s * 0.9, r: rot });
          else rockSpots.push({ x: x, y: y, z: z, s: s * 0.95, r: rot });
        }
      }
    }

    // Extra lush groves & rock outcrops framing the player's capital clearing
    for (var pg = 0; pg < 95; pg++) {
      var pa = rand() * Math.PI * 2;
      var pr = 9 + rand() * 38;
      var px = pCapX + Math.cos(pa) * pr;
      var pz = pCapZ + Math.sin(pa) * pr;
      var py = continent.getHeight(px, pz);
      if (py < 1.35 || !isClearOfCastles(px, pz, 4.6)) continue;
      if (pg % 5 === 0) rockSpots.push({ x: px, y: py, z: pz, s: 0.65 + rand() * 0.6, r: rand() * Math.PI * 2 });
      else if (pg % 4 === 0) shrubSpots.push({ x: px, y: py, z: pz, s: 0.55 + rand() * 0.45, r: rand() * Math.PI * 2 });
      else pineSpots.push({ x: px, y: py, z: pz, s: 0.62 + rand() * 0.52, r: rand() * Math.PI * 2 });
    }

    // Scatter subtle scenic rocks across open terrain
    for (var rk = 0; rk < 420; rk++) {
      var x = (rand() - 0.5) * continent.worldW * 0.92;
      var z = (rand() - 0.5) * continent.worldD * 0.92;
      var y = continent.getHeight(x, z);
      if (y < 1.35 || !isClearOfCastles(x, z, 4.5)) continue;
      rockSpots.push({ x: x, y: y, z: z, s: 0.65 + rand() * 0.72, r: rand() * Math.PI * 2 });
    }

    var dummy = new THREE.Object3D();
    var col = new THREE.Color();

    // Build Sculpted Multi-Peak Mountain Batches (rock base + ridge shoulder + snow cap!)
    function buildMountainBatch(spots, baseHex, capHex, showCap) {
      if (!spots.length) return;
      var mBaseGeo = new THREE.ConeGeometry(10.8, 14.2, 7);
      var mShoulderGeo = new THREE.ConeGeometry(8.2, 9.6, 6);
      var mCapGeo = new THREE.ConeGeometry(5.1, 6.2, 7);
      var baseMat = new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.9, flatShading: true });
      var shoulderMat = new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.92, flatShading: true });
      var capMat = new THREE.MeshStandardMaterial({ color: capHex, roughness: 0.65, flatShading: true });

      var baseMesh = new THREE.InstancedMesh(mBaseGeo, baseMat, spots.length);
      var shMesh = new THREE.InstancedMesh(mShoulderGeo, shoulderMat, spots.length);
      var capMesh = showCap ? new THREE.InstancedMesh(mCapGeo, capMat, spots.length) : null;

      spots.forEach(function (p, idx) {
        var j = 0.8 + ((idx * 37) % 100) / 100 * 0.44;
        var ph = p.h * j;
        var sx = p.s * (0.92 + ((idx * 17) % 100) / 100 * 0.28);
        var sz = p.s * (0.78 + ((idx * 53) % 100) / 100 * 0.34);
        dummy.position.set(p.x, p.y + 4.8 * ph, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(sx, ph, sz);
        dummy.updateMatrix();
        baseMesh.setMatrixAt(idx, dummy.matrix);
        col.set(baseHex).offsetHSL(0, 0, (rand() - 0.5) * 0.08);
        baseMesh.setColorAt(idx, col);

        dummy.position.set(p.x + Math.cos(p.r) * 5.0 * sx, p.y + 3.1 * ph, p.z + Math.sin(p.r) * 5.0 * sz);
        dummy.rotation.set(0, p.r + 1.1, 0);
        dummy.scale.set(sx * 1.05, ph * 0.82, sz * 0.92);
        dummy.updateMatrix();
        shMesh.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0, 0, -0.04);
        shMesh.setColorAt(idx, col);

        if (capMesh) {
          if (ph > 0.92) {
            dummy.position.set(p.x, p.y + 9.0 * ph, p.z);
            dummy.rotation.set(0, p.r, 0);
            dummy.scale.set(sx * 0.92, ph * 0.94, sz * 0.92);
            dummy.updateMatrix();
            capMesh.setMatrixAt(idx, dummy.matrix);
          } else {
            dummy.position.set(0, -500, 0);
            dummy.scale.setScalar(0.001);
            dummy.updateMatrix();
            capMesh.setMatrixAt(idx, dummy.matrix);
          }
        }
      });
      group.add(baseMesh, shMesh);
      if (capMesh) group.add(capMesh);
    }

    buildMountainBatch(peakSpots, '#686056', '#9e978b', false);
    buildMountainBatch(snowPeakSpots, '#535c69', '#f2f7fc', true);
    buildMountainBatch(mesaSpots, '#a87645', '#d9b17c', false);

    function buildTreeBatch(spots, crownHex, trunkHex) {
      if (!spots.length) return;
      var trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.30, 1.5, 5), new THREE.MeshStandardMaterial({ color: trunkHex, roughness: 0.92 }), spots.length);
      var cLow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.38, 2.1, 7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86, flatShading: true }), spots.length);
      var cMid = new THREE.InstancedMesh(new THREE.ConeGeometry(1.06, 1.9, 7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.84, flatShading: true }), spots.length);
      var cTop = new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 1.55, 7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, flatShading: true }), spots.length);
      spots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.62 * p.s, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        trunk.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 1.8 * p.s, p.z);
        dummy.updateMatrix();
        cLow.setMatrixAt(idx, dummy.matrix);
        col.set(crownHex).offsetHSL((rand() - 0.5) * 0.045, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.09);
        cLow.setColorAt(idx, col);

        dummy.position.set(p.x, p.y + 2.75 * p.s, p.z);
        dummy.updateMatrix();
        cMid.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0, 0, 0.04);
        cMid.setColorAt(idx, col);

        dummy.position.set(p.x, p.y + 3.55 * p.s, p.z);
        dummy.updateMatrix();
        cTop.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0, 0, 0.06);
        cTop.setColorAt(idx, col);
      });
      group.add(trunk, cLow, cMid, cTop);
    }

    buildTreeBatch(pineSpots, '#1f5e28', '#4f331c');
    buildTreeBatch(snowPineSpots, '#2f5452', '#3d2c21');
    buildTreeBatch(palmSpots, '#436b1d', '#735030');

    if (shrubSpots.length) {
      var shMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true });
      var shrubs = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.75, 0), shMat, shrubSpots.length);
      shrubSpots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.3 * p.s, p.z);
        dummy.rotation.set(p.r * 0.2, p.r, 0);
        dummy.scale.set(p.s * 1.25, p.s * 0.65, p.s * 1.15);
        dummy.updateMatrix();
        shrubs.setMatrixAt(idx, dummy.matrix);
        col.set('#376f2a').offsetHSL((rand() - 0.5) * 0.06, 0, (rand() - 0.5) * 0.08);
        shrubs.setColorAt(idx, col);
      });
      group.add(shrubs);
    }

    if (rockSpots.length) {
      var rockMat = new THREE.MeshStandardMaterial({ color: '#787166', roughness: 0.92, flatShading: true });
      var rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat, rockSpots.length);
      rockSpots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.25, p.z);
        dummy.rotation.set(p.r * 0.5, p.r, p.r * 0.3);
        dummy.scale.set(p.s * 1.2, p.s * 0.72, p.s);
        dummy.updateMatrix();
        rocks.setMatrixAt(idx, dummy.matrix);
      });
      group.add(rocks);
    }

    return group;
  }

  /* ---- Shared PBR Materials ---- */
  function createSharedMaterials(texPack, factions) {
    var dashCanvas = document.createElement('canvas');
    dashCanvas.width = 256; dashCanvas.height = 16;
    var dctx = dashCanvas.getContext('2d');
    dctx.clearRect(0, 0, 256, 16);
    for (var di = 0; di < 8; di++) {
      dctx.fillStyle = '#ffffff';
      dctx.fillRect(di * 32 + 4, 2, 18, 12);
    }
    var dashTex = new THREE.CanvasTexture(dashCanvas);
    dashTex.wrapS = THREE.RepeatWrapping;
    dashTex.wrapT = THREE.ClampToEdgeWrapping;
    dashTex.repeat.set(3, 1);

    var mats = {
      stone: new THREE.MeshStandardMaterial({
        map: texPack.stone.map,
        bumpMap: texPack.stone.bumpMap,
        bumpScale: 0.14,
        roughness: 0.74,
        metalness: 0.05,
      }),
      sandstone: new THREE.MeshStandardMaterial({
        map: texPack.sandstone.map,
        bumpMap: texPack.sandstone.bumpMap,
        bumpScale: 0.14,
        roughness: 0.78,
        metalness: 0.04,
      }),
      slate: new THREE.MeshStandardMaterial({
        map: texPack.slate.map,
        bumpMap: texPack.slate.bumpMap,
        bumpScale: 0.16,
        roughness: 0.8,
        metalness: 0.08,
      }),
      obsidian: new THREE.MeshStandardMaterial({
        color: '#2b3242',
        bumpMap: texPack.slate.bumpMap,
        bumpScale: 0.18,
        roughness: 0.56,
        metalness: 0.32,
      }),
      emeraldStone: new THREE.MeshStandardMaterial({
        color: '#cbd6c4',
        bumpMap: texPack.stone.bumpMap,
        bumpScale: 0.15,
        roughness: 0.72,
        metalness: 0.08,
      }),
      darkBase: new THREE.MeshStandardMaterial({
        color: '#3c3934',
        roughness: 0.88,
        metalness: 0.08,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: '#f7c948',
        roughness: 0.22,
        metalness: 0.88,
        emissive: '#6e4505',
        emissiveIntensity: 0.42,
      }),
      wood: new THREE.MeshStandardMaterial({
        color: '#5c381c',
        roughness: 0.88,
      }),
      windowGlow: new THREE.MeshStandardMaterial({
        color: '#ffe38c',
        emissive: '#ff9d1a',
        emissiveIntensity: 1.45,
        roughness: 0.15,
      }),
      dashTex: dashTex,
      factions: {},
    };

    Object.keys(factions).forEach(function (fk) {
      var f = factions[fk];
      var roofTex = global.TextureFactory.createRoofTextures(f.roofColor, f.darkColor);
      var bannerTex = global.TextureFactory.createBannerTexture(f.color, f.accent, f.symbol);
      var isPlayer = Number(fk) === 1;
      mats.factions[fk] = {
        primary: new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.42, metalness: 0.2 }),
        roof: new THREE.MeshStandardMaterial({
          map: roofTex.map,
          bumpMap: roofTex.bumpMap,
          bumpScale: 0.12,
          roughness: 0.56,
          metalness: 0.1,
        }),
        banner: new THREE.MeshStandardMaterial({
          map: bannerTex,
          side: THREE.DoubleSide,
          roughness: 0.72,
        }),
        ring: new THREE.MeshBasicMaterial({
          color: isPlayer ? '#80ccff' : f.color,
          map: dashTex,
          transparent: true,
          opacity: isPlayer ? 0.92 : 0.62,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      };
    });

    // Selectable player castle themes (wall + roof palette)
    mats.themes = {
      royal: { stone: mats.stone, roof: mats.factions[1].roof },
      desert: {
        stone: mats.sandstone,
        roof: new THREE.MeshStandardMaterial({ map: global.TextureFactory.createRoofTextures('#c9881b', '#5e3d05').map, roughness: 0.52, metalness: 0.18 }),
      },
      obsidian: {
        stone: mats.obsidian,
        roof: new THREE.MeshStandardMaterial({ map: global.TextureFactory.createRoofTextures('#5e37a8', '#22104a').map, roughness: 0.46, metalness: 0.34 }),
      },
      emerald: {
        stone: mats.emeraldStone,
        roof: new THREE.MeshStandardMaterial({ map: global.TextureFactory.createRoofTextures('#0e7a52', '#053b27').map, roughness: 0.52, metalness: 0.14 }),
      },
    };

    return mats;
  }

  /* ---- Grand 3D Stone Arched Bridges Linking Islands & Straits ---- */
  function createBridges(continent, mats) {
    var group = new THREE.Group();
    if (!continent.bridges) return group;
    continent.bridges.forEach(function (b) {
      var dx = b.x2 - b.x1;
      var dz = b.z2 - b.z1;
      var len = Math.hypot(dx, dz);
      var cx = (b.x1 + b.x2) * 0.5;
      var cz = (b.z1 + b.z2) * 0.5;
      var ang = Math.atan2(dx, dz);

      var bg = new THREE.Group();
      bg.position.set(cx, 1.55, cz);
      bg.rotation.y = ang;

      var deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, len + 2.5), mats.stone);
      deck.castShadow = true;
      deck.receiveShadow = true;
      bg.add(deck);

      var railL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, len + 2.0), mats.darkBase);
      railL.position.set(-1.75, 0.6, 0);
      var railR = railL.clone();
      railR.position.x = 1.75;
      bg.add(railL, railR);

      var pylonGeo = new THREE.CylinderGeometry(0.55, 0.72, 3.6, 6);
      [-len * 0.45, len * 0.45].forEach(function (pz) {
        var pL = new THREE.Mesh(pylonGeo, mats.stone);
        pL.position.set(-1.85, 1.4, pz);
        var pR = pL.clone();
        pR.position.x = 1.85;
        var capL = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.0, 6), mats.gold);
        capL.position.set(-1.85, 3.6, pz);
        var capR = capL.clone();
        capR.position.x = 1.85;
        bg.add(pL, pR, capL, capR);
      });

      var piers = Math.max(2, Math.floor(len / 18));
      for (var i = 1; i < piers; i++) {
        var f = (i / piers - 0.5) * len;
        var pier = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 2.2), mats.darkBase);
        pier.position.set(0, -2.5, f);
        bg.add(pier);
      }
      group.add(bg);
    });
    return group;
  }

  /* ---- Build Single 10,000-Instance Far Strategic Castle Layer ---- */
  function createFarCastleInstancedLayer(continent, factionHexById) {
    // Sculpted stepped bastion tower (recognizable fortress silhouette even at 10,000 scale!)
    var geo = new THREE.CylinderGeometry(0.66, 0.96, 1.38, 6);
    geo.translate(0, 0.68, 0);
    var mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.62,
      metalness: 0.14,
    });
    var mesh = new THREE.InstancedMesh(geo, mat, continent.count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    var dummy = new THREE.Object3D();
    var color = new THREE.Color();

    for (var i = 0; i < continent.count; i++) {
      var t = continent.type[i];
      var sx = t === 3 ? 2.0 : t === 2 ? 1.25 : t === 1 ? 0.92 : 0.72;
      var sy = t === 3 ? 2.3 : t === 2 ? 1.35 : t === 1 ? 0.96 : 0.72;
      dummy.position.set(continent.x[i], continent.y[i] - 0.15, continent.z[i]);
      dummy.rotation.set(0, (i % 6) * 0.52, 0);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.set(factionHexById[continent.owner[i]]);
      if (t === 3) color.lerp(new THREE.Color('#ffe066'), 0.45);
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;

    // Towering golden beacon spires for the 6 Capitals (visible from high orbit!)
    var capGroup = new THREE.Group();
    var capKeys = Object.keys(continent.capitalIndices);
    var beamGeo = new THREE.CylinderGeometry(0.45, 2.2, 46, 8, 1, true);
    beamGeo.translate(0, 23, 0);
    capKeys.forEach(function (ok) {
      var cid = continent.capitalIndices[ok];
      var beamMat = new THREE.MeshBasicMaterial({
        color: ok === '1' ? '#ffe066' : factionHexById[Number(ok)],
        transparent: true,
        opacity: ok === '1' ? 0.48 : 0.36,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      var beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(continent.x[cid], continent.y[cid], continent.z[cid]);
      capGroup.add(beam);
    });

    function updateInstanceColor(id, ownerId, isCapital) {
      color.set(factionHexById[ownerId]);
      if (isCapital) color.lerp(new THREE.Color('#ffe066'), 0.45);
      mesh.setColorAt(id, color);
      mesh.instanceColor.needsUpdate = true;
    }

    function setFarInstancesVisible(showIds, hideIds) {
      var dirty = false;
      for (var s = 0; s < showIds.length; s++) {
        var sid = showIds[s];
        var t = continent.type[sid];
        var sx = t === 3 ? 2.0 : t === 2 ? 1.25 : t === 1 ? 0.92 : 0.72;
        var sy = t === 3 ? 2.3 : t === 2 ? 1.35 : t === 1 ? 0.96 : 0.72;
        dummy.position.set(continent.x[sid], continent.y[sid] - 0.15, continent.z[sid]);
        dummy.rotation.set(0, (sid % 6) * 0.52, 0);
        dummy.scale.set(sx, sy, sx);
        dummy.updateMatrix();
        mesh.setMatrixAt(sid, dummy.matrix);
        dirty = true;
      }
      for (var h = 0; h < hideIds.length; h++) {
        var hid = hideIds[h];
        dummy.position.set(continent.x[hid], -999, continent.z[hid]);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(hid, dummy.matrix);
        dirty = true;
      }
      if (dirty) mesh.instanceMatrix.needsUpdate = true;
    }

    return {
      mesh: mesh,
      capBeams: capGroup,
      updateInstanceColor: updateInstanceColor,
      setFarInstancesVisible: setFarInstancesVisible,
    };
  }

  /* ---- Reusable High-Detail 3D Fortress Architecture Slot (Pooled LOD!) ---- */
  function createDetailedCastleSlot(mats, glowSprite) {
    var root = new THREE.Group();
    root.visible = false;

    // Heavy stepped foundation plinth
    var plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 3.05, 1.35, 8), mats.darkBase);
    plinth.position.y = -0.35;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);

    // Ground faction aura ring
    var ringGeo = new THREE.RingGeometry(2.85, 3.32, 6);
    ringGeo.rotateX(-Math.PI / 2);
    var ring = new THREE.Mesh(ringGeo, mats.factions[0].ring);
    ring.position.y = 0.3;
    root.add(ring);

    // Outer octagonal curtain wall
    var wall = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.2, 1.35, 8), mats.stone);
    wall.position.y = 0.85;
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);

    // Crenellations / battlements
    var merlonGroup = new THREE.Group();
    for (var m = 0; m < 12; m++) {
      var ma = (m / 12) * Math.PI * 2;
      var mer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.28), mats.stone);
      mer.position.set(Math.cos(ma) * 1.98, 1.66, Math.sin(ma) * 1.98);
      mer.rotation.y = -ma;
      merlonGroup.add(mer);
    }
    root.add(merlonGroup);

    // Corner Watchtowers with conical faction-colored tiled roofs!
    var turrets = [];
    var roofs = [];
    for (var i = 0; i < 4; i++) {
      var ang = (i * Math.PI) / 2 + Math.PI / 4;
      var tx = Math.cos(ang) * 1.88;
      var tz = Math.sin(ang) * 1.88;
      var tw = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 2.35, 8), mats.stone);
      tw.position.set(tx, 1.35, tz);
      tw.castShadow = true;
      root.add(tw);
      turrets.push(tw);

      var rf = new THREE.Mesh(new THREE.ConeGeometry(0.64, 1.05, 8), mats.factions[0].roof);
      rf.position.set(tx, 3.0, tz);
      rf.castShadow = true;
      root.add(rf);
      roofs.push(rf);
    }

    // Central grand keep + arched glowing windows
    var keep = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 2.45, 8), mats.stone);
    keep.position.y = 1.95;
    keep.castShadow = true;
    root.add(keep);

    for (var w = 0; w < 4; w++) {
      var wa = (w * Math.PI) / 2;
      var win = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.1), mats.windowGlow);
      win.position.set(Math.sin(wa) * 1.08, 2.35, Math.cos(wa) * 1.08);
      win.rotation.y = wa;
      root.add(win);
    }

    // Standard roof OR Capital Gilded Dome!
    var keepRoof = new THREE.Mesh(new THREE.ConeGeometry(1.32, 1.35, 8), mats.factions[0].roof);
    keepRoof.position.y = 3.82;
    keepRoof.castShadow = true;
    root.add(keepRoof);
    roofs.push(keepRoof);

    var capDomeGroup = new THREE.Group();
    var drum = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.96, 0.7, 10), mats.stone);
    drum.position.y = 3.45;
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), mats.gold);
    dome.position.y = 3.78;
    var spire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 6), mats.gold);
    spire.position.y = 5.02;
    var halo = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.08, 6, 24), mats.gold);
    halo.position.y = 4.1;
    halo.rotation.x = Math.PI * 0.44;
    capDomeGroup.add(drum, dome, spire, halo);
    capDomeGroup.visible = false;
    root.add(capDomeGroup);

    // Fluttering heraldic banner
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.2, 5), mats.wood);
    pole.position.set(0, 4.9, 0);
    root.add(pole);
    var flagGeo = new THREE.PlaneGeometry(1.25, 0.72, 4, 1);
    flagGeo.translate(0.62, 0, 0);
    var flag = new THREE.Mesh(flagGeo, mats.factions[0].banner);
    flag.position.set(0, 5.65, 0);
    root.add(flag);

    // Brazier glow
    var flame = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowSprite,
      color: '#ffbe4a',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    flame.scale.set(1.15, 1.35, 1);
    flame.position.set(1.35, 2.0, 1.35);
    root.add(flame);

    // Upgrade Golden Wall Ring (Lv 2+)
    var upgRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.14, 6, 24), mats.gold);
    upgRing.rotation.x = Math.PI / 2;
    upgRing.position.y = 0.75;
    upgRing.visible = false;
    root.add(upgRing);

    var currentId = -1;
    var currentId = -1;
    var currentTheme = 'royal';

    return {
      group: root,
      halo: halo,
      flag: flag,
      flame: flame,
      getCastleId: function () { return currentId; },
      bind: function (id, continent, playerTheme) {
        currentId = id;
        if (playerTheme) currentTheme = playerTheme;
        var o = continent.owner[id];
        var t = continent.type[id];
        var b = continent.biome[id];
        var lv = continent.level[id];
        var fm = mats.factions[o];

        root.visible = true;
        root.position.set(continent.x[id], continent.y[id], continent.z[id]);
        var baseSc = t === 3 ? 1.62 : t === 2 ? 1.16 : t === 1 ? 0.92 : 0.72;
        var lvGrowth = 1.0 + Math.min(0.45, Math.log2(Math.max(1, lv)) * 0.065);
        root.scale.setScalar(baseSc * lvGrowth);

        // Biome-matched stone masonry or player-selected theme!
        var stoneMat = b === 1 ? mats.sandstone : b === 3 || b === 2 ? mats.slate : mats.stone;
        var roofMat = fm.roof;
        if (o === 1 && mats.themes && mats.themes[currentTheme]) {
          stoneMat = mats.themes[currentTheme].stone;
          roofMat = mats.themes[currentTheme].roof;
        }
        wall.material = stoneMat;
        keep.material = stoneMat;
        turrets.forEach(function (tw, idx) { tw.material = stoneMat; tw.visible = t >= 1 || lv >= 2 || idx < 2; });
        merlonGroup.visible = t >= 2 || lv >= 3;
        merlonGroup.children.forEach(function (mc) { mc.material = stoneMat; });

        ring.material = fm.ring;
        roofs.forEach(function (rf) { rf.material = roofMat; });
        flag.material = fm.banner;

        keepRoof.visible = t !== 3;
        capDomeGroup.visible = t === 3 || lv >= 5;
        upgRing.visible = lv >= 2;
        flame.visible = t >= 2 || lv >= 3;
      },
      hide: function () {
        currentId = -1;
        root.visible = false;
      },
    };
  }

  /* ---- Build Knight Marching Cluster Formation ---- */
  function createArmyFormation(ownerId, count, mats, isBoosted, isScout) {
    var root = new THREE.Group();
    var fm = mats.factions[ownerId];
    var unitCount = isScout ? 1 : (count >= 25 ? 5 : 3);
    var offsets = isScout
      ? [[0, 0]]
      : unitCount === 5
      ? [[0, 0], [-0.55, -0.45], [0.55, -0.45], [-0.55, -1.05], [0.55, -1.05]]
      : [[0, 0], [-0.48, -0.52], [0.48, -0.52]];

    var soldiers = [];
    for (var i = 0; i < unitCount; i++) {
      var sg = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.56, 7), fm.primary);
      body.position.y = 0.34;
      sg.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), mats.darkBase);
      head.position.y = 0.72;
      sg.add(head);
      var plume = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), isBoosted ? mats.gold : fm.primary);
      plume.position.y = 0.96;
      sg.add(plume);
      var shield = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.06), mats.gold);
      shield.position.set(0.24, 0.38, 0.16);
      sg.add(shield);
      var lance = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 5), mats.wood);
      lance.position.set(-0.24, 0.68, 0.14);
      lance.rotation.x = 0.28;
      sg.add(lance);
      sg.position.set(offsets[i][0], 0, offsets[i][1]);
      root.add(sg);
      soldiers.push(sg);
    }

    var badgeRenderer = global.TextureFactory.createArmyBadgeRenderer();
    var badge = new THREE.Sprite(new THREE.SpriteMaterial({
      map: badgeRenderer.texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }));
    badge.position.set(0, 1.95, 0);
    badge.scale.set(2.4, 1.12, 1);
    badge.renderOrder = 15;
    root.add(badge);

    // Live floating BLUE arrival countdown timer above every player army/scout!
    var timerRenderer = null;
    if (ownerId === 1) {
      timerRenderer = global.TextureFactory.createTimerBadgeRenderer();
      var timerSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: timerRenderer.texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }));
      timerSprite.position.set(0, 3.05, 0);
      timerSprite.scale.set(3.2, 1.06, 1);
      timerSprite.renderOrder = 18;
      root.add(timerSprite);
    }

    return {
      group: root,
      soldiers: soldiers,
      badgeRenderer: badgeRenderer,
      timerRenderer: timerRenderer,
      dispose: function () {
        badgeRenderer.dispose();
        if (timerRenderer) timerRenderer.dispose();
      },
    };
  }

  /* ---- Animated Hairline White Chevron Route Ribbon Following Obstacle-Avoiding Path ---- */
  function createRouteRibbon(pathPts, chevronTex, isScout, getHeight) {
    var pts = pathPts && pathPts.length >= 2 ? pathPts : [[0, 0], [1, 0]];
    var cum = [0];
    var len = 0;
    for (var pi = 1; pi < pts.length; pi++) {
      len += Math.hypot(pts[pi][0] - pts[pi - 1][0], pts[pi][1] - pts[pi - 1][1]);
      cum.push(len);
    }
    len = Math.max(2, len);
    var isLong = len > 180;
    // Crisp hairline-thin thread proportional to the small marching soldiers
    var width = isScout ? (isLong ? 0.92 : 0.14) : (isLong ? 1.35 : 0.19);
    var bw = width * 1.9;

    var nPts = pts.length;
    var positions = new Float32Array(nPts * 2 * 3);
    var bgPositions = new Float32Array(nPts * 2 * 3);
    var uvs = new Float32Array(nPts * 2 * 2);
    var indices = [];

    for (var i = 0; i < nPts; i++) {
      var cx = pts[i][0], cz = pts[i][1];
      var prev = pts[Math.max(0, i - 1)];
      var next = pts[Math.min(nPts - 1, i + 1)];
      var tx = next[0] - prev[0];
      var tz = next[1] - prev[1];
      var tl = Math.max(1e-5, Math.hypot(tx, tz));
      var nx = -tz / tl;
      var nz = tx / tl;

      var t = cum[i] / len;
      var baseY = typeof getHeight === 'function' ? Math.max(1.2, getHeight(cx, cz)) : 2.0;
      // Keep routed path low & grounded right along terrain contours so curves around castles/mountains read crystal-clearly!
      var cy = baseY + 1.95;

      var vi = i * 6;
      positions[vi]     = cx - nx * width * 0.5;
      positions[vi + 1] = cy;
      positions[vi + 2] = cz - nz * width * 0.5;
      positions[vi + 3] = cx + nx * width * 0.5;
      positions[vi + 4] = cy;
      positions[vi + 5] = cz + nz * width * 0.5;

      bgPositions[vi]     = cx - nx * bw * 0.5;
      bgPositions[vi + 1] = cy - 0.08;
      bgPositions[vi + 2] = cz - nz * bw * 0.5;
      bgPositions[vi + 3] = cx + nx * bw * 0.5;
      bgPositions[vi + 4] = cy - 0.08;
      bgPositions[vi + 5] = cz + nz * bw * 0.5;

      var ui = i * 4;
      uvs[ui]     = 0;
      uvs[ui + 1] = t;
      uvs[ui + 2] = 1;
      uvs[ui + 3] = t;

      if (i < nPts - 1) {
        var a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    var bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPositions, 3));
    bgGeo.setIndex(indices);
    var bgMat = new THREE.MeshBasicMaterial({
      color: isScout ? '#0369a1' : '#081730',
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: false,
    });
    var bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.renderOrder = 21;

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    var tex = chevronTex.clone();
    tex.needsUpdate = true;
    var rep = isLong ? Math.max(18, Math.min(64, Math.round(len / 28))) : Math.max(8, Math.round(len / 2.2));
    tex.repeat.set(1, rep);
    var mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: isScout ? '#e0f2fe' : '#ffffff',
      transparent: true,
      opacity: 1.0,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: false,
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 22;

    var holder = new THREE.Group();
    holder.add(bgMesh, mesh);
    return {
      mesh: holder,
      tex: tex,
      arcLift: 0,
      dispose: function () {
        bgGeo.dispose();
        bgMat.dispose();
        geo.dispose();
        mat.dispose();
        tex.dispose();
      },
    };
  }

  /* ---- Pulsing Red Hexagonal Enemy Target Outline ---- */
  function createTargetHexOutline() {
    var pts = [];
    var r = 3.55;
    for (var i = 0; i <= 6; i++) {
      var a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    var line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ff3b3b' }));
    var fillGeo = new THREE.RingGeometry(2.95, 3.65, 6);
    fillGeo.rotateX(-Math.PI / 2);
    fillGeo.rotateY(Math.PI / 6);
    var fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({
      color: '#ff2e2e',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    var g = new THREE.Group();
    g.add(line, fill);
    g.visible = false;
    return g;
  }

  global.WorldBuilder = {
    createSkyDome: createSkyDome,
    createContinentMesh: createContinentMesh,
    createOcean: createOcean,
    createContinentNature: createContinentNature,
    createSharedMaterials: createSharedMaterials,
    createBridges: createBridges,
    createFarCastleInstancedLayer: createFarCastleInstancedLayer,
    createDetailedCastleSlot: createDetailedCastleSlot,
    createArmyFormation: createArmyFormation,
    createRouteRibbon: createRouteRibbon,
    createTargetHexOutline: createTargetHexOutline,
  };
})(window);
