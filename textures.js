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

  /* ---- Rich Dressed Ashlar Stone Masonry (Customizable Biome Tint) ---- */
  function createStoneTextures(baseRgb, mortarHex, mossHex, seed) {
    var size = 256;
    var col = makeCanvas(size, size);
    var bmp = makeCanvas(size, size);
    var ctx = col.getContext('2d');
    var bctx = bmp.getContext('2d');
    var rand = mulberry32(seed || 101);

    ctx.fillStyle = mortarHex || '#7d7364';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#555555';
    bctx.fillRect(0, 0, size, size);

    var rows = 8;
    var rowH = size / rows;
    for (var r = 0; r < rows; r++) {
      var cols = 4;
      var offset = (r % 2) * (size / cols / 2);
      for (var c = -1; c <= cols; c++) {
        var bx = c * (size / cols) + offset;
        var bw = size / cols;
        var v = Math.floor((rand() - 0.5) * 34);
        var red = Math.max(0, Math.min(255, baseRgb[0] + v));
        var grn = Math.max(0, Math.min(255, baseRgb[1] + v));
        var blu = Math.max(0, Math.min(255, baseRgb[2] + v));

        var g = ctx.createLinearGradient(bx, r * rowH, bx, r * rowH + rowH);
        g.addColorStop(0, 'rgb(' + Math.min(255, red + 18) + ',' + Math.min(255, grn + 16) + ',' + Math.min(255, blu + 12) + ')');
        g.addColorStop(1, 'rgb(' + Math.max(0, red - 24) + ',' + Math.max(0, grn - 24) + ',' + Math.max(0, blu - 22) + ')');
        ctx.fillStyle = g;
        ctx.fillRect(bx + 1.5, r * rowH + 1.5, bw - 3, rowH - 3);

        // Chiseled grain & weathered pits
        for (var s = 0; s < 18; s++) {
          ctx.fillStyle = rand() > 0.45 ? 'rgba(255,246,224,0.14)' : 'rgba(30,24,18,0.22)';
          ctx.fillRect(bx + 3 + rand() * (bw - 8), r * rowH + 3 + rand() * (rowH - 8), 2 + rand() * 5, 2 + rand() * 3);
        }

        var bv = 170 + Math.floor(rand() * 68);
        bctx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
        bctx.fillRect(bx + 3, r * rowH + 3, bw - 6, rowH - 6);
        bctx.strokeStyle = 'rgba(255,255,255,0.28)';
        bctx.lineWidth = 1.2;
        bctx.strokeRect(bx + 3.5, r * rowH + 3.5, bw - 7, rowH - 7);
      }
    }

    // Bottom weathering AO + subtle moss/sand staining
    var wg = ctx.createLinearGradient(0, size * 0.62, 0, size);
    wg.addColorStop(0, 'rgba(0,0,0,0)');
    wg.addColorStop(1, mossHex || 'rgba(36,48,26,0.42)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, size, size);

    return {
      map: makeTexture(col, 1.25, 1.0, true),
      bumpMap: makeTexture(bmp, 1.25, 1.0, false),
    };
  }

  /* ---- Deep Scalloped Roof Tile Texture (High Contrast) ---- */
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

    var rows = 12;
    var cols = 12;
    var tw = size / cols;
    var th = size / rows;
    for (var r = -1; r < rows + 1; r++) {
      var off = (r % 2) * (tw * 0.5);
      for (var c = -1; c < cols + 1; c++) {
        var cx = c * tw + off + tw * 0.5;
        var cy = r * th + th * 0.5;
        var lum = 0.84 + rand() * 0.3;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, tw * 0.54, 0, Math.PI, false);
        ctx.lineTo(cx - tw * 0.54, cy - th * 0.65);
        ctx.lineTo(cx + tw * 0.54, cy - th * 0.65);
        ctx.closePath();
        ctx.fillStyle = baseHex;
        ctx.fill();
        ctx.fillStyle = lum > 1 ? 'rgba(255,248,230,' + ((lum - 1) * 0.55) + ')' : 'rgba(10,6,4,' + ((1 - lum) * 0.8) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1.0;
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

    return {
      map: makeTexture(col, 1.75, 1.35, true),
      bumpMap: makeTexture(bmp, 1.75, 1.35, false),
    };
  }

  /* ---- Terrain Micro-Detail Bump ---- */
  function createTerrainDetailTexture() {
    var size = 256;
    var c = makeCanvas(size, size);
    var ctx = c.getContext('2d');
    var rand = mulberry32(303);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (var i = 0; i < 9000; i++) {
      var x = rand() * size;
      var y = rand() * size;
      var r = 0.8 + rand() * 2.2;
      var v = 70 + Math.floor(rand() * 116);
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      ctx.fillRect(x, y, r, r);
    }
    return makeTexture(c, 36, 32, false);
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
        // Crisp bright revealed scouting pill right beside enemy flag!
        bg.addColorStop(0, '#eef7ff');
        bg.addColorStop(1, '#d2e6f7');
      } else {
        bg.addColorStop(0, 'rgba(10, 18, 32, 0.94)');
        bg.addColorStop(1, 'rgba(5, 10, 19, 0.97)');
      }
      ctx.fillStyle = bg;
      ctx.fill();

      ctx.lineWidth = selected ? 4.5 : 3;
      ctx.strokeStyle = selected ? '#ffe27a' : targetable ? '#ff4747' : (scouted && !isPlayer ? '#38a6ff' : color);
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
      ctx.fillStyle = colorHex || '#2b7fff';
      ctx.fill();
      ctx.lineWidth = isBoosted ? 4.5 : 2.5;
      ctx.strokeStyle = isBoosted ? '#ffe066' : 'rgba(255,255,255,0.92)';
      ctx.stroke();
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

  /* ---- Sequential Animated White Directional Chevron Texture (▸ ▸ ▸) ---- */
  function createChevronTexture() {
    var w = 64, h = 128;
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Hairline center thread proportional to soldier scale
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fillRect(24, 0, 16, h);

    for (var i = 0; i < 2; i++) {
      var y = i * 64 + 32;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 1)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(16, y + 13);
      ctx.lineTo(32, y - 11);
      ctx.lineTo(48, y + 13);
      ctx.stroke();
      ctx.restore();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  global.TextureFactory = {
    createStoneTextures: createStoneTextures,
    createRoofTextures: createRoofTextures,
    createTerrainDetailTexture: createTerrainDetailTexture,
    createGlowSprite: createGlowSprite,
    createCobbleTexture: createCobbleTexture,
    createBannerTexture: createBannerTexture,
    createBadgeRenderer: createBadgeRenderer,
    createArmyBadgeRenderer: createArmyBadgeRenderer,
    createTimerBadgeRenderer: createTimerBadgeRenderer,
    createChevronTexture: createChevronTexture,
  };
})(window);
