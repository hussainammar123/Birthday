/* js/scenes/marquee.js · BDAY.Marquee — Sculpted Glowing Rose-Gold Name Sign
   Upgraded from squished Bungee Hairline pixel-walk dots to crisp luxury vector
   typography in Playfair Display (weight 700, full natural width) with 3D velvet
   extrusion, champagne-rose luminous gradient face, fine gold rim highlight,
   delicate twinkling starlight glints, and soft ambient halo + reflection.
   Preserves the full BDAY.Marquee API contract expected by peak.js & card.js. */
(function (root) {
  'use strict';
  var BDAY = root.BDAY || (root.BDAY = {});

  var R = {
    face: 0.14, groove: 0.04, shadow: 0.15, depthX: 0.018, depthY: 0.028,
    bulb: 0.024, socket: 0.026, halo: 0.16, bloom: 0.42,
    spacing: 0.12, dense: 0.034, gap: 0.14, space: 0.36, pad: 0.24,
    head: 0.44, lineGap: 0.22, reflect: 0.38
  };

  var FONT = {
    family: '"Playfair Display", "Shrikhand", Georgia, serif',
    weight: '700',
    sx: 1.0
  };

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function fontAt(px) {
    return FONT.weight + ' ' + px + 'px ' + FONT.family;
  }

  function graphemes(s) {
    s = String(s == null ? '' : s);
    try {
      if (root.Intl && Intl.Segmenter) {
        var out = [];
        var it = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s);
        Array.from(it).forEach(function (g) { out.push(g.segment); });
        return out;
      }
    } catch (e) { /* fall back */ }
    return Array.from(s);
  }

  var RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
  var LTR = /[A-Za-z\u00C0-\u024F\u0370-\u04FF\u0900-\u1FFF\u3040-\u9FFF\uAC00-\uD7AF]/;

  function segments(line) {
    line = String(line == null ? '' : line);
    var r = line.search(RTL), l = line.search(LTR), rtl = r >= 0 && (l < 0 || r < l);
    var words = line.split(' '), out = [];
    if (rtl) words.reverse();
    words.forEach(function (w, i) {
      if (i) out.push(' ');
      if (w) Array.prototype.push.apply(out, RTL.test(w) ? [w] : graphemes(w));
    });
    return { segs: out, rtl: rtl };
  }

  var LETTER = /[0-9A-Za-z\u00C0-\u024F\u0370-\u1FFF\u2C00-\u2DFF\u3040-\uD7FF\uF900-\uFDFF\uFE30-\uFFEF]/;
  function symScale(probe, ch) {
    if (LETTER.test(ch)) return 1;
    var m = probe.measureText(ch), c = probe.measureText('H').actualBoundingBoxAscent || 0;
    var h = (m.actualBoundingBoxAscent || 0) + Math.max(0, m.actualBoundingBoxDescent || 0);
    return c > 0 && h > c * 1.04 ? c / h : 1;
  }

  function hash(n) {
    n = (n ^ 61) ^ (n >>> 16);
    n = n + (n << 3);
    n = n ^ (n >>> 4);
    n = Math.imul(n, 0x27d4eb2d);
    return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
  }

  function sprite(r, stops) {
    var c = canvas(r * 2, r * 2), x = c.getContext('2d');
    var g = x.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    x.fillStyle = g;
    x.fillRect(0, 0, r * 2, r * 2);
    return c;
  }

  /* Soft four-point star sparkle */
  function drawSparkle(cx, x, y, r, alpha) {
    if (alpha <= 0.01) return;
    cx.save();
    cx.globalAlpha = alpha;
    cx.translate(x, y);
    cx.fillStyle = '#fff9eb';
    cx.beginPath();
    for (var i = 0; i < 4; i++) {
      var a = (i * Math.PI) / 2;
      cx.lineTo(Math.cos(a) * r * 1.9, Math.sin(a) * r * 1.9);
      cx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.42, Math.sin(a + Math.PI / 4) * r * 0.42);
    }
    cx.closePath();
    cx.fill();
    cx.restore();
  }

  /* Measure one glyph & place tasteful twinkling glints along its outer silhouette */
  function measureGlyph(ch, fontPx, seed) {
    var probe = canvas(4, 4).getContext('2d');
    probe.font = fontAt(fontPx);
    var k = symScale(probe, ch);
    var usePx = k < 1 ? fontPx * k : fontPx;
    probe.font = fontAt(usePx);
    var m = probe.measureText(ch);
    var L = (m.actualBoundingBoxLeft || 0) * FONT.sx;
    var Rt = (m.actualBoundingBoxRight || m.width) * FONT.sx;
    var A = m.actualBoundingBoxAscent || usePx * 0.72;
    var D = Math.max(0, m.actualBoundingBoxDescent || 0);
    var w = Math.max(4, L + Rt);
    var h = Math.max(4, A + D);

    /* Sample a few elegant sparkle anchors on the glyph's actual ink edge */
    var glints = [];
    try {
      var sc = 0.5;
      var pad = 4;
      var cv = canvas(w * sc + pad * 2, h * sc + pad * 2);
      var cx = cv.getContext('2d');
      cx.font = fontAt(usePx * sc);
      cx.fillStyle = '#fff';
      cx.fillText(ch, pad + L * sc, pad + A * sc);
      var px = cx.getImageData(0, 0, cv.width, cv.height).data;
      var candidates = [];
      for (var y = 1; y < cv.height - 1; y += 3) {
        for (var x = 1; x < cv.width - 1; x += 3) {
          var a = px[(y * cv.width + x) * 4 + 3];
          if (a < 180) continue;
          var topEmpty = px[((y - 1) * cv.width + x) * 4 + 3] < 80;
          var leftEmpty = px[(y * cv.width + (x - 1)) * 4 + 3] < 80;
          if (topEmpty || leftEmpty) {
            candidates.push({
              rx: (x - pad) / sc - L,
              ry: (y - pad) / sc - A
            });
          }
        }
      }
      if (candidates.length) {
        var count = Math.min(5, Math.max(3, Math.round(w / (fontPx * 0.28))));
        var step = Math.max(1, Math.floor(candidates.length / count));
        for (var i = 0; i < count; i++) {
          var idx = (Math.floor(hash(seed * 17 + i * 31) * step) + i * step) % candidates.length;
          glints.push(candidates[idx]);
        }
      }
    } catch (e) { /* skip edge sampling if unavailable */ }

    return {
      ch: ch,
      fontPx: usePx,
      L: L,
      R: Rt,
      A: A,
      D: D,
      w: w,
      h: h,
      glints: glints
    };
  }

  /* Layout: one line, or two when splitting words makes letters meaningfully taller */
  function layout(text, o) {
    var probe = canvas(4, 4).getContext('2d'), F = 100;
    probe.font = fontAt(F);
    var cap = (probe.measureText('H').actualBoundingBoxAscent || 72) / F;

    function units(str) {
      var u = R.pad * 2, first = true, gs = segments(str).segs;
      for (var i = 0; i < gs.length; i++) {
        if (gs[i] === ' ') { u += R.space; first = true; continue; }
        var m = probe.measureText(gs[i]), k = symScale(probe, gs[i]);
        var adv = Math.max(m.width, (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || 0));
        u += (adv * k * FONT.sx) / (F * cap) + (first ? 0 : R.gap);
        first = false;
      }
      return u;
    }

    var words = String(text || '').split(/\s+/).filter(Boolean);
    var lines = [words.join(' ')];
    var H = Math.min(o.maxCap, o.maxWidth / Math.max(0.5, units(lines[0])));
    if (words.length > 1) {
      var best = null;
      for (var s = 1; s < words.length; s++) {
        var a = words.slice(0, s).join(' '), b = words.slice(s).join(' ');
        var u = Math.max(units(a), units(b));
        if (!best || u < best.u) best = { u: u, l: [a, b] };
      }
      var H2 = Math.min(o.maxCap2 || o.maxCap * 0.8, o.maxWidth / best.u);
      if (H2 > H * 1.25) { lines = best.l; H = H2; }
    }
    var finalH = Math.max(o.minCap || 24, H);
    return { lines: lines, H: finalH, fontPx: finalH / cap, units: units };
  }

  function Marquee(cv, text, opts) {
    this.cv = cv;
    this.o = opts || {};
    this.text = text;
    this.cache = {};
    this.lit = {};
    this.build();
  }

  Marquee.prototype.build = function () {
    var o = this.o;
    var lay = layout(this.text, o);
    var H = lay.H;
    this.cache = {};
    this.lit = {};
    this.H = H;
    this.lines = lay.lines;
    this.dpr = Math.min(o.dprCap || 2, root.devicePixelRatio || 1);

    var reflH = o.reflection || o.band ? H * R.reflect : 0;
    var top = H * R.head;
    var letters = [];
    var up = [], dn = [];

    lay.lines.forEach(function (line, li) {
      var x = (o.maxWidth - lay.units(line) * H) / 2 + R.pad * H;
      var first = true;
      var sg = segments(line);
      var gs = sg.segs;
      var from = letters.length;
      up[li] = H;
      dn[li] = 0;

      for (var i = 0; i < gs.length; i++) {
        var ch = gs[i];
        if (ch === ' ') { x += R.space * H; first = true; continue; }
        if (!first) x += R.gap * H;
        first = false;
        var g = measureGlyph(ch, lay.fontPx, letters.length + 1);
        up[li] = Math.max(up[li], g.A);
        dn[li] = Math.max(dn[li], g.D);
        letters.push({ ch: ch, g: g, line: li, x: x, w: g.w, i: letters.length });
        x += g.w;
      }
      if (sg.rtl) Array.prototype.push.apply(letters, letters.splice(from).reverse());
    });

    var pitch = H * (1 + R.lineGap);
    for (var p = 1; p < lay.lines.length; p++) {
      var need = dn[p - 1] + up[p] + H * R.lineGap;
      if (need > pitch + 0.08 * H) pitch = need;
    }

    this.pitch = pitch;
    this.baseY = top + H + (lay.lines.length - 1) * pitch;
    this.wCss = o.maxWidth;
    this.hCss = this.baseY + H * 0.22 + reflH;
    this.cv.width = Math.round(this.wCss * this.dpr);
    this.cv.height = Math.round(this.hCss * this.dpr);
    this.cv.style.width = this.wCss + 'px';
    this.cv.style.height = this.hCss + 'px';

    var bulbs = [];
    letters.forEach(function (L, li) {
      var g = L.g;
      var base = top + H + L.line * pitch;
      L.i = li;
      L.ox = L.x + g.L;
      L.base = base;
      L.cx = L.x + g.w / 2;
      L.cy = base - g.A / 2;
      L.box = {
        x: L.x - H * 0.06,
        y: base - g.A - H * 0.08,
        w: g.w + H * 0.12,
        h: g.A + g.D + H * 0.16
      };
      L.maxD = 1;
      L.bulbs = [];
      g.glints.forEach(function (pt, gi) {
        var b = {
          x: L.ox + pt.rx,
          y: base + pt.ry,
          li: li,
          k: bulbs.length,
          d: (gi + 0.5) / Math.max(1, g.glints.length)
        };
        L.bulbs.push(b);
        bulbs.push(b);
      });
    });

    this.letters = letters;
    this.bulbs = bulbs;

    var d = this.dpr;
    this.spr = {
      halo: sprite(Math.max(8, H * R.halo * d), [
        [0, 'rgba(255, 240, 212, 0.72)'],
        [0.32, 'rgba(255, 178, 138, 0.34)'],
        [0.68, 'rgba(232, 104, 143, 0.14)'],
        [1, 'rgba(232, 104, 143, 0)']
      ]),
      bloom: sprite(Math.max(16, H * R.bloom * d), [
        [0, 'rgba(255, 198, 145, 0.32)'],
        [0.45, 'rgba(242, 122, 158, 0.14)'],
        [1, 'rgba(232, 87, 123, 0)']
      ])
    };
  };

  Marquee.prototype.bloomScale = function () {
    var b = this.o.bloomScale;
    return b == null ? 1 : Math.max(0, +b || 0);
  };

  Marquee.prototype.paint = function (st) {
    var cv = this.cv;
    var cx = cv.getContext('2d');
    var d = this.dpr;
    var H = this.H;
    var s = this.spr;
    var bs = this.bloomScale();

    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1;
    cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.setTransform(d, 0, 0, d, 0, 0);

    var rBloom = s.bloom.width / 2 / d;
    var rHalo = s.halo.width / 2 / d;

    /* 1. Ambient warm rose-gold glow behind lit letters */
    if (bs > 0) {
      cx.save();
      cx.globalCompositeOperation = 'lighter';
      this.letters.forEach(function (L) {
        var lit = st.lit ? st.lit(L) : 0;
        var bAmt = st.bloomL ? st.bloomL(L) : (st.bloom || 0);
        var glowAlpha = Math.max(lit * 0.55, bAmt) * bs;
        if (glowAlpha <= 0.01) return;
        cx.globalAlpha = Math.min(1, glowAlpha);
        cx.drawImage(s.bloom, L.cx - rBloom, L.cy - rBloom, rBloom * 2, rBloom * 2);
      });
      cx.restore();
    }

    /* 2. Sculpted 3D Serif Lettering */
    this.letters.forEach(function (L) {
      var lit = st.lit ? Math.max(0, Math.min(1, st.lit(L))) : 0;
      var g = L.g;
      cx.save();
      cx.font = fontAt(g.fontPx);
      cx.textBaseline = 'alphabetic';
      cx.textAlign = 'left';
      cx.lineJoin = 'round';
      cx.lineCap = 'round';

      /* Subtle unlit silhouette before reveal */
      if (st.faces || lit === 0) {
        if (st.glint) {
          cx.fillStyle = 'rgba(255, 224, 210, ' + (st.glint * 0.38).toFixed(3) + ')';
          cx.fillText(L.ch, L.ox, L.base);
        }
      }

      if (lit > 0) {
        cx.globalAlpha = lit;

        /* Deep soft shadow for crisp float above cake */
        cx.save();
        cx.fillStyle = 'rgba(24, 6, 18, 0.52)';
        cx.fillText(L.ch, L.ox + H * 0.036, L.base + H * 0.056);
        cx.restore();

        /* 3D rose-plum metallic extrusion */
        var steps = Math.max(3, Math.min(6, Math.round(H * 0.05)));
        for (var e = steps; e >= 1; e--) {
          var t = e / steps;
          cx.fillStyle = e === steps ? '#3b1024' : '#6f1f40';
          cx.fillText(L.ch, L.ox + H * 0.024 * t, L.base + H * 0.034 * t);
        }

        /* Soft neon halo around glyph edge */
        cx.save();
        cx.shadowColor = 'rgba(255, 166, 128, 0.78)';
        cx.shadowBlur = H * 0.24;
        cx.fillStyle = 'rgba(255, 200, 180, 0.28)';
        cx.fillText(L.ch, L.ox, L.base);
        cx.restore();

        /* Champagne-gold to rose-pink radiant face gradient */
        var gr = cx.createLinearGradient(0, L.base - g.A, 0, L.base + g.D * 0.35);
        gr.addColorStop(0, '#fff7e6');
        gr.addColorStop(0.28, '#ffd3a8');
        gr.addColorStop(0.62, '#ff98b6');
        gr.addColorStop(1, '#d85582');
        cx.fillStyle = gr;
        cx.fillText(L.ch, L.ox, L.base);

        /* Fine illuminated ivory-gold rim stroke */
        cx.strokeStyle = 'rgba(255, 246, 224, 0.78)';
        cx.lineWidth = Math.max(1, H * 0.014);
        cx.strokeText(L.ch, L.ox, L.base);

        /* Delicate upper inner sheen */
        cx.save();
        var sheen = cx.createLinearGradient(0, L.base - g.A, 0, L.base - g.A * 0.3);
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
        sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
        cx.fillStyle = sheen;
        cx.fillText(L.ch, L.ox, L.base);
        cx.restore();
      }
      cx.restore();
    });

    /* 3. Delicate twinkling starlight glints along each lit letter */
    cx.save();
    this.bulbs.forEach(function (b) {
      var lv = st.level ? st.level(b) : 0;
      if (lv <= 0.05) return;
      var sparkleSize = Math.max(2.2, H * R.bulb * (0.85 + 0.35 * Math.min(1.2, lv)));
      cx.globalCompositeOperation = 'lighter';
      cx.globalAlpha = Math.min(1, lv) * 0.45;
      var rh = rHalo * 0.45;
      cx.drawImage(s.halo, b.x - rh, b.y - rh, rh * 2, rh * 2);
      cx.globalCompositeOperation = 'source-over';
      drawSparkle(cx, b.x, b.y, sparkleSize, Math.min(1, lv) * 0.92);
    });
    cx.restore();

    if (st.reflect && this.o.reflection) this.reflection(cx);
  };

  Marquee.prototype.reflection = function (cx) {
    var d = this.dpr;
    var by = this.baseY;
    var h = this.H * R.reflect;
    var c = this.cv;
    if (!this.cache.refl) {
      var q = 0.25;
      var src = canvas(c.width * q, by * d * q);
      src.getContext('2d').drawImage(c, 0, 0, c.width, by * d, 0, 0, src.width, src.height);
      var r = canvas(c.width, h * d);
      var x = r.getContext('2d');
      var sh = h * d * q / 0.72;
      x.translate(0, r.height);
      x.scale(1, -1);
      x.drawImage(src, 0, src.height - sh, src.width, sh, 0, 0, r.width, r.height);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      var g = x.createLinearGradient(0, 0, 0, r.height);
      g.addColorStop(0, 'rgba(0,0,0,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, r.width, r.height);
      this.cache.refl = r;
    }
    cx.save();
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.drawImage(this.cache.refl, 0, Math.round((by + this.H * 0.04) * d));
    cx.restore();
  };

  /* ---- High-level states used by peak.js & card.js ---------------------- */
  Marquee.prototype.hidden = function () {
    this.paint({ glint: 0.16, glintShare: 0.12 });
  };

  Marquee.prototype.blink = function (share, seed) {
    this.paint({
      lit: function (L) { return hash(L.i * 19 + seed) < share ? 0.28 : 0; },
      level: function (b) { return hash(b.k * 31 + seed) < share ? 0.65 : 0; },
      glint: 0.1
    });
  };

  Marquee.prototype.writeFrame = function (t, T) {
    var n = this.letters.length;
    var per = Math.min(0.45, T * 0.6);
    var self = this;
    function start(i) { return n <= 1 ? 0 : i * (T - per) / (n - 1); }
    function lit(L) { return Math.max(0, Math.min(1, (t - start(L.i)) / per)); }
    this.paint({
      lit: lit,
      level: function (b) {
        var u = t - (start(b.li) + b.d * per);
        return u < 0 ? 0 : u < 0.08 ? 1.15 : 0.78;
      },
      bloomL: function (L) { return 0.55 * lit(L); }
    });
  };

  Marquee.prototype.unwriteFrame = function (t, T) {
    this.writeFrame(Math.max(0, T - t), T);
  };

  Marquee.prototype.litFrame = function (opts) {
    var ch = opts && opts.chase != null ? opts.chase : -1;
    var fl = opts && opts.flicker;
    var bloom = opts && opts.bloom != null ? opts.bloom : 0.55;
    var key = this.o.cache && !fl ? ch + '|' + bloom : null;
    if (key && this.lit[key]) {
      var cv = this.cv, cx = cv.getContext('2d');
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.globalAlpha = 1;
      cx.globalCompositeOperation = 'source-over';
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.drawImage(this.lit[key], 0, 0);
      return;
    }
    this.paint({
      lit: function (L) { return fl && fl.li === L.i && fl.off ? 0.62 : 1; },
      level: function (b) {
        if (fl && fl.li === b.li && fl.off) return 0.12;
        return ch < 0 ? 0.72 : (b.k % 3 === ch ? 1.18 : 0.42);
      },
      bloom: bloom,
      reflect: true
    });
    if (key && this.cv.width > 0) {
      var c = canvas(this.cv.width, this.cv.height);
      c.getContext('2d').drawImage(this.cv, 0, 0);
      this.lit[key] = c;
    }
  };

  Marquee.prototype.staticFrame = function (bloom) {
    this.litFrame({ chase: -1, bloom: bloom == null ? 0.35 : bloom });
  };

  Marquee.prototype.blank = function () {
    var cx = this.cv.getContext('2d');
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, this.cv.width, this.cv.height);
  };

  Marquee.prototype.letterBoxes = function () {
    return (this.letters || []).map(function (L) { return L.box; });
  };

  Marquee.prototype.viewportBoxes = function (merge) {
    if (!this.wCss || !this.hCss) return [];
    var r = this.cv.getBoundingClientRect();
    var kx = r.width / this.wCss;
    var ky = r.height / this.hCss;
    var bx = this.letterBoxes();
    if (merge) {
      var by = {};
      (this.letters || []).forEach(function (L) {
        var b = L.box, u = by[L.line];
        if (!u) { by[L.line] = { x: b.x, y: b.y, r: b.x + b.w, b: b.y + b.h }; return; }
        u.x = Math.min(u.x, b.x);
        u.y = Math.min(u.y, b.y);
        u.r = Math.max(u.r, b.x + b.w);
        u.b = Math.max(u.b, b.y + b.h);
      });
      bx = Object.keys(by).map(function (k) {
        var u = by[k];
        return { x: u.x, y: u.y, w: u.r - u.x, h: u.b - u.y };
      });
    }
    return bx.map(function (b) {
      return { x: r.left + b.x * kx, y: r.top + b.y * ky, w: b.w * kx, h: b.h * ky };
    });
  };

  Marquee.prototype.signRect = function () {
    var bx = this.viewportBoxes();
    if (!bx.length) return null;
    var l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    bx.forEach(function (q) {
      l = Math.min(l, q.x);
      t = Math.min(t, q.y);
      r = Math.max(r, q.x + q.w);
      b = Math.max(b, q.y + q.h);
    });
    if (typeof root.DOMRect === 'function') return new root.DOMRect(l, t, r - l, b - t);
    return { x: l, y: t, left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
  };

  Marquee.prototype.set = function (look) {
    var o = this.o;
    Object.keys(look || {}).forEach(function (k) { o[k] = look[k]; });
    this.lit = {};
    delete this.cache.refl;
  };

  Marquee.prototype.destroy = function () {
    this.cache = {};
    this.lit = {};
    this.letters = [];
    this.bulbs = [];
    this.cv.width = 0;
    this.cv.height = 0;
  };

  Marquee.R = R;
  Marquee.FONT = FONT;
  Marquee.layout = layout;
  Marquee.graphemes = graphemes;
  Marquee.fontString = function (px) { return fontAt(px); };
  BDAY.Marquee = Marquee;
})(window);
