/* =====================================================================
   عرش الحصون — Upgraded High-Contrast PBR Procedural Textures & Sprites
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

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function makeTexture(canvas, repeatX, repeatY, isColor) {
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
    if (isColor !== false && 'SRGBColorSpace' in THREE) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- v4.9.0: Procedural PBR derivation (Normal + Roughness + AO) from a height/bump canvas ----
     Sobel gradients -> tangent-space normal map (wrap-around sampling so repeats stay seamless),
     roughness = base + cavity darkening inverted, AO = blurred height occlusion (cheap 4-tap horizon).
     MeshToonMaterial honours normalMap/bumpMap (and aoMap via the uv channel in r149);
     roughnessMap is emitted for correctness and consumed by any standard material — for toon
     surfaces the visible roughness feel comes from bumpScale (gated per quality in game.js). */
  function derivePbrMaps(heightCanvas, strength, roughBase, repX, repY) {
    var w = heightCanvas.width, h = heightCanvas.height;
    var sctx = heightCanvas.getContext('2d');
    var src = sctx.getImageData(0, 0, w, h).data;
    function hgt(x, y) {
      var xx = ((x % w) + w) % w, yy = ((y % h) + h) % h;
      return src[(yy * w + xx) * 4] / 255;
    }
    var nC = makeCanvas(w, h), rC = makeCanvas(w, h), aC = makeCanvas(w, h);
    var nCtx = nC.getContext('2d'), rCtx = rC.getContext('2d'), aCtx = aC.getContext('2d');
    var nImg = nCtx.createImageData(w, h), rImg = rCtx.createImageData(w, h), aImg = aCtx.createImageData(w, h);
    var st = (typeof strength === 'number' && strength > 0) ? strength : 2.0;
    var rb = (typeof roughBase === 'number') ? roughBase : 0.78;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var tl = hgt(x - 1, y - 1), t = hgt(x, y - 1), tr = hgt(x + 1, y - 1);
        var l = hgt(x - 1, y), rr = hgt(x + 1, y);
        var bl = hgt(x - 1, y + 1), b = hgt(x, y + 1), br = hgt(x + 1, y + 1);
        var dx = (tr + 2 * rr + br) - (tl + 2 * l + bl);
        var dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
        var nx = -dx * st, ny = dy * st, nz = 1.0;
        var il = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        var idx = (y * w + x) * 4;
        nImg.data[idx] = Math.round((nx * il * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round((ny * il * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round((nz * il * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;
        var cav = Math.max(0, Math.min(1, (dx * dx + dy * dy) * 2.2));
        var rough = Math.max(0.08, Math.min(1, rb + (0.5 - hgt(x, y)) * 0.22 + cav * 0.18));
        var rv = Math.round(rough * 255);
        rImg.data[idx] = rv; rImg.data[idx + 1] = rv; rImg.data[idx + 2] = rv; rImg.data[idx + 3] = 255;
        var oc = 0;
        oc += Math.max(0, hgt(x - 2, y) - hgt(x, y)) + Math.max(0, hgt(x + 2, y) - hgt(x, y));
        oc += Math.max(0, hgt(x, y - 2) - hgt(x, y)) + Math.max(0, hgt(x, y + 2) - hgt(x, y));
        var ao = Math.max(0.55, Math.min(1, 1 - oc * 1.35 - cav * 0.16));
        var av = Math.round(ao * 255);
        aImg.data[idx] = av; aImg.data[idx + 1] = av; aImg.data[idx + 2] = av; aImg.data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    aCtx.putImageData(aImg, 0, 0);
    return {
      normalMap: makeTexture(nC, repX, repY, false),
      roughnessMap: makeTexture(rC, repX, repY, false),
      aoMap: makeTexture(aC, repX, repY, false),
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ---- Shared Crisp Nearest-Filter Stepped Toon Gradient Ramps (v3.19.0) ---- */
  function createToonGradientMap(levels) {
    var w = levels.length;
    var data = new Uint8Array(w * 4);
    for (var i = 0; i < w; i++) {
      var v = levels[i];
      data[i * 4] = v;
      data[i * 4 + 1] = v;
      data[i * 4 + 2] = Math.min(255, v + (i === 0 ? 16 : 0)); // crisp cool shadow tint
      data[i * 4 + 3] = 255;
    }
    var tex = new THREE.DataTexture(data, w, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }
  var _toonRamp3 = null;
  var _toonRamp4 = null;
  function getToonRamp3() {
    if (!_toonRamp3) _toonRamp3 = createToonGradientMap([92, 168, 238]);
    return _toonRamp3;
  }
  function getToonRamp4() {
    if (!_toonRamp4) _toonRamp4 = createToonGradientMap([78, 136, 194, 238]);
    return _toonRamp4;
  }

  /* ---- Clean Stylized Cartoon Dressed Stone Blocks ---- */
  function createStoneTextures(baseRgb, mortarHex, mossHex, seed) {
    var size = 256;
    var col = makeCanvas(size, size);
    var bmp = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var bctx = bmp.getContext('2d');
    var rand = mulberry32(seed || 101);

    ctx.fillStyle = mortarHex || '#27344f';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#555555';
    bctx.fillRect(0, 0, size, size);

    var rows = 6;
    var rowH = size / rows;
    for (var r = 0; r < rows; r++) {
      var cols = 3;
      var offset = (r % 2) * (size / cols / 2);
      for (var c = -1; c <= cols; c++) {
        var bx = c * (size / cols) + offset;
        var bw = size / cols;
        var v = Math.floor((rand() - 0.5) * 20);
        var red = Math.max(0, Math.min(255, baseRgb[0] + 18 + v));
        var grn = Math.max(0, Math.min(255, baseRgb[1] + 18 + v));
        var blu = Math.max(0, Math.min(255, baseRgb[2] + 16 + v));

        roundRectPath(ctx, bx + 3.5, r * rowH + 3.5, bw - 7, rowH - 7, 7);
        ctx.fillStyle = 'rgb(' + red + ',' + grn + ',' + blu + ')';
        ctx.fill();
        // Crisp painted cartoon top-edge highlight band
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(bx + 7, r * rowH + 6, bw - 14, 5);
        // Clean lower cel shadow band
        ctx.fillStyle = 'rgba(24,38,72,0.16)';
        ctx.fillRect(bx + 6, r * rowH + rowH - 12, bw - 12, 6);
        // Crisp dark-navy ink seam
        ctx.strokeStyle = 'rgba(20,30,54,0.46)';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        var bv = 170 + Math.floor(rand() * 68);
        bctx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
        bctx.fillRect(bx + 3, r * rowH + 3, bw - 6, rowH - 6);
      }
    }

    var wg = ctx.createLinearGradient(0, size * 0.72, 0, size);
    wg.addColorStop(0, 'rgba(0,0,0,0)');
    wg.addColorStop(1, mossHex || 'rgba(22,38,68,0.24)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, size, size);

    var pbrStone = derivePbrMaps(bmp, 2.2, 0.78, 1.25, 1.0);
    return {
      map: makeTexture(col, 1.25, 1.0, true),
      bumpMap: makeTexture(bmp, 1.25, 1.0, false),
      normalMap: pbrStone.normalMap,
      roughnessMap: pbrStone.roughnessMap,
      aoMap: pbrStone.aoMap,
    };
  }

  /* ---- Bold Playful Cartoon Scalloped Roof Tiles ---- */
  function createRoofTextures(baseHex, darkHex) {
    var size = 256;
    var col = makeCanvas(size, size);
    var bmp = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var bctx = bmp.getContext('2d');
    var rand = mulberry32(baseHex.charCodeAt(1) * 19 + baseHex.charCodeAt(3) * 7);

    ctx.fillStyle = darkHex;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#202020';
    bctx.fillRect(0, 0, size, size);

    var rows = 8;
    var cols = 8;
    var tw = size / cols;
    var th = size / rows;
    for (var r = -1; r < rows + 1; r++) {
      var off = (r % 2) * (tw * 0.5);
      for (var c = -1; c < cols + 1; c++) {
        var cx = c * tw + off + tw * 0.5;
        var cy = r * th + th * 0.5;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, tw * 0.54, 0, Math.PI, false);
        ctx.lineTo(cx - tw * 0.54, cy - th * 0.65);
        ctx.lineTo(cx + tw * 0.54, cy - th * 0.65);
        ctx.closePath();
        ctx.fillStyle = baseHex;
        ctx.fill();
        // Crisp bright cartoon shine pill across alternate tiles
        ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.22)' : 'rgba(16,28,58,0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(18,28,54,0.48)';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();

        bctx.beginPath();
        bctx.arc(cx, cy, tw * 0.45, 0, Math.PI, false);
        bctx.lineTo(cx - tw * 0.45, cy - th * 0.55);
        bctx.lineTo(cx + tw * 0.45, cy - th * 0.55);
        bctx.closePath();
        var bv = Math.floor(175 + rand() * 68);
        bctx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
        bctx.fill();
      }
    }

    var pbrRoof = derivePbrMaps(bmp, 2.6, 0.62, 1.75, 1.35);
    return {
      map: makeTexture(col, 1.75, 1.35, true),
      bumpMap: makeTexture(bmp, 1.75, 1.35, false),
      normalMap: pbrRoof.normalMap,
      roughnessMap: pbrRoof.roughnessMap,
      aoMap: pbrRoof.aoMap,
    };
  }

  /* ---- Terrain Micro-Detail Bump ---- */
  function createTerrainDetailTexture() {
    var size = 512;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var rand = mulberry32(303);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    // Multi-scale wrapped organic undulations (eliminates tiling seams & flat terrain look!)
    for (var b = 0; b < 580; b++) {
      var bx = rand() * size;
      var by = rand() * size;
      var br = 10 + rand() * 32;
      var bv = rand() > 0.5 ? 172 : 84;
      var alpha = 0.12 + rand() * 0.12;
      for (var ox = -1; ox <= 1; ox++) {
        for (var oy = -1; oy <= 1; oy++) {
          var wx = bx + ox * size;
          var wy = by + oy * size;
          if (wx + br < 0 || wx - br > size || wy + br < 0 || wy - br > size) continue;
          var bg = ctx.createRadialGradient(wx, wy, 1, wx, wy, br);
          bg.addColorStop(0, 'rgba(' + bv + ',' + bv + ',' + bv + ',' + alpha + ')');
          bg.addColorStop(1, 'rgba(128,128,128,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(wx, wy, br, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    // Crisp pebbles, soil ridges & grass-blade micro relief
    for (var i = 0; i < 22000; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var r = 0.7 + rand() * 2.8;
      var v = 46 + Math.floor(rand() * 164);
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      ctx.fillRect(x, y, r, r);
    }
    var bumpTex = makeTexture(c, 58, 44, false);
    // v4.12.0 PBR: derive tangent-space Normal + Roughness + AO maps from this heightfield
    var pbr = derivePbrMaps(c, 1.9, 0.9, 58, 44);
    bumpTex.userData = bumpTex.userData || {};
    bumpTex.userData.pbrNormalMap = pbr.normalMap;
    bumpTex.userData.pbrRoughnessMap = pbr.roughnessMap;
    bumpTex.userData.pbrAoMap = pbr.aoMap;
    return bumpTex;
  }

  /* ---- v4.12.0: soft round particle sprite (better than sparkStar for dust/sparks bursts) ---- */
  function createParticleDotTexture() {
    var size = 64;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- High-Detail Stratified Alpine Rock & Cliff Albedo + Bump ---- */
  function createRockStrataTextures(baseRgb, streakRgb, seed) {
    var size = 512;
    var col = makeCanvas(size, size);
    var bmp = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var bctx = bmp.getContext('2d');
    var rand = mulberry32(seed || 707);

    ctx.fillStyle = 'rgb(' + baseRgb[0] + ',' + baseRgb[1] + ',' + baseRgb[2] + ')';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    // Diagonal geological rock strata bands
    for (var y = 0; y < size; y += 6) {
      var lum = (rand() - 0.5) * 20;
      var r = Math.max(0, Math.min(255, Math.round(baseRgb[0] + lum)));
      var g = Math.max(0, Math.min(255, Math.round(baseRgb[1] + lum)));
      var b = Math.max(0, Math.min(255, Math.round(baseRgb[2] + lum)));
      var bh = 4 + Math.floor(rand() * 12);
      ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',0.42)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (var x = 0; x <= size; x += 32) {
        var wave = Math.sin((x / size) * Math.PI * 2 + y * 0.04) * (4 + rand() * 5);
        ctx.lineTo(x, y + wave);
      }
      ctx.lineTo(size, y + bh);
      ctx.lineTo(0, y + bh);
      ctx.closePath();
      ctx.fill();

      var bv = Math.max(88, Math.min(168, Math.round(128 + lum * 1.1)));
      bctx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
      bctx.fillRect(0, y, size, Math.max(2, bh - 1));
    }

    // Vertical erosion fractures & sharp craggy crevices
    for (var f = 0; f < 72; f++) {
      var fx = rand() * size;
      var fy = rand() * size;
      var len = 28 + rand() * 110;
      ctx.strokeStyle = rand() > 0.42 ? 'rgba(24,30,38,0.16)' : 'rgba(' + streakRgb[0] + ',' + streakRgb[1] + ',' + streakRgb[2] + ',0.22)';
      ctx.lineWidth = 0.9 + rand() * 1.8;
      bctx.strokeStyle = rand() > 0.42 ? 'rgba(48,48,48,0.28)' : 'rgba(220,220,220,0.26)';
      bctx.lineWidth = 1.0 + rand() * 1.9;
      ctx.beginPath(); bctx.beginPath();
      ctx.moveTo(fx, fy); bctx.moveTo(fx, fy);
      var px = fx, py = fy;
      for (var seg = 0; seg < 6; seg++) {
        px += (rand() - 0.5) * 20;
        py += len / 6;
        ctx.lineTo(px, py);
        bctx.lineTo(px, py);
      }
      ctx.stroke(); bctx.stroke();
    }

    // Micro-mineral speckle & lichen flecks
    for (var s = 0; s < 9000; s++) {
      var sx = rand() * size;
      var sy = rand() * size;
      var sz = 1 + rand() * 2.4;
      var hi = rand() > 0.5;
      ctx.fillStyle = hi ? 'rgba(255,250,240,0.08)' : 'rgba(18,22,28,0.09)';
      ctx.fillRect(sx, sy, sz, sz);
      var sbv = hi ? 195 : 65;
      bctx.fillStyle = 'rgba(' + sbv + ',' + sbv + ',' + sbv + ',0.14)';
      bctx.fillRect(sx, sy, sz, sz);
    }

    var pbrRock = derivePbrMaps(bmp, 3.0, 0.9, 1.25, 1.05);
    return {
      map: makeTexture(col, 1.25, 1.05, true),
      bumpMap: makeTexture(bmp, 1.25, 1.05, false),
      normalMap: pbrRock.normalMap,
      roughnessMap: pbrRock.roughnessMap,
      aoMap: pbrRock.aoMap,
      // v4.10.0 displacement source: same height canvas (linear) so rock silhouettes can bulge/cave along strata & fractures
      displacementMap: makeTexture(bmp, 1.25, 1.05, false),
    };
  }

  /* ---- Rushing Cascading Waterfall Foam Streak Texture ---- */
  function createWaterfallTexture() {
    var w = 256, h = 512;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    var rand = mulberry32(911);

    // Crisp bright vibrant cartoon cyan-turquoise sheet
    var bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, 'rgba(255,255,255,0.92)');
    bg.addColorStop(0.08, 'rgba(56,214,255,0.96)');
    bg.addColorStop(0.5, 'rgba(28,186,250,0.98)');
    bg.addColorStop(0.92, 'rgba(56,214,255,0.96)');
    bg.addColorStop(1, 'rgba(255,255,255,0.92)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Deep cyan side veins for extra volume in the falling sheet
    for (var vI = 0; vI < 26; vI++) {
      var vx = rand() * w;
      var vy = rand() * h;
      var vlen = 90 + rand() * 220;
      var vlw = 4 + rand() * 8;
      for (var voy = -1; voy <= 1; voy++) {
        var vsy = vy + voy * h;
        if (vsy > h || vsy + vlen < 0) continue;
        roundRectPath(ctx, vx - vlw * 0.5, vsy, vlw, vlen, vlw * 0.5);
        ctx.fillStyle = 'rgba(14,150,225,0.55)';
        ctx.fill();
      }
    }
    // Bold crisp white rounded cartoon water streaks (wrapped along Y)
    for (var i = 0; i < 72; i++) {
      var x = rand() * w;
      var y = rand() * h;
      var len = 56 + rand() * 160;
      var lw = 6 + rand() * 12;
      var bright = rand() > 0.3;
      var col = bright ? 'rgba(255,255,255,0.92)' : 'rgba(176,245,255,0.78)';
      for (var oy = -1; oy <= 1; oy++) {
        var sy = y + oy * h;
        if (sy > h || sy + len < 0) continue;
        roundRectPath(ctx, x - lw * 0.5, sy, lw, len, lw * 0.5);
        ctx.fillStyle = col;
        ctx.fill();
      }
    }
    // Tiny bright droplets sparkling inside the sheet
    for (var dI = 0; dI < 260; dI++) {
      var dx2 = rand() * w, dy2 = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(190,248,255,0.7)';
      ctx.beginPath();
      ctx.arc(dx2, dy2, 1.5 + rand() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTexture(c, 1, 2, true);
  }

  /* ---- Soft Volumetric 3D Cloud Puff Texture ---- */
  function createCloudPuffTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var puffs = [
      { x: 128, y: 132, r: 96, a: 0.78 },
      { x: 86, y: 138, r: 64, a: 0.62 },
      { x: 170, y: 136, r: 68, a: 0.64 },
      { x: 126, y: 98, r: 68, a: 0.72 },
      { x: 150, y: 108, r: 54, a: 0.55 },
      { x: 96, y: 108, r: 52, a: 0.52 },
    ];
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      var g = ctx.createRadialGradient(p.x, p.y - p.r * 0.14, 4, p.x, p.y, p.r);
      g.addColorStop(0, 'rgba(255,255,255,' + p.a + ')');
      g.addColorStop(0.55, 'rgba(244,249,255,' + (p.a * 0.48) + ')');
      g.addColorStop(1, 'rgba(220,235,252,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Soft Waterfall Spray Mist Texture ---- */
  function createMistTexture() {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(242,252,255,0.75)');
    g.addColorStop(0.45, 'rgba(210,242,252,0.36)');
    g.addColorStop(1, 'rgba(180,228,248,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Soft Ground Contact Shadow Disc for Trees, Rocks & Props ---- */
  function createContactShadowTexture() {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.49);
    g.addColorStop(0, 'rgba(34, 54, 64, 0.44)');
    g.addColorStop(0.45, 'rgba(42, 62, 72, 0.24)');
    g.addColorStop(0.78, 'rgba(48, 68, 78, 0.08)');
    g.addColorStop(1, 'rgba(48, 68, 78, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Soft Organic Warm Dust Puff Texture (Movement Trails) ---- */
  function createDustTexture() {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var puffs = [
      { x: 64, y: 64, r: 44, a: 0.72 },
      { x: 46, y: 58, r: 30, a: 0.5 },
      { x: 82, y: 62, r: 28, a: 0.48 },
      { x: 60, y: 46, r: 26, a: 0.42 },
    ];
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      var g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
      g.addColorStop(0, 'rgba(255, 242, 212, ' + p.a + ')');
      g.addColorStop(0.5, 'rgba(222, 198, 152, ' + (p.a * 0.5) + ')');
      g.addColorStop(1, 'rgba(186, 158, 114, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Crisp 4-Point Blazing Spark Star Texture (Clash / Capture / Upgrade) ---- */
  function createSparkStarTexture() {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var cx = size / 2, cy = size / 2;
    var core = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.44);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.22, 'rgba(255,244,195,0.88)');
    core.addColorStop(0.52, 'rgba(255,190,72,0.32)');
    core.addColorStop(1, 'rgba(255,140,20,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(cx, cy);
    for (var i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      var rg = ctx.createLinearGradient(0, 0, 0, -size * 0.48);
      rg.addColorStop(0, 'rgba(255,255,255,0.95)');
      rg.addColorStop(0.45, 'rgba(255,232,150,0.48)');
      rg.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-4.5, 0);
      ctx.quadraticCurveTo(-1.2, -size * 0.18, 0, -size * 0.48);
      ctx.quadraticCurveTo(1.2, -size * 0.18, 4.5, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Smooth Concentric Shockwave Ring Texture ---- */
  function createShockwaveRingTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, size * 0.18, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.46, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.84, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Soft Additive Castle Aura Halo Disc Texture ---- */
  function createCastleHaloTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.49);
    g.addColorStop(0, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.38, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.68, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.84, 'rgba(255,255,255,0.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Glowing Soft Sprites (Sparks, Fire, Smoke, Light Beam) ---- */
  function createGlowSprite(innerColor, midColor, outerColor) {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, innerColor || 'rgba(255,250,210,1)');
    g.addColorStop(0.35, midColor || 'rgba(255,180,55,0.65)');
    g.addColorStop(1, outerColor || 'rgba(255,140,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Cobblestone Road Texture ---- */
  function createCobbleTexture() {
    var size = 128;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var rand = mulberry32(808);
    ctx.fillStyle = '#5a4e3e';
    ctx.fillRect(0, 0, size, size);
    for (var y = 0; y < 8; y++) {
      for (var x = 0; x < 4; x++) {
        var bx = x * 32 + (y % 2) * 16 - 8;
        var v = 135 + Math.floor((rand() - 0.5) * 45);
        ctx.fillStyle = 'rgb(' + (v + 18) + ',' + (v + 8) + ',' + (v - 10) + ')';
        roundRectPath(ctx, bx + 2, y * 16 + 2, 28, 12, 3);
        ctx.fill();
      }
    }
    return makeTexture(c, 1, 6, true);
  }

  /* ---- Woven Heraldic Banner Texture ---- */
  function createBannerTexture(primaryHex, accentHex, symbol) {
    var w = 128, h = 96;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');

    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, primaryHex);
    g.addColorStop(1, '#0c1018');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = primaryHex;
    ctx.fillRect(0, 10, w, h - 20);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 5, w, 6);
    ctx.fillRect(0, h - 11, w, 6);

    ctx.save();
    ctx.translate(w * 0.44, h * 0.5);
    ctx.fillStyle = accentHex;
    if (symbol === 'crown') {
      ctx.beginPath();
      ctx.moveTo(-18, 12); ctx.lineTo(-22, -10); ctx.lineTo(-9, 1);
      ctx.lineTo(0, -16); ctx.lineTo(9, 1); ctx.lineTo(22, -10); ctx.lineTo(18, 12);
      ctx.closePath(); ctx.fill();
    } else if (symbol === 'flame') {
      ctx.beginPath();
      ctx.moveTo(0, -19); ctx.quadraticCurveTo(20, -2, 12, 16);
      ctx.quadraticCurveTo(0, 22, -12, 16); ctx.quadraticCurveTo(-20, -2, 0, -19);
      ctx.fill();
    } else if (symbol === 'crescent') {
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.arc(6, 0, 12, 1.55 * Math.PI, 0.45 * Math.PI, true);
      ctx.closePath(); ctx.fill();
    } else if (symbol === 'sun') {
      for (var i = 0; i < 8; i++) {
        ctx.save(); ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath(); ctx.moveTo(-3, -10); ctx.lineTo(0, -21); ctx.lineTo(3, -10); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
    } else if (symbol === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -18); ctx.lineTo(16, 0); ctx.lineTo(0, 18); ctx.lineTo(-16, 0);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -17); ctx.lineTo(14, -7); ctx.lineTo(11, 10); ctx.lineTo(0, 18); ctx.lineTo(-11, 10); ctx.lineTo(-14, -7);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    var tex = new THREE.CanvasTexture(c);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---- Crisp High-DPI Pooled Castle Floating Badge ---- */
  function createBadgeRenderer() {
    var w = 224, h = 96;
    var canvas = makeCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var tex = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;

    function draw(state) {
      ctx.clearRect(0, 0, w, h);
      var color = state.color || '#7c8b9c';
      var dark = state.darkColor || '#26303d';
      var troops = Math.floor(state.troops);
      var level = state.level || 1;
      var type = state.type || 1;
      var selected = !!state.selected;
      var targetable = !!state.targetable;
      var isPlayer = !!state.isPlayer;
      var scouted = !!state.scouted;
      var hiddenCount = !isPlayer && !scouted;

      if (selected || targetable) {
        ctx.save();
        roundRectPath(ctx, 20, 10, w - 40, 56, 28);
        ctx.shadowColor = selected ? '#ffe066' : '#ff3d3d';
        ctx.shadowBlur = selected ? 18 : 12;
        ctx.fillStyle = selected ? 'rgba(255,224,102,0.3)' : 'rgba(255,61,61,0.28)';
        ctx.fill();
        ctx.restore();
      }

      roundRectPath(ctx, 26, 14, w - 52, 48, 24);
      var bg = ctx.createLinearGradient(0, 14, 0, 62);
      if (scouted && !isPlayer) {
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(1, '#cfe9ff');
      } else {
        bg.addColorStop(0, '#1f3666');
        bg.addColorStop(1, '#132242');
      }
      ctx.fillStyle = bg;
      ctx.fill();

      // Chunky bold cartoon outer ink border + inner colored rim!
      ctx.lineWidth = selected ? 6.5 : 5;
      ctx.strokeStyle = '#121a30';
      ctx.stroke();
      ctx.lineWidth = selected ? 3.5 : 2.6;
      ctx.strokeStyle = selected ? '#ffe45e' : targetable ? '#ff4757' : (scouted && !isPlayer ? '#38b2ff' : color);
      ctx.stroke();

      // Crest icon
      var cx = 54, cy = 38;
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      var cg = ctx.createLinearGradient(cx, cy - 17, cx, cy + 17);
      cg.addColorStop(0, color);
      cg.addColorStop(1, dark);
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(255,235,175,0.85)';
      ctx.stroke();

      ctx.fillStyle = '#fff9e0';
      ctx.save();
      ctx.translate(cx, cy);
      if (type === 3) {
        ctx.beginPath();
        ctx.moveTo(-8, 6); ctx.lineTo(-10, -4); ctx.lineTo(-3, 0); ctx.lineTo(0, -9); ctx.lineTo(3, 0); ctx.lineTo(10, -4); ctx.lineTo(8, 6);
        ctx.closePath(); ctx.fill();
      } else if (type === 2) {
        ctx.beginPath();
        ctx.moveTo(0, -9); ctx.lineTo(8, -4); ctx.lineTo(7, 3); ctx.lineTo(0, 9); ctx.lineTo(-7, 3); ctx.lineTo(-8, -4);
        ctx.closePath(); ctx.fill();
      } else if (type === 1) {
        ctx.fillRect(-6, -1, 12, 8);
        ctx.beginPath(); ctx.moveTo(-8, -1); ctx.lineTo(0, -8); ctx.lineTo(8, -1); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      ctx.font = '900 28px "Cairo", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = (scouted && !isPlayer) ? '#0a2240' : (hiddenCount ? '#ffd875' : '#ffffff');
      var tTxt = hiddenCount ? '?' : (window.KingdomSystems ? window.KingdomSystems.formatCompact(troops, false) : String(troops));
      if (tTxt.length > 5) ctx.font = '900 22px "Cairo", "Segoe UI", system-ui, sans-serif';
      ctx.fillText(tTxt, 128, 39);

      // Small scout-eye indicator dot when revealed!
      if (scouted && !isPlayer) {
        ctx.beginPath();
        ctx.arc(174, 24, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#1b7fff';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(174, 24, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Compact gold level stars (1..5) or crisp level pill (6..200)
      if (level <= 5 && (level > 1 || type === 3)) {
        var sp = 14;
        var sx0 = w / 2 - ((level - 1) * sp) / 2;
        for (var i = 0; i < level; i++) {
          ctx.save();
          ctx.translate(sx0 + i * sp, 78);
          ctx.beginPath();
          for (var p = 0; p < 5; p++) {
            var ang = (p * 4 * Math.PI) / 5 - Math.PI / 2;
            var rx = Math.cos(ang) * 6;
            var ry = Math.sin(ang) * 6;
            if (p === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.closePath();
          ctx.fillStyle = '#ffd55e';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#301c02';
          ctx.stroke();
          ctx.restore();
        }
      } else if (level >= 6) {
        roundRectPath(ctx, w / 2 - 34, 65, 68, 22, 11);
        ctx.fillStyle = 'rgba(18, 26, 42, 0.94)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffd55e';
        ctx.stroke();
        ctx.font = '900 14px "Cairo", "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = '#ffe182';
        ctx.fillText('م ' + level, w / 2, 77);
      }

      tex.needsUpdate = true;
    }

    return { texture: tex, draw: draw, dispose: function () { tex.dispose(); } };
  }

  function createArmyBadgeRenderer() {
    var w = 112, h = 52;
    var canvas = makeCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var tex = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;

    function draw(count, colorHex, isBoosted) {
      ctx.clearRect(0, 0, w, h);
      roundRectPath(ctx, 12, 8, w - 24, h - 16, 18);
      var bg = ctx.createLinearGradient(0, 8, 0, h - 8);
      bg.addColorStop(0, colorHex || '#3b9eff');
      bg.addColorStop(1, '#0d2244');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = isBoosted ? 4.5 : 2.5;
      ctx.strokeStyle = isBoosted ? '#ffe066' : 'rgba(255,255,255,0.92)';
      ctx.stroke();
      // Subtle upper specular sheen
      roundRectPath(ctx, 15, 10, w - 30, (h - 20) * 0.42, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.font = '900 24px "Cairo", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      var cTxt = window.KingdomSystems ? window.KingdomSystems.formatCompact(Math.max(1, Math.round(count)), false) : String(Math.max(1, Math.round(count)));
      if (cTxt.length > 4) ctx.font = '900 19px "Cairo", "Segoe UI", system-ui, sans-serif';
      ctx.fillText(cTxt, w / 2, h / 2 + 1);
      tex.needsUpdate = true;
    }

    return { texture: tex, draw: draw, dispose: function () { tex.dispose(); } };
  }

  /* ---- Live Floating Blue Arrival Countdown Timer Badge ---- */
  function createTimerBadgeRenderer() {
    var w = 144, h = 48;
    var canvas = makeCanvas(w, h);
    var ctx = canvas.getContext('2d');
    var tex = new THREE.CanvasTexture(canvas);
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;

    function draw(secondsLeft, isScout) {
      ctx.clearRect(0, 0, w, h);
      roundRectPath(ctx, 6, 6, w - 12, h - 12, 16);
      var g = ctx.createLinearGradient(0, 6, 0, h - 6);
      if (isScout) {
        g.addColorStop(0, '#0ea5e9');
        g.addColorStop(1, '#0369a1');
      } else {
        g.addColorStop(0, '#2563eb');
        g.addColorStop(1, '#1d4ed8');
      }
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#e0f2fe';
      ctx.stroke();

      var s = Math.max(0, Math.ceil(secondsLeft));
      var mm = Math.floor(s / 60);
      var ss = s % 60;
      var label = (isScout ? '◈ ' : '') + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
      ctx.font = '900 22px "Cairo", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, w / 2, h / 2 + 1);
      tex.needsUpdate = true;
    }

    return { texture: tex, draw: draw, dispose: function () { tex.dispose(); } };
  }

  global.TextureFactory = {
    createToonGradientMap: createToonGradientMap,
    getToonRamp3: getToonRamp3,
    getToonRamp4: getToonRamp4,
    derivePbrMaps: derivePbrMaps,
    createStoneTextures: createStoneTextures,
    createRoofTextures: createRoofTextures,
    createTerrainDetailTexture: createTerrainDetailTexture,
    createRockStrataTextures: createRockStrataTextures,
    createWaterfallTexture: createWaterfallTexture,
    createCloudPuffTexture: createCloudPuffTexture,
    createMistTexture: createMistTexture,
    createContactShadowTexture: createContactShadowTexture,
    createDustTexture: createDustTexture,
    createSparkStarTexture: createSparkStarTexture,
    createParticleDotTexture: createParticleDotTexture,
    createShockwaveRingTexture: createShockwaveRingTexture,
    createCastleHaloTexture: createCastleHaloTexture,
    createGlowSprite: createGlowSprite,
    createCobbleTexture: createCobbleTexture,
    createBannerTexture: createBannerTexture,
    createBadgeRenderer: createBadgeRenderer,
    createArmyBadgeRenderer: createArmyBadgeRenderer,
    createTimerBadgeRenderer: createTimerBadgeRenderer,
  };
})(window);
