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

  function getToonRamp(bands) {
    if (global.TextureFactory) {
      if (bands === 4 && global.TextureFactory.getToonRamp4) return global.TextureFactory.getToonRamp4();
      if (global.TextureFactory.getToonRamp3) return global.TextureFactory.getToonRamp3();
      if (global.TextureFactory.createToonGradientMap) return global.TextureFactory.createToonGradientMap(bands || 3);
    }
    return null;
  }

  var _sharedOutlineMat = null;
  function getOutlineMat() {
    if (!_sharedOutlineMat) {
      _sharedOutlineMat = new THREE.MeshBasicMaterial({
        color: '#161e36',
        side: THREE.BackSide,
        depthWrite: true,
      });
    }
    return _sharedOutlineMat;
  }

  function addInkOutline(mesh, scaleX, scaleY, scaleZ) {
    var o = new THREE.Mesh(mesh.geometry, getOutlineMat());
    o.scale.set(scaleX || 1.06, scaleY || scaleX || 1.06, scaleZ || scaleX || 1.06);
    o.castShadow = false;
    o.receiveShadow = false;
    mesh.add(o);
    return o;
  }

  /* ---- Atmospheric Scattering Day/Night Sky Dome (Sun, Moon, Stars & Horizon Glow) ---- */
  function createSkyDome(sunDir) {
    var geo = new THREE.SphereGeometry(7200, 32, 20);
    var mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: { value: sunDir.clone().normalize() },
        uMoonDir: { value: sunDir.clone().normalize().negate() },
        uZenith: { value: new THREE.Color('#1288ff') },
        uMidSky: { value: new THREE.Color('#3fd2ff') },
        uHorizon: { value: new THREE.Color('#d8f7ff') },
        uSunColor: { value: new THREE.Color('#ffefb8') },
        uNightAmt: { value: 0.0 },
        uTime: { value: 0.0 },
        uVolumetric: { value: 0.0 },
        uHdriBoost: { value: 0.0 },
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
        'uniform vec3 uMoonDir;',
        'uniform vec3 uZenith;',
        'uniform vec3 uMidSky;',
        'uniform vec3 uHorizon;',
        'uniform vec3 uSunColor;',
        'uniform float uNightAmt;',
        'uniform float uTime;',
        'uniform float uVolumetric;',
        'uniform float uHdriBoost;',
        'varying vec3 vWorldPos;',
        'float hash31(vec3 p) {',
        '  p = fract(p * 0.1031);',
        '  p += dot(p, p.yzx + 33.33);',
        '  return fract((p.x + p.y) * p.z);',
        '}',
        'void main() {',
        '  vec3 dir = normalize(vWorldPos);',
        '  float h = clamp(dir.y, 0.0, 1.0);',
        '  vec3 sky = mix(uHorizon, uMidSky, smoothstep(0.0, 0.26, h));',
        '  sky = mix(sky, uZenith, smoothstep(0.22, 0.86, h));',
        '  float dayVis = 1.0 - smoothstep(0.58, 0.95, uNightAmt);',
        '  float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);',
        '  sky += uSunColor * pow(sunAmt, 3.0) * 0.22 * dayVis;',
        '  sky += uSunColor * pow(sunAmt, 6.0) * 0.42 * dayVis;',
        '  sky += uSunColor * pow(sunAmt, 28.0) * 0.38 * dayVis;',
        '  sky += vec3(1.0, 0.97, 0.88) * smoothstep(0.9985, 0.9996, sunAmt) * 1.8 * dayVis;',
        '  // v4.9.0 HDRI sky (procedural, HDR values >1): wide halo + hot disc core + bright horizon band',
        '  sky += uSunColor * pow(sunAmt, 1.6) * (0.30 + 0.35 * uHdriBoost) * dayVis;',
        '  sky += vec3(1.0, 0.98, 0.92) * pow(sunAmt, 90.0) * (1.35 + 0.85 * uHdriBoost) * dayVis;',
        '  sky += uHorizon * pow(sunAmt, 2.0) * (1.0 - smoothstep(0.0, 0.20, h)) * 0.22 * dayVis;',
        '  // v4.9.0 volumetric-light approximation: broad soft shaft glow around the sun (High/Ultra only)',
        '  sky += uSunColor * pow(sunAmt, 1.25) * 0.34 * uVolumetric * dayVis;',
        '  sky += vec3(1.0, 0.90, 0.68) * pow(sunAmt, 4.0) * 0.20 * uVolumetric * dayVis;',
        '  // Warm golden horizon glow toward the sun (cartoon sunset halo)!',
        '  sky += vec3(1.0, 0.62, 0.28) * pow(sunAmt, 2.0) * (1.0 - smoothstep(0.0, 0.38, h)) * 0.32 * dayVis;',
        '  float moonAmt = max(dot(dir, normalize(uMoonDir)), 0.0);',
        '  float moonVis = smoothstep(0.28, 0.85, uNightAmt);',
        '  sky += vec3(0.56, 0.72, 1.0) * pow(moonAmt, 14.0) * 0.24 * moonVis;',
        '  sky += vec3(0.92, 0.96, 1.0) * smoothstep(0.9990, 0.9997, moonAmt) * 1.35 * moonVis;',
        '  if (moonVis > 0.02 && dir.y > 0.04) {',
        '    vec3 cell = floor(dir * 210.0);',
        '    float rnd = hash31(cell);',
        '    if (rnd > 0.992) {',
        '      float tw = 0.55 + 0.45 * sin(uTime * 2.4 + rnd * 120.0);',
        '      float horizonFade = smoothstep(0.04, 0.25, dir.y);',
        '      sky += vec3(0.88, 0.93, 1.0) * tw * horizonFade * moonVis * 1.15;',
        '    }',
        '  }',
        '  if (dir.y < 0.0) sky = mix(uHorizon, mix(vec3(0.06, 0.22, 0.38), vec3(0.02, 0.04, 0.09), uNightAmt), smoothstep(0.0, -0.35, dir.y));',
        '  gl_FragColor = vec4(sky, 1.0);',
        '}',
      ].join('\n'),
    });
    var skyMesh = new THREE.Mesh(geo, mat);
    skyMesh.renderOrder = -10;
    skyMesh.frustumCulled = false;
    return skyMesh;
  }

  /* ---- Drifting 3D Multi-Puff Volumetric Cloud Clusters ---- */
  function createCloudsLayer(cloudTex, continent) {
    var group = new THREE.Group();
    var rand = mulberry32(44201);
    var total = 68;
    var clusters = [];
    var sharedColor = new THREE.Color('#ffffff');
    var puffGeo = new THREE.SphereGeometry(18, 10, 8);
    var cloudMat = new THREE.MeshToonMaterial({
      color: '#ffffff',
      gradientMap: getToonRamp(3),
      transparent: true,
      opacity: 0.92,
      fog: true,
    });
    var cloudShadeMat = new THREE.MeshToonMaterial({
      color: '#dceeff',
      gradientMap: getToonRamp(3),
      transparent: true,
      opacity: 0.9,
      fog: true,
    });

    for (var i = 0; i < total; i++) {
      var cg = new THREE.Group();
      var cx = (rand() - 0.5) * continent.worldW * 1.15;
      var cz = (rand() - 0.5) * continent.worldD * 1.15;
      var cy = 148 + rand() * 92;
      cg.position.set(cx, cy, cz);
      var cScale = 0.85 + rand() * 1.35;
      var speed = 2.4 + rand() * 3.6;
      var offsets = [
        [0, 6, 0, 1.38, 1.05, 1.15],
        [-24, 0, 4, 1.05, 0.86, 0.96],
        [24, -1, -3, 1.0, 0.84, 0.92],
        [8, -4, 14, 0.82, 0.68, 0.82],
        // v4.3.0: bright top highlight puff for a fluffy sunlit crown!
        [-4, 12, -3, 0.92, 0.72, 0.88],
      ];
      for (var p = 0; p < offsets.length; p++) {
        var of = offsets[p];
        var sp = new THREE.Mesh(puffGeo, p === 3 ? cloudShadeMat : cloudMat);
        sp.position.set(of[0] * cScale, of[1] * cScale, of[2] * cScale);
        sp.scale.set(of[3] * cScale, of[4] * cScale, of[5] * cScale);
        cg.add(sp);
      }
      group.add(cg);
      clusters.push({ group: cg, speed: speed, zBase: cz, phase: rand() * Math.PI * 2 });
    }

    var activeCount = total;
    var halfSpanX = continent.worldW * 0.62;

    function setDensity(ratio) {
      activeCount = Math.max(0, Math.round(total * ratio));
      for (var i = 0; i < clusters.length; i++) {
        clusters[i].group.visible = i < activeCount;
      }
    }

    function update(dt, tintHex, nightAmt, clockT, camDist) {
      sharedColor.set(tintHex);
      var altFade = 1.0;
      if (typeof camDist === 'number') {
        if (camDist > 160 && camDist < 520) {
          var ct = Math.abs(camDist - 310) / 180;
          altFade = 0.28 + Math.min(1, ct) * 0.72;
        }
      }
      var opScale = (1.0 - nightAmt * 0.42) * altFade;
      for (var i = 0; i < activeCount; i++) {
        var cl = clusters[i];
        cl.group.position.x += cl.speed * dt;
        if (cl.group.position.x > halfSpanX) cl.group.position.x = -halfSpanX;
        cl.group.position.z = cl.zBase + Math.sin(clockT * 0.04 + cl.phase) * 18;
      }
      cloudMat.color.copy(sharedColor);
      cloudShadeMat.color.copy(sharedColor).multiplyScalar(0.88);
      cloudMat.opacity = 0.92 * opScale;
      cloudShadeMat.opacity = 0.90 * opScale;
    }

    return { group: group, setDensity: setDensity, update: update, getCount: function () { return activeCount; }, total: total };
  }

  /* ---- Continent Terrain Mesh with Live Baked Relief + Territory Borders ---- */
  function createContinentMesh(continent, albedoTex, detailBumpTex) {
    var segX = 440;
    var segZ = 330;
    var geo = new THREE.PlaneGeometry(continent.worldW, continent.worldD, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var z = pos.getZ(i);
      pos.setY(i, continent.getHeight(x, z));
    }
    geo.computeVertexNormals();

    var mat = new THREE.MeshToonMaterial({
      map: albedoTex,
      bumpMap: detailBumpTex || null,
      bumpScale: 0.35,
      gradientMap: getToonRamp(3),
    });
    // v4.12.0 Procedural Terrain detail layer: PBR maps derived from the terrain heightfield (High/Ultra gated in game.js)
    var terrPbr = (detailBumpTex && detailBumpTex.userData) || {};
    if (terrPbr.pbrNormalMap) {
      mat.normalMap = terrPbr.pbrNormalMap;
      mat.normalScale = new THREE.Vector2(0.45, 0.45);
      mat.roughnessMap = terrPbr.pbrRoughnessMap || null;
      mat.roughness = 1.0;
      mat.metalness = 0.0;
    }

    // Procedural anti-repetition world-space soil/grass variation + rocky cliff slope shader!
    mat.onBeforeCompile = function (shader) {
      mat.userData.shaderRef = shader;
      shader.uniforms.uTerrTime = { value: 0 };
      shader.uniforms.uSandSim = { value: 0 };
      shader.uniforms.uVolFog = { value: 0 };
      shader.uniforms.uProcDetail = { value: 0 };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTerrWPos;\nvarying vec3 vTerrWNrm;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvTerrWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTerrWNrm = normalize(mat3(modelMatrix) * objectNormal);'
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vTerrWPos;\nvarying vec3 vTerrWNrm;\nuniform float uTerrTime;\nuniform float uSandSim;\nuniform float uVolFog;\nuniform float uProcDetail;')
        .replace(
          '#include <map_fragment>',
          [
            '#include <map_fragment>',
            'float tCamD = length(cameraPosition - vTerrWPos);',
            'float tFine = 1.0 - smoothstep(180.0, 720.0, tCamD);',
            'float tMed  = 1.0 - smoothstep(500.0, 1800.0, tCamD);',
            ' // v4.12.0 PROCEDURAL TERRAIN detail layer (hash value-noise octaves, world-space, no textures)',
            'vec2 pc1 = vTerrWPos.xz * 0.011;',
            'vec2 pc1c = floor(pc1); vec2 pc1f = fract(pc1); vec2 pc1u = pc1f * pc1f * (3.0 - 2.0 * pc1f);',
            'float ph00 = fract(sin(dot(pc1c, vec2(127.1, 311.7))) * 43758.5453);',
            'float ph10 = fract(sin(dot(pc1c + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);',
            'float ph01 = fract(sin(dot(pc1c + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);',
            'float ph11 = fract(sin(dot(pc1c + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);',
            'float pOct1 = mix(mix(ph00, ph10, pc1u.x), mix(ph01, ph11, pc1u.x), pc1u.y);',
            'vec2 pc2 = vTerrWPos.xz * 0.047;',
            'vec2 pc2c = floor(pc2); vec2 pc2f = fract(pc2); vec2 pc2u = pc2f * pc2f * (3.0 - 2.0 * pc2f);',
            'float pg00 = fract(sin(dot(pc2c, vec2(269.5, 183.3))) * 43758.5453);',
            'float pg10 = fract(sin(dot(pc2c + vec2(1.0, 0.0), vec2(269.5, 183.3))) * 43758.5453);',
            'float pg01 = fract(sin(dot(pc2c + vec2(0.0, 1.0), vec2(269.5, 183.3))) * 43758.5453);',
            'float pg11 = fract(sin(dot(pc2c + vec2(1.0, 1.0), vec2(269.5, 183.3))) * 43758.5453);',
            'float pOct2 = mix(mix(pg00, pg10, pc2u.x), mix(pg01, pg11, pc2u.x), pc2u.y);',
            'vec2 pc3 = vTerrWPos.xz * 0.21;',
            'vec2 pc3c = floor(pc3); vec2 pc3f = fract(pc3); vec2 pc3u = pc3f * pc3f * (3.0 - 2.0 * pc3f);',
            'float pk00 = fract(sin(dot(pc3c, vec2(113.5, 271.9))) * 43758.5453);',
            'float pk10 = fract(sin(dot(pc3c + vec2(1.0, 0.0), vec2(113.5, 271.9))) * 43758.5453);',
            'float pk01 = fract(sin(dot(pc3c + vec2(0.0, 1.0), vec2(113.5, 271.9))) * 43758.5453);',
            'float pk11 = fract(sin(dot(pc3c + vec2(1.0, 1.0), vec2(113.5, 271.9))) * 43758.5453);',
            'float pOct3 = mix(mix(pk00, pk10, pc3u.x), mix(pk01, pk11, pc3u.x), pc3u.y);',
            'float pDetail = ((pOct1 - 0.5) * 0.55 + (pOct2 - 0.5) * 0.32 + (pOct3 - 0.5) * 0.13);',
            'diffuseColor.rgb *= (1.0 + pDetail * uProcDetail * (0.35 * tMed + 0.65 * tFine));',
            'float pPatch = smoothstep(0.58, 0.82, pOct1) * uProcDetail * tMed;',
            'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10, 1.02, 0.80), pPatch * 0.5);',
            'float pGrain = step(0.965, pOct3) * uProcDetail * tFine;',
            'diffuseColor.rgb += vec3(0.10, 0.09, 0.06) * pGrain;',
            'float n1 = sin(vTerrWPos.x * 0.043 + vTerrWPos.z * 0.031) * cos(vTerrWPos.x * 0.027 - vTerrWPos.z * 0.052);',
            'float n2 = sin(vTerrWPos.x * 0.14 - vTerrWPos.z * 0.11 + n1 * 1.8) * cos(vTerrWPos.z * 0.17 + vTerrWPos.x * 0.09);',
            'float n3 = sin(vTerrWPos.x * 0.39 + vTerrWPos.z * 0.33);',
            'float microVar = (n1 * 0.05 * tMed + n2 * 0.038 * tFine + n3 * 0.02 * tFine * tFine);',
            'diffuseColor.rgb *= (1.0 + microVar);',
            ' // v4.10.0 SAND SIMULATION (animated): wind-blown ripple fronts + drifting grain sparkle on low flat desert (gated by uSandSim, distance-faded)',
            'float sandFlat = smoothstep(0.86, 0.97, clamp(vTerrWNrm.y, 0.0, 1.0)) * (1.0 - smoothstep(2.2, 6.5, vTerrWPos.y));',
            'float sandWarm = smoothstep(0.55, 0.85, (diffuseColor.r - diffuseColor.b));',
            'float sandZone = sandFlat * sandWarm * uSandSim * tMed;',
            'float ripplePhase = (vTerrWPos.x * 0.62 + vTerrWPos.z * 0.38) * 1.35 - uTerrTime * (1.1 + uSandSim * 0.9);',
            'float ripple = sin(ripplePhase + n1 * 2.2) * 0.5 + 0.5;',
            'float rippleSharp = pow(ripple, 3.0);',
            'diffuseColor.rgb *= (1.0 - rippleSharp * 0.10 * sandZone);',
            'diffuseColor.rgb += vec3(0.16, 0.11, 0.04) * rippleSharp * sandZone;',
            'float grainCellX = floor(vTerrWPos.x * 1.7 + uTerrTime * 0.7);',
            'float grainCellZ = floor(vTerrWPos.z * 1.7 + uTerrTime * 0.25);',
            'float grainHash = fract(sin(grainCellX * 127.1 + grainCellZ * 311.7) * 43758.5453);',
            'float grainSparkle = step(0.94, grainHash) * sandZone * tFine;',
            'diffuseColor.rgb += vec3(0.22, 0.17, 0.07) * grainSparkle;',
            ' // v4.9.0 procedural value-noise octaves (hash-based) + slope/concavity AO shading',
            'vec2 vnc = vTerrWPos.xz * 0.045;',
            'vec2 vnCell = floor(vnc); vec2 vnF = fract(vnc); vec2 vnU = vnF * vnF * (3.0 - 2.0 * vnF);',
            'float vnH00 = fract(sin(dot(vnCell, vec2(127.1, 311.7))) * 43758.5453);',
            'float vnH10 = fract(sin(dot(vnCell + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);',
            'float vnH01 = fract(sin(dot(vnCell + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);',
            'float vnH11 = fract(sin(dot(vnCell + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);',
            'float vn1 = mix(mix(vnH00, vnH10, vnU.x), mix(vnH01, vnH11, vnU.x), vnU.y);',
            'vec2 vnc2 = vTerrWPos.xz * 0.19;',
            'vec2 vnCell2 = floor(vnc2); vec2 vnF2 = fract(vnc2); vec2 vnU2 = vnF2 * vnF2 * (3.0 - 2.0 * vnF2);',
            'float vnG00 = fract(sin(dot(vnCell2, vec2(269.5, 183.3))) * 43758.5453);',
            'float vnG10 = fract(sin(dot(vnCell2 + vec2(1.0, 0.0), vec2(269.5, 183.3))) * 43758.5453);',
            'float vnG01 = fract(sin(dot(vnCell2 + vec2(0.0, 1.0), vec2(269.5, 183.3))) * 43758.5453);',
            'float vnG11 = fract(sin(dot(vnCell2 + vec2(1.0, 1.0), vec2(269.5, 183.3))) * 43758.5453);',
            'float vn2 = mix(mix(vnG00, vnG10, vnU2.x), mix(vnG01, vnG11, vnU2.x), vnU2.y);',
            'diffuseColor.rgb *= (1.0 + (vn1 - 0.5) * 0.11 * tMed + (vn2 - 0.5) * 0.07 * tFine);',
            'float aoShade = clamp(vTerrWNrm.y, 0.0, 1.0);',
            'diffuseColor.rgb *= mix(0.82, 1.0, aoShade) * (0.94 + 0.06 * tMed);',
            'vec3 warmTint = mix(vec3(0.95, 1.04, 0.90), vec3(1.06, 0.97, 0.84), smoothstep(-0.6, 0.6, n1));',
            'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * warmTint, 0.42 * tMed);',
            'float slope = 1.0 - clamp(vTerrWNrm.y, 0.0, 1.0);',
            'float cliffMask = smoothstep(0.14, 0.48, slope);',
            'vec3 cliffCol = vec3(0.36, 0.30, 0.24) * (0.92 + 0.22 * n2 * tFine);',
            'diffuseColor.rgb = mix(diffuseColor.rgb, cliffCol, cliffMask * 0.62);',
            ' // v4.3.0: warm rock strata bands on steep slopes!',
            'float strata = 0.5 + 0.5 * sin(vTerrWPos.y * 1.7 + n1 * 2.0);',
            'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, 0.94, 0.78), cliffMask * strata * 0.35 * tMed);',
            'float highSnow = smoothstep(14.5, 22.0, vTerrWPos.y) * (1.0 - cliffMask * 0.55);',
            'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.97, 1.0), highSnow * 0.72);',
            ' // v4.3.0: sparkling snow glints on high peaks!',
            'vec2 snowCell = floor(vTerrWPos.xz * 0.35);',
            'float snowHash = fract(sin(dot(snowCell, vec2(127.1, 311.7))) * 43758.5453);',
            'float snowSparkle = step(0.93, snowHash) * highSnow * tFine;',
            'diffuseColor.rgb += vec3(0.35) * snowSparkle;',
          ].join('\n')
        );
    };

    var mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  /* ---- Rich Deep-Sapphire to Jewel-Turquoise Animated Ocean Shader ---- */
  function createOcean(continent, sunDir) {
    var res = 512;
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

    var geo = new THREE.PlaneGeometry(19600, 19600, 1, 1);
    geo.rotateX(-Math.PI / 2);

    var mat = new THREE.ShaderMaterial({
      transparent: false,
      depthWrite: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      uniforms: {
        uTime: { value: 0 },
        uHeightMap: { value: hm },
        uSpan: { value: new THREE.Vector2(continent.worldW, continent.worldD) },
        uSunDir: { value: sunDir.clone().normalize() },
        uSunColor: { value: new THREE.Color('#ffefc4') },
        uSkyRefl: { value: new THREE.Color('#5ca6de') },
        uDeepColor: { value: new THREE.Color('#0a4fa6') },
        uMidColor: { value: new THREE.Color('#1280e2') },
        uTurqColor: { value: new THREE.Color('#0ec9e8') },
        uShallowColor: { value: new THREE.Color('#3ff0f0') },
        uFoamColor: { value: new THREE.Color('#f3fcff') },
        uFogColor: { value: new THREE.Color('#4ca4e8') },
        uNightAmt: { value: 0.0 },
        uSpecBoost: { value: 1.35 },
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
        'uniform vec3 uSunColor;',
        'uniform vec3 uSkyRefl;',
        'uniform vec3 uDeepColor;',
        'uniform vec3 uMidColor;',
        'uniform vec3 uTurqColor;',
        'uniform vec3 uShallowColor;',
        'uniform vec3 uFoamColor;',
        'uniform vec3 uFogColor;',
        'uniform float uNightAmt;',
        'uniform float uSpecBoost;',
        'varying vec3 vWorldPos;',
        'float wave(vec2 p, float fineFade, float medFade, float swellFade) {',
        '  float w = swellFade * sin(p.x * 0.08 + uTime * 1.15) * cos(p.y * 0.07 - uTime * 0.9);',
        '  w += medFade * 0.45 * sin(p.x * 0.21 - p.y * 0.18 + uTime * 1.65);',
        '  w += fineFade * 0.25 * cos(p.x * 0.56 + p.y * 0.48 - uTime * 2.35);',
        '  w += fineFade * 0.14 * sin(p.x * 1.35 - p.y * 1.15 + uTime * 3.4);',
        '  return w;',
        '}',
        'float hash12(vec2 p) {',
        '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
        '  p3 += dot(p3, p3.yzx + 33.33);',
        '  return fract((p3.x + p3.y) * p3.z);',
        '}',
        'void main() {',
        '  vec2 uv = (vWorldPos.xz / uSpan) + 0.5;',
        '  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);',
        '  float h = inside > 0.5 ? texture2D(uHeightMap, uv).r : 0.0;',
        '  vec3 viewDir = normalize(cameraPosition - vWorldPos);',
        '  float dCam = length(cameraPosition - vWorldPos);',
        '  float fineFade  = 1.0 - smoothstep(200.0, 780.0, dCam);',
        '  float medFade   = 1.0 - smoothstep(520.0, 1750.0, dCam);',
        '  float swellFade = 1.0 - smoothstep(1300.0, 3200.0, dCam);',
        '  float w0 = wave(vWorldPos.xz, fineFade, medFade, swellFade);',
        '  float wx = wave(vWorldPos.xz + vec2(2.0, 0.0), fineFade, medFade, swellFade);',
        '  float wz = wave(vWorldPos.xz + vec2(0.0, 2.0), fineFade, medFade, swellFade);',
        '  float nScale = mix(0.05, 0.38, medFade);',
        '  vec3 nrm = normalize(vec3((w0 - wx) * nScale, 1.0, (w0 - wz) * nScale));',
        '  float fresnel = pow(1.0 - max(dot(nrm, viewDir), 0.0), 3.0);',
        '  // Crisp cel-shaded stepped cartoon water depth bands!',
        '  vec3 col = uDeepColor;',
        '  col = mix(col, uMidColor, smoothstep(0.16, 0.20, h));',
        '  col = mix(col, vec3(0.03, 0.48, 0.92), smoothstep(0.22, 0.26, h));',
        '  col = mix(col, uTurqColor, smoothstep(0.285, 0.32, h));',
        '  col = mix(col, uShallowColor, smoothstep(0.335, 0.365, h));',
        '  col *= mix(1.0, 0.38, uNightAmt);',
        '  vec3 refl = mix(uSkyRefl, uSunColor, fresnel * 0.55);',
        '  col = mix(col, refl, step(0.45, fresnel) * 0.30 * (1.0 - uNightAmt * 0.4));',
        '  // v4.9.0 planar-reflection approximation: reflect view across the wave normal and',
        '  // sample a sky-gradient + mirrored sun disc (no render-target reflector on mobile).',
        '  vec3 reflDir = reflect(-viewDir, nrm);',
        '  float reflH = clamp(reflDir.y, 0.0, 1.0);',
        '  vec3 planarSky = mix(uSkyRefl * 1.18, uSkyRefl * 0.62, smoothstep(0.05, 0.75, reflH));',
        '  float mirrorSun = pow(max(dot(reflDir, normalize(uSunDir)), 0.0), 18.0);',
        '  planarSky += uSunColor * mirrorSun * 0.85 * uSpecBoost;',
        '  float planarMix = clamp(fresnel * 1.15, 0.0, 0.72) * (1.0 - uNightAmt * 0.45) * medFade;',
        '  col = mix(col, planarSky, planarMix * 0.62);',
        '  // Cartoon sparkle glints: tiny twinkling stars scattered on the waves!',
        '  vec2 cell = floor(vWorldPos.xz * 0.22);',
        '  float tw = sin(uTime * (2.2 + hash12(cell) * 2.6) + hash12(cell + 7.0) * 40.0);',
        '  vec2 fc = fract(vWorldPos.xz * 0.22) - 0.5;',
        '  float star = smoothstep(0.16, 0.0, length(fc)) * step(0.86, tw) * fineFade;',
        '  col += uSunColor * star * 0.85;',
        '  // Golden sun glitter path: warm dancing reflections toward the sun!',
        '  vec3 sunDirN = normalize(uSunDir);',
        '  vec2 toSun = normalize(sunDirN.xz + vec2(0.0001));',
        '  vec2 rel = vWorldPos.xz - cameraPosition.xz;',
        '  float along = dot(normalize(rel + vec2(0.0001)), toSun);',
        '  float glitter = smoothstep(0.72, 0.97, along) * (0.35 + 0.65 * smoothstep(0.2, 0.9, abs(w0))) * medFade;',
        '  col += uSunColor * glitter * 0.46 * (1.0 - uNightAmt * 0.55);',
        '  vec3 halfV = normalize(normalize(uSunDir) + viewDir);',
        '  float spec = pow(max(dot(nrm, halfV), 0.0), mix(20.0, 64.0, fineFade));',
        '  float toonGlint = smoothstep(0.55, 0.65, spec) * fineFade;',
        '  col += uSunColor * toonGlint * 0.78;',
        '  float shore = smoothstep(0.335, 0.368, h) * (1.0 - smoothstep(0.395, 0.43, h));',
        '  float rip = mix(0.75, 0.5 + 0.5 * sin(h * 130.0 - uTime * 2.5 + w0 * 1.6), medFade);',
        '  float foamBand = smoothstep(0.46, 0.54, shore * rip) + smoothstep(0.362, 0.382, h) * 0.72;',
        '  // Lacy cartoon foam scallops hugging the shoreline!',
        '  float lace = sin(atan(vWorldPos.z - cameraPosition.z, vWorldPos.x - cameraPosition.x) * 24.0 + h * 60.0) * 0.5 + 0.5;',
        '  foamBand += smoothstep(0.355, 0.372, h) * (1.0 - smoothstep(0.385, 0.41, h)) * (0.35 + 0.65 * lace) * medFade * 0.55;',
        '  // v4.5.0: rolling waves breaking on the beach — foam bands TRAVEL toward the shore!',
        '  float wavePhase = h * 95.0 - uTime * 3.2 + w0 * 2.2;',
        '  float break1 = smoothstep(0.62, 0.94, sin(wavePhase)) * smoothstep(0.30, 0.36, h) * (1.0 - smoothstep(0.40, 0.45, h));',
        '  float break2 = smoothstep(0.70, 0.97, sin(wavePhase * 0.63 + 1.7)) * smoothstep(0.33, 0.375, h) * (1.0 - smoothstep(0.42, 0.47, h));',
        '  float surf = (break1 * 0.85 + break2 * 0.65) * (0.35 + 0.65 * medFade);',
        '  // curling white crest riding the front of each rolling wave!',
        '  float crest = smoothstep(0.86, 1.0, sin(wavePhase + 0.9)) * smoothstep(0.32, 0.37, h) * (1.0 - smoothstep(0.39, 0.44, h)) * medFade;',
        '  foamBand += surf * 0.8 + crest * 0.5;',
        '  col = mix(col, uFoamColor * mix(1.0, 0.62, uNightAmt), clamp(foamBand, 0.0, 0.97));',
        '  col += vec3(1.0) * crest * 0.48 * (1.0 - uNightAmt * 0.5);',
        '  float distFade = clamp(length(vWorldPos.xz) / 4400.0, 0.0, 1.0);',
        '  col = mix(col, uFogColor, distFade * distFade * 0.72);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}',
      ].join('\n'),
    });

    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.25;
    mesh.renderOrder = 0;
    return { mesh: mesh, material: mat };
  }

  /* ---- Animated 3D Flowing Water Ribbons Along All 16 Real-World Rivers ---- */
  function createRiversWater(continent, sunDir) {
    var group = new THREE.Group();
    var rivers = continent.rivers || [];
    var mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: sunDir.clone().normalize() },
        uSunColor: { value: new THREE.Color('#fff2cc') },
        uSkyRefl: { value: new THREE.Color('#74c2f5') },
        uNightAmt: { value: 0.0 },
        uSpecBoost: { value: 1.45 },
      },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vWorldPos;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldPos = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uSunDir;',
        'uniform vec3 uSunColor;',
        'uniform vec3 uSkyRefl;',
        'uniform float uNightAmt;',
        'uniform float uSpecBoost;',
        'varying vec2 vUv;',
        'varying vec3 vWorldPos;',
        'void main() {',
        '  float edge = abs(vUv.x - 0.5) * 2.0;',
        '  float alpha = 1.0 - smoothstep(0.80, 1.0, edge);',
        '  // v4.5.0: clearly MOVING water — fast downstream flow bands + cross ripples!',
        '  float flow1 = sin(vUv.y * 22.0 - uTime * 5.2 + sin(vUv.x * 9.0) * 1.6);',
        '  float flow2 = cos(vUv.y * 40.0 - uTime * 6.8 - vUv.x * 13.0);',
        '  float flow3 = sin(vUv.y * 9.0 - uTime * 2.6 + vUv.x * 5.0);',
        '  float ripple = flow1 * 0.5 + flow2 * 0.35 + flow3 * 0.35;',
        '  vec3 nrm = normalize(vec3(ripple * 0.30, 1.0, flow2 * 0.24));',
        '  vec3 viewDir = normalize(cameraPosition - vWorldPos);',
        '  float fresnel = pow(1.0 - max(dot(nrm, viewDir), 0.0), 2.6);',
        '  // rich river blue: deep centre channel + bright turquoise banks (reads as WATER on sand!)',
        '  vec3 shallow = vec3(0.16, 0.85, 1.0);',
        '  vec3 deep = vec3(0.02, 0.42, 0.92);',
        '  vec3 col = mix(deep, shallow, smoothstep(0.25, 0.75, edge + ripple * 0.18));',
        '  // bright sunlit flow lanes racing downstream!',
        '  float lane = smoothstep(0.35, 0.95, flow3) * (1.0 - edge * 0.6);',
        '  col += vec3(0.45, 0.85, 1.0) * lane * 0.35;',
        '  // Bright cartoon sparkle streaks racing along the flow!',
        '  float spark = smoothstep(0.82, 0.99, sin(vUv.y * 52.0 - uTime * 7.5 + sin(vUv.x * 21.0) * 2.0)) * (1.0 - edge * 0.5);',
        '  col += uSunColor * spark * 0.8 * (1.0 - uNightAmt * 0.5);',
        '  col *= mix(1.0, 0.42, uNightAmt);',
        '  col = mix(col, uSkyRefl, step(0.5, fresnel) * 0.22);',
        '  vec3 halfV = normalize(normalize(uSunDir) + viewDir);',
        '  float spec = smoothstep(0.5, 0.62, pow(max(dot(nrm, halfV), 0.0), 42.0));',
        '  col += uSunColor * spec * 0.7;',
        '  float foam = step(0.66, edge) * (0.7 + 0.3 * step(0.15, flow1));',
        '  foam += step(0.72, ripple) * 0.55;',
        '  // Foam dashes drifting downstream near the banks!',
        '  foam += smoothstep(0.58, 0.82, edge) * smoothstep(0.7, 0.95, sin(vUv.y * 36.0 - uTime * 6.0 + edge * 6.0)) * 0.6;',
        '  col = mix(col, vec3(0.97, 1.0, 1.0) * mix(1.0, 0.62, uNightAmt), clamp(foam, 0.0, 0.96));',
        '  gl_FragColor = vec4(col, alpha * 0.97);',
        '}',
      ].join('\n'),
    });

    for (var ri = 0; ri < rivers.length; ri++) {
      var rv = rivers[ri];
      var pts = rv.pts;
      if (!pts || pts.length < 2) continue;
      var positions = [];
      var uvs = [];
      var indices = [];
      var halfW = rv.w * 0.52; // v4.5.0 wider ribbon fills the channel
      var distAcc = 0;
      var vIdx = 0;

      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var pPrev = pts[Math.max(0, i - 1)];
        var pNext = pts[Math.min(pts.length - 1, i + 1)];
        var tx = pNext[0] - pPrev[0];
        var tz = pNext[1] - pPrev[1];
        var tl = Math.hypot(tx, tz) || 1;
        var nx = -tz / tl;
        var nz = tx / tl;
        if (i > 0) distAcc += Math.hypot(p[0] - pPrev[0], p[1] - pPrev[1]);

        var lx = p[0] + nx * halfW, lz = p[1] + nz * halfW;
        var rx = p[0] - nx * halfW, rz = p[1] - nz * halfW;
        var ch = continent.getHeight(p[0], p[1]);
        var wy = Math.max(0.95, ch + 0.62); // v4.5.0 sits proudly above the bed

        positions.push(lx, wy, lz, rx, wy, rz);
        uvs.push(0, distAcc * 0.055, 1, distAcc * 0.055);
        if (i > 0) {
          indices.push(vIdx - 2, vIdx - 1, vIdx, vIdx - 1, vIdx + 1, vIdx);
        }
        vIdx += 2;
      }

      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      var mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 2;
      group.add(mesh);
    }

    return {
      group: group,
      material: mat,
      update: function (clockT, sunDirVec, sunCol, skyCol, nightAmt, specBoost) {
        mat.uniforms.uTime.value = clockT;
        mat.uniforms.uSunDir.value.copy(sunDirVec);
        mat.uniforms.uSunColor.value.copy(sunCol);
        mat.uniforms.uSkyRefl.value.copy(skyCol);
        mat.uniforms.uNightAmt.value = nightAmt;
        mat.uniforms.uSpecBoost.value = specBoost;
      },
    };
  }

  /* ---- Sculpted 3D Mountain Waterfalls, Plunge Pools & Rising Mist Spray ---- */
  function createWaterfalls(continent, waterfallTex, mistTex, rockTexPack) {
    var group = new THREE.Group();
    var ranges = continent.mountainRanges || [];
    var targets = ['alps', 'himal_w', 'himal_e', 'rockies_n', 'rockies_c', 'andes_n', 'andes_c', 'caucasus', 'ethiopia', 'altai'];
    var sites = [];
    var mistPuffs = [];
    var poolMats = [];
    var streamMats = [];
    var splashBalls = [];
    var splashFoamGeo = new THREE.SphereGeometry(1.15, 8, 7);
    var splashFoamMat = new THREE.MeshToonMaterial({
      color: '#f4fdff',
      gradientMap: getToonRamp(3),
      emissive: '#8fe9ff',
      emissiveIntensity: 0.22,
    });

    var rockMat = new THREE.MeshToonMaterial({
      color: '#b3a58f',
      map: (rockTexPack && rockTexPack.map) || null,
      bumpMap: (rockTexPack && rockTexPack.bumpMap) || null,
      bumpScale: 0.6,
      normalMap: (rockTexPack && rockTexPack.normalMap) || null,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughnessMap: (rockTexPack && rockTexPack.roughnessMap) || null,
      roughness: 0.95,
      metalness: 0.0,
      // v4.10.0 displacement map: sculpted cliff silhouettes bulge along strata/fractures on High/Ultra (scale gated by quality)
      displacementMap: (rockTexPack && rockTexPack.displacementMap) || null,
      displacementScale: 0,
      displacementBias: -0.18,
      gradientMap: getToonRamp(3),
    });
    if (global.WorldBuilder) global.WorldBuilder.registerDisplacementMat(rockMat, 0.55);
    var mossRockMat = new THREE.MeshToonMaterial({
      color: '#4fc96a',
      roughness: 0.95,
      metalness: 0.0,
      gradientMap: getToonRamp(3),
    });

    var fallMat = new THREE.MeshBasicMaterial({
      map: waterfallTex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    var rand = mulberry32(77315);

    for (var ti = 0; ti < targets.length; ti++) {
      var rg = null;
      for (var ri = 0; ri < ranges.length; ri++) {
        if (ranges[ri].id === targets[ti]) { rg = ranges[ri]; break; }
      }
      if (!rg || !rg.lobes || !rg.lobes.length) continue;
      var lb = rg.lobes[0];

      // Aim waterfall off the side facing the nearest river (or sunny south slope!)
      var dirX = 0.25, dirZ = 0.96;
      if (continent.queryRiverDistance) {
        var bestD = 1e9;
        var rv = continent.queryRiverDistance(lb.x, lb.z);
        if (rv && rv.river && rv.river.pts) {
          for (var pi = 0; pi < rv.river.pts.length; pi++) {
            var pt = rv.river.pts[pi];
            var d = Math.hypot(pt[0] - lb.x, pt[1] - lb.z);
            if (d < bestD) { bestD = d; dirX = (pt[0] - lb.x) / Math.max(1, d); dirZ = (pt[1] - lb.z) / Math.max(1, d); }
          }
        }
      }
      var yaw = Math.atan2(dirX, dirZ);
      var cliffR = Math.min(28, lb.r * 0.88) + 8.5;
      var fx = lb.x + dirX * cliffR;
      var fz = lb.z + dirZ * cliffR;
      var baseY = Math.max(1.2, continent.getHeight(fx + dirX * 10, fz + dirZ * 10));
      var fallH = 14.5 + (rg.height / 18.0) * 10.5;

      var wf = new THREE.Group();
      wf.position.set(fx, baseY, fz);
      wf.rotation.y = yaw;

      // Sculpted rocky cliff wall & flanking crags behind waterfall
      var cliffBack = new THREE.Mesh(new THREE.DodecahedronGeometry(9.2, 1), rockMat);
      cliffBack.scale.set(1.25, (fallH + 4) / 14.0, 0.72);
      cliffBack.position.set(0, fallH * 0.52, -5.8);
      cliffBack.castShadow = true;
      cliffBack.receiveShadow = true;
      wf.add(cliffBack);

      [-6.8, 6.8].forEach(function (ox, idx) {
        var pillar = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2, 1), rockMat);
        pillar.scale.set(0.85, (fallH + 2) / 11.0, 0.92);
        pillar.position.set(ox, fallH * 0.42, -2.2);
        pillar.rotation.set(idx * 0.4, idx * 1.1, 0);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        wf.add(pillar);

      var ledgeBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), mossRockMat);
        ledgeBoulder.scale.set(idx === 0 ? 1.05 : 1.22, idx === 0 ? 0.95 : 0.78, idx === 0 ? 0.92 : 1.08);
        ledgeBoulder.position.set(ox * 0.96, 0.65, idx === 0 ? 5.8 : 6.6);
        ledgeBoulder.rotation.set(idx * 0.5 + 0.2, idx * 1.4, 0.25 - idx * 0.45);
        ledgeBoulder.castShadow = true;
        wf.add(ledgeBoulder);
      });

      // Upper cliff crest lip
      var lip = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 1), rockMat);
      lip.scale.set(1.35, 0.56, 1.05);
      lip.position.set(0, fallH - 1.4, -4.0);
      lip.castShadow = true;
      wf.add(lip);

      // Curved cascading main water curtain
      var sheetGeo = new THREE.PlaneGeometry(5.6, fallH + 1.8, 6, 14);
      var sp = sheetGeo.attributes.position;
      for (var vi = 0; vi < sp.count; vi++) {
        var py = sp.getY(vi);
        var tFall = 1.0 - (py + (fallH + 1.8) * 0.5) / (fallH + 1.8); // 0 top → 1 bottom
        var curveZ = Math.sin(tFall * Math.PI * 0.58) * 3.4 + (tFall * tFall) * 1.3;
        sp.setZ(vi, curveZ);
      }
      sheetGeo.computeVertexNormals();
      var sheet = new THREE.Mesh(sheetGeo, fallMat);
      sheet.position.set(0, fallH * 0.5, 0.15);
      sheet.renderOrder = 3;
      wf.add(sheet);

      // Secondary inner foam veil for depth & sparkle
      var innerSheet = new THREE.Mesh(sheetGeo, fallMat);
      innerSheet.scale.set(0.68, 0.98, 1.0);
      innerSheet.position.set(0, fallH * 0.49, 0.72);
      innerSheet.renderOrder = 4;
      wf.add(innerSheet);

      // Glowing foaming turquoise plunge pool shader
      var poolMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: {
          uTime: { value: 0 },
          uNightAmt: { value: 0 },
        },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: [
          'uniform float uTime;',
          'uniform float uNightAmt;',
          'varying vec2 vUv;',
          'void main(){',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float d = length(p);',
          '  float ring = 0.5 + 0.5 * sin(d * 20.0 - uTime * 5.2);',
          '  float alpha = (1.0 - smoothstep(0.62, 1.0, d)) * 0.92;',
          '  vec3 deep = vec3(0.06, 0.46, 0.68);',
          '  vec3 turq = vec3(0.24, 0.84, 0.90);',
          '  vec3 col = mix(deep, turq, smoothstep(0.15, 0.78, d));',
          '  float foam = (1.0 - smoothstep(0.0, 0.40, d)) * 0.95 + smoothstep(0.66, 0.98, ring) * (1.0 - smoothstep(0.18, 0.95, d)) * 0.62;',
          '  col = mix(col, vec3(0.95, 1.0, 1.0), clamp(foam, 0.0, 0.95));',
          '  col *= mix(1.0, 0.48, uNightAmt);',
          '  gl_FragColor = vec4(col, alpha);',
          '}',
        ].join('\n'),
      });
      poolMats.push(poolMat);

      var pool = new THREE.Mesh(new THREE.CircleGeometry(10.5, 28), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.48, 9.2);
      pool.renderOrder = 2;
      wf.add(pool);

      // Short flowing rocky outlet stream fanning away from the plunge pool
      var outMat = new THREE.MeshBasicMaterial({
        color: '#46c6e3',
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      streamMats.push(outMat);
      var outGeo = new THREE.PlaneGeometry(5.8, 16.0);
      outGeo.rotateX(-Math.PI / 2);
      var outStream = new THREE.Mesh(outGeo, outMat);
      outStream.position.set(0, 0.42, 21.0);
      outStream.renderOrder = 1;
      wf.add(outStream);

      // Rising mist puffs churning at the plunge pool impact zone
      for (var mp = 0; mp < 8; mp++) {
        var mMat = new THREE.SpriteMaterial({
          map: mistTex,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
          fog: true,
        });
        var mSp = new THREE.Sprite(mMat);
        wf.add(mSp);
        mistPuffs.push({
          sprite: mSp,
          mat: mMat,
          siteIdx: ti,
          phase: rand() * 10,
          speed: 0.45 + rand() * 0.45,
          ox: (rand() - 0.5) * 6.5,
          oz: 4.5 + (rand() - 0.5) * 4.5,
          maxH: 6.5 + rand() * 5.0,
        });
      }

      // Puffy 3D cartoon white splash foam spheres bouncing around plunge pool basin
      for (var sb = 0; sb < 7; sb++) {
        var sbAng = (sb / 7) * Math.PI * 2 + rand() * 0.4;
        var sbR = 2.6 + rand() * 2.8;
        var sMesh = new THREE.Mesh(splashFoamGeo, splashFoamMat);
        var baseSc = 0.72 + rand() * 0.58;
        sMesh.position.set(Math.cos(sbAng) * sbR, 0.85, 5.4 + Math.sin(sbAng) * sbR * 0.72);
        sMesh.scale.setScalar(baseSc);
        wf.add(sMesh);
        splashBalls.push({ mesh: sMesh, baseSc: baseSc, phase: rand() * Math.PI * 2, ang: sbAng, r: sbR });
      }

      group.add(wf);
      sites.push({
        id: rg.id,
        x: fx,
        y: baseY,
        z: fz,
        dirX: dirX,
        dirZ: dirZ,
        fallH: fallH,
      });
    }

    var mistRatio = 0.8;
    function setMistDensity(r) {
      mistRatio = Math.max(0, Math.min(1, r));
      for (var i = 0; i < mistPuffs.length; i++) {
        mistPuffs[i].sprite.visible = ((i % 8) / 8) < mistRatio;
      }
    }

    function update(clockT, dt, nightAmt) {
      // Positive offset.y scrolls PlaneGeometry UVs from top crest (uv.y=1) DOWN to basin (uv.y=0)!
      waterfallTex.offset.y += dt * 1.65;
      for (var pi = 0; pi < poolMats.length; pi++) {
        poolMats[pi].uniforms.uTime.value = clockT;
        poolMats[pi].uniforms.uNightAmt.value = nightAmt;
      }
      for (var si = 0; si < streamMats.length; si++) {
        streamMats[si].opacity = (0.72 - nightAmt * 0.3);
      }
      var nightFade = 1.0 - nightAmt * 0.42;
      for (var mi = 0; mi < mistPuffs.length; mi++) {
        var p = mistPuffs[mi];
        if (!p.sprite.visible) continue;
        var cyc = (clockT * p.speed + p.phase) % 1.0;
        p.sprite.position.set(p.ox + Math.sin(clockT + p.phase) * 1.6, 0.8 + cyc * p.maxH, p.oz + cyc * 3.8);
        var sc = 5.4 + cyc * 7.8;
        p.sprite.scale.set(sc, sc * 0.82, 1);
        p.mat.opacity = Math.sin(cyc * Math.PI) * 0.76 * nightFade;
      }
      for (var sbi = 0; sbi < splashBalls.length; sbi++) {
        var sbl = splashBalls[sbi];
        var bounce = 0.5 + 0.5 * Math.sin(clockT * 4.2 + sbl.phase);
        sbl.mesh.position.y = 0.65 + bounce * 0.95;
        var ssc = sbl.baseSc * (0.85 + bounce * 0.34);
        sbl.mesh.scale.set(ssc, ssc * 0.82, ssc);
      }
    }

    return { group: group, sites: sites, setMistDensity: setMistDensity, update: update };
  }

  /* ---- Sculpted Procedural Rocky Peak Geometry (Displaced Ridges & Gullies) ---- */
  function buildSculptedPeakGeo(radius, height, radialSegs, heightSegs, isMesa, seed, mode) {
    var geo = isMesa
      ? new THREE.CylinderGeometry(radius * 0.52, radius * 1.05, height, radialSegs, heightSegs)
      : new THREE.ConeGeometry(radius, height, radialSegs, heightSegs);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i);
      var vy = pos.getY(i);
      var vz = pos.getZ(i);
      var rad = Math.hypot(vx, vz);
      if (rad < 0.05) continue;
      var ang = Math.atan2(vz, vx);
      var hNorm = (vy + height * 0.5) / height; // 0 base → 1 peak
      var ridge = Math.sin(ang * 5.0 + seed) * 0.16 + Math.cos(ang * 9.0 - seed * 1.7) * 0.09;
      var strata = Math.sin(hNorm * 14.0 + ang * 2.0 + seed) * 0.05;
      var gully = -Math.pow(Math.abs(Math.sin(ang * 3.0 + seed * 0.5)), 2.2) * 0.14 * (1.0 - hNorm * 0.55);
      var radialScale = 1.0 + (ridge + strata + gully) * (isMesa ? 0.85 : (1.0 - hNorm * 0.25));
      pos.setX(i, vx * radialScale);
      pos.setZ(i, vz * radialScale);
      if (!isMesa && hNorm > 0.72) {
        pos.setY(i, vy + Math.sin(ang * 3.0 + seed) * 0.48 * hNorm);
      }
    }
    geo.computeVertexNormals();
    // Smooth elevation + slope vertex coloring (natural snow caps, alpine rock strata & mossy foothills — zero clipping wedges!)
    var nrm = geo.attributes.normal;
    var vCols = new Float32Array(pos.count * 3);
    var cTmp = new THREE.Color();
    var cBase = new THREE.Color(mode === 'mesa' ? '#a6744c' : (mode === 'snow' ? '#717d8a' : '#7a7266'));
    var cMid = new THREE.Color(mode === 'mesa' ? '#d4a068' : (mode === 'snow' ? '#9ba8b8' : '#aaa08e'));
    var cTop = new THREE.Color(mode === 'mesa' ? '#f0d6ab' : (mode === 'snow' ? '#f8fbff' : '#e6dfd3'));
    var cMoss = new THREE.Color('#668852');
    for (var j = 0; j < pos.count; j++) {
      var py = pos.getY(j);
      var px = pos.getX(j), pz = pos.getZ(j);
      var hn = Math.max(0, Math.min(1, (py + height * 0.5) / height));
      var ny = Math.abs(nrm.getY(j));
      var ridgeNoise = Math.sin(Math.atan2(pz, px) * 4.0 + seed * 1.3) * 0.08 + Math.cos(Math.atan2(pz, px) * 7.0 - seed) * 0.04;
      if (mode === 'snow') {
        cTmp.copy(cBase).lerp(cMid, Math.min(1, hn * 1.6));
        if (hn < 0.30) cTmp.lerp(cMoss, (0.30 - hn) * 1.45);
        var snowLine = 0.46 + ridgeNoise - ny * 0.16;
        if (hn > snowLine) {
          var st = Math.min(1, (hn - snowLine) / 0.22);
          cTmp.lerp(cTop, st * st * (3 - 2 * st));
        }
      } else if (mode === 'mesa') {
        var band = 0.5 + 0.5 * Math.sin(hn * 18.0 + seed);
        cTmp.copy(cBase).lerp(cMid, Math.min(1, hn * 1.15 + band * 0.2));
        if (hn > 0.78) cTmp.lerp(cTop, (hn - 0.78) / 0.22);
      } else {
        cTmp.copy(cBase).lerp(cMid, Math.min(1, hn * 1.45));
        if (hn < 0.32) cTmp.lerp(cMoss, (0.32 - hn) * 1.6);
        if (hn > 0.66 + ridgeNoise) cTmp.lerp(cTop, Math.min(1, (hn - (0.66 + ridgeNoise)) / 0.24));
      }
      vCols[j * 3] = cTmp.r;
      vCols[j * 3 + 1] = cTmp.g;
      vCols[j * 3 + 2] = cTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(vCols, 3));
    return geo;
  }

  /* ---- Crossed Curved 3D Grass Tuft Geometry (Zero Extra Texture Fetch) ---- */
  function buildGrassTuftGeo() {
    var positions = [];
    var normals = [];
    var uvs = [];
    var indices = [];
    var vBase = 0;
    var blades = [
      { ang: 0.0, lean: 0.26, h: 1.28, w: 0.19 },
      { ang: 2.08, lean: 0.30, h: 1.12, w: 0.17 },
      { ang: 4.18, lean: 0.22, h: 1.38, w: 0.18 },
      { ang: 1.05, lean: 0.36, h: 0.92, w: 0.16 },
      // v4.2.0: two extra blades for a fuller, lusher tuft!
      { ang: 3.14, lean: 0.32, h: 1.20, w: 0.17 },
      { ang: 5.24, lean: 0.28, h: 1.02, w: 0.15 },
    ];
    for (var b = 0; b < blades.length; b++) {
      var bl = blades[b];
      var cx = Math.cos(bl.ang), cz = Math.sin(bl.ang);
      var sx = -cz * bl.w, sz = cx * bl.w;
      var tx = cx * bl.lean, tz = cz * bl.lean;
      positions.push(
        -sx, 0, -sz,
         sx, 0,  sz,
        tx - sx * 0.45, bl.h * 0.52, tz - sz * 0.45,
        tx + sx * 0.45, bl.h * 0.52, tz + sz * 0.45,
        tx * 1.9, bl.h, tz * 1.9
      );
      for (var k = 0; k < 5; k++) normals.push(0, 1, 0);
      uvs.push(0, 0, 1, 0, 0.2, 0.55, 0.8, 0.55, 0.5, 1);
      indices.push(vBase, vBase + 1, vBase + 2, vBase + 1, vBase + 3, vBase + 2, vBase + 2, vBase + 3, vBase + 4);
      vBase += 5;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ---- Smooth Vertex-Shader Wind Sway Helper for Foliage & Grass ---- */
  function attachWindSway(mat, uniformsRef, amp, freq) {
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uWindTime = uniformsRef.uWindTime;
      shader.uniforms.uWindStrength = uniformsRef.uWindStrength;
      // v4.9.0 subsurface-scattering approximation for leaves: wrap-lighting backlight glow
      shader.uniforms.uSunDirW = uniformsRef.uSunDirW;
      shader.uniforms.uSSS = uniformsRef.uSSS;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nuniform float uWindStrength;')
        .replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'float wH = max(0.0, position.y);',
            'vec3 wOrigin = vec3(0.0);',
            '#ifdef USE_INSTANCING',
            '  wOrigin = instanceMatrix[3].xyz;',
            '#endif',
            'float wPhase = wOrigin.x * 0.14 + wOrigin.z * 0.11;',
            'float wGust = sin(uWindTime * ' + freq.toFixed(2) + ' + wPhase) * 0.72 + cos(uWindTime * ' + (freq * 1.7).toFixed(2) + ' + wPhase * 1.4) * 0.28;',
            'transformed.x += wGust * wH * ' + amp.toFixed(3) + ' * uWindStrength;',
            'transformed.z += wGust * wH * ' + (amp * 0.55).toFixed(3) + ' * uWindStrength;',
          ].join('\n')
        );
      // Inject after emissivemap_fragment: by then `normal` exists in the toon shader.
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSunDirW;\nuniform float uSSS;')
        .replace(
          '#include <emissivemap_fragment>',
          [
            '#include <emissivemap_fragment>',
            'vec3 sssView = normalize(cameraPosition - vViewPosition);',
            'float sssWrap = clamp(dot(normal, -normalize(uSunDirW)) * 0.5 + 0.5, 0.0, 1.0);',
            'float sssBack = pow(clamp(dot(sssView, -normalize(uSunDirW)), 0.0, 1.0), 2.0);',
            'totalEmissiveRadiance += vec3(1.0, 0.82, 0.45) * (sssWrap * 0.10 + sssBack * 0.16) * uSSS;',
          ].join('\n')
        );
    };
    return mat;
  }

  /* ---- Biome-Matched Ultra Forests, Sculpted Mountains, Grass, Wildflowers & Reeds ---- */
  function createContinentNature(continent, rockTexPack) {
    var group = new THREE.Group();
    var rand = mulberry32(99123);
    var windUniforms = {
      uWindTime: { value: 0 },
      uWindStrength: { value: 1.0 },
      // v4.9.0: shared sun direction + SSS strength for foliage translucency (updated per-frame via update())
      uSunDirW: { value: new THREE.Vector3(0.58, 0.56, 0.42).normalize() },
      uSSS: { value: 0.0 },
    };
    var shadowCasters = [];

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
    var oakSpots = [];
    var cypressSpots = [];
    var palmSpots = [];
    var snowPineSpots = [];
    var rockSpots = [];
    var shrubSpots = [];
    var grassSpots = [];
    var flowerSpots = [];
    var reedSpots = [];
    var peakSpots = [];
    var snowPeakSpots = [];
    var mesaSpots = [];
    // v4.11.0: 2000 caves + 1200 animals (400 gazelle / 400 giraffe / 400 elephant)
    var caveSpots = [];
    var gazelleSpots = [];
    var giraffeSpots = [];
    var elephantSpots = [];

    // 1. Exact 20 Natural Scattered Multi-Peak Mountain Clusters (NO worm/snake ridges!)
    var ranges = continent.mountainRanges || [];
    for (var ri = 0; ri < ranges.length; ri++) {
      var rg = ranges[ri];
      var lobes = rg.lobes || [];
      for (var li = 0; li < lobes.length; li++) {
        var lb = lobes[li];
        var py = continent.getHeight(lb.x, lb.z) - 1.8;
        var tall = (1.02 + lb.h * 0.94) * (rg.height / 14.0);
        var span = (lb.r / 12.2) * (0.94 + rand() * 0.18);
        var rec = { x: lb.x, y: py, z: lb.z, s: span, h: tall, r: rand() * Math.PI * 2 };
        if (rg.biome === 'snow') snowPeakSpots.push(rec);
        else if (rg.biome === 'desert') mesaSpots.push(rec);
        else peakSpots.push(rec);

        // Natural scattered foothill sub-peaks clustered organically around each massif
        var subCount = li === 0 ? 5 : 3;
        for (var sc = 0; sc < subCount; sc++) {
          var sa = (sc / subCount) * Math.PI * 2 + rand() * 0.8;
          var sr = lb.r * (0.40 + rand() * 0.38);
          var sx = lb.x + Math.cos(sa) * sr;
          var sz = lb.z + Math.sin(sa) * sr;
          var sy = continent.getHeight(sx, sz) - 2.0;
          var sRec = { x: sx, y: sy, z: sz, s: span * (0.46 + rand() * 0.26), h: tall * (0.42 + rand() * 0.32), r: rand() * Math.PI * 2 };
          if (rg.biome === 'snow') snowPeakSpots.push(sRec);
          else if (rg.biome === 'desert') mesaSpots.push(sRec);
          else peakSpots.push(sRec);
        }
      }
    }

    var pCapX = continent.x[0], pCapZ = continent.z[0];
    var bridgeList = continent.bridges || [];
    function isClearOfBridges(px, pz, pad) {
      for (var bi = 0; bi < bridgeList.length; bi++) {
        var br = bridgeList[bi];
        if (Math.hypot(px - br.x1, pz - br.z1) < pad || Math.hypot(px - br.x2, pz - br.z2) < pad) return false;
      }
      return true;
    }

    // 2. Ultra-Dense Multi-Species Forest Clusters (+200% = ~4,554 trees!), Shrubs, Grass & Wildflowers!
    for (var c = 0; c < 3380; c++) {
      var gx = (rand() - 0.5) * continent.worldW * 0.92;
      var gz = (rand() - 0.5) * continent.worldD * 0.92;
      var gy = continent.getHeight(gx, gz);
      if (gy < 1.35) continue;
      var gb = continent.getBiome(gx, gz, gy);
      // Rich organic groves (5–18 trees per cluster, clear breathing room around castle pads!)
      var members = gb === 1 ? 4 : (7 + Math.floor(rand() * 13));
      for (var k = 0; k < members; k++) {
        var ang = rand() * Math.PI * 2;
        var rad = Math.sqrt(rand()) * (gb === 1 ? 14 : 25);
        var x = gx + Math.cos(ang) * rad;
        var z = gz + Math.sin(ang) * rad;
        var y = continent.getHeight(x, z);
        if (y < 1.35) continue;
        if (!isClearOfCastles(x, z, 6.7)) continue;
        if (!isClearOfBridges(x, z, 11.5)) continue;
        if (continent.queryMountainDistance && continent.queryMountainDistance(x, z).margin < 1.8) continue;
        if (continent.queryRiverDistance && continent.queryRiverDistance(x, z).margin < 5.8) continue;
        var b = continent.getBiome(x, z, y);
        var s = 0.58 + rand() * 0.84;
        var rot = rand() * Math.PI * 2;
        var frosty = (b === 3) || (y > 7.2 && rand() < 0.42) || (z < -420 && rand() < 0.32);
        if (b === 1) {
          if (rand() < 0.45) palmSpots.push({ x: x, y: y, z: z, s: s, r: rot });
          else rockSpots.push({ x: x, y: y, z: z, s: s * 1.1, r: rot });
        } else if (b === 3) {
          if (y < 18.5 && rand() < 0.65) snowPineSpots.push({ x: x, y: y, z: z, s: s * 1.05, r: rot });
          else rockSpots.push({ x: x, y: y, z: z, s: s * 1.45, r: rot });
        } else if (b === 2) {
          if (frosty && rand() < 0.56) snowPineSpots.push({ x: x, y: y, z: z, s: s * 1.1, r: rot });
          else if (rand() < 0.42) pineSpots.push({ x: x, y: y, z: z, s: s * 1.12, r: rot });
          else if (rand() < 0.52) oakSpots.push({ x: x, y: y, z: z, s: s * 1.08, r: rot });
          else if (rand() < 0.64) cypressSpots.push({ x: x, y: y, z: z, s: s * 1.06, r: rot });
          else if (rand() < 0.72) rockSpots.push({ x: x, y: y, z: z, s: s * 1.25, r: rot });
          else shrubSpots.push({ x: x, y: y, z: z, s: s * 0.85, r: rot });
        } else {
          var rPick = rand();
          if (frosty && rPick < 0.24) snowPineSpots.push({ x: x, y: y, z: z, s: s * 1.04, r: rot });
          else if (rPick < 0.36) pineSpots.push({ x: x, y: y, z: z, s: s, r: rot });
          else if (rPick < 0.64) oakSpots.push({ x: x, y: y, z: z, s: s * 1.14, r: rot });
          else if (rPick < 0.76) cypressSpots.push({ x: x, y: y, z: z, s: s * 1.08, r: rot });
          else if (rPick < 0.90) shrubSpots.push({ x: x, y: y, z: z, s: s * 0.94, r: rot });
          else rockSpots.push({ x: x, y: y, z: z, s: s * 0.95, r: rot });
        }
      }
    }

    // Extra lush groves & rock outcrops framing the player's capital clearing
    for (var pg = 0; pg < 165; pg++) {
      var pa = rand() * Math.PI * 2;
      var pr = 10 + rand() * 68;
      var px = pCapX + Math.cos(pa) * pr;
      var pz = pCapZ + Math.sin(pa) * pr;
      var py = continent.getHeight(px, pz);
      if (py < 1.35 || !isClearOfCastles(px, pz, 5.4)) continue;
      if (continent.queryRiverDistance && continent.queryRiverDistance(px, pz).margin < 5.8) continue;
      var pb = continent.getBiome(px, pz, py);
      if (pb === 1) {
        if (pg % 4 === 0) rockSpots.push({ x: px, y: py, z: pz, s: 0.72 + rand() * 0.62, r: rand() * Math.PI * 2 });
        else if (pg % 3 === 0) shrubSpots.push({ x: px, y: py, z: pz, s: 0.52 + rand() * 0.4, r: rand() * Math.PI * 2 });
        else palmSpots.push({ x: px, y: py, z: pz, s: 0.72 + rand() * 0.46, r: rand() * Math.PI * 2 });
      } else {
        if (pg % 5 === 0) rockSpots.push({ x: px, y: py, z: pz, s: 0.72 + rand() * 0.68, r: rand() * Math.PI * 2 });
        else if (pg % 4 === 0) shrubSpots.push({ x: px, y: py, z: pz, s: 0.55 + rand() * 0.45, r: rand() * Math.PI * 2 });
        else if (pg % 3 === 0) oakSpots.push({ x: px, y: py, z: pz, s: 0.65 + rand() * 0.55, r: rand() * Math.PI * 2 });
        else pineSpots.push({ x: px, y: py, z: pz, s: 0.62 + rand() * 0.52, r: rand() * Math.PI * 2 });
      }
    }

    // Extra alpine pine rings framing the Alps / Himalayas / Rockies waterfall valleys!
    var alpsSites = ['alps', 'himal_w', 'himal_e', 'rockies_n', 'caucasus', 'altai'];
    for (var ai = 0; ai < alpsSites.length; ai++) {
      var arg = null;
      for (var rj = 0; rj < ranges.length; rj++) { if (ranges[rj].id === alpsSites[ai]) { arg = ranges[rj]; break; } }
      if (!arg) continue;
      var alb = arg.lobes[0];
      for (var ap = 0; ap < 95; ap++) {
        var aa = rand() * Math.PI * 2;
        var ar = 20 + rand() * 44;
        var ax = alb.x + Math.cos(aa) * ar;
        var az = alb.z + Math.sin(aa) * ar;
        var ay = continent.getHeight(ax, az);
        if (ay < 1.35 || !isClearOfCastles(ax, az, 6.0)) continue;
        if (continent.queryRiverDistance && continent.queryRiverDistance(ax, az).margin < 5.5) continue;
        var sc = 0.72 + rand() * 0.68;
        if (ap % 6 === 0) cypressSpots.push({ x: ax, y: ay, z: az, s: sc * 1.15, r: rand() * Math.PI * 2 });
        else if (ap % 5 === 0) oakSpots.push({ x: ax, y: ay, z: az, s: sc * 1.0, r: rand() * Math.PI * 2 });
        else if (ap % 4 === 0) rockSpots.push({ x: ax, y: ay, z: az, s: sc * 1.25, r: rand() * Math.PI * 2 });
        else pineSpots.push({ x: ax, y: ay, z: az, s: sc * 1.18, r: rand() * Math.PI * 2 });
        if (ap < 60) {
          grassSpots.push({ x: ax + (rand() - 0.5) * 8, y: ay, z: az + (rand() - 0.5) * 8, s: 0.9 + rand() * 0.9, r: rand() * Math.PI * 2 });
          if (ap % 2 === 0) flowerSpots.push({ x: ax + (rand() - 0.5) * 6, y: ay, z: az + (rand() - 0.5) * 6, s: 0.8 + rand() * 0.6, r: rand() * Math.PI * 2 });
        }
      }
    }

    // Scatter subtle scenic rocks across open terrain
    for (var rk = 0; rk < 640; rk++) {
      var x = (rand() - 0.5) * continent.worldW * 0.92;
      var z = (rand() - 0.5) * continent.worldD * 0.92;
      var y = continent.getHeight(x, z);
      if (y < 1.35 || !isClearOfCastles(x, z, 5.4)) continue;
      if (continent.queryRiverDistance && continent.queryRiverDistance(x, z).margin < 5.8) continue;
      rockSpots.push({ x: x, y: y, z: z, s: 0.72 + rand() * 0.85, r: rand() * Math.PI * 2 });
    }

    // v4.11.0: exactly 2000 explorable caves scattered on land (rocky outcrops preferred)
    (function placeCaves() {
      var guard = 0;
      var seen = {};
      while (caveSpots.length < 2000 && guard < 60000) {
        guard++;
        var cx = (rand() - 0.5) * continent.worldW * 0.94;
        var cz = (rand() - 0.5) * continent.worldD * 0.94;
        var cy = continent.getHeight(cx, cz);
        if (cy < 1.6) continue;
        if (!isClearOfCastles(cx, cz, 7.2)) continue;
        if (!isClearOfBridges(cx, cz, 10.0)) continue;
        if (continent.queryMountainDistance && continent.queryMountainDistance(cx, cz).margin < 0.5) continue;
        if (continent.queryRiverDistance && continent.queryRiverDistance(cx, cz).margin < 4.2) continue;
        var key = Math.round(cx / 6) + ':' + Math.round(cz / 6);
        if (seen[key]) continue;
        seen[key] = 1;
        caveSpots.push({ x: cx, y: cy, z: cz, s: 0.9 + rand() * 0.8, r: rand() * Math.PI * 2, b: continent.getBiome(cx, cz, cy) });
      }
    })();

    // v4.11.0: exactly 400 of each animal, biome-biased placement on open land
    (function placeAnimals() {
      function animalSpot(wantBiome, nearWater, minY, maxY) {
        for (var t = 0; t < 220; t++) {
          var ax = (rand() - 0.5) * continent.worldW * 0.92;
          var az = (rand() - 0.5) * continent.worldD * 0.92;
          var ay = continent.getHeight(ax, az);
          if (ay < minY || ay > maxY) continue;
          if (!isClearOfCastles(ax, az, 7.5)) continue;
          if (!isClearOfBridges(ax, az, 9.0)) continue;
          if (continent.queryMountainDistance && continent.queryMountainDistance(ax, az).margin < 1.2) continue;
          var rd = continent.queryRiverDistance ? continent.queryRiverDistance(ax, az).margin : 99;
          if (nearWater) { if (!(rd >= 1.0 && rd < 26)) continue; }
          else if (rd < 3.4) continue;
          if (wantBiome >= 0 && continent.getBiome(ax, az, ay) !== wantBiome) continue;
          return { x: ax, y: ay, z: az, s: 1.12 + rand() * 0.45, r: rand() * Math.PI * 2, ph: rand() * Math.PI * 2 };
        }
        return null;
      }
      var gGuard = 0;
      while (gazelleSpots.length < 400 && gGuard < 4000) {
        gGuard++;
        var gs = animalSpot(rand() < 0.6 ? 0 : -1, false, 1.5, 9.0);
        if (gs) gazelleSpots.push(gs);
      }
      var fGuard = 0;
      while (giraffeSpots.length < 400 && fGuard < 4000) {
        fGuard++;
        var fs = animalSpot(rand() < 0.55 ? 2 : (rand() < 0.5 ? 0 : -1), false, 1.5, 8.5);
        if (fs) giraffeSpots.push(fs);
      }
      var eGuard = 0;
      while (elephantSpots.length < 400 && eGuard < 4000) {
        eGuard++;
        var es = animalSpot(-1, true, 1.5, 7.5);
        if (es) elephantSpots.push(es);
      }
    })();

    // 3D Swaying Grass Tufts & Meadow Wildflowers across scenic zones & player capital surroundings
    for (var gr = 0; gr < 4400; gr++) {
      var gx2, gz2;
      if (gr < 720) {
        var ga = rand() * Math.PI * 2;
        var grd = 5 + rand() * 88;
        gx2 = pCapX + Math.cos(ga) * grd;
        gz2 = pCapZ + Math.sin(ga) * grd;
      } else {
        gx2 = (rand() - 0.5) * continent.worldW * 0.88;
        gz2 = (rand() - 0.5) * continent.worldD * 0.88;
      }
      var gy2 = continent.getHeight(gx2, gz2);
      if (gy2 < 1.15 || gy2 > 14.5) continue;
      if (continent.queryRiverDistance && continent.queryRiverDistance(gx2, gz2).margin < 3.6) continue;
      var gb2 = continent.getBiome(gx2, gz2, gy2);
      if (gb2 === 3 && gy2 > 9.5) continue;
      var gs = (gb2 === 1 ? 0.55 : 0.75) + rand() * 0.9;
      grassSpots.push({ x: gx2, y: gy2, z: gz2, s: gs, r: rand() * Math.PI * 2, b: gb2 });
      if (gb2 !== 1 && rand() < 0.24) {
        flowerSpots.push({ x: gx2 + (rand() - 0.5) * 1.4, y: gy2, z: gz2 + (rand() - 0.5) * 1.4, s: 0.75 + rand() * 0.55, r: rand() * Math.PI * 2 });
      }
    }

    // Tall Swaying Riverbank Reeds & Cattails lining ALL 16 winding rivers
    var rivers = continent.rivers || [];
    for (var rvI = 0; rvI < rivers.length; rvI++) {
      var rvObj = rivers[rvI];
      var rpts = rvObj.pts || [];
      for (var rp = 0; rp < rpts.length; rp += 2) {
        var p0 = rpts[rp];
        var p1 = rpts[Math.min(rpts.length - 1, rp + 1)];
        var rtx = p1[0] - p0[0], rtz = p1[1] - p0[1];
        var rtl = Math.hypot(rtx, rtz) || 1;
        var rnx = -rtz / rtl, rnz = rtx / rtl;
        var side = rp % 4 === 0 ? 1 : -1;
        var rx = p0[0] + rnx * side * (rvObj.w * 0.44 + rand() * 1.2);
        var rz = p0[1] + rnz * side * (rvObj.w * 0.44 + rand() * 1.2);
        var ry = continent.getHeight(rx, rz);
        if (ry > 0.35) {
          reedSpots.push({ x: rx, y: ry, z: rz, s: 0.9 + rand() * 0.85, r: rand() * Math.PI * 2 });
        }
      }
    }

    var dummy = new THREE.Object3D();
    var col = new THREE.Color();

    // Build Sculpted Stratified Multi-Peak Mountain Batches (rock strata + bump + dynamic shadows!)
    function buildMountainBatch(spots, baseHex, capHex, mode) {
      if (!spots.length) return;
      var isMesa = mode === 'mesa';
      var mBaseGeo = buildSculptedPeakGeo(10.8, 15.6, 14, 7, isMesa, isMesa ? 2.1 : (mode === 'snow' ? 4.3 : 1.1), mode);
      var mShoulderGeo = buildSculptedPeakGeo(7.4, 10.2, 12, 5, isMesa, isMesa ? 5.2 : 3.4, mode);
      var rockOpts = {
        color: '#ffffff',
        vertexColors: true,
        gradientMap: getToonRamp(3),
        // v4.9.0: procedural rock Normal/Roughness/AO (from createContinentNature rock pack)
        map: (rockTexPack && rockTexPack.map) || null,
        bumpMap: (rockTexPack && rockTexPack.bumpMap) || null,
        bumpScale: 0.55,
        normalMap: (rockTexPack && rockTexPack.normalMap) || null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: (rockTexPack && rockTexPack.roughnessMap) || null,
      };
      var baseMat = new THREE.MeshToonMaterial(rockOpts);
      var shoulderMat = new THREE.MeshToonMaterial(rockOpts);

      var baseMesh = new THREE.InstancedMesh(mBaseGeo, baseMat, spots.length);
      var shMesh = new THREE.InstancedMesh(mShoulderGeo, shoulderMat, spots.length);
      baseMesh.castShadow = true; baseMesh.receiveShadow = true;
      shMesh.castShadow = true; shMesh.receiveShadow = true;
      shadowCasters.push(baseMesh, shMesh);

      spots.forEach(function (p, idx) {
        var j = 0.8 + ((idx * 37) % 100) / 100 * 0.44;
        var ph = p.h * j;
        var sx = p.s * (0.92 + ((idx * 17) % 100) / 100 * 0.28);
        var sz = p.s * (0.78 + ((idx * 53) % 100) / 100 * 0.34);
        dummy.position.set(p.x, p.y + (isMesa ? 3.8 : 5.1) * ph, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(sx, ph, sz);
        dummy.updateMatrix();
        baseMesh.setMatrixAt(idx, dummy.matrix);
        col.set('#ffffff').offsetHSL(0, 0, (rand() - 0.5) * 0.08);
        baseMesh.setColorAt(idx, col);

        dummy.position.set(p.x + Math.cos(p.r) * 4.0 * sx, p.y + (isMesa ? 2.4 : 2.9) * ph, p.z + Math.sin(p.r) * 4.0 * sz);
        dummy.rotation.set(0, p.r + 1.1, 0);
        dummy.scale.set(sx * 0.92, ph * 0.68, sz * 0.88);
        dummy.updateMatrix();
        shMesh.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0, 0, -0.03);
        shMesh.setColorAt(idx, col);
      });
      group.add(baseMesh, shMesh);
    }

    buildMountainBatch(peakSpots, '#9a9082', '#e4ddd0', 'rock');
    buildMountainBatch(snowPeakSpots, '#8593a3', '#f8fbff', 'snow');
    buildMountainBatch(mesaSpots, '#cc955e', '#eed3a6', 'mesa');

    // Broadleaf sunlit deciduous canopy groves with smooth wind sway & dynamic shadows!
    var treeBatches = [];
    function buildOakBatch(spots, crownHex, trunkHex) {
      if (!spots.length) return;
      var trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.20, 0.38, 1.85, 6), new THREE.MeshToonMaterial({ color: trunkHex, gradientMap: getToonRamp(3) }), spots.length);
      // v4.2.0: angled branch stub reaching into the canopy for a natural silhouette!
      var branch = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.16, 1.5, 5), new THREE.MeshToonMaterial({ color: trunkHex, gradientMap: getToonRamp(3) }), spots.length);
      var crownMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), windUniforms, 0.09, 1.65);
      var crownA = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.22, 1), crownMat, spots.length);
      var crownB = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.88, 1), crownMat, spots.length);
      var crownC = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.78, 0), crownMat, spots.length);
      // v4.2.0: fourth back puff + bright sunlit highlight puff for a lush rounded canopy!
      var crownD = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.72, 1), crownMat, spots.length);
      var crownE = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.58, 1), crownMat, spots.length);
      // v4.6.0: sixth soft low puff hugging the trunk so the canopy reads fuller & rounder!
      var crownF = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.66, 1), crownMat, spots.length);
      trunk.castShadow = true; crownA.castShadow = true; crownB.castShadow = true;
      crownA.receiveShadow = true;
      shadowCasters.push(trunk, crownA, crownB);
      spots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.72 * p.s, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        trunk.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(p.x, p.y + 2.15 * p.s, p.z);
        dummy.rotation.set(p.r * 0.3, p.r, 0);
        dummy.scale.set(p.s * 1.18, p.s * 0.92, p.s * 1.08);
        dummy.updateMatrix();
        crownA.setMatrixAt(idx, dummy.matrix);
        col.set(crownHex).offsetHSL((rand() - 0.5) * 0.06, (rand() - 0.5) * 0.09, (rand() - 0.5) * 0.11);
        crownA.setColorAt(idx, col);

        dummy.position.set(p.x + Math.cos(p.r) * 0.58 * p.s, p.y + 2.65 * p.s, p.z + Math.sin(p.r) * 0.58 * p.s);
        dummy.scale.set(p.s * 0.94, p.s * 0.84, p.s * 0.94);
        dummy.updateMatrix();
        crownB.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0.015, 0.04, 0.07);
        crownB.setColorAt(idx, col);

        dummy.position.set(p.x - Math.cos(p.r + 0.7) * 0.5 * p.s, p.y + 1.92 * p.s, p.z - Math.sin(p.r + 0.7) * 0.5 * p.s);
        dummy.scale.set(p.s * 0.88, p.s * 0.76, p.s * 0.88);
        dummy.updateMatrix();
        crownC.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(-0.01, -0.02, -0.09);
        crownC.setColorAt(idx, col);

        dummy.rotation.set(0.55, p.r + 0.6, 0.3);
        dummy.position.set(p.x + Math.cos(p.r + 0.6) * 0.35 * p.s, p.y + 1.55 * p.s, p.z + Math.sin(p.r + 0.6) * 0.35 * p.s);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        branch.setMatrixAt(idx, dummy.matrix);

        dummy.rotation.set(p.r * 0.4, p.r + 1.2, 0);
        dummy.position.set(p.x - Math.cos(p.r + 1.2) * 0.62 * p.s, p.y + 2.45 * p.s, p.z - Math.sin(p.r + 1.2) * 0.62 * p.s);
        dummy.scale.set(p.s * 0.9, p.s * 0.8, p.s * 0.9);
        dummy.updateMatrix();
        crownD.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0.01, 0.03, -0.04);
        crownD.setColorAt(idx, col);

        // Sunlit highlight puff riding high on the canopy crown!
        dummy.position.set(p.x + Math.cos(p.r + 2.4) * 0.3 * p.s, p.y + 2.95 * p.s, p.z + Math.sin(p.r + 2.4) * 0.3 * p.s);
        dummy.scale.set(p.s * 0.95, p.s * 0.78, p.s * 0.95);
        dummy.updateMatrix();
        crownE.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0.012, 0.05, 0.13);
        crownE.setColorAt(idx, col);

        // v4.6.0: soft low puff filling the gap between trunk and crown (darker shade)!
        dummy.rotation.set(0, p.r + 2.9, 0);
        dummy.position.set(p.x + Math.cos(p.r + 2.9) * 0.42 * p.s, p.y + 1.78 * p.s, p.z + Math.sin(p.r + 2.9) * 0.42 * p.s);
        dummy.scale.set(p.s * 0.92, p.s * 0.72, p.s * 0.92);
        dummy.updateMatrix();
        crownF.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(-0.008, -0.03, -0.11);
        crownF.setColorAt(idx, col);
      });
      group.add(trunk, branch, crownA, crownB, crownC, crownD, crownE, crownF);
      treeBatches.push({ count: spots.length, meshes: [trunk, branch, crownA, crownB, crownC, crownD, crownE, crownF], mult: 1 });
    }

    // Mediterranean Cypress Spires (elegant vertical accent in valleys & highlands!)
    function buildCypressBatch(spots, leafHex, trunkHex) {
      if (!spots.length) return;
      var trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.20, 1.4, 5), new THREE.MeshToonMaterial({ color: trunkHex, gradientMap: getToonRamp(3) }), spots.length);
      var bodyMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), windUniforms, 0.11, 1.85);
      var spire = new THREE.InstancedMesh(new THREE.ConeGeometry(0.68, 4.6, 8), bodyMat, spots.length);
      // v4.2.0: slim tapered tip tier so the spire ends in a graceful point!
      var tip = new THREE.InstancedMesh(new THREE.ConeGeometry(0.34, 1.7, 7), bodyMat, spots.length);
      spire.castShadow = true; spire.receiveShadow = true;
      shadowCasters.push(spire);
      spots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.65 * p.s, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        trunk.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, p.y + 3.05 * p.s, p.z);
        dummy.scale.set(p.s * 0.95, p.s * (0.95 + (idx % 3) * 0.15), p.s * 0.95);
        dummy.updateMatrix();
        spire.setMatrixAt(idx, dummy.matrix);
        col.set(leafHex).offsetHSL((rand() - 0.5) * 0.04, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08);
        spire.setColorAt(idx, col);
        var tipScaleY = p.s * (0.95 + (idx % 3) * 0.15);
        dummy.position.set(p.x, p.y + (3.05 + 2.3 * (0.95 + (idx % 3) * 0.15) + 0.62) * p.s, p.z);
        dummy.scale.set(p.s * 0.95, tipScaleY, p.s * 0.95);
        dummy.updateMatrix();
        tip.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0.008, 0.03, 0.05);
        tip.setColorAt(idx, col);
      });
      group.add(trunk, spire, tip);
      treeBatches.push({ count: spots.length, meshes: [trunk, spire, tip], mult: 1 });
    }

    // Authentic Desert & Oasis Date Palm Batch (chunky curved segmented trunk + drooping arching fronds!)
    function buildPalmBatch(spots, frondHex, trunkHex) {
      if (!spots.length) return;
      var segMat = new THREE.MeshToonMaterial({ color: trunkHex, gradientMap: getToonRamp(3) });
      var SEGS = 3;
      var segMeshes = [];
      for (var sg = 0; sg < SEGS; sg++) {
        var segGeo = new THREE.CylinderGeometry(0.30 - sg * 0.055, 0.37 - sg * 0.055, 1.28, 7);
        segGeo.translate(0, 0.64, 0);
        var segMesh = new THREE.InstancedMesh(segGeo, segMat, spots.length);
        segMesh.castShadow = true; segMesh.receiveShadow = true;
        segMeshes.push(segMesh);
        group.add(segMesh);
        shadowCasters.push(segMesh);
      }
      // One drooping arching frond: flattened tapered blade bent downward toward its tip!
      var fGeo = new THREE.ConeGeometry(0.54, 1.95, 5);
      fGeo.translate(0, 0.975, 0);
      fGeo.scale(1.0, 1.0, 0.30);
      var bendPos = fGeo.attributes.position;
      for (var bv = 0; bv < bendPos.count; bv++) {
        var by = bendPos.getY(bv);
        var bt = Math.max(0, Math.min(1, by / 1.9));
        bendPos.setZ(bv, bendPos.getZ(bv) + bt * bt * 1.15);
      }
      fGeo.computeVertexNormals();
      // v4.2.0: golden date clusters hanging under the crown!
      var dateMat = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3), emissive: '#7a4a08', emissiveIntensity: 0.25 });
      // v4.6.0: chunky crown bulb where the fronds sprout + rings on the trunk for texture!
      var crownBulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 8, 7), segMat, spots.length);
      crownBulb.castShadow = true;
      shadowCasters.push(crownBulb);
      group.add(crownBulb);
      var dates = new THREE.InstancedMesh(new THREE.SphereGeometry(0.30, 7, 6), dateMat, spots.length * 3);
      dates.castShadow = true;
      shadowCasters.push(dates);
      group.add(dates);
      var frondMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), windUniforms, 0.13, 2.0);
      // v4.6.0: second frond layer — shorter, brighter sunlit fronds riding above the main crown!
      var frondMat2 = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), windUniforms, 0.15, 2.2);
      var FRONDS = 8;
      var FRONDS2 = 5;
      var fronds = new THREE.InstancedMesh(fGeo, frondMat, spots.length * FRONDS);
      fronds.castShadow = true; fronds.receiveShadow = true;
      shadowCasters.push(fronds);
      group.add(fronds);
      var fronds2 = new THREE.InstancedMesh(fGeo, frondMat2, spots.length * FRONDS2);
      fronds2.castShadow = true; fronds2.receiveShadow = true;
      shadowCasters.push(fronds2);
      group.add(fronds2);
      var fi = 0;
      spots.forEach(function (p, idx) {
        var leanAng = p.r;
        var leanAmt = 0.16 + ((idx * 37) % 100) / 100 * 0.22;
        var leanX = Math.cos(leanAng) * leanAmt;
        var leanZ = Math.sin(leanAng) * leanAmt;
        var segH = 1.28;
        var curX = p.x, curZ = p.z, curY = p.y - 0.06;
        for (var sg2 = 0; sg2 < SEGS; sg2++) {
          dummy.position.set(curX, curY, curZ);
          dummy.rotation.order = 'YXZ';
          dummy.rotation.set(leanZ * sg2 * 0.55, p.r + sg2 * 0.35, -leanX * sg2 * 0.55);
          dummy.scale.setScalar(p.s);
          dummy.updateMatrix();
          segMeshes[sg2].setMatrixAt(idx, dummy.matrix);
          col.setScalar(sg2 % 2 === 0 ? 1.0 : 0.82);
          segMeshes[sg2].setColorAt(idx, col);
          var topOff = new THREE.Vector3(leanX * segH * (sg2 + 1) * 0.62, segH * (sg2 + 1) * 0.92, leanZ * segH * (sg2 + 1) * 0.62);
          topOff.applyAxisAngle(new THREE.Vector3(0, 1, 0), p.r + sg2 * 0.35);
          curX = p.x + topOff.x * p.s;
          curZ = p.z + topOff.z * p.s;
          curY = p.y - 0.06 + topOff.y * p.s;
        }
        dummy.rotation.order = 'XYZ';
        var crownX = curX, crownY = curY + 0.08, crownZ = curZ;
        // v4.6.0: crown bulb + trunk ring bands riding the lean!
        dummy.position.set(crownX, crownY - 0.10 * p.s, crownZ);
        dummy.scale.set(p.s * 1.15, p.s * 0.85, p.s * 1.15);
        dummy.updateMatrix();
        crownBulb.setMatrixAt(idx, dummy.matrix);
        col.setScalar(0.92);
        crownBulb.setColorAt(idx, col);
        for (var rg = 0; rg < 3; rg++) {
          var rgF = 0.30 + rg * 0.26;
          dummy.position.set(p.x + leanX * segH * 3 * 0.62 * rgF * p.s, p.y - 0.06 + segH * 3 * 0.92 * rgF * p.s, p.z + leanZ * segH * 3 * 0.62 * rgF * p.s);
          dummy.scale.set(p.s * (1.06 - rg * 0.10), p.s * 0.30, p.s * (1.06 - rg * 0.10));
          dummy.updateMatrix();
          segMeshes[rg].setColorAt(idx, col.setScalar(rg % 2 === 0 ? 0.78 : 1.0));
        }
        for (var k = 0; k < FRONDS; k++) {
          var fa = p.r + (k / FRONDS) * Math.PI * 2 + (idx % 3) * 0.12;
          var tilt = 1.30 + (k % 2) * 0.28;
          dummy.position.set(crownX, crownY, crownZ);
          dummy.rotation.order = 'YXZ';
          dummy.rotation.set(tilt, fa, 0);
          dummy.scale.set(p.s * 0.95, p.s * (0.92 + (k % 3) * 0.13), p.s);
          dummy.updateMatrix();
          fronds.setMatrixAt(fi, dummy.matrix);
          // v4.6.0: two-tone fronds — upper fronds sunlit-bright, lower ones deeper shade!
          col.set(frondHex).offsetHSL((rand() - 0.5) * 0.05, (rand() - 0.5) * 0.09, (k % 2 === 0 ? 0.07 : -0.08));
          fronds.setColorAt(fi, col);
          fi++;
        }
        // v4.6.0: shorter brighter sunlit fronds layering above the main crown!
        for (var k2 = 0; k2 < FRONDS2; k2++) {
          var fa2 = p.r + (k2 / FRONDS2) * Math.PI * 2 + 0.35;
          dummy.position.set(crownX, crownY + 0.16 * p.s, crownZ);
          dummy.rotation.order = 'YXZ';
          dummy.rotation.set(0.95 + (k2 % 2) * 0.18, fa2, 0);
          dummy.scale.set(p.s * 0.90, p.s * 0.76, p.s * 0.90);
          dummy.updateMatrix();
          fronds2.setMatrixAt(idx * FRONDS2 + k2, dummy.matrix);
          col.set(frondHex).offsetHSL((rand() - 0.5) * 0.04, 0.02, 0.12);
          fronds2.setColorAt(idx * FRONDS2 + k2, col);
        }
        dummy.rotation.order = 'XYZ';
        // v4.2.0: two golden date bunches tucked beneath the fronds! (+ v4.6.0 third bunch)
        for (var dk = 0; dk < 3; dk++) {
          var da = p.r + dk * 2.1 + 0.7;
          dummy.position.set(crownX + Math.cos(da) * 0.55 * p.s, crownY - 0.42 * p.s, crownZ + Math.sin(da) * 0.55 * p.s);
          dummy.scale.set(p.s * 0.9, p.s * 1.35, p.s * 0.9);
          dummy.updateMatrix();
          dates.setMatrixAt(idx * 3 + dk, dummy.matrix);
          col.set('#f2a51a').offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.1);
          dates.setColorAt(idx * 3 + dk, col);
        }
      });
      treeBatches.push({ count: spots.length, meshes: segMeshes, mult: 1 });
      treeBatches.push({ count: spots.length, meshes: [crownBulb], mult: 1 });
      treeBatches.push({ count: spots.length * 3, meshes: [dates], mult: 1 });
      treeBatches.push({ count: spots.length, meshes: [fronds], mult: FRONDS });
      treeBatches.push({ count: spots.length, meshes: [fronds2], mult: FRONDS2 });
    }

    function buildTreeBatch(spots, crownHex, trunkHex, snowFrost) {
      if (!spots.length) return;
      var trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.20, 0.32, 1.5, 5), new THREE.MeshToonMaterial({ color: trunkHex, gradientMap: getToonRamp(3) }), spots.length);
      var boughMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), windUniforms, 0.08, 1.45);
      var cLow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.42, 2.15, 8), boughMat, spots.length);
      var cMid = new THREE.InstancedMesh(new THREE.ConeGeometry(1.10, 1.95, 8), boughMat, spots.length);
      var cTop = new THREE.InstancedMesh(new THREE.ConeGeometry(0.74, 1.65, 7), boughMat, spots.length);
      // v4.2.0: fourth slim tip tier + frosty snow cap for snowy pines!
      var cTip = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 1.15, 7), boughMat, spots.length);
      var snowCap = snowFrost ? new THREE.InstancedMesh(new THREE.ConeGeometry(0.52, 0.85, 7), new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), spots.length) : null;
      trunk.castShadow = true; cLow.castShadow = true; cMid.castShadow = true; cTop.castShadow = true;
      cLow.receiveShadow = true;
      shadowCasters.push(trunk, cLow, cMid, cTop);
      spots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.62 * p.s, p.z);
        dummy.rotation.set(Math.sin(p.r) * 0.055, p.r, Math.cos(p.r) * 0.055);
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

        dummy.position.set(p.x, p.y + 3.62 * p.s, p.z);
        dummy.updateMatrix();
        cTop.setMatrixAt(idx, dummy.matrix);
        if (snowFrost) col.set('#dcebf2').offsetHSL(0, 0, (rand() - 0.5) * 0.06);
        else col.offsetHSL(0, 0, 0.06);
        cTop.setColorAt(idx, col);

        // v4.2.0: slim tip tier crowning every pine! (+ v4.6.0 warmer sunlit tip)
        dummy.position.set(p.x, p.y + 4.42 * p.s, p.z);
        dummy.updateMatrix();
        cTip.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0.012, 0.05, 0.09);
        cTip.setColorAt(idx, col);

        // v4.2.0: crisp white snow cap resting on the tip of snowy pines!
        if (snowCap) {
          dummy.position.set(p.x, p.y + 4.72 * p.s, p.z);
          dummy.updateMatrix();
          snowCap.setMatrixAt(idx, dummy.matrix);
          col.set('#ffffff').offsetHSL(0, 0, (rand() - 0.5) * 0.04);
          snowCap.setColorAt(idx, col);
        }
      });
      group.add(trunk, cLow, cMid, cTop, cTip);
      if (snowCap) group.add(snowCap);
      var pineMeshes = [trunk, cLow, cMid, cTop, cTip];
      if (snowCap) pineMeshes.push(snowCap);
      treeBatches.push({ count: spots.length, meshes: pineMeshes, mult: 1 });
    }

    buildTreeBatch(pineSpots, '#2e6f3d', '#684b34', false);
    buildTreeBatch(pineSpots, '#22b34f', '#8c5a32', false);
    buildOakBatch(oakSpots, '#58d640', '#966238');
    buildCypressBatch(cypressSpots, '#21a862', '#7a4d2c');
    buildTreeBatch(snowPineSpots, '#36b5a5', '#735036', true);
    buildPalmBatch(palmSpots, '#2f9e3e', '#b57b42');

    // 3D Swaying Grass Tufts (density scaled live by Low / Medium / High / Ultra!)
    var grassMesh = null;
    if (grassSpots.length) {
      var gGeo = buildGrassTuftGeo();
      var gMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3), side: THREE.DoubleSide }), windUniforms, 0.34, 2.35);
      grassMesh = new THREE.InstancedMesh(gGeo, gMat, grassSpots.length);
      grassSpots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.02, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(p.s, p.s * (0.8 + rand() * 0.5), p.s);
        dummy.updateMatrix();
        grassMesh.setMatrixAt(idx, dummy.matrix);
        if (p.b === 1) col.set('#c2a15a').offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.1);
        else if (p.b === 2) col.set('#5d8a3c').offsetHSL((rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.1);
        else col.set('#4da33a').offsetHSL((rand() - 0.5) * 0.06, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.11);
        grassMesh.setColorAt(idx, col);
      });
      group.add(grassMesh);
    }

    // Colorful Meadow Wildflower Blossoms
    var flowersMesh = null;
    if (flowerSpots.length) {
      var flGeo = new THREE.DodecahedronGeometry(0.28, 0);
      var flMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), windUniforms, 0.28, 2.2);
      flowersMesh = new THREE.InstancedMesh(flGeo, flMat, flowerSpots.length);
      var palette = ['#fff6cc', '#ffd140', '#ff6e7f', '#b28dff', '#7cd6ff'];
      flowerSpots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.82 * p.s, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(p.s, p.s * 0.72, p.s);
        dummy.updateMatrix();
        flowersMesh.setMatrixAt(idx, dummy.matrix);
        col.set(palette[idx % palette.length]);
        flowersMesh.setColorAt(idx, col);
      });
      group.add(flowersMesh);
    }

    // Tall Swaying Riverbank Reeds & Cattails
    var reedsMesh = null;
    if (reedSpots.length) {
      var rdGeo = buildGrassTuftGeo();
      var rdMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3), side: THREE.DoubleSide }), windUniforms, 0.42, 2.55);
      reedsMesh = new THREE.InstancedMesh(rdGeo, rdMat, reedSpots.length);
      reedSpots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.04, p.z);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(p.s * 1.15, p.s * 2.15, p.s * 1.15);
        dummy.updateMatrix();
        reedsMesh.setMatrixAt(idx, dummy.matrix);
        col.set('#3f7d2e').offsetHSL((rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.08);
        reedsMesh.setColorAt(idx, col);
      });
      group.add(reedsMesh);
    }

    // Soft Ground Contact Shadow Discs under every tree/palm/shrub (single lean draw call!)
    var shInst = null;
    var allShadowSpots = pineSpots.concat(oakSpots, cypressSpots, snowPineSpots, palmSpots, shrubSpots);
    if (allShadowSpots.length && global.TextureFactory && global.TextureFactory.createContactShadowTexture) {
      var shTex = global.TextureFactory.createContactShadowTexture();
      var shPlaneGeo = new THREE.PlaneGeometry(3.4, 3.4);
      shPlaneGeo.rotateX(-Math.PI / 2);
      var shPlaneMat = new THREE.MeshBasicMaterial({
        map: shTex,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      shInst = new THREE.InstancedMesh(shPlaneGeo, shPlaneMat, allShadowSpots.length);
      allShadowSpots.forEach(function (p, idx) {
        dummy.position.set(p.x - 0.35 * p.s, p.y + 0.14, p.z - 0.28 * p.s);
        dummy.rotation.set(0, p.r, 0);
        dummy.scale.set(p.s * 1.05, 1, p.s * 1.05);
        dummy.updateMatrix();
        shInst.setMatrixAt(idx, dummy.matrix);
      });
      group.add(shInst);
    }

    if (shrubSpots.length) {
      var shMat = attachWindSway(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), windUniforms, 0.08, 1.8);
      var shrubs = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.75, 1), shMat, shrubSpots.length);
      shrubs.castShadow = true; shrubs.receiveShadow = true;
      shadowCasters.push(shrubs);
      // v4.2.0: lighter top-knot layer + tiny red berries for a lush garden feel!
      var shrubTops = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.52, 1), shMat, shrubSpots.length);
      shrubTops.castShadow = true;
      // v4.7.0: sun-kissed third crown puff so shrubs read lush & rounded!
      var shrubCrowns = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.36, 1), shMat, shrubSpots.length);
      shrubCrowns.castShadow = true;
      var berries = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5), new THREE.MeshToonMaterial({ color: '#e83a4a', gradientMap: getToonRamp(3), emissive: '#5a0a12', emissiveIntensity: 0.3 }), shrubSpots.length * 3);
      shrubSpots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.3 * p.s, p.z);
        dummy.rotation.set(p.r * 0.2, p.r, 0);
        dummy.scale.set(p.s * 1.25, p.s * 0.65, p.s * 1.15);
        dummy.updateMatrix();
        shrubs.setMatrixAt(idx, dummy.matrix);
        col.set('#2f9e3e').offsetHSL((rand() - 0.5) * 0.06, 0, (rand() - 0.5) * 0.08);
        shrubs.setColorAt(idx, col);
        dummy.position.set(p.x + Math.cos(p.r) * 0.25 * p.s, p.y + 0.62 * p.s, p.z + Math.sin(p.r) * 0.25 * p.s);
        dummy.scale.set(p.s * 1.1, p.s * 0.6, p.s * 1.0);
        dummy.updateMatrix();
        shrubTops.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0.01, 0.04, 0.1);
        shrubTops.setColorAt(idx, col);
        dummy.position.set(p.x - Math.cos(p.r) * 0.18 * p.s, p.y + 0.86 * p.s, p.z - Math.sin(p.r) * 0.18 * p.s);
        dummy.scale.set(p.s * 0.95, p.s * 0.55, p.s * 0.9);
        dummy.updateMatrix();
        shrubCrowns.setMatrixAt(idx, dummy.matrix);
        col.offsetHSL(0.015, 0.05, 0.09);
        shrubCrowns.setColorAt(idx, col);
        dummy.rotation.set(0, p.r, 0);
        for (var bk = 0; bk < 3; bk++) {
          var ba = p.r + bk * 2.1 + 0.4;
          dummy.position.set(p.x + Math.cos(ba) * 0.62 * p.s, p.y + (0.42 + bk * 0.12) * p.s, p.z + Math.sin(ba) * 0.62 * p.s);
          dummy.scale.setScalar(p.s);
          dummy.updateMatrix();
          berries.setMatrixAt(idx * 3 + bk, dummy.matrix);
        }
      });
      group.add(shrubs, shrubTops, shrubCrowns, berries);
    }

    if (rockSpots.length) {
      // v4.10.0: scattered rocks get the strata height as displacement (High/Ultra) so their silhouettes look carved, not smooth blobs
      var rockMat = new THREE.MeshToonMaterial({
        color: '#ffffff', gradientMap: getToonRamp(3),
        map: (rockTexPack && rockTexPack.map) || null,
        bumpMap: (rockTexPack && rockTexPack.bumpMap) || null,
        bumpScale: 0.5,
        normalMap: (rockTexPack && rockTexPack.normalMap) || null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: (rockTexPack && rockTexPack.roughnessMap) || null,
        displacementMap: (rockTexPack && rockTexPack.displacementMap) || null,
        displacementScale: 0,
        displacementBias: -0.15,
      });
      if (global.WorldBuilder) global.WorldBuilder.registerDisplacementMat(rockMat, 0.45);
      var rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.22, 0), rockMat, rockSpots.length);
      rocks.castShadow = true; rocks.receiveShadow = true;
      shadowCasters.push(rocks);
      rockSpots.forEach(function (p, idx) {
        dummy.position.set(p.x, p.y + 0.25, p.z);
        dummy.rotation.set(p.r * 0.5, p.r, p.r * 0.3);
        dummy.scale.set(p.s * 1.25, p.s * 0.6, p.s * 1.05);
        dummy.updateMatrix();
        rocks.setMatrixAt(idx, dummy.matrix);
        col.set('#b3a58f').offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.14);
        rocks.setColorAt(idx, col);
      });
      group.add(rocks);
    }

    // v4.11.0: Cave meshes — instanced rocky arch (two pillars + lintel) + dark mouth + glowing crystals
    var caveArchMesh = null, caveMouthMesh = null, caveCrystalMesh = null;
    var caveMats = [];
    (function buildCaves() {
      if (!caveSpots.length) return;
      var rockHexes = ['#54432f', '#463827', '#5f4c36', '#3a2f24'];
      var mouthHexes = ['#14100d', '#1c1712', '#100d0a'];
      var crysHexes = ['#0284c7', '#0891b2', '#d97706', '#16a34a'];
      var archGeo = new THREE.BoxGeometry(1, 1, 1);
      var mouthGeo = new THREE.PlaneGeometry(2.9, 3.0);
      var crysGeo = new THREE.OctahedronGeometry(0.34, 0);
      var total = caveSpots.length;
      caveArchMesh = new THREE.InstancedMesh(archGeo, new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), total * 3);
      caveMouthMesh = new THREE.InstancedMesh(mouthGeo, new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3) }), total);
      caveCrystalMesh = new THREE.InstancedMesh(crysGeo, new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: getToonRamp(3), emissive: '#0a2e3d', emissiveIntensity: 0.7 }), total * 2);
      caveMats.push(caveArchMesh.material, caveMouthMesh.material, caveCrystalMesh.material);
      caveArchMesh.frustumCulled = false; caveMouthMesh.frustumCulled = false; caveCrystalMesh.frustumCulled = false;
      caveArchMesh.receiveShadow = true; caveArchMesh.castShadow = true;
      caveMouthMesh.receiveShadow = false;
      shadowCasters.push(caveArchMesh);
      var ci = 0, mi = 0, ki = 0;
      for (var n = 0; n < total; n++) {
        var cp = caveSpots[n];
        var sc = cp.s;
        var fx = Math.sin(cp.r), fz = Math.cos(cp.r);
        var rx2 = Math.cos(cp.r), rz2 = -Math.sin(cp.r);
        // left pillar
        dummy.position.set(cp.x - rx2 * 1.85 * sc, cp.y + 1.75 * sc, cp.z - rz2 * 1.85 * sc);
        dummy.rotation.set(0.04, cp.r, 0.03);
        dummy.scale.set(1.35 * sc, 3.5 * sc, 1.55 * sc);
        dummy.updateMatrix();
        caveArchMesh.setMatrixAt(ci, dummy.matrix);
        col.set(rockHexes[n % rockHexes.length]).offsetHSL(0, 0, (rand() - 0.5) * 0.05);
        caveArchMesh.setColorAt(ci, col); ci++;
        // right pillar
        dummy.position.set(cp.x + rx2 * 1.85 * sc, cp.y + 1.75 * sc, cp.z + rz2 * 1.85 * sc);
        dummy.rotation.set(-0.03, cp.r, -0.04);
        dummy.scale.set(1.35 * sc, 3.5 * sc, 1.55 * sc);
        dummy.updateMatrix();
        caveArchMesh.setMatrixAt(ci, dummy.matrix);
        col.set(rockHexes[(n + 1) % rockHexes.length]).offsetHSL(0, 0, (rand() - 0.5) * 0.05);
        caveArchMesh.setColorAt(ci, col); ci++;
        // lintel
        dummy.position.set(cp.x, cp.y + 3.55 * sc, cp.z);
        dummy.rotation.set(0, cp.r, 0);
        dummy.scale.set(5.3 * sc, 0.95 * sc, 1.7 * sc);
        dummy.updateMatrix();
        caveArchMesh.setMatrixAt(ci, dummy.matrix);
        col.set(rockHexes[(n + 2) % rockHexes.length]).offsetHSL(0, 0, (rand() - 0.5) * 0.05);
        caveArchMesh.setColorAt(ci, col); ci++;
        // dark mouth plane slightly behind the arch front
        dummy.position.set(cp.x - fx * 0.4 * sc, cp.y + 1.55 * sc, cp.z - fz * 0.4 * sc);
        dummy.rotation.set(0, cp.r, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        caveMouthMesh.setMatrixAt(mi, dummy.matrix);
        col.set(mouthHexes[n % mouthHexes.length]);
        caveMouthMesh.setColorAt(mi, col); mi++;
        // two glowing crystals flanking the mouth
        for (var cside = -1; cside <= 1; cside += 2) {
          dummy.position.set(cp.x + rx2 * 3.0 * sc * cside + fx * 1.25 * sc, cp.y + 0.85 * sc, cp.z + rz2 * 3.0 * sc * cside + fz * 1.25 * sc);
          dummy.rotation.set(rand() * 0.6, cp.r + rand(), rand() * 0.6);
          var cs2 = sc * (1.7 + rand() * 0.7);
          dummy.scale.set(cs2, cs2 * 1.7, cs2);
          dummy.updateMatrix();
          caveCrystalMesh.setMatrixAt(ki, dummy.matrix);
          col.set(crysHexes[(n + (cside > 0 ? 1 : 0)) % crysHexes.length]);
          caveCrystalMesh.setColorAt(ki, col); ki++;
        }
      }
      caveArchMesh.instanceMatrix.needsUpdate = true;
      caveMouthMesh.instanceMatrix.needsUpdate = true;
      caveCrystalMesh.instanceMatrix.needsUpdate = true;
      if (caveArchMesh.instanceColor) caveArchMesh.instanceColor.needsUpdate = true;
      if (caveMouthMesh.instanceColor) caveMouthMesh.instanceColor.needsUpdate = true;
      if (caveCrystalMesh.instanceColor) caveCrystalMesh.instanceColor.needsUpdate = true;
      group.add(caveArchMesh);
      group.add(caveMouthMesh);
      group.add(caveCrystalMesh);
      // rocky mound crowning each cave arch
      var caveTopMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.7, 0), caveArchMesh.material, total);
      caveTopMesh.frustumCulled = false;
      caveTopMesh.castShadow = true;
      caveTopMesh.receiveShadow = true;
      shadowCasters.push(caveTopMesh);
      for (var tn = 0; tn < total; tn++) {
        var tp = caveSpots[tn];
        dummy.position.set(tp.x, tp.y + 3.95 * tp.s, tp.z);
        dummy.rotation.set(0.15, tp.r, 0.1);
        dummy.scale.set(2.05 * tp.s, 0.8 * tp.s, 1.1 * tp.s);
        dummy.updateMatrix();
        caveTopMesh.setMatrixAt(tn, dummy.matrix);
        col.set(rockHexes[tn % rockHexes.length]).offsetHSL(0, 0, 0.03);
        caveTopMesh.setColorAt(tn, col);
      }
      caveTopMesh.instanceMatrix.needsUpdate = true;
      if (caveTopMesh.instanceColor) caveTopMesh.instanceColor.needsUpdate = true;
      group.add(caveTopMesh);
    })();

    // v4.11.0: Animal meshes — cartoon low-poly instanced parts with gentle idle bob (mobile-friendly)
    var animalMeshes = [];
    var animalData = [];
    function buildAnimalPart(geo, hex, spots, placeFn) {
      if (!spots.length) return null;
      var m = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ color: hex, gradientMap: getToonRamp(3) }), spots.length);
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.castShadow = true;
      shadowCasters.push(m);
      for (var i = 0; i < spots.length; i++) {
        var sp = spots[i];
        var d = placeFn(sp);
        dummy.position.set(d.px, d.py, d.pz);
        if (d.yawMode === 'rz') dummy.rotation.set(0, sp.r, d.rx || 0);
        else dummy.rotation.set(d.rx || 0, sp.r, d.rz || 0);
        dummy.scale.set(d.sx, d.sy, d.sz);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      group.add(m);
      animalMeshes.push(m);
      return m;
    }
    function animalBase(sp) {
      return { x: sp.x, y: sp.y, z: sp.z, r: sp.r, s: sp.s, ph: sp.ph };
    }
    // --- Gazelle: slim body, short neck, head with horns, 4 thin legs, ears, tail ---
    (function buildGazelles() {
      var spots = gazelleSpots;
      if (!spots.length) return;
      var bodyHex = '#9c6224', bellyHex = '#cfa96f', darkHex = '#4a2f16', hornHex = '#d9c9a3';
      var body = buildAnimalPart(new THREE.SphereGeometry(0.62, 9, 7), bodyHex, spots, function (sp) {
        return { px: sp.x, py: sp.y + 1.05 * sp.s, pz: sp.z, sx: sp.s * 0.78, sy: sp.s * 0.72, sz: sp.s * 1.45 };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.5, 8, 6), bellyHex, spots, function (sp) {
        return { px: sp.x, py: sp.y + 0.92 * sp.s, pz: sp.z, sx: sp.s * 0.6, sy: sp.s * 0.5, sz: sp.s * 1.25 };
      });
      buildAnimalPart(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 6), bodyHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + fx * 0.78 * sp.s, py: sp.y + 1.55 * sp.s, pz: sp.z + fz * 0.78 * sp.s, rx: 0.5, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.3, 8, 6), bodyHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + fx * 1.12 * sp.s, py: sp.y + 2.0 * sp.s, pz: sp.z + fz * 1.12 * sp.s, sx: sp.s * 0.8, sy: sp.s * 0.75, sz: sp.s * 1.15 };
      });
      buildAnimalPart(new THREE.ConeGeometry(0.07, 0.85, 5), hornHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 1.0 * sp.s + rx2 * 0.14 * sp.s, py: sp.y + 2.55 * sp.s, pz: sp.z + fz * 1.0 * sp.s + rz2 * 0.14 * sp.s, rx: -0.35, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.ConeGeometry(0.07, 0.85, 5), hornHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 1.0 * sp.s - rx2 * 0.14 * sp.s, py: sp.y + 2.55 * sp.s, pz: sp.z + fz * 1.0 * sp.s - rz2 * 0.14 * sp.s, rx: -0.35, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 5), darkHex, spots, function (sp) {
        var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r), fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + rx2 * 0.34 * sp.s + fx * 0.55 * sp.s, py: sp.y + 0.48 * sp.s, pz: sp.z + rz2 * 0.34 * sp.s + fz * 0.55 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 5), darkHex, spots, function (sp) {
        var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r), fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x - rx2 * 0.34 * sp.s + fx * 0.55 * sp.s, py: sp.y + 0.48 * sp.s, pz: sp.z - rz2 * 0.34 * sp.s + fz * 0.55 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 5), darkHex, spots, function (sp) {
        var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r), fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + rx2 * 0.34 * sp.s - fx * 0.55 * sp.s, py: sp.y + 0.48 * sp.s, pz: sp.z + rz2 * 0.34 * sp.s - fz * 0.55 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 5), darkHex, spots, function (sp) {
        var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r), fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x - rx2 * 0.34 * sp.s - fx * 0.55 * sp.s, py: sp.y + 0.48 * sp.s, pz: sp.z - rz2 * 0.34 * sp.s - fz * 0.55 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.13, 6, 5), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x - fx * 0.92 * sp.s, py: sp.y + 1.2 * sp.s, pz: sp.z - fz * 0.92 * sp.s, sx: sp.s, sy: sp.s * 1.6, sz: sp.s };
      });
      var ad = { kind: 'gazelle', body: body, spots: spots.map(animalBase), h: 1.05 };
      animalData.push(ad);
    })();
    // --- Giraffe: big body, long neck, ossicones, spotted patches, long legs, tail ---
    (function buildGiraffes() {
      var spots = giraffeSpots;
      if (!spots.length) return;
      var bodyHex = '#b5791d', darkHex = '#6e4510', spotHex = '#7a521a';
      var body = buildAnimalPart(new THREE.SphereGeometry(0.85, 10, 8), bodyHex, spots, function (sp) {
        return { px: sp.x, py: sp.y + 2.3 * sp.s, pz: sp.z, sx: sp.s * 0.85, sy: sp.s * 0.85, sz: sp.s * 1.5 };
      });
      buildAnimalPart(new THREE.CylinderGeometry(0.24, 0.42, 2.6, 7), bodyHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + fx * 1.05 * sp.s, py: sp.y + 3.75 * sp.s, pz: sp.z + fz * 1.05 * sp.s, rx: 0.42, yawMode: 'rz', sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.42, 9, 7), bodyHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + fx * 1.42 * sp.s, py: sp.y + 4.95 * sp.s, pz: sp.z + fz * 1.42 * sp.s, sx: sp.s * 0.85, sy: sp.s * 0.8, sz: sp.s * 1.2 };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.11, 6, 5), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 1.35 * sp.s + rx2 * 0.18 * sp.s, py: sp.y + 5.38 * sp.s, pz: sp.z + fz * 1.35 * sp.s + rz2 * 0.18 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.11, 6, 5), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 1.35 * sp.s - rx2 * 0.18 * sp.s, py: sp.y + 5.38 * sp.s, pz: sp.z + fz * 1.35 * sp.s - rz2 * 0.18 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.3, 7, 6), spotHex, spots, function (sp) {
        var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + rx2 * 0.68 * sp.s, py: sp.y + 2.45 * sp.s, pz: sp.z + rz2 * 0.68 * sp.s, sx: sp.s * 0.5, sy: sp.s * 0.9, sz: sp.s * 1.1 };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.3, 7, 6), spotHex, spots, function (sp) {
        var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x - rx2 * 0.68 * sp.s, py: sp.y + 2.4 * sp.s, pz: sp.z - rz2 * 0.68 * sp.s, sx: sp.s * 0.5, sy: sp.s * 0.9, sz: sp.s * 1.0 };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.26, 7, 6), spotHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + fx * 1.05 * sp.s, py: sp.y + 4.1 * sp.s, pz: sp.z + fz * 1.05 * sp.s, sx: sp.s * 0.7, sy: sp.s * 1.0, sz: sp.s * 0.7 };
      });
      var legOffs = [[0.45, 0.8], [-0.45, 0.8], [0.45, -0.8], [-0.45, -0.8]];
      for (var li2 = 0; li2 < 4; li2++) {
        (function (off) {
          buildAnimalPart(new THREE.CylinderGeometry(0.11, 0.15, 2.05, 6), bodyHex, spots, function (sp) {
            var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r), fx = Math.sin(sp.r), fz = Math.cos(sp.r);
            return { px: sp.x + rx2 * off[0] * sp.s + fx * off[1] * sp.s, py: sp.y + 1.02 * sp.s, pz: sp.z + rz2 * off[0] * sp.s + fz * off[1] * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
          });
        })(legOffs[li2]);
      }
      buildAnimalPart(new THREE.CylinderGeometry(0.05, 0.09, 1.5, 5), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x - fx * 1.3 * sp.s, py: sp.y + 1.9 * sp.s, pz: sp.z - fz * 1.3 * sp.s, rx: 0.3, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      var ad = { kind: 'giraffe', body: body, spots: spots.map(animalBase), h: 2.3 };
      animalData.push(ad);
    })();
    // --- Elephant: huge body, trunk, big ears, tusks, thick legs ---
    (function buildElephants() {
      var spots = elephantSpots;
      if (!spots.length) return;
      var bodyHex = '#5f6b78', darkHex = '#3f4852', tuskHex = '#e3d5ae';
      var body = buildAnimalPart(new THREE.SphereGeometry(1.15, 11, 9), bodyHex, spots, function (sp) {
        return { px: sp.x, py: sp.y + 1.9 * sp.s, pz: sp.z, sx: sp.s * 0.95, sy: sp.s * 0.92, sz: sp.s * 1.35 };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.78, 10, 8), bodyHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + fx * 1.45 * sp.s, py: sp.y + 2.15 * sp.s, pz: sp.z + fz * 1.45 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.CylinderGeometry(0.13, 0.22, 1.7, 7), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x + fx * 2.1 * sp.s, py: sp.y + 1.55 * sp.s, pz: sp.z + fz * 2.1 * sp.s, rx: 0.25, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.62, 9, 7), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 1.3 * sp.s + rx2 * 0.72 * sp.s, py: sp.y + 2.2 * sp.s, pz: sp.z + fz * 1.3 * sp.s + rz2 * 0.72 * sp.s, sx: sp.s * 0.28, sy: sp.s * 1.05, sz: sp.s * 1.1 };
      });
      buildAnimalPart(new THREE.SphereGeometry(0.62, 9, 7), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 1.3 * sp.s - rx2 * 0.72 * sp.s, py: sp.y + 2.2 * sp.s, pz: sp.z + fz * 1.3 * sp.s - rz2 * 0.72 * sp.s, sx: sp.s * 0.28, sy: sp.s * 1.05, sz: sp.s * 1.1 };
      });
      buildAnimalPart(new THREE.ConeGeometry(0.09, 0.85, 6), tuskHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 2.0 * sp.s + rx2 * 0.42 * sp.s, py: sp.y + 1.75 * sp.s, pz: sp.z + fz * 2.0 * sp.s + rz2 * 0.42 * sp.s, rx: 2.5, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      buildAnimalPart(new THREE.ConeGeometry(0.09, 0.85, 6), tuskHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r), rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r);
        return { px: sp.x + fx * 2.0 * sp.s - rx2 * 0.42 * sp.s, py: sp.y + 1.75 * sp.s, pz: sp.z + fz * 2.0 * sp.s - rz2 * 0.42 * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      var legOffs = [[0.62, 0.85], [-0.62, 0.85], [0.62, -0.85], [-0.62, -0.85]];
      for (var li3 = 0; li3 < 4; li3++) {
        (function (off) {
          buildAnimalPart(new THREE.CylinderGeometry(0.24, 0.3, 1.5, 7), bodyHex, spots, function (sp) {
            var rx2 = Math.cos(sp.r), rz2 = -Math.sin(sp.r), fx = Math.sin(sp.r), fz = Math.cos(sp.r);
            return { px: sp.x + rx2 * off[0] * sp.s + fx * off[1] * sp.s, py: sp.y + 0.75 * sp.s, pz: sp.z + rz2 * off[0] * sp.s + fz * off[1] * sp.s, sx: sp.s, sy: sp.s, sz: sp.s };
          });
        })(legOffs[li3]);
      }
      buildAnimalPart(new THREE.CylinderGeometry(0.06, 0.1, 1.3, 5), darkHex, spots, function (sp) {
        var fx = Math.sin(sp.r), fz = Math.cos(sp.r);
        return { px: sp.x - fx * 1.5 * sp.s, py: sp.y + 1.7 * sp.s, pz: sp.z - fz * 1.5 * sp.s, rx: 0.3, sx: sp.s, sy: sp.s, sz: sp.s };
      });
      var ad = { kind: 'elephant', body: body, spots: spots.map(animalBase), h: 1.9 };
      animalData.push(ad);
    })();

    function setQuality(cfg) {
      var td = (cfg && typeof cfg.treeDensity === 'number') ? cfg.treeDensity : 1.0;
      for (var ti = 0; ti < treeBatches.length; ti++) {
        var tb = treeBatches[ti];
        var visN = Math.max(0, Math.floor(tb.count * td));
        for (var mi = 0; mi < tb.meshes.length; mi++) {
          tb.meshes[mi].count = visN * tb.mult;
          tb.meshes[mi].visible = visN > 0;
        }
      }
      if (shInst) {
        shInst.count = Math.floor(allShadowSpots.length * td);
        shInst.visible = shInst.count > 0;
      }
      if (grassMesh) {
        grassMesh.count = Math.floor(grassSpots.length * cfg.grassDensity);
        grassMesh.visible = grassMesh.count > 0;
      }
      if (flowersMesh) {
        flowersMesh.count = Math.floor(flowerSpots.length * cfg.flowerDensity);
        flowersMesh.visible = flowersMesh.count > 0;
      }
      if (reedsMesh) {
        reedsMesh.count = Math.floor(reedSpots.length * cfg.reedDensity);
        reedsMesh.visible = reedsMesh.count > 0;
      }
      windUniforms.uWindStrength.value = cfg.windStrength;
      windUniforms.uSSS.value = (cfg && typeof cfg.sssStrength === 'number') ? cfg.sssStrength : 0.0;
      for (var i = 0; i < shadowCasters.length; i++) {
        shadowCasters[i].castShadow = !!cfg.envShadows;
      }
    }

    return {
      group: group,
      caveSpots: caveSpots,
      gazelleSpots: gazelleSpots,
      giraffeSpots: giraffeSpots,
      elephantSpots: elephantSpots,
      update: function (clockT, sunDirVec) {
        windUniforms.uWindTime.value = clockT; if (sunDirVec) windUniforms.uSunDirW.value.copy(sunDirVec);
        // v4.11.0: gentle idle bob for animals (cheap — only body parts near camera via full recount every frame on 1200 instances is fine at 60fps mobile)
        for (var ai2 = 0; ai2 < animalData.length; ai2++) {
          var ad2 = animalData[ai2];
          if (!ad2.body) continue;
          var dirty = false;
          for (var aj = 0; aj < ad2.spots.length; aj++) {
            var asp = ad2.spots[aj];
            var bob = Math.sin(clockT * 1.4 + asp.ph) * 0.05 * asp.s;
            dummy.position.set(asp.x, asp.y + ad2.h * asp.s + bob, asp.z);
            dummy.rotation.set(0, asp.r, 0);
            dummy.scale.set(asp.s * (ad2.kind === 'gazelle' ? 0.78 : ad2.kind === 'giraffe' ? 0.85 : 0.95), asp.s * (ad2.kind === 'gazelle' ? 0.72 : ad2.kind === 'giraffe' ? 0.85 : 0.92), asp.s * (ad2.kind === 'gazelle' ? 1.45 : ad2.kind === 'giraffe' ? 1.5 : 1.35));
            dummy.updateMatrix();
            ad2.body.setMatrixAt(aj, dummy.matrix);
            dirty = true;
          }
          if (dirty) ad2.body.instanceMatrix.needsUpdate = true;
        }
      },
      setQuality: setQuality,
      getCounts: function () {
        return {
          mountains: peakSpots.length + snowPeakSpots.length + mesaSpots.length,
          trees: pineSpots.length + oakSpots.length + cypressSpots.length + snowPineSpots.length + palmSpots.length,
          treesVisible: (treeBatches.length ? treeBatches.reduce(function (s, tb) { return s + (tb.mult === 1 ? tb.meshes[0].count : 0); }, 0) : 0),
          pine: pineSpots.length,
          oak: oakSpots.length,
          cypress: cypressSpots.length,
          snowPine: snowPineSpots.length,
          palm: palmSpots.length,
          grassTotal: grassSpots.length,
          grassVisible: grassMesh ? grassMesh.count : 0,
          flowersTotal: flowerSpots.length,
          flowersVisible: flowersMesh ? flowersMesh.count : 0,
          reedsTotal: reedSpots.length,
          reedsVisible: reedsMesh ? reedsMesh.count : 0,
          rocks: rockSpots.length,
          shrubs: shrubSpots.length,
          caves: caveSpots.length,
          gazelles: gazelleSpots.length,
          giraffes: giraffeSpots.length,
          elephants: elephantSpots.length,
          animals: gazelleSpots.length + giraffeSpots.length + elephantSpots.length,
        };
      },
    };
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
      stone: new THREE.MeshToonMaterial({
        map: texPack.stone.map,
        bumpMap: texPack.stone.bumpMap,
        bumpScale: 0.55,
        normalMap: texPack.stone.normalMap || null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: texPack.stone.roughnessMap || null,
        roughness: 0.92,
        metalness: 0.0,
        color: '#f2f5ff',
        gradientMap: getToonRamp(3),
      }),
      sandstone: new THREE.MeshToonMaterial({
        map: texPack.sandstone.map,
        bumpMap: texPack.sandstone.bumpMap,
        bumpScale: 0.55,
        normalMap: texPack.sandstone.normalMap || null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: texPack.sandstone.roughnessMap || null,
        roughness: 0.95,
        metalness: 0.0,
        color: '#ffe4b3',
        gradientMap: getToonRamp(3),
      }),
      slate: new THREE.MeshToonMaterial({
        map: texPack.slate.map,
        bumpMap: texPack.slate.bumpMap,
        bumpScale: 0.55,
        normalMap: texPack.slate.normalMap || null,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: texPack.slate.roughnessMap || null,
        roughness: 0.85,
        metalness: 0.05,
        color: '#cad6f0',
        gradientMap: getToonRamp(3),
      }),
      obsidian: new THREE.MeshToonMaterial({
        color: '#3f4a6b',
        roughness: 0.6,
        metalness: 0.25,
        gradientMap: getToonRamp(3),
      }),
      emeraldStone: new THREE.MeshToonMaterial({
        color: '#b5e8cf',
        roughness: 0.45,
        metalness: 0.1,
        gradientMap: getToonRamp(3),
      }),
      darkBase: new THREE.MeshToonMaterial({
        color: '#4f5d78',
        roughness: 0.8,
        metalness: 0.1,
        gradientMap: getToonRamp(3),
      }),
      gold: new THREE.MeshToonMaterial({
        color: '#ffd845',
        emissive: '#a8690a',
        emissiveIntensity: 0.32,
        roughness: 0.32,
        metalness: 0.85,
        gradientMap: getToonRamp(4),
      }),
      wood: new THREE.MeshToonMaterial({
        color: '#9e622c',
        roughness: 0.9,
        metalness: 0.0,
        gradientMap: getToonRamp(3),
      }),
      windowGlow: new THREE.MeshToonMaterial({
        color: '#fff0ad',
        emissive: '#ffaa22',
        emissiveIntensity: 1.2,
        roughness: 0.4,
        metalness: 0.0,
        gradientMap: getToonRamp(3),
      }),
      contactShadowTex: texPack.contactShadow || global.TextureFactory.createContactShadowTexture(),
      haloTex: texPack.castleHalo || global.TextureFactory.createCastleHaloTexture(),
      glowTex: texPack.glow || null,
      dashTex: dashTex,
      factions: {},
    };

    Object.keys(factions).forEach(function (fk) {
      var f = factions[fk];
      var roofTex = global.TextureFactory.createRoofTextures(f.roofColor, f.darkColor);
      var bannerTex = global.TextureFactory.createBannerTexture(f.color, f.accent, f.symbol);
      var isPlayer = Number(fk) === 1;
      mats.factions[fk] = {
        primary: new THREE.MeshToonMaterial({ color: f.color, roughness: 0.7, metalness: 0.05, gradientMap: getToonRamp(4) }),
        roof: new THREE.MeshToonMaterial({
          map: roofTex.map,
          bumpMap: roofTex.bumpMap,
          bumpScale: 0.5,
          normalMap: roofTex.normalMap || null,
          normalScale: new THREE.Vector2(0.5, 0.5),
          roughnessMap: roofTex.roughnessMap || null,
          roughness: 0.82,
          metalness: 0.03,
          gradientMap: getToonRamp(4),
        }),
        banner: new THREE.MeshToonMaterial({
          map: bannerTex,
          roughness: 0.9,
          metalness: 0.0,
          side: THREE.DoubleSide,
          gradientMap: getToonRamp(3),
        }),
        ring: new THREE.MeshBasicMaterial({
          color: isPlayer ? '#5ec2ff' : f.color,
          transparent: true,
          opacity: isPlayer ? 0.88 : 0.62,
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
        roof: (function () { var rt = global.TextureFactory.createRoofTextures('#f2a51a', '#7c4e08'); return new THREE.MeshToonMaterial({ map: rt.map, bumpMap: rt.bumpMap, bumpScale: 0.5, normalMap: rt.normalMap || null, normalScale: new THREE.Vector2(0.5, 0.5), roughnessMap: rt.roughnessMap || null, roughness: 0.82, metalness: 0.03, gradientMap: getToonRamp(4) }); })(),
      },
      obsidian: {
        stone: mats.obsidian,
        roof: (function () { var rt = global.TextureFactory.createRoofTextures('#884ce6', '#33156b'); return new THREE.MeshToonMaterial({ map: rt.map, bumpMap: rt.bumpMap, bumpScale: 0.5, normalMap: rt.normalMap || null, normalScale: new THREE.Vector2(0.5, 0.5), roughnessMap: rt.roughnessMap || null, gradientMap: getToonRamp(4) }); })(),
      },
      emerald: {
        stone: mats.emeraldStone,
        roof: (function () { var rt = global.TextureFactory.createRoofTextures('#19b879', '#095939'); return new THREE.MeshToonMaterial({ map: rt.map, bumpMap: rt.bumpMap, bumpScale: 0.5, normalMap: rt.normalMap || null, normalScale: new THREE.Vector2(0.5, 0.5), roughnessMap: rt.roughnessMap || null, gradientMap: getToonRamp(4) }); })(),
      },
    };

    return mats;
  }

  /* ---- Grand 3D Stone Arched Bridges Linking Islands & Straits ---- */
  function createBridges(continent, mats) {
    var group = new THREE.Group();
    if (!continent.bridges) return group;
    continent.bridges.forEach(function (b) {
      var isRiver = b.kind === 'river';
      var isAtlantic = b.kind === 'atlantic';
      var dx = b.x2 - b.x1;
      var dz = b.z2 - b.z1;
      var len = Math.hypot(dx, dz);
      var cx = (b.x1 + b.x2) * 0.5;
      var cz = (b.z1 + b.z2) * 0.5;
      var ang = Math.atan2(dx, dz);
      var hA = continent.getHeight(b.x1, b.z1);
      var hB = continent.getHeight(b.x2, b.z2);
      var baseY = (typeof b.baseY === 'number') ? b.baseY : (isRiver
        ? Math.max(2.6, Math.max(hA, hB) + 0.55)
        : Math.max(2.4, Math.max(hA, hB) * 0.86 + (isAtlantic ? 1.85 : 1.05)));
      var archLift = (typeof b.archLift === 'number') ? b.archLift : (isRiver
        ? Math.min(1.65, Math.max(0.75, len * 0.06))
        : (isAtlantic ? Math.min(4.8, Math.max(2.1, len * 0.018)) : Math.min(2.8, Math.max(0.95, len * 0.024))));
      var deckW = isRiver ? 3.5 : (isAtlantic ? 6.2 : 4.6);
      var railX = deckW * 0.46;

      var bg = new THREE.Group();
      bg.position.set(cx, baseY, cz);
      bg.rotation.y = ang;

      // Arched multi-segment dressed stone deck + side parapets
      var spans = isRiver
        ? Math.max(3, Math.min(5, Math.round(len / 9)))
        : (isAtlantic ? Math.max(6, Math.min(12, Math.round(len / 26))) : Math.max(4, Math.min(9, Math.round(len / 16))));
      var segLen = (len + 3.0) / spans;
      for (var si = 0; si < spans; si++) {
        var t0 = si / spans;
        var t1 = (si + 1) / spans;
        var tm = (t0 + t1) * 0.5;
        var y0 = Math.sin(t0 * Math.PI) * archLift;
        var y1 = Math.sin(t1 * Math.PI) * archLift;
        var ym = (y0 + y1) * 0.5;
        var zM = (tm - 0.5) * (len + 3.0);
        var slopeAng = Math.atan2(y1 - y0, segLen);

        var seg = new THREE.Group();
        seg.position.set(0, ym, zM);
        seg.rotation.x = -slopeAng;

        var deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, isRiver ? 0.68 : 0.92, segLen + 0.55), mats.stone);
        deck.castShadow = true;
        deck.receiveShadow = true;
        seg.add(deck);

        var trim = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.42, 0.28, segLen + 0.55), mats.sandstone);
        trim.position.y = -0.34;
        seg.add(trim);

        var railL = new THREE.Mesh(new THREE.BoxGeometry(0.48, isRiver ? 0.68 : 0.98, segLen + 0.5), mats.stone);
        railL.position.set(-railX, 0.66, 0);
        var railR = railL.clone();
        railR.position.x = railX;
        var capRailL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, segLen + 0.55), mats.gold); // v4.4.0 gold cap rail on every bridge
        capRailL.position.set(-railX, isRiver ? 1.05 : 1.22, 0);
        var capRailR = capRailL.clone();
        capRailR.position.x = railX;
        seg.add(railL, railR, capRailL, capRailR);
        // v4.3.0: gleaming gold edge trim along the deck for a royal finish!
        var trimL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, segLen + 0.4), mats.gold);
        trimL.position.set(-deckW * 0.5 - 0.08, 0.38, 0);
        var trimR = trimL.clone();
        trimR.position.x = deckW * 0.5 + 0.08;
        seg.add(trimL, trimR);
        // v4.4.0: sunlit white crest strip riding each gold cap rail!
        var crestL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, segLen + 0.5), mats.sandstone);
        crestL.position.set(-railX, (isRiver ? 1.05 : 1.22) + 0.15, 0);
        var crestR = crestL.clone();
        crestR.position.x = railX;
        seg.add(crestL, crestR);
        bg.add(seg);
      }

      // Stone Abutment Ramps firmly seated into both shorelines
      var abutGeo = new THREE.BoxGeometry(deckW + 1.8, 4.8, isRiver ? 3.8 : 5.8);
      [-len * 0.5 - 1.2, len * 0.5 + 1.2].forEach(function (az) {
        var ab = new THREE.Mesh(abutGeo, mats.stone);
        ab.position.set(0, -1.9, az);
        bg.add(ab);
      });

      // Grand Entry Pylons with Gold Finials (grand towers on Atlantic/sea bridges; crisp low bollards on river bridges!)
      var pylonH = isRiver ? 2.4 : (isAtlantic ? 6.4 : 4.2);
      var pylonGeo = new THREE.CylinderGeometry(isRiver ? 0.42 : (isAtlantic ? 0.88 : 0.62), isRiver ? 0.58 : (isAtlantic ? 1.18 : 0.85), pylonH, 6);
      [-len * 0.47, len * 0.47].forEach(function (pz) {
        var pL = new THREE.Mesh(pylonGeo, mats.stone);
        pL.position.set(-railX - 0.1, pylonH * 0.44, pz);
        addInkOutline(pL, 1.08, 1.03, 1.08);
        var pR = pL.clone();
        pR.position.x = railX + 0.1;
        var capL = new THREE.Mesh(new THREE.ConeGeometry(isRiver ? 0.50 : (isAtlantic ? 1.08 : 0.76), isRiver ? 0.78 : (isAtlantic ? 1.65 : 1.15), 6), mats.gold);
        capL.position.set(-railX - 0.1, pylonH * 0.94 + 0.35, pz);
        addInkOutline(capL, 1.10);
        var capR = capL.clone();
        capR.position.x = railX + 0.1;
        bg.add(pL, pR, capL, capR);
        if (!isRiver && mats.glowTex) {
          var gMat = new THREE.SpriteMaterial({
            map: mats.glowTex,
            color: '#ffd975',
            transparent: true,
            opacity: isAtlantic ? 0.86 : 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          var glL = new THREE.Sprite(gMat);
          glL.position.set(-railX - 0.1, pylonH * 0.94 + 1.15, pz);
          glL.scale.set(isAtlantic ? 3.8 : 2.6, isAtlantic ? 3.8 : 2.6, 1);
          var glR = new THREE.Sprite(gMat);
          glR.position.set(railX + 0.1, pylonH * 0.94 + 1.15, pz);
          glR.scale.set(isAtlantic ? 3.8 : 2.6, isAtlantic ? 3.8 : 2.6, 1);
          bg.add(glL, glR);
        }
      });

      // Masonry Piers + Arched Under-Vault Rings spanning between piers
      var piers = isRiver
        ? Math.max(2, Math.min(4, Math.round(len / 12)))
        : (isAtlantic ? Math.max(4, Math.min(9, Math.round(len / 34))) : Math.max(2, Math.min(6, Math.round(len / 20))));
      var archR = Math.min(isAtlantic ? 7.2 : 4.6, (len / piers) * 0.42);
      var archGeo = new THREE.TorusGeometry(archR, isRiver ? 0.36 : 0.58, 6, 14, Math.PI);
      for (var i = 1; i < piers; i++) {
        var frac = i / piers;
        var f = (frac - 0.5) * len;
        var deckAtPier = Math.sin(frac * Math.PI) * archLift;
        var pierH = baseY + deckAtPier + 4.4;
        var pier = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.6, pierH, isRiver ? 1.8 : 2.8), mats.darkBase);
        pier.position.set(0, deckAtPier - pierH * 0.5 - 0.25, f);
        var foot = new THREE.Mesh(new THREE.BoxGeometry(deckW + 1.4, 1.4, isRiver ? 2.6 : 4.0), mats.stone);
        foot.position.set(0, -baseY + 0.35, f);
        bg.add(pier, foot);
      }
      for (var ai = 0; ai < piers; ai++) {
        var af = ((ai + 0.5) / piers - 0.5) * len;
        var deckMid = Math.sin(((ai + 0.5) / piers) * Math.PI) * archLift;
        var arch = new THREE.Mesh(archGeo, isRiver ? mats.sandstone : mats.gold); // v4.4.0 gilded sea arches
        arch.rotation.y = Math.PI * 0.5;
        arch.position.set(0, deckMid - archR - 0.25, af);
        bg.add(arch);
      }
      // v4.3.0: warm hanging lanterns glowing at mid-span on every bridge!
      if (mats.glowTex) {
        var midY = archLift + 2.1;
        [-railX, railX].forEach(function (lx) {
          var lMat = new THREE.SpriteMaterial({
            map: mats.glowTex,
            color: '#ffcf6e',
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          var lantern = new THREE.Sprite(lMat);
          lantern.position.set(lx, midY, 0);
          lantern.scale.set(2.6, 2.6, 1);
          bg.add(lantern);
          var lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), mats.gold);
          lampBall.position.set(lx, midY, 0);
          bg.add(lampBall);
        });
      }
      group.add(bg);
    });
    return group;
  }

  /* ---- Build Single 10,000-Instance Far Strategic Castle Layer ---- */
  function createFarCastleInstancedLayer(continent, factionHexById) {
    // Sculpted stepped bastion tower (recognizable fortress silhouette even at 10,000 scale!)
    // v4.1.0: merged bastion body + conical roof so distant castles read as fortresses!
    var bodyGeo = new THREE.CylinderGeometry(0.62, 0.98, 1.15, 6);
    bodyGeo.translate(0, 0.58, 0);
    var roofGeo = new THREE.ConeGeometry(0.80, 0.66, 6);
    roofGeo.translate(0, 1.48, 0);
    var geo = (function () {
      var geos = [bodyGeo, roofGeo];
      var posA = [], normA = [], uvA = [], idxA = [], colA = [], off = 0;
      geos.forEach(function (g, gi) {
        var pp = g.attributes.position.array, nn = g.attributes.normal.array, uu = g.attributes.uv.array, ix = g.index.array;
        for (var i = 0; i < pp.length; i++) posA.push(pp[i]);
        for (var i = 0; i < nn.length; i++) normA.push(nn[i]);
        for (var i = 0; i < uu.length; i++) uvA.push(uu[i]);
        // v4.3.0: warm golden tint baked into the roof vertices (body stays pure)!
        var cr = gi === 1 ? 1.0 : 1.0, cg = gi === 1 ? 0.82 : 1.0, cb = gi === 1 ? 0.42 : 1.0;
        for (var ci = 0; ci < g.attributes.position.count; ci++) colA.push(cr, cg, cb);
        for (var i = 0; i < ix.length; i++) idxA.push(ix[i] + off);
        off += g.attributes.position.count;
      });
      var merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
      merged.setAttribute('normal', new THREE.Float32BufferAttribute(normA, 3));
      merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
      merged.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
      merged.setIndex(idxA);
      return merged;
    })();
    var mat = new THREE.MeshToonMaterial({
      color: '#ffffff',
      vertexColors: true,
      gradientMap: getToonRamp(3),
    });
    var mesh = new THREE.InstancedMesh(geo, mat, continent.count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    var dummy = new THREE.Object3D();
    var color = new THREE.Color();
    var KS = global.KingdomSystems;
    function farScaleFor(id) {
      return KS ? KS.castleVisualScale(continent.level[id]) : 0.72;
    }

    for (var i = 0; i < continent.count; i++) {
      var t = continent.type[i];
      var sc = farScaleFor(i);
      dummy.position.set(continent.x[i], continent.y[i] - 0.15, continent.z[i]);
      dummy.rotation.set(0, (i % 6) * 0.52, 0);
      dummy.scale.set(sc, sc, sc);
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

    function updateInstanceScale(id) {
      var sc = farScaleFor(id);
      dummy.position.set(continent.x[id], continent.y[id] - 0.15, continent.z[id]);
      dummy.rotation.set(0, (id % 6) * 0.52, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      mesh.setMatrixAt(id, dummy.matrix);
      mesh.instanceMatrix.needsUpdate = true;
    }

    function setFarInstancesVisible(showIds, hideIds) {
      var dirty = false;
      for (var s = 0; s < showIds.length; s++) {
        var sid = showIds[s];
        var sc = farScaleFor(sid);
        dummy.position.set(continent.x[sid], continent.y[sid] - 0.15, continent.z[sid]);
        dummy.rotation.set(0, (sid % 6) * 0.52, 0);
        dummy.scale.set(sc, sc, sc);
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
      updateInstanceScale: updateInstanceScale,
      setFarInstancesVisible: setFarInstancesVisible,
    };
  }

  /* ---- Reusable High-Detail 3D Fortress Architecture Slot (Pooled LOD!) ---- */
  function createDetailedCastleSlot(mats, glowSprite) {
    var root = new THREE.Group();
    root.visible = false;

    // Soft blurred ground contact shadow disc (scales dynamically with 10-level growth tiers!)
    var shadowGeo = new THREE.PlaneGeometry(8.8, 8.8);
    shadowGeo.rotateX(-Math.PI / 2);
    var shadowDisc = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }));
    shadowDisc.position.set(0.32, 0.14, 0.28);
    shadowDisc.renderOrder = 1;
    root.add(shadowDisc);

    // Soft additive aura glow halo (lights up for player capital, AI capitals & high-tier castles م50+/م100+/م200)
    var auraGeo = new THREE.PlaneGeometry(10.6, 10.6);
    auraGeo.rotateX(-Math.PI / 2);
    var auraMat = new THREE.MeshBasicMaterial({
      map: mats.haloTex,
      color: '#5ec2ff',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    var auraDisc = new THREE.Mesh(auraGeo, auraMat);
    auraDisc.position.y = 0.28;
    auraDisc.renderOrder = 2;
    auraDisc.visible = false;
    root.add(auraDisc);

    // Secondary crisp capital golden-blue crown halo ring
    var capGlowRingGeo = new THREE.RingGeometry(3.25, 3.85, 36);
    capGlowRingGeo.rotateX(-Math.PI / 2);
    var capGlowRingMat = new THREE.MeshBasicMaterial({
      color: '#ffe078',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    var capGlowRing = new THREE.Mesh(capGlowRingGeo, capGlowRingMat);
    capGlowRing.position.y = 0.42;
    capGlowRing.renderOrder = 3;
    capGlowRing.visible = false;
    root.add(capGlowRing);

    // Heavy stepped foundation plinth
    var plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 3.05, 1.35, 8), mats.darkBase);
    plinth.position.y = -0.35;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);

    // Ground faction aura ring
    var ringGeo = new THREE.RingGeometry(2.96, 3.16, 32);
    ringGeo.rotateX(-Math.PI / 2);
    var ring = new THREE.Mesh(ringGeo, mats.factions[0].ring);
    ring.position.y = 0.34;
    root.add(ring);

    // Outer octagonal curtain wall
    var wall = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.2, 1.35, 8), mats.stone);
    wall.position.y = 0.85;
    wall.castShadow = true;
    wall.receiveShadow = true;
    addInkOutline(wall, 1.045, 1.03, 1.045);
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
    var turretFinials = []; // v4.3.0
    var turretPennants = []; // v4.3.0
    for (var i = 0; i < 4; i++) {
      var ang = (i * Math.PI) / 2 + Math.PI / 4;
      var tx = Math.cos(ang) * 1.88;
      var tz = Math.sin(ang) * 1.88;
      var tw = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 2.35, 8), mats.stone);
      tw.position.set(tx, 1.35, tz);
      tw.castShadow = true;
      addInkOutline(tw, 1.07, 1.02, 1.07);
      root.add(tw);
      turrets.push(tw);

      var rf = new THREE.Mesh(new THREE.ConeGeometry(0.64, 1.05, 8), mats.factions[0].roof);
      rf.position.set(tx, 3.0, tz);
      rf.castShadow = true;
      addInkOutline(rf, 1.08, 1.05, 1.08);
      root.add(rf);
      roofs.push(rf);
      // v4.3.0: golden finial ball crowning each turret roof!
      var fin = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mats.gold);
      fin.position.set(tx, 3.62, tz);
      root.add(fin);
      turretFinials.push(fin);
      // v4.3.0: tiny faction pennant fluttering on every turret!
      var pennGeo = new THREE.PlaneGeometry(0.55, 0.3, 3, 1);
      pennGeo.translate(0.27, 0, 0);
      var penn = new THREE.Mesh(pennGeo, mats.factions[0].banner);
      penn.position.set(tx, 3.5, tz);
      penn.rotation.y = -ang + 0.5;
      root.add(penn);
      turretPennants.push(penn);
    }

    // Central grand keep + arched glowing windows
    var keep = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 2.45, 8), mats.stone);
    keep.position.y = 1.95;
    keep.castShadow = true;
    addInkOutline(keep, 1.055, 1.02, 1.055);
    root.add(keep);

    for (var w = 0; w < 4; w++) {
      var wa = (w * Math.PI) / 2;
      var win = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.1), mats.windowGlow);
      win.position.set(Math.sin(wa) * 1.08, 2.35, Math.cos(wa) * 1.08);
      win.rotation.y = wa;
      root.add(win);
    }

    // v4.3.0: arched gate inset + golden trim on the curtain-wall front!
    var gate = new THREE.Group();
    var gateDark = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.18), mats.darkBase);
    gateDark.position.y = 0.62;
    var gateArch = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.2, 12, 1, false, 0, Math.PI), mats.gold);
    gateArch.rotation.x = Math.PI / 2;
    gateArch.rotation.z = Math.PI;
    gateArch.position.set(0, 1.37, 0.02);
    var gateTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.22), mats.gold);
    gateTrimL.position.set(-0.55, 0.62, 0.02);
    var gateTrimR = gateTrimL.clone();
    gateTrimR.position.x = 0.55;
    var gateLintel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 0.22), mats.gold);
    gateLintel.position.set(0, 1.42, 0.02);
    gate.add(gateDark, gateArch, gateTrimL, gateTrimR, gateLintel);
    gate.position.set(0, 0.28, 1.86);
    root.add(gate);
    // v4.3.0: golden collar ring crowning the keep!
    var keepCollar = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.1, 6, 18), mats.gold);
    keepCollar.rotation.x = Math.PI / 2;
    keepCollar.position.y = 3.05;
    root.add(keepCollar);

    // Standard roof OR Capital Gilded Dome!
    var keepRoof = new THREE.Mesh(new THREE.ConeGeometry(1.32, 1.35, 8), mats.factions[0].roof);
    keepRoof.position.y = 3.82;
    keepRoof.castShadow = true;
    addInkOutline(keepRoof, 1.06, 1.04, 1.06);
    root.add(keepRoof);
    roofs.push(keepRoof);

    var capDomeGroup = new THREE.Group();
    var drum = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.96, 0.7, 10), mats.stone);
    drum.position.y = 3.45;
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), mats.gold);
    dome.position.y = 3.78;
    addInkOutline(dome, 1.07);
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
    // v4.3.0: matching second brazier on the opposite corner!
    var flame2 = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowSprite,
      color: '#ffbe4a',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    flame2.scale.set(1.15, 1.35, 1);
    flame2.position.set(-1.35, 2.0, -1.35);
    flame2.visible = false;
    root.add(flame2);

    // Upgrade Golden Wall Ring (Lv 2+)
    var upgRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.14, 6, 24), mats.gold);
    upgRing.rotation.x = Math.PI / 2;
    upgRing.position.y = 0.75;
    upgRing.visible = false;
    root.add(upgRing);

    var currentId = -1;
    var currentTheme = 'royal';
    var auraBaseOpacity = 0;
    var auraPhase = Math.random() * 6.28;
    var isCapitalSlot = false;
    var isHighTierSlot = false;

    return {
      group: root,
      halo: halo,
      flag: flag,
      flame: flame,
      flame2: flame2, // v4.3.0
      auraDisc: auraDisc,
      auraMat: auraMat,
      capGlowRing: capGlowRing,
      capGlowRingMat: capGlowRingMat,
      getAuraInfo: function () { return { base: auraBaseOpacity, phase: auraPhase, isCap: isCapitalSlot, isHigh: isHighTierSlot }; },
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
        var KS = global.KingdomSystems;
        var finalScale = KS ? KS.castleVisualScale(lv) : 0.72;
        root.scale.setScalar(finalScale);

        // Biome-matched stone masonry or player-selected theme!
        var stoneMat = b === 1 ? mats.sandstone : b === 3 || b === 2 ? mats.slate : mats.stone;
        var roofMat = fm.roof;
        if (o === 1 && mats.themes && mats.themes[currentTheme]) {
          stoneMat = mats.themes[currentTheme].stone;
          roofMat = mats.themes[currentTheme].roof;
        }
        wall.material = stoneMat;
        keep.material = stoneMat;
        // Uniform base silhouette matching sub-castles across ALL types at L1-9; extra accents unlock with 10-level tiers!
        turrets.forEach(function (tw, idx) {
          var showT = idx < 2 || lv >= 10;
          tw.material = stoneMat;
          tw.visible = showT;
          if (roofs[idx]) roofs[idx].visible = showT;
          if (turretFinials[idx]) turretFinials[idx].visible = showT;
          if (turretPennants[idx]) { turretPennants[idx].visible = showT; turretPennants[idx].material = fm.banner; }
        });
        merlonGroup.visible = lv >= 20;
        merlonGroup.children.forEach(function (mc) { mc.material = stoneMat; });

        ring.material = fm.ring;
        roofs.forEach(function (rf) { rf.material = roofMat; });
        flag.material = fm.banner;

        keepRoof.visible = t !== 3;
        capDomeGroup.visible = t === 3 || lv >= 50;
        upgRing.visible = lv >= 10;
        flame.visible = lv >= 20;
        flame2.visible = lv >= 20; // v4.3.0 second brazier

        // Dynamic additive aura glow for capital, AI capitals, and high-tier castles (م50+/م100+/م200)
        isCapitalSlot = t === 3;
        isHighTierSlot = lv >= 50;
        var isPlayerCap = (o === 1 && t === 3);
        if (isPlayerCap) {
          auraDisc.visible = true;
          auraMat.color.set('#3ca8ff');
          auraBaseOpacity = 0.62;
          auraMat.opacity = 0.62;
          auraDisc.scale.setScalar(1.26);
          capGlowRing.visible = true;
          capGlowRingMat.color.set('#ffe27a');
          capGlowRingMat.opacity = 0.68;
        } else if (t === 3) {
          auraDisc.visible = true;
          auraMat.color.set(fm.ring.color);
          auraBaseOpacity = 0.42;
          auraMat.opacity = 0.42;
          auraDisc.scale.setScalar(1.1);
          capGlowRing.visible = true;
          capGlowRingMat.color.set(fm.ring.color);
          capGlowRingMat.opacity = 0.44;
        } else if (lv >= 50) {
          auraDisc.visible = true;
          auraMat.color.set(lv >= 200 ? '#ffe169' : lv >= 100 ? '#c084fc' : '#60a5fa');
          auraBaseOpacity = lv >= 200 ? 0.56 : lv >= 100 ? 0.44 : 0.34;
          auraMat.opacity = auraBaseOpacity;
          auraDisc.scale.setScalar(lv >= 200 ? 1.24 : 1.08);
          capGlowRing.visible = lv >= 100;
          capGlowRingMat.color.set(lv >= 200 ? '#ffe169' : '#c084fc');
          capGlowRingMat.opacity = 0.48;
        } else if (o === 1) {
          auraDisc.visible = true;
          auraMat.color.set('#4da3ff');
          auraBaseOpacity = 0.24;
          auraMat.opacity = 0.24;
          auraDisc.scale.setScalar(0.92);
          capGlowRing.visible = false;
        } else {
          auraDisc.visible = false;
          auraBaseOpacity = 0;
          capGlowRing.visible = false;
        }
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

    // Soft ground contact shadow beneath marching formation
    var shSize = isScout ? 1.35 : (count >= 25 ? 2.55 : 2.05);
    var shGeo = new THREE.PlaneGeometry(shSize, shSize);
    shGeo.rotateX(-Math.PI / 2);
    var armyShadow = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }));
    armyShadow.position.y = 0.04;
    armyShadow.renderOrder = 3;
    root.add(armyShadow);

    // Subtle additive leader glow halo for quick visual tracking
    if (mats.haloTex) {
      var leadHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: mats.haloTex,
        color: isScout ? '#38bdf8' : (ownerId === 1 ? '#60b6ff' : '#ff6b6b'),
        transparent: true,
        opacity: ownerId === 1 ? 0.45 : 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      leadHalo.position.set(0, 0.55, 0);
      var lhSc = isScout ? 1.4 : 2.25;
      leadHalo.scale.set(lhSc, lhSc, 1);
      leadHalo.renderOrder = 4;
      root.add(leadHalo);
    }

    var unitCount = isScout ? 1 : (count >= 25 ? 5 : 3);
    var offsets = isScout
      ? [[0, 0]]
      : unitCount === 5
      ? [[0, 0], [-0.55, -0.45], [0.55, -0.45], [-0.55, -1.05], [0.55, -1.05]]
      : [[0, 0], [-0.48, -0.52], [0.48, -0.52]];

    var soldiers = [];
    for (var i = 0; i < unitCount; i++) {
      var sg = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 0.58, 8), fm.primary);
      body.position.y = 0.34;
      addInkOutline(body, 1.12, 1.06, 1.12);
      sg.add(body);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 9, 8), mats.darkBase);
      head.position.y = 0.76;
      addInkOutline(head, 1.12);
      sg.add(head);
      var plume = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 6), isBoosted ? mats.gold : fm.primary);
      plume.position.y = 1.04;
      sg.add(plume);
      var shield = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.08), mats.gold);
      shield.position.set(0.28, 0.40, 0.18);
      addInkOutline(shield, 1.14);
      sg.add(shield);
      var lance = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.15, 5), mats.wood);
      lance.position.set(-0.28, 0.70, 0.15);
      lance.rotation.x = 0.28;
      sg.add(lance);
      // v4.3.0: gleaming golden spear tip + shield boss!
      var tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), mats.gold);
      tip.position.set(-0.28, 1.32, 0.32);
      tip.rotation.x = 0.28;
      sg.add(tip);
      var boss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), fm.primary);
      boss.position.set(0.28, 0.40, 0.25);
      sg.add(boss);
      // v4.3.0: leader (first soldier) carries a tall faction pennant!
      if (i === 0 && !isScout) {
        var bpole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.7, 5), mats.wood);
        bpole.position.set(-0.34, 1.05, -0.1);
        sg.add(bpole);
        var bGeo = new THREE.PlaneGeometry(0.72, 0.42, 3, 1);
        bGeo.translate(0.36, 0, 0);
        var banner = new THREE.Mesh(bGeo, fm.banner);
        banner.position.set(-0.34, 1.72, -0.1);
        banner.rotation.y = 0.4;
        sg.add(banner);
      }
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
  /* ---- Sleek Hairline Route Line Following Obstacle-Avoiding Path (No Arrows/Chevrons) ---- */
  function createRouteRibbon(pathPts, isScout, getHeight, pathYs, pathOnBridge) {
    var pts = pathPts && pathPts.length >= 2 ? pathPts : [[0, 0], [1, 0]];
    var len = 0;
    for (var pi = 1; pi < pts.length; pi++) {
      len += Math.hypot(pts[pi][0] - pts[pi - 1][0], pts[pi][1] - pts[pi - 1][1]);
    }
    len = Math.max(2, len);
    var isLong = len > 180;
    // Crisp hairline-thin thread proportional to the small marching soldiers
    var width = isScout ? (isLong ? 0.92 : 0.14) : (isLong ? 1.35 : 0.19);
    var bw = width * 1.9;

    var nPts = pts.length;
    var positions = new Float32Array(nPts * 2 * 3);
    var bgPositions = new Float32Array(nPts * 2 * 3);
    var colors = new Float32Array(nPts * 2 * 3);
    var indices = [];
    var cTail = new THREE.Color(isScout ? '#0284c7' : '#2f80ff');
    var cHead = new THREE.Color(isScout ? '#e0f2fe' : '#ffe89e');
    var cMix = new THREE.Color();

    for (var i = 0; i < nPts; i++) {
      var cx = pts[i][0], cz = pts[i][1];
      var prev = pts[Math.max(0, i - 1)];
      var next = pts[Math.min(nPts - 1, i + 1)];
      var tx = next[0] - prev[0];
      var tz = next[1] - prev[1];
      var tl = Math.max(1e-5, Math.hypot(tx, tz));
      var nx = -tz / tl;
      var nz = tx / tl;

      var baseY = typeof getHeight === 'function' ? Math.max(1.2, getHeight(cx, cz)) : 2.0;
      // Exact deck centerline elevation when on a bridge; crisp low grounded trail on dry land!
      var onBr = pathOnBridge && pathOnBridge[i];
      var cy = (pathYs && typeof pathYs[i] === 'number')
        ? (pathYs[i] + (onBr ? 0.28 : 0.22))
        : (baseY + 1.25);

      var vi = i * 6;
      positions[vi]     = cx - nx * width * 0.5;
      positions[vi + 1] = cy;
      positions[vi + 2] = cz - nz * width * 0.5;
      positions[vi + 3] = cx + nx * width * 0.5;
      positions[vi + 4] = cy;
      positions[vi + 5] = cz + nz * width * 0.5;

      var u = nPts > 1 ? i / (nPts - 1) : 1;
      cMix.copy(cTail).lerp(cHead, u);
      colors[vi]     = cMix.r;
      colors[vi + 1] = cMix.g;
      colors[vi + 2] = cMix.b;
      colors[vi + 3] = cMix.r;
      colors[vi + 4] = cMix.g;
      colors[vi + 5] = cMix.b;

      bgPositions[vi]     = cx - nx * bw * 0.5;
      bgPositions[vi + 1] = cy - 0.08;
      bgPositions[vi + 2] = cz - nz * bw * 0.5;
      bgPositions[vi + 3] = cx + nx * bw * 0.5;
      bgPositions[vi + 4] = cy - 0.08;
      bgPositions[vi + 5] = cz + nz * bw * 0.5;

      if (i < nPts - 1) {
        var a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    var bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPositions, 3));
    bgGeo.setIndex(indices);
    var bgMat = new THREE.MeshBasicMaterial({
      color: isScout ? '#0ea5e9' : '#3b82f6',
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
    });
    var bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.renderOrder = 21;

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);

    var mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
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
      arcLift: 0,
      dispose: function () {
        bgGeo.dispose();
        bgMat.dispose();
        geo.dispose();
        mat.dispose();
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
      opacity: 0.58,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    var outerGeo = new THREE.RingGeometry(3.45, 4.45, 6);
    outerGeo.rotateX(-Math.PI / 2);
    outerGeo.rotateY(Math.PI / 6);
    var outerGlow = new THREE.Mesh(outerGeo, new THREE.MeshBasicMaterial({
      color: '#ff5252',
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    outerGlow.position.y = -0.02;
    var g = new THREE.Group();
    g.add(outerGlow, line, fill);
    g.visible = false;
    return g;
  }

  global.WorldBuilder = {
    createSkyDome: createSkyDome,
    createCloudsLayer: createCloudsLayer,
    createContinentMesh: createContinentMesh,
    createOcean: createOcean,
    createRiversWater: createRiversWater,
    createWaterfalls: createWaterfalls,
    createContinentNature: createContinentNature,
    createSharedMaterials: createSharedMaterials,
    createBridges: createBridges,
    createFarCastleInstancedLayer: createFarCastleInstancedLayer,
    createDetailedCastleSlot: createDetailedCastleSlot,
    createArmyFormation: createArmyFormation,
    createRouteRibbon: createRouteRibbon,
    createTargetHexOutline: createTargetHexOutline,
    // v4.10.0: central displacement control — every registered rock material bulges along its height map by this scale (0 = off on Low/Medium)
    _displacementMats: [],
    registerDisplacementMat: function (m, baseScale) {
      if (!m) return m;
      m.userData = m.userData || {};
      m.userData._dispBase = (typeof baseScale === 'number') ? baseScale : 0.55;
      if (global.WorldBuilder._displacementMats.indexOf(m) < 0) global.WorldBuilder._displacementMats.push(m);
      return m;
    },
    setDisplacementScale: function (k) {
      var mats = global.WorldBuilder._displacementMats || [];
      for (var i = 0; i < mats.length; i++) {
        var m = mats[i];
        m.displacementScale = (m.userData && typeof m.userData._dispBase === 'number' ? m.userData._dispBase : 0.55) * (k || 0);
        m.needsUpdate = true;
      }
    },
  };
})(window);
