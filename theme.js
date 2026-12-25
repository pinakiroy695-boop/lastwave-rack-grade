/* ============================================================================
   RACK GRADE 3.5.0 — theme script for LastWave (apiVersion 1)
   ----------------------------------------------------------------------------
   Runs as a function body: LastWave and pluginId are in scope; the final
   `return` is the theme cleanup. CSS does the visual work. This script adds:
     · the 56-glyph geometric icon pack
     · the Stardos Stencil + Barlow Semi Condensed + IBM Plex Mono webfont link (#rack-grade-fonts)
     · the paper VU plate in the player bar (#rg-dock-vu)
     · the Test Bench key in the player bar
     · the Test Bench deck page (/app/test-bench) with VU, analyser and custom queue
     · the Rack Grade Mini card in the mini-player window (#rg-mini)
   Every host API is feature-detected and wrapped in try/catch. No app region
   is replaced; all registrations are additive and pass pluginId.
   ========================================================================== */

var RG_ID = "rack-grade";
var RG_BENCH_ROUTE = "/app/test-bench";
var RG_BENCH_MODES = ["bars", "scope"];
var RG_BENCH_BANDS = [24, 32, 48];
var RG_DOCK_ID = "rg-dock-vu";
var RG_MINI_ID = "rg-mini";
var RG_FONT_ID = "rack-grade-fonts";
var RG_FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Stardos+Stencil:wght@400;700&display=swap";

var rgDisposed = false;
var rgCleanups = [];

/* ---- Small helpers ------------------------------------------------------ */

var rgClock = function (sec) {
  var s = Math.max(0, Math.floor(Number(sec) || 0));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return m + ":" + (r < 10 ? "0" : "") + r;
};

var rgba01 = function (v) {
  v = Number(v);
  if (!isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
};

/* textContent only for track data: titles and artists are never parsed. */
var rgNode = function (tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = String(text);
  return n;
};

var rgButton = function (label, aria, cls) {
  var b = rgNode("button", cls || "rgb-btn", label);
  b.type = "button";
  if (aria) b.setAttribute("aria-label", aria);
  return b;
};

var rgPerfOn = function () {
  try {
    return document.documentElement.getAttribute("data-performance") === "true";
  } catch (e) {
    return false;
  }
};

var rgPalette = function () {
  var fallback = {
    lcd: "#0b1207",
    lcdInk: "#ffc654",
    lcdDim: "#c29548",
    accent: "#f4b41f",
    accentHi: "#ffd257",
    accentLo: "#c98f0a",
    cream: "#ece1c0",
    ink: "#f0e7cb",
    ink2: "#c8be9f",
    ink3: "#a59b7e",
    vuRed: "#c8451a",
    vuInk: "#1c1f13",
    mono: "monospace"
  };
  try {
    var cs = getComputedStyle(document.documentElement);
    var v = function (name, fb) {
      var out = cs.getPropertyValue(name);
      out = out ? String(out).trim() : "";
      return out || fb;
    };
    return {
      lcd: v("--rg-lcd", fallback.lcd),
      lcdInk: v("--rg-lcd-ink", fallback.lcdInk),
      lcdDim: v("--rg-lcd-dim", fallback.lcdDim),
      accent: v("--rg-accent", fallback.accent),
      accentHi: v("--rg-accent-hi", fallback.accentHi),
      accentLo: v("--rg-accent-lo", fallback.accentLo),
      cream: v("--rg-vu-face", fallback.cream),
      ink: v("--rg-ink", fallback.ink),
      ink2: v("--rg-ink-2", fallback.ink2),
      ink3: v("--rg-ink-3", fallback.ink3),
      vuRed: v("--rg-vu-red", fallback.vuRed),
      vuInk: v("--rg-vu-ink", fallback.vuInk),
      mono: v("--rg-mono", fallback.mono)
    };
  } catch (e) {
    return fallback;
  }
};

var rgFrameRms = function (frame) {
  if (!frame) return 0;
  var r = Number(frame.rms);
  if (isFinite(r)) return rgba01(r);
  var b = Array.isArray(frame.bins) ? frame.bins : [];
  if (!b.length) return 0;
  var sum = 0;
  for (var i = 0; i < b.length; i++) sum += rgba01(b[i]);
  return rgba01(sum / b.length);
};

var rgRate = function (hz) {
  var n = Number(hz);
  if (!isFinite(n) || n <= 0) return "—";
  if (n >= 1000) {
    var k = Math.round((n / 1000) * 10) / 10;
    return String(k).replace(/\.0$/, "") + " kHz";
  }
  return Math.round(n) + " Hz";
};

var rgDepth = function (bits) {
  var n = Number(bits);
  if (!isFinite(n) || n <= 0) return "—";
  return Math.round(n) + "-bit";
};

var rgCodec = function (codec) {
  if (!codec) return "—";
  var s = String(codec).toUpperCase().replace(/[^A-Z0-9.+]/g, "");
  return s ? s.slice(0, 9) : "—";
};

/* ---- Storage preferences (namespace: pluginId) -------------------------- */

var rgStore = null;
try {
  if (LastWave && typeof LastWave.storage === "function" && pluginId) {
    rgStore = LastWave.storage(pluginId);
  }
} catch (e) {
  rgStore = null;
}

var rgPref = function (key, fallback) {
  try {
    if (!rgStore) return fallback;
    var v = rgStore.get(key, fallback);
    return v === undefined || v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
};

var rgSave = function (key, value) {
  try {
    if (rgStore) rgStore.set(key, value);
  } catch (e) {
    /* Storage is a nicety; every control still works without it. */
  }
};

/* ---- Fonts -------------------------------------------------------------- */

try {
  var rgOldFont = document.getElementById(RG_FONT_ID);
  if (rgOldFont && rgOldFont.parentNode) rgOldFont.parentNode.removeChild(rgOldFont);
  if (document.head && document.head.appendChild) {
    var rgFontLink = document.createElement("link");
    rgFontLink.id = RG_FONT_ID;
    rgFontLink.rel = "stylesheet";
    rgFontLink.href = RG_FONT_HREF;
    document.head.appendChild(rgFontLink);
    rgCleanups.push(function () {
      try {
        if (rgFontLink.parentNode) rgFontLink.parentNode.removeChild(rgFontLink);
      } catch (e) {}
    });
  }
} catch (e) {
  /* Fonts fall back to the OS stacks in theme.css. */
}

/* ---- Icon pack: 56 geometric 24×24 glyphs ------------------------------- */

var rgStroke = function (body) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
    'stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">' +
    body +
    "</svg>"
  );
};
var rgSolid = function (body) {
  return (
    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none" ' +
    'aria-hidden="true" focusable="false">' +
    body +
    "</svg>"
  );
};

var rgSpeaker = 'M4 9h4l4-3v12l-4-3H4z';

var RG_ICONS = {
  /* transport */
  play: rgSolid('<path d="M8 5l11 7-11 7z"/>'),
  pause: rgSolid('<rect x="6.5" y="5" width="3.5" height="14"/><rect x="14" y="5" width="3.5" height="14"/>'),
  next: rgSolid('<path d="M6 6l9 6-9 6z"/><rect x="16.5" y="5" width="2.5" height="14"/>'),
  prev: rgSolid('<path d="M18 6l-9 6 9 6z"/><rect x="5" y="5" width="2.5" height="14"/>'),
  shuffle: rgStroke('<path d="M3 7h4l10 10h4"/><path d="M17 14l4 3-4 3"/><path d="M3 17h4l10-10h4"/><path d="M17 4l4 3-4 3"/>'),
  repeat: rgStroke('<path d="M5 9V7h13"/><path d="M15 4l3 3-3 3"/><path d="M19 15v2H6"/><path d="M9 20l-3-3 3-3"/>'),
  repeatOne: rgStroke('<path d="M5 9V7h13"/><path d="M15 4l3 3-3 3"/><path d="M19 15v2H6"/><path d="M9 20l-3-3 3-3"/><path d="M11 11l1-.8v3.4"/><path d="M10.6 13.6h2.8"/>'),
  /* volume */
  volume: rgStroke('<path d="' + rgSpeaker + '"/><path d="M15 9.4a4.2 4.2 0 010 5.2"/>'),
  volumeLow: rgStroke('<path d="' + rgSpeaker + '"/><path d="M15 10.2a2.6 2.6 0 010 3.6"/>'),
  volumeHigh: rgStroke('<path d="' + rgSpeaker + '"/><path d="M15 9.4a4.2 4.2 0 010 5.2"/><path d="M17.8 7.2a8.2 8.2 0 010 9.6"/>'),
  volumeMute: rgStroke('<path d="' + rgSpeaker + '"/><path d="M15 9.5l4.5 5"/><path d="M19.5 9.5l-4.5 5"/>'),
  /* library and size */
  heart: rgStroke('<path d="M12 20l-7-7V8l3-3 4 3 4-3 3 3v5z"/>'),
  more: rgSolid('<rect x="4" y="10.5" width="3" height="3"/><rect x="10.5" y="10.5" width="3" height="3"/><rect x="17" y="10.5" width="3" height="3"/>'),
  queue: rgStroke('<path d="M4 6h16"/><path d="M4 11h11"/><path d="M4 16h11"/><path d="M18 11l3 2.5-3 2.5z" fill="currentColor" stroke="none"/>'),
  eq: rgStroke('<path d="M6 4v16M12 4v16M18 4v16"/><rect x="4" y="13" width="4" height="3" fill="currentColor" stroke="none"/><rect x="10" y="7" width="4" height="3" fill="currentColor" stroke="none"/><rect x="16" y="11" width="4" height="3" fill="currentColor" stroke="none"/>'),
  lyrics: rgStroke('<path d="M4 6h16"/><path d="M4 10.5h12"/><path d="M4 15h16"/><path d="M4 19.5h8"/>'),
  search: rgStroke('<circle cx="10.5" cy="10.5" r="5.5"/><path d="M14.8 14.8L21 21"/>'),
  home: rgStroke('<path d="M3 11l9-7 9 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>'),
  library: rgStroke('<path d="M3 6h6l2 3h10v10H3z"/><path d="M7 12h10"/>'),
  stats: rgStroke('<path d="M3 12h4l3-7 4 14 3-7h4"/>'),
  settings: rgStroke('<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/><rect x="7" y="4" width="3" height="4" fill="currentColor" stroke="none"/><rect x="14" y="10" width="3" height="4" fill="currentColor" stroke="none"/><rect x="9" y="16" width="3" height="4" fill="currentColor" stroke="none"/>'),
  playlists: rgStroke('<path d="M4 6h10"/><path d="M4 11h10"/><path d="M4 16h6"/><path d="M15 11l5 3-5 3z" fill="currentColor" stroke="none"/>'),
  podcast: rgStroke('<rect x="9.5" y="4" width="5" height="9" rx="2"/><path d="M6 11a6 6 0 0012 0"/><path d="M12 17v3"/><path d="M8.5 20h7"/>'),
  radio: rgStroke('<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="8" cy="13.5" r="2.5"/><path d="M13 11h6"/><path d="M13 15h4"/><path d="M6 7l10-4"/>'),
  mixes: rgStroke('<path d="M4 8h6l4 8h6"/><path d="M4 16h6l4-8h6"/><path d="M18 5l3 3-3 3"/>'),
  history: rgStroke('<path d="M4 12a8 8 0 108-8H8"/><path d="M4 4v4h4"/><path d="M12 8v4.5l3 2"/>'),
  clock: rgStroke('<circle cx="12" cy="12" r="8"/><path d="M12 7v5h4"/>'),
  sun: rgStroke('<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2L19 19M19 5l-1.8 1.8M6.8 17.2L5 19"/>'),
  moon: rgStroke('<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>'),
  folder: rgStroke('<path d="M3 6h6l2 3h10v10H3z"/>'),
  download: rgStroke('<path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M4 20h16"/>'),
  /* utility */
  close: rgStroke('<path d="M5 5l14 14"/><path d="M19 5L5 19"/>'),
  check: rgStroke('<path d="M4 13l5 5L20 6"/>'),
  plus: rgStroke('<path d="M12 4v16"/><path d="M4 12h16"/>'),
  chevronDown: rgStroke('<path d="M5 9l7 7 7-7"/>'),
  chevronLeft: rgStroke('<path d="M15 4l-8 8 8 8"/>'),
  chevronRight: rgStroke('<path d="M9 4l8 8-8 8"/>'),
  arrowLeft: rgStroke('<path d="M20 12H5"/><path d="M10 6l-6 6 6 6"/>'),
  arrowRight: rgStroke('<path d="M4 12h15"/><path d="M14 6l6 6-6 6"/>'),
  sort: rgStroke('<path d="M7 4v16"/><path d="M4 8l3-4 3 4"/><path d="M17 20V4"/><path d="M14 16l3 4 3-4"/>'),
  list: rgStroke('<path d="M4 6h2M4 12h2M4 18h2"/><path d="M9 6h11M9 12h11M9 18h11"/>'),
  gripper: rgSolid('<rect x="8" y="5" width="2.5" height="2.5"/><rect x="13.5" y="5" width="2.5" height="2.5"/><rect x="8" y="10.75" width="2.5" height="2.5"/><rect x="13.5" y="10.75" width="2.5" height="2.5"/><rect x="8" y="16.5" width="2.5" height="2.5"/><rect x="13.5" y="16.5" width="2.5" height="2.5"/>'),
  trash: rgStroke('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>'),
  info: rgStroke('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><rect x="11.25" y="7" width="1.5" height="1.5" fill="currentColor" stroke="none"/>'),
  sparkles: rgStroke('<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M18 15l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/>'),
  star: rgStroke('<path d="M12 3l2.7 6 6.3.6-4.8 4.2 1.4 6.2L12 16.8 6.4 20l1.4-6.2L3 9.6l6.3-.6z"/>'),
  store: rgStroke('<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>'),
  visualizer: rgSolid('<rect x="4" y="13" width="2.5" height="7"/><rect x="8.5" y="8" width="2.5" height="12"/><rect x="13" y="3" width="2.5" height="17"/><rect x="17.5" y="10" width="2.5" height="10"/>'),
  miniPlayer: rgStroke('<rect x="3" y="5" width="18" height="14"/><rect x="12" y="9" width="6" height="7" fill="currentColor" stroke="none"/><path d="M6 9h3M6 13h3"/>'),
  maximize: rgStroke('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>'),
  minimize: rgStroke('<path d="M5 18h14"/>'),
  expand: rgStroke('<path d="M14 4h6v6"/><path d="M20 4l-6 6"/><path d="M10 20H4v-6"/><path d="M4 20l6-6"/>'),
  palette: rgStroke('<rect x="4" y="4" width="6.5" height="6.5"/><rect x="13.5" y="4" width="6.5" height="6.5"/><rect x="4" y="13.5" width="6.5" height="6.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" fill="currentColor" stroke="none"/>'),
  addToQueue: rgStroke('<path d="M4 6h12"/><path d="M4 11h9"/><path d="M4 16h9"/><path d="M17 13v6"/><path d="M14 16h6"/>'),
  album: rgStroke('<rect x="4" y="4" width="16" height="16"/><circle cx="12" cy="12" r="4"/><rect x="11" y="11" width="2" height="2" fill="currentColor" stroke="none"/>'),
  artist: rgStroke('<circle cx="12" cy="8.5" r="3.5"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/>')
};

var rgIcon = function (name) {
  return RG_ICONS[name] || RG_ICONS.visualizer || "";
};

/* ---------------------------------------------------------------------------
   PAPER VU PAINTER — shared by the dock plate and the Test Bench VU window
   --------------------------------------------------------------------------
   Aged ivory card face, stencil-dark arc scale and ticks, an oxide-red needle
   and a red top zone. `value` is 0..1 (already driven); when `live` is false the needle
   rests at zero and a STANDBY stamp is printed. Nothing here invents data.
   ------------------------------------------------------------------------ */

var rgPaintVu = function (ctx, w, h, value, live, pal, compact) {
  if (!ctx || !w || !h) return;
  var faceTop = "#f4ecd6";
  var faceLo = "#dbcdaa";
  var ink = pal.vuInk || "#1c1f13";
  var red = pal.vuRed || "#b63714";
  var needle = pal.vuRed || "#c8451a";

  var g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, faceTop);
  g.addColorStop(1, faceLo);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  /* Aged paper: mottled foxing, water stains, fibers and a soft fold. The
     pseudo-random sequence is seeded so the marks never shimmer between frames. */
  var rgSeed = 7403;
  var rgRnd = function () {
    rgSeed = (rgSeed * 1103515245 + 12345) & 0x7fffffff;
    return rgSeed / 0x7fffffff;
  };
  var rgStain = function (sx, sy, sr, alpha) {
    var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sg.addColorStop(0, "rgba(96,62,24," + alpha + ")");
    sg.addColorStop(0.6, "rgba(96,62,24," + alpha * 0.45 + ")");
    sg.addColorStop(1, "rgba(96,62,24,0)");
    ctx.fillStyle = sg;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  };
  rgStain(
    w * (0.12 + rgRnd() * 0.1),
    h * (0.78 + rgRnd() * 0.16),
    compact ? 14 : 30,
    compact ? 0.1 : 0.14
  );
  rgStain(
    w * (0.76 + rgRnd() * 0.12),
    h * (0.18 + rgRnd() * 0.16),
    compact ? 10 : 24,
    compact ? 0.07 : 0.1
  );
  rgStain(
    w * (0.52 + rgRnd() * 0.16),
    h * (0.88 + rgRnd() * 0.1),
    compact ? 9 : 22,
    compact ? 0.06 : 0.09
  );

  ctx.lineWidth = 0.5;
  var fiberCount = compact ? 10 : 22;
  for (var f = 0; f < fiberCount; f++) {
    var fx = rgRnd() * w;
    var fy = rgRnd() * h;
    var fl = 3 + rgRnd() * (compact ? 5 : 11);
    ctx.strokeStyle =
      rgRnd() < 0.6 ? "rgba(112,86,48,0.16)" : "rgba(255,250,236,0.28)";
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + fl, fy + (rgRnd() - 0.5) * 3);
    ctx.stroke();
  }

  /* Letterpress grain: tiny ink specks and paper pores. */
  var grainCount = compact ? 34 : 70;
  for (var g = 0; g < grainCount; g++) {
    var gsx = rgRnd() * w;
    var gsy = rgRnd() * h;
    var gsr = 0.3 + rgRnd() * 0.5;
    ctx.fillStyle =
      rgRnd() < 0.55 ? "rgba(70,48,20,0.16)" : "rgba(255,250,236,0.2)";
    ctx.beginPath();
    ctx.arc(gsx, gsy, gsr, 0, Math.PI * 2);
    ctx.fill();
  }

  /* Crease: a faint diagonal fold with a light side and a shadow side. */
  ctx.strokeStyle = "rgba(70,48,20,0.1)";
  ctx.lineWidth = compact ? 1 : 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.36);
  ctx.lineTo(w * 0.9, h * 0.48);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,250,236,0.2)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.36 + 1.2);
  ctx.lineTo(w * 0.9, h * 0.48 + 1.2);
  ctx.stroke();

  /* Shadow under the bezel lip. */
  var sh = ctx.createLinearGradient(0, 0, 0, 10);
  sh.addColorStop(0, "rgba(40,25,10,0.24)");
  sh.addColorStop(1, "rgba(40,25,10,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, w, 10);

  /* Dirt gathering in the corners. */
  var vg = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.25,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.72
  );
  vg.addColorStop(0, "rgba(40,26,10,0)");
  vg.addColorStop(0.72, "rgba(40,26,10,0)");
  vg.addColorStop(1, "rgba(36,22,8,0.2)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  var cx = w / 2;
  var cy = h - (compact ? 6 : 14);
  var rad = h * 0.68;
  var maxA = (compact ? 58 : 54) * (Math.PI / 180);

  /* Arc scale. */
  ctx.strokeStyle = "rgba(33,25,19,0.55)";
  ctx.lineWidth = compact ? 1 : 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, -Math.PI / 2 - maxA, -Math.PI / 2 + maxA);
  ctx.stroke();

  /* Red overload band at the top end of the scale. */
  ctx.strokeStyle = "rgba(182,55,20,0.5)";
  ctx.lineWidth = compact ? 2.4 : 3.4;
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    rad + (compact ? 1.2 : 2.2),
    -Math.PI / 2 + maxA * 0.72,
    -Math.PI / 2 + maxA
  );
  ctx.stroke();

  /* Ruled ticks; the top end of the scale is red. */
  var ticks = compact ? 9 : 11;
  for (var i = 0; i < ticks; i++) {
    var t = i / (ticks - 1);
    var a = -maxA + t * 2 * maxA;
    var long = i % 2 === 0;
    var len = compact ? (long ? 6 : 4) : long ? 9 : 6;
    var x1 = cx + Math.sin(a) * rad;
    var y1 = cy - Math.cos(a) * rad;
    var x2 = cx + Math.sin(a) * (rad - len);
    var y2 = cy - Math.cos(a) * (rad - len);
    ctx.strokeStyle = t > 0.85 ? red : ink;
    ctx.lineWidth = compact ? (long ? 1.3 : 1) : long ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    if (!compact && long && i % 2 === 0) {
      var lr = rad - 21;
      ctx.fillStyle = ink;
      ctx.font = "600 10px " + pal.mono;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        String(Math.round(t * 100)),
        cx + Math.sin(a) * lr,
        cy - Math.cos(a) * lr
      );
    }
  }

  /* Corner stamp. */
  ctx.fillStyle = ink;
  ctx.font = "700 " + (compact ? 8 : 11) + "px " + pal.mono;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("VU", compact ? 7 : 13, compact ? 6 : 12);

  /* Needle, with a soft cast shadow on the paper behind it. */
  var cv = rgba01(live ? value : 0);
  var na = -maxA + cv * 2 * maxA;
  ctx.strokeStyle = "rgba(30,18,8,0.26)";
  ctx.lineWidth = compact ? 1.8 : 2.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx + 1.1, cy + 1.4);
  ctx.lineTo(
    cx + 1.1 + Math.sin(na) * (rad - 4),
    cy + 1.4 - Math.cos(na) * (rad - 4)
  );
  ctx.stroke();
  ctx.strokeStyle = needle;
  ctx.lineWidth = compact ? 1.5 : 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - Math.sin(na) * 4, cy + Math.cos(na) * 4);
  ctx.lineTo(cx + Math.sin(na) * (rad - 4), cy - Math.cos(na) * (rad - 4));
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,240,214,0.34)";
  ctx.lineWidth = compact ? 0.6 : 0.8;
  ctx.beginPath();
  ctx.moveTo(cx - Math.sin(na) * 4 - 0.6, cy + Math.cos(na) * 4 - 0.5);
  ctx.lineTo(
    cx + Math.sin(na) * (rad - 4) - 0.6,
    cy - Math.cos(na) * (rad - 4) - 0.5
  );
  ctx.stroke();
  ctx.lineCap = "butt";

  /* Pivot cap with a washer ring and a screw slot. */
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(cx, cy, compact ? 2.6 : 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,244,214,0.28)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(cx, cy, compact ? 3.6 : 5.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = compact ? 0.8 : 1.1;
  ctx.beginPath();
  ctx.moveTo(cx - (compact ? 1.2 : 1.8), cy + 0.4);
  ctx.lineTo(cx + (compact ? 1.2 : 1.8), cy - 0.4);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.arc(cx - 0.7, cy - 0.8, compact ? 0.8 : 1.2, 0, Math.PI * 2);
  ctx.fill();

  /* Idle stamp. */
  if (!live) {
    var label = "STANDBY";
    var fs = compact ? 8 : 11;
    ctx.font = "700 " + fs + "px " + pal.mono;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var tw = ctx.measureText(label).width;
    var padX = compact ? 4 : 7;
    var bhw = tw + padX * 2;
    var bh = fs + (compact ? 5 : 8);
    var by = compact ? h - bh - 4 : cy - rad * 0.26;
    ctx.fillStyle = "rgba(244,236,214,0.94)";
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(cx - bhw / 2, by, bhw, bh, 2);
      ctx.fill();
    } else {
      ctx.fillRect(cx - bhw / 2, by, bhw, bh);
    }
    ctx.fillStyle = ink;
    ctx.fillText(label, cx, by + bh / 2 + 0.5);
  }

  /* Glass over the meter: diagonal glare and a thin rim highlight. */
  var gl = ctx.createLinearGradient(0, 0, w, h);
  gl.addColorStop(0, "rgba(255,255,255,0.1)");
  gl.addColorStop(0.22, "rgba(255,255,255,0.03)");
  gl.addColorStop(0.45, "rgba(255,255,255,0)");
  gl.addColorStop(1, "rgba(255,255,255,0.02)");
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, w, h);
  if (ctx.roundRect) {
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(0.8, 0.8, w - 1.6, h - 1.6, compact ? 3 : 4);
    ctx.stroke();
  }
};

/* ---------------------------------------------------------------------------
   DOCK VU — a small cream meter plate in the native player bar
   --------------------------------------------------------------------------
   The bar stays native. The plate is appended at the right edge (the CSS
   reserves its width), hidden under 1000 px and in Performance Mode, and is
   driven by LastWave.player.onSpectrum. When frames stop it returns to
   STANDBY. Retries mounting for ~30 s in case the bar renders late.
   ------------------------------------------------------------------------ */

var rgDockCleanup = null;
var rgDockRetry = 0;
var rgDockTries = 0;

function rgMountDockVu() {
  var bar = document.querySelector('[data-lw="player-bar"]');
  if (!bar || !bar.appendChild) return false;
  if (rgDockCleanup) {
    var mounted = document.getElementById(RG_DOCK_ID);
    if (mounted && mounted.parentNode === bar) return true;
    /* The app re-rendered the bar: drop the old listeners, then remount. */
    try {
      rgDockCleanup();
    } catch (e) {}
  }
  var old = document.getElementById(RG_DOCK_ID);
  if (old && old.parentNode) old.parentNode.removeChild(old);

  var p = (LastWave && LastWave.player) || {};
  var wrap = document.createElement("div");
  wrap.id = RG_DOCK_ID;
  wrap.setAttribute("aria-hidden", "true");
  var canvas = document.createElement("canvas");
  wrap.appendChild(canvas);
  bar.appendChild(wrap);

  var ctx = canvas.getContext ? canvas.getContext("2d") : null;
  var pal = rgPalette();
  var cw = 0;
  var ch = 0;
  var raf = 0;
  var dirty = true;
  var visible = true;
  var alive = true;
  var rmsVal = 0;
  var lastFrame = 0;
  var ro = null;
  var io = null;
  var offSpectrum = null;
  var offVariant = null;
  var idleTimer = 0;

  function draw() {
    if (!ctx || !cw || !ch || !alive) return;
    try {
      var live = lastFrame > 0 && performance.now() - lastFrame < 900;
      var val = live ? Math.min(1, Math.pow(rgba01(rmsVal) * 1.8, 0.8)) : 0;
      ctx.clearRect(0, 0, cw, ch);
      ctx.save();
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(0, 0, cw, ch, 5);
        ctx.clip();
      }
      rgPaintVu(ctx, cw, ch, val, live, pal, true);
      ctx.restore();
    } catch (e) {
      /* A paint error must never break the bar. */
    }
  }

  function schedule() {
    if (raf || !visible || !alive || rgPerfOn() || !window.requestAnimationFrame) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      if (!dirty || !alive) return;
      dirty = false;
      draw();
    });
  }

  function resize() {
    if (!ctx) return;
    var r = wrap.getBoundingClientRect();
    var nw = Math.round(r.width);
    var nh = Math.round(r.height);
    if (nw < 2 || nh < 2) return;
    cw = nw;
    ch = nh;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = true;
    draw();
    schedule();
  }

  rgDockCleanup = function () {
    if (!alive) return;
    alive = false;
    if (idleTimer) {
      clearInterval(idleTimer);
      idleTimer = 0;
    }
    if (raf) {
      try {
        window.cancelAnimationFrame(raf);
      } catch (e) {}
      raf = 0;
    }
    try {
      if (ro) ro.disconnect();
    } catch (e) {}
    try {
      if (io) io.disconnect();
    } catch (e) {}
    try {
      if (typeof offSpectrum === "function") offSpectrum();
    } catch (e) {}
    try {
      if (typeof offVariant === "function") offVariant();
    } catch (e) {}
    var el = document.getElementById(RG_DOCK_ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
    rgDockCleanup = null;
  };

  try {
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(function () {
        resize();
      });
      ro.observe(wrap);
    }
  } catch (e) {}

  try {
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(function (entries) {
        visible = entries.some(function (en) {
          return en.isIntersecting;
        });
        if (visible) {
          dirty = true;
          schedule();
        }
      });
      io.observe(wrap);
    }
  } catch (e) {}

  try {
    if (p && typeof p.onSpectrum === "function") {
      offSpectrum = p.onSpectrum(function (frame) {
        if (!alive || !frame || rgPerfOn()) return;
        rmsVal = rgFrameRms(frame);
        lastFrame = performance.now();
        dirty = true;
        schedule();
      });
    }
  } catch (e) {
    /* Older host: the plate stays on STANDBY. */
  }

  try {
    if (LastWave.theme && typeof LastWave.theme.onVariantChange === "function") {
      offVariant = LastWave.theme.onVariantChange(function () {
        pal = rgPalette();
        dirty = true;
        draw();
        schedule();
        var bar = document.querySelector('[data-lw="player-bar"]');
        if (bar && !document.getElementById(RG_DOCK_ID)) rgTryMountDock();
      });
    }
  } catch (e) {}

  idleTimer = setInterval(function () {
    if (!alive) return;
    if (lastFrame && performance.now() - lastFrame > 900) {
      lastFrame = 0;
      rmsVal = 0;
      dirty = true;
      if (rgPerfOn()) draw();
      else schedule();
    }
  }, 500);

  resize();
  return true;
}

var rgTryMountDock = function () {
  var ok = false;
  try {
    ok = rgMountDockVu();
  } catch (e) {
    ok = false;
  }
  return ok;
};

try {
  rgTryMountDock();
  /* Keep watch: the app can rebuild the player bar on mini-player toggle or
     variant change, which drops the VU plate. Remount it when it is gone. */
  rgDockRetry = setInterval(function () {
    if (rgDisposed) return;
    var bar = document.querySelector('[data-lw="player-bar"]');
    if (!bar) return;
    var el = document.getElementById(RG_DOCK_ID);
    if (!el || el.parentNode !== bar) rgTryMountDock();
  }, 500);
} catch (e) {}

rgCleanups.push(function () {
  if (rgDockRetry) {
    clearInterval(rgDockRetry);
    rgDockRetry = 0;
  }
  if (rgDockCleanup) rgDockCleanup();
});

/* ---------------------------------------------------------------------------
   TEST BENCH — the theme's own deck page at /app/test-bench
   --------------------------------------------------------------------------
   Additive only: one custom app route, one sidebar item and one player-bar
   control. The whole visual is driven by LastWave.player / LastWave.library
   and the 48-bin spectrum stream. Track text is written with textContent.
   ------------------------------------------------------------------------ */

function rgMountDeck(container) {
  if (!container || !container.appendChild) return function () {};
  var p = (LastWave && LastWave.player) || {};

  var rawMode = rgPref("rg-bench-mode", "bars");
  var mode = rawMode === "scope" ? "scope" : "bars";
  var bands = parseInt(rgPref("rg-bench-bands", 32), 10);
  if (RG_BENCH_BANDS.indexOf(bands) < 0) bands = 32;

  var root = rgNode("div", "rgb");
  root.setAttribute("role", "region");
  root.setAttribute("aria-label", "Rack Grade Test Bench");

  /* ---- masthead ---- */
  var head = rgNode("header", "rgb-head");
  var headL = rgNode("div", "rgb-head-l");
  headL.append(
    rgNode("p", "rgb-kicker", "Rack Grade · calibration deck"),
    rgNode("h1", "rgb-title", "Test Bench")
  );
  var headR = rgNode("div", "rgb-head-r");
  var model = rgNode("span", "rgb-model", "RG-TB / 01");
  var bNow = rgButton("Now playing", "Open Now Playing", "rgb-btn rgb-btn-ghost");
  var bBack = rgButton("Back", "Go back", "rgb-btn rgb-btn-ghost");
  bNow.addEventListener("click", function () {
    try {
      LastWave.nav.navigate("/now-playing");
    } catch (e) {}
  });
  bBack.addEventListener("click", function () {
    try {
      LastWave.nav.back();
    } catch (e) {}
  });
  headR.append(model, bNow, bBack);
  head.append(headL, headR);

  /* ---- bay 1: now playing ---- */
  var now = rgNode("section", "rgb-bay rgb-now");
  now.setAttribute("aria-label", "Now playing");
  var nowHead = rgNode("div", "rgb-bay-head");
  var led = rgNode("span", "rgb-led", "Standby");
  led.setAttribute("data-on", "false");
  nowHead.append(rgNode("p", "rgb-eyebrow", "Now playing"), led);

  var art = rgNode("div", "rgb-art");
  art.setAttribute("data-empty", "true");
  var artImg = rgNode("img");
  artImg.alt = "";
  artImg.decoding = "async";
  var artEmpty = rgNode("span", "rgb-art-empty", "No artwork");
  art.append(artImg, artEmpty);

  var meta = rgNode("div", "rgb-meta");
  var mTitle = rgNode("h2", "rgb-track", "Nothing loaded");
  var mArtist = rgNode("p", "rgb-artist", "Pick a track from the queue");
  var specs = rgNode("dl", "rgb-specs");
  var rgSpecBox = function (label) {
    var box = rgNode("div");
    var dd = rgNode("dd", null, "—");
    box.append(rgNode("dt", null, label), dd);
    specs.append(box);
    return dd;
  };
  var specCodec = rgSpecBox("Codec");
  var specDepth = rgSpecBox("Bit depth");
  var specRate = rgSpecBox("Rate");

  var readout = rgNode("p", "rgb-readout");
  var bCur = rgNode("b", null, "0:00");
  var bDur = rgNode("b", null, "0:00");
  var spanIdx = rgNode("span", null, "Track 0 of 0");
  readout.append(bCur, rgNode("span", null, "/"), bDur, rgNode("span", null, "·"), spanIdx);
  meta.append(mTitle, mArtist, specs, readout);

  var seek = rgNode("input", "rgb-seek");
  seek.type = "range";
  seek.min = "0";
  seek.max = "1000";
  seek.step = "1";
  seek.value = "0";
  seek.setAttribute("aria-label", "Seek");

  var rgKeyButton = function (iconName, aria, extra) {
    var b = rgNode("button", "rgb-key" + (extra ? " " + extra : ""));
    b.type = "button";
    b.setAttribute("aria-label", aria);
    b.innerHTML = rgIcon(iconName);
    return b;
  };
  var transport = rgNode("div", "rgb-transport");
  var bPrev = rgKeyButton("prev", "Previous track");
  var bPlay = rgKeyButton("play", "Play", "rgb-key-play");
  var bNext = rgKeyButton("next", "Next track");
  var bShuffle = rgKeyButton("shuffle", "Shuffle");
  bShuffle.setAttribute("aria-pressed", "false");
  var bRepeat = rgKeyButton("repeat", "Repeat off");
  bRepeat.setAttribute("aria-pressed", "false");
  var bLike = rgKeyButton("heart", "Like this track");
  bLike.setAttribute("aria-pressed", "false");
  transport.append(bPrev, bPlay, bNext, bShuffle, bRepeat, bLike);

  bPrev.addEventListener("click", function () {
    try {
      p.previous();
    } catch (e) {}
  });
  bNext.addEventListener("click", function () {
    try {
      p.next();
    } catch (e) {}
  });
  bPlay.addEventListener("click", function () {
    try {
      p.togglePlay();
    } catch (e) {}
    sync();
  });
  bShuffle.addEventListener("click", function () {
    try {
      p.toggleShuffle();
    } catch (e) {}
    sync();
  });
  bRepeat.addEventListener("click", function () {
    try {
      p.cycleRepeat();
    } catch (e) {}
    sync();
  });
  bLike.addEventListener("click", function () {
    try {
      var cur = typeof p.getCurrentTrack === "function" ? p.getCurrentTrack() : null;
      if (cur && LastWave.library && typeof LastWave.library.toggleLike === "function") {
        LastWave.library.toggleLike();
      }
    } catch (e) {}
    sync();
  });

  now.append(nowHead, art, meta, seek, transport);

  /* ---- bay 2: meter bay ---- */
  var vis = rgNode("section", "rgb-bay rgb-vis");
  vis.setAttribute("aria-label", "Meter bay");
  var visHead = rgNode("div", "rgb-bay-head");
  var tools = rgNode("div", "rgb-tools");
  var bMode = rgButton(mode === "scope" ? "Scope" : "Bars", "Switch analyser style", "rgb-chip");
  bMode.setAttribute("aria-pressed", mode === "scope" ? "true" : "false");
  var bBands = rgButton(String(bands), "Switch band count", "rgb-chip");
  tools.append(bMode, bBands);
  visHead.append(rgNode("p", "rgb-eyebrow", "Analyser"), tools);

  var vuWrap = rgNode("div", "rgb-vu-wrap");
  var vuCanvas = rgNode("canvas", "rgb-vu");
  vuCanvas.setAttribute("aria-hidden", "true");
  vuWrap.append(vuCanvas);

  var scopeWrap = rgNode("div", "rgb-scope-wrap");
  var specCanvas = rgNode("canvas", "rgb-canvas");
  specCanvas.setAttribute("aria-hidden", "true");
  scopeWrap.append(specCanvas);

  var visFoot = rgNode("div", "rgb-vis-foot");
  var meterEl = rgNode("div", "rgb-meter");
  meterEl.setAttribute("aria-hidden", "true");
  meterEl.append(rgNode("span"));
  var readoutMono = rgNode("span", "rgb-readout-mono", "RMS 0.00 · " + bands + " bands");
  visFoot.append(meterEl, readoutMono);
  vis.append(visHead, vuWrap, scopeWrap, visFoot);

  /* ---- bay 3: queue tray ---- */
  var queue = rgNode("section", "rgb-bay rgb-queue");
  queue.setAttribute("aria-label", "Queue");
  var qHead = rgNode("div", "rgb-bay-head");
  var qCount = rgNode("span", "rgb-count", "0 tracks");
  qHead.append(rgNode("h2", "rgb-list-title", "Queue"), qCount);
  var rows = rgNode("ul", "rgb-rows");
  queue.append(qHead, rows);

  var grid = rgNode("div", "rgb-grid");
  grid.append(now, vis, queue);
  root.append(head, grid);
  container.appendChild(root);

  var alive = true;
  var scrubbing = false;
  var artUrl = null;

  artImg.addEventListener("error", function () {
    if (alive && artUrl) art.setAttribute("data-empty", "true");
  });

  /* ---- state sync ---- */
  function sync() {
    if (!alive) return;
    var t = null;
    var pos = 0;
    var dur = 0;
    var playing = false;
    try {
      t = typeof p.getCurrentTrack === "function" ? p.getCurrentTrack() : null;
    } catch (e) {
      t = null;
    }
    try {
      pos = Number(p.getPosition()) || 0;
    } catch (e) {}
    try {
      dur = Number(p.getDuration()) || 0;
    } catch (e) {}
    try {
      playing = Boolean(typeof p.isPlaying === "function" && p.isPlaying());
    } catch (e) {}

    var url = t && typeof t.artworkUrl === "string" && t.artworkUrl ? t.artworkUrl : "";
    if (url !== artUrl) {
      artUrl = url;
      if (url) {
        artImg.src = url;
        art.setAttribute("data-empty", "false");
      } else {
        artImg.removeAttribute("src");
        art.setAttribute("data-empty", "true");
      }
    }

    mTitle.textContent = t && t.title ? String(t.title) : "Nothing loaded";
    mArtist.textContent = t
      ? [t.artist, t.album].filter(Boolean).join(" · ") || "Unknown artist"
      : "Pick a track from the queue";
    specCodec.textContent = t ? rgCodec(t.codec) : "—";
    specDepth.textContent = t ? rgDepth(t.bitDepth) : "—";
    specRate.textContent = t ? rgRate(t.sampleRateHz) : "—";

    var queueLen = 0;
    var idx = -1;
    try {
      var q = typeof p.getQueue === "function" ? p.getQueue() || [] : [];
      queueLen = q.length;
      if (t) {
        idx = q.findIndex(function (x) {
          return x && x.id === t.id;
        });
      }
    } catch (e) {}

    bCur.textContent = rgClock(pos);
    bDur.textContent = rgClock(dur);
    spanIdx.textContent = queueLen
      ? "Track " + (idx >= 0 ? idx + 1 : 0) + " of " + queueLen
      : "Queue empty";

    if (!scrubbing) {
      var ratio = dur > 0 ? Math.min(1, Math.max(0, pos / dur)) : 0;
      seek.value = String(Math.round(ratio * 1000));
      seek.style.setProperty("--rgb-p", (ratio * 100).toFixed(2) + "%");
    }
    seek.setAttribute("aria-valuetext", rgClock(pos) + " of " + rgClock(dur));

    bPlay.innerHTML = rgIcon(playing ? "pause" : "play");
    bPlay.setAttribute("aria-label", playing ? "Pause" : "Play");
    bPlay.setAttribute("aria-pressed", playing ? "true" : "false");
    led.setAttribute("data-on", playing ? "true" : "false");
    led.textContent = playing ? "Playing" : t ? "Paused" : "Standby";

    var shf = false;
    try {
      shf = typeof p.getShuffle === "function" ? Boolean(p.getShuffle()) : false;
    } catch (e) {}
    bShuffle.setAttribute("aria-pressed", shf ? "true" : "false");

    var rep = "off";
    try {
      rep = typeof p.getRepeat === "function" ? p.getRepeat() || "off" : "off";
    } catch (e) {}
    bRepeat.innerHTML = rgIcon(rep === "one" ? "repeatOne" : "repeat");
    bRepeat.setAttribute(
      "aria-label",
      rep === "one" ? "Repeat one" : rep === "all" ? "Repeat all" : "Repeat off"
    );
    bRepeat.setAttribute("aria-pressed", rep !== "off" ? "true" : "false");

    var liked = false;
    try {
      liked = Boolean(
        t &&
          LastWave.library &&
          typeof LastWave.library.isLiked === "function" &&
          LastWave.library.isLiked(t.id)
      );
    } catch (e) {}
    bLike.setAttribute("aria-pressed", liked ? "true" : "false");
    bLike.disabled = !t;
  }

  /* ---- queue rows ---- */
  var rowKey = "";
  function buildRows() {
    if (!alive) return;
    var q = [];
    try {
      q = typeof p.getQueue === "function" ? p.getQueue() || [] : [];
    } catch (e) {
      q = [];
    }
    var cur = null;
    try {
      cur = typeof p.getCurrentTrack === "function" ? p.getCurrentTrack() : null;
    } catch (e) {
      cur = null;
    }
    var curIdx = cur
      ? q.findIndex(function (x) {
          return x && x.id === cur.id;
        })
      : -1;
    var key =
      q.length +
      "|" +
      curIdx +
      "|" +
      q
        .slice(0, 300)
        .map(function (x) {
          return x ? x.id || x.videoId || x.title || "" : "";
        })
        .join("~");
    if (key === rowKey) return;
    rowKey = key;
    rows.textContent = "";
    qCount.textContent = q.length + (q.length === 1 ? " track" : " tracks");
    if (!q.length) {
      rows.append(rgNode("li", "rgb-empty", "Queue is empty. Play something and it lands here."));
      return;
    }
    var frag = document.createDocumentFragment();
    var max = Math.min(q.length, 300);
    for (var i = 0; i < max; i++) {
      (function (idx) {
        var item = q[idx] || {};
        var li = rgNode("li", "rgb-row");
        var b = rgNode("button", "rgb-row-hit");
        b.type = "button";
        if (idx === curIdx) b.setAttribute("aria-current", "true");
        var nm = (item.title || "Unknown track") + " — " + (item.artist || "Unknown artist");
        var num = rgNode("span", "rgb-row-num", (idx + 1 < 10 ? "0" : "") + (idx + 1));
        var artBox = rgNode("span", "rgb-row-art");
        var artSrc = typeof item.artworkUrl === "string" ? item.artworkUrl : "";
        if (artSrc) {
          var thumb = rgNode("img");
          thumb.alt = "";
          thumb.decoding = "async";
          thumb.src = artSrc;
          thumb.addEventListener("error", function () {
            artBox.setAttribute("data-empty", "true");
          });
          artBox.append(thumb);
        } else {
          artBox.setAttribute("data-empty", "true");
        }
        var txtBox = rgNode("span", "rgb-row-text");
        txtBox.append(
          rgNode("span", "rgb-row-name", item.title || "Unknown track"),
          rgNode(
            "span",
            "rgb-row-sub",
            [item.artist || "Unknown artist", item.album || ""].filter(Boolean).join(" · ")
          )
        );
        var endBox = rgNode("span", "rgb-row-end");
        endBox.append(rgNode("span", "rgb-row-dur", item.durationSec > 0 ? rgClock(item.durationSec) : ""));
        if (idx === curIdx) endBox.append(rgNode("span", "rgb-row-live", "On air"));
        b.append(num, artBox, txtBox, endBox);
        b.title = nm;
        b.setAttribute("aria-label", "Play " + nm);
        b.addEventListener("click", function () {
          try {
            if (typeof p.playAt === "function") p.playAt(idx);
          } catch (e) {}
        });
        li.append(b);
        frag.append(li);
      })(i);
    }
    rows.append(frag);
    var active = rows.querySelector('[aria-current="true"]');
    if (active && window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        if (!alive || !rows.isConnected) return;
        var box = rows.getBoundingClientRect();
        var r = active.getBoundingClientRect();
        if (r.top < box.top || r.bottom > box.bottom) {
          rows.scrollTop += r.top - box.top - 36;
        }
      });
    }
  }

  seek.addEventListener("pointerdown", function () {
    scrubbing = true;
  });
  seek.addEventListener("pointerup", function () {
    scrubbing = false;
  });
  seek.addEventListener("input", function () {
    scrubbing = true;
    var d = 0;
    try {
      d = Number(p.getDuration()) || 0;
    } catch (e) {}
    var ratio = rgba01(Number(seek.value) / 1000);
    seek.style.setProperty("--rgb-p", (ratio * 100).toFixed(2) + "%");
    if (d > 0) {
      try {
        if (typeof p.seek === "function") p.seek(ratio * d);
      } catch (e) {}
    }
  });
  seek.addEventListener("change", function () {
    scrubbing = false;
    sync();
  });

  /* ---- analyser: VU window + segmented spectrum / scope ---- */
  var vctx = vuCanvas.getContext ? vuCanvas.getContext("2d") : null;
  var sctx = specCanvas.getContext ? specCanvas.getContext("2d") : null;
  var pal = rgPalette();
  var vw = 0;
  var vh = 0;
  var sw = 0;
  var sh = 0;
  var bins = [];
  var peaks = [];
  var glow = [];
  var prevTrace = null;
  var rmsVal = 0;
  var lastFrame = 0;
  var raf = 0;
  var dirty = true;
  var visible = true;
  var timer = 0;
  var ro = null;
  var io = null;
  var offSpectrum = null;
  var offVariant = null;
  var eventOffs = [];

  function resizeCanvases() {
    var dpr = window.devicePixelRatio || 1;
    if (vctx) {
      var vr = vuCanvas.getBoundingClientRect();
      vw = Math.max(1, Math.round(vr.width));
      vh = Math.max(1, Math.round(vr.height));
      vuCanvas.width = Math.round(vw * dpr);
      vuCanvas.height = Math.round(vh * dpr);
      vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (sctx) {
      var sr = specCanvas.getBoundingClientRect();
      sw = Math.max(1, Math.round(sr.width));
      sh = Math.max(1, Math.round(sr.height));
      specCanvas.width = Math.round(sw * dpr);
      specCanvas.height = Math.round(sh * dpr);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    dirty = true;
  }

  function sampleBin(i) {
    var n = bins.length;
    if (!n) return 0;
    var a = Math.floor((i / bands) * n);
    var b = Math.min(n - 1, Math.max(a, Math.ceil(((i + 1) / bands) * n) - 1));
    if (b < a) b = a;
    var m = 0;
    for (var k = a; k <= b; k++) {
      var v = rgba01(bins[k]);
      if (v > m) m = v;
    }
    return m;
  }

  function drawVu() {
    if (!vctx || vw < 2 || vh < 2 || !alive) return;
    try {
      var live = lastFrame > 0 && performance.now() - lastFrame < 900;
      var val = live ? Math.min(1, Math.pow(rgba01(rmsVal) * 1.8, 0.8)) : 0;
      vctx.clearRect(0, 0, vw, vh);
      vctx.save();
      if (vctx.roundRect) {
        vctx.beginPath();
        vctx.roundRect(0, 0, vw, vh, 5);
        vctx.clip();
      }
      rgPaintVu(vctx, vw, vh, val, live, pal, false);
      vctx.restore();
    } catch (e) {
      /* A paint error must never break the deck. */
    }
  }

  function drawBars(live) {
    var leftPad = 38;
    var rightPad = 12;
    var top = 22;
    var base = sh - 28;
    var usable = base - top;
    var usableW = sw - leftPad - rightPad;
    if (usable < 12 || usableW < 24) return;

    var gap = 2;
    var bw = Math.max(2, (usableW - gap * (bands + 1)) / bands);
    var step = 4;
    var seg = 2.5;
    var maxBlocks = Math.max(1, Math.floor(usable / step));
    var litColor = pal.lcdInk || pal.accent;
    var dimColor = pal.lcdDim || pal.accentLo;
    var redColor = pal.vuRed || "#d94520";
    var ink = "rgba(242,238,229,";

    /* Level scale: etched reference lines, dB marks and one plain unit label. */
    sctx.font = "600 10px " + pal.mono;
    sctx.textAlign = "right";
    sctx.textBaseline = "middle";
    sctx.fillStyle = ink + "0.52)";
    sctx.fillText("dB", 5, top - 9);
    sctx.textAlign = "right";
    sctx.fillText("Hz", sw - 6, top - 9);
    var dbMarks = [
      { label: "0", frac: 0.95 },
      { label: "-6", frac: 0.74 },
      { label: "-12", frac: 0.54 },
      { label: "-24", frac: 0.3 },
      { label: "-36", frac: 0.12 }
    ];
    for (var d = 0; d < dbMarks.length; d++) {
      var dy = Math.round(base - dbMarks[d].frac * usable);
      sctx.fillStyle = ink + "0.085)";
      sctx.fillRect(leftPad, dy, usableW, 1);
      sctx.fillStyle = ink + "0.5)";
      sctx.fillRect(leftPad - 4, dy, 4, 1);
      sctx.fillStyle = ink + "0.6)";
      sctx.fillText(dbMarks[d].label, leftPad - 7, dy);
    }

    /* Frequency scale along the baseline: tick marks and Hertz labels. */
    var hzMarks = [
      { label: "40", frac: 0.04 },
      { label: "120", frac: 0.22 },
      { label: "500", frac: 0.44 },
      { label: "2k", frac: 0.68 },
      { label: "8k", frac: 0.88 }
    ];
    sctx.fillStyle = ink + "0.16)";
    sctx.fillRect(leftPad, base + 1, usableW, 1);
    sctx.font = "600 10.5px " + pal.mono;
    sctx.textAlign = "center";
    sctx.textBaseline = "top";
    for (var h = 0; h < hzMarks.length; h++) {
      var hx = leftPad + hzMarks[h].frac * usableW;
      sctx.fillStyle = ink + "0.55)";
      sctx.fillRect(Math.round(hx), base + 1, 1, 4);
      sctx.fillStyle = ink + "0.64)";
      sctx.fillText(hzMarks[h].label, hx, base + 7);
    }
    sctx.textAlign = "start";
    sctx.textBaseline = "middle";

    // Unlit ghost LED matrix + active phosphor segments
    for (var i = 0; i < bands; i++) {
      var v = live ? sampleBin(i) : 0;
      peaks[i] = Math.max(v, (peaks[i] || 0) - 0.014);
      if (peaks[i] < 0.01) peaks[i] = 0;
      glow[i] = Math.max(v, (glow[i] || 0) * 0.9);
      if (glow[i] < 0.012) glow[i] = 0;
      var x = leftPad + gap + i * (bw + gap);
      var blocks = Math.floor((v * usable) / step);

      // Phosphor afterglow: a faint column lingers where the bar just was.
      if (live && glow[i] > 0.02) {
        sctx.save();
        sctx.globalAlpha = 0.08;
        sctx.fillStyle = litColor;
        sctx.fillRect(x, base - glow[i] * usable, bw, glow[i] * usable);
        sctx.restore();
      }

      // Ghost segments so the hardware matrix reads as physical LEDs
      sctx.fillStyle = "rgba(255,255,255,0.055)";
      for (var g = 0; g < maxBlocks; g++) {
        sctx.fillRect(x, base - (g + 1) * step, bw, seg);
      }

      for (var s = 0; s < blocks; s++) {
        var rel = s / Math.max(1, maxBlocks - 1);
        sctx.fillStyle =
          rel > 0.86
            ? redColor
            : rel > 0.55
              ? litColor
              : s === blocks - 1
                ? pal.cream
                : dimColor;
        sctx.fillRect(x, base - (s + 1) * step, bw, seg);
        // Lit LED bevel highlight along the top edge.
        sctx.fillStyle = "rgba(255,255,255,0.16)";
        sctx.fillRect(x, base - (s + 1) * step, bw, 0.8);
      }

      // Peak-hold cap with a shadow notch so it reads as a separate cursor.
      if (peaks[i] > 0.02) {
        var py = Math.max(top - 2, base - peaks[i] * usable - 3);
        sctx.fillStyle = peaks[i] > 0.86 ? redColor : pal.cream;
        sctx.fillRect(x, py, bw, 2);
        sctx.fillStyle = "rgba(0,0,0,0.4)";
        sctx.fillRect(x, py + 2, bw, 1);
      }
    }
  }

  function drawScope(live) {
    var leftPad = 14;
    var rightPad = 10;
    var topPad = 12;
    var botPad = 16;
    var usableW = sw - leftPad - rightPad;
    var usableH = sh - topPad - botPad;
    var mid = topPad + usableH * 0.5;
    var traceColor = pal.lcdInk || pal.accent;

    // Etched oscilloscope center crosshair + subdivision ticks
    sctx.strokeStyle = "rgba(242,238,229,0.18)";
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.moveTo(leftPad, mid);
    sctx.lineTo(sw - rightPad, mid);
    sctx.moveTo(leftPad + usableW * 0.5, topPad);
    sctx.lineTo(leftPad + usableW * 0.5, sh - botPad);
    sctx.stroke();

    sctx.fillStyle = "rgba(242,238,229,0.28)";
    var xTicks = 20;
    for (var tx = 0; tx <= xTicks; tx++) {
      var xPos = leftPad + (tx / xTicks) * usableW;
      sctx.fillRect(Math.round(xPos), Math.round(mid) - 2, 1, 5);
    }
    var yTicks = 8;
    for (var ty = 0; ty <= yTicks; ty++) {
      var yPos = topPad + (ty / yTicks) * usableH;
      sctx.fillRect(Math.round(leftPad + usableW * 0.5) - 2, Math.round(yPos), 5, 1);
    }

    // Trigger marker on left edge
    sctx.fillStyle = traceColor;
    sctx.beginPath();
    sctx.moveTo(3, mid - 4);
    sctx.lineTo(10, mid);
    sctx.lineTo(3, mid + 4);
    sctx.closePath();
    sctx.fill();

    // Phosphor afterglow: the previous trace lingers as a soft ghost.
    if (live && prevTrace && prevTrace.length > 1) {
      sctx.save();
      sctx.strokeStyle = traceColor;
      sctx.globalAlpha = 0.16;
      sctx.lineWidth = 4;
      sctx.lineJoin = "round";
      sctx.lineCap = "round";
      sctx.beginPath();
      for (var pi = 0; pi < prevTrace.length; pi++) {
        var px = leftPad + (pi / (prevTrace.length - 1)) * usableW;
        var py = mid - (rgba01(prevTrace[pi]) - 0.5) * usableH * 0.84;
        if (pi === 0) sctx.moveTo(px, py);
        else sctx.lineTo(px, py);
      }
      sctx.stroke();
      sctx.restore();
    }

    if (live && bins.length > 1) {
      var tracePath = function () {
        sctx.beginPath();
        for (var i = 0; i < bins.length; i++) {
          var x = leftPad + (i / (bins.length - 1)) * usableW;
          var y = mid - (rgba01(bins[i]) - 0.5) * usableH * 0.84;
          if (i === 0) sctx.moveTo(x, y);
          else sctx.lineTo(x, y);
        }
      };

      // Outer phosphor bloom
      sctx.save();
      sctx.strokeStyle = traceColor;
      sctx.globalAlpha = 0.24;
      sctx.lineWidth = 5;
      sctx.lineJoin = "round";
      sctx.lineCap = "round";
      tracePath();
      sctx.stroke();

      // Crisp inner cathode beam
      sctx.globalAlpha = 1;
      sctx.strokeStyle = pal.cream;
      sctx.lineWidth = 1.8;
      tracePath();
      sctx.stroke();
      sctx.restore();
      prevTrace = bins.slice();
    } else {
      prevTrace = null;
    }
  }

  function drawSpec() {
    if (!sctx || sw < 2 || sh < 2 || !alive) return;
    try {
      sctx.clearRect(0, 0, sw, sh);
      sctx.fillStyle = pal.lcd;
      sctx.fillRect(0, 0, sw, sh);

      // Subtle curved CRT phosphor center glow
      var glow = sctx.createRadialGradient(
        sw * 0.5,
        sh * 0.48,
        8,
        sw * 0.5,
        sh * 0.48,
        Math.max(sw, sh) * 0.65
      );
      glow.addColorStop(0, "rgba(255,255,255,0.045)");
      glow.addColorStop(1, "rgba(0,0,0,0.34)");
      sctx.fillStyle = glow;
      sctx.fillRect(0, 0, sw, sh);

      // Etched graticule grid
      sctx.fillStyle = "rgba(242,238,229,0.065)";
      for (var gy = 14; gy < sh - 16; gy += 18) sctx.fillRect(0, gy, sw, 1);
      for (var gx = 28; gx < sw - 8; gx += Math.max(28, Math.floor((sw - 36) / 8))) {
        sctx.fillRect(gx, 8, 1, sh - 26);
      }

      var live = lastFrame > 0;
      if (mode === "scope") drawScope(live);
      else drawBars(live);

      // CRT bezel inner shadow vignette
      var vig = sctx.createLinearGradient(0, 0, 0, sh);
      vig.addColorStop(0, "rgba(0,0,0,0.38)");
      vig.addColorStop(0.08, "rgba(0,0,0,0)");
      vig.addColorStop(0.92, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.42)");
      sctx.fillStyle = vig;
      sctx.fillRect(0, 0, sw, sh);

      if (!live) {
        sctx.fillStyle = pal.lcdDim || pal.ink3;
        sctx.font = "600 12px " + pal.mono;
        sctx.textAlign = "center";
        sctx.textBaseline = "middle";
        var playingNow = false;
        try {
          playingNow = Boolean(typeof p.isPlaying === "function" && p.isPlaying());
        } catch (e) {}
        sctx.fillText(playingNow ? "NO SIGNAL" : "STANDBY", sw / 2, sh / 2 - 6);
        sctx.textAlign = "start";
      }
    } catch (e) {
      /* A paint error must never break the deck. */
    }
  }

  function draw() {
    if (!alive) return;
    drawVu();
    drawSpec();
  }

  function schedule() {
    if (raf || !visible || !alive || rgPerfOn() || !window.requestAnimationFrame) return;
    raf = window.requestAnimationFrame(function () {
      raf = 0;
      if (!dirty || !alive) return;
      dirty = false;
      draw();
    });
  }

  function tick() {
    if (!alive) return;
    sync();
    buildRows();
    if (lastFrame > 0 && performance.now() - lastFrame > 900) {
      lastFrame = 0;
      rmsVal = 0;
      bins = [];
      peaks = [];
      meterEl.style.setProperty("--rgb-rms", "0%");
      readoutMono.textContent = "RMS 0.00 · " + bands + " bands";
      dirty = true;
      schedule();
    }
  }

  bMode.addEventListener("click", function () {
    mode = mode === "scope" ? "bars" : "scope";
    bMode.textContent = mode === "scope" ? "Scope" : "Bars";
    bMode.setAttribute("aria-pressed", mode === "scope" ? "true" : "false");
    rgSave("rg-bench-mode", mode);
    dirty = true;
    if (rgPerfOn()) draw();
    else schedule();
  });

  bBands.addEventListener("click", function () {
    var pos = RG_BENCH_BANDS.indexOf(bands);
    bands = RG_BENCH_BANDS[(pos + 1) % RG_BENCH_BANDS.length];
    peaks = [];
    bBands.textContent = String(bands);
    readoutMono.textContent = "RMS " + rmsVal.toFixed(2) + " · " + bands + " bands";
    rgSave("rg-bench-bands", bands);
    dirty = true;
    if (rgPerfOn()) draw();
    else schedule();
  });

  try {
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(function () {
        resizeCanvases();
        draw();
        schedule();
      });
      ro.observe(vuCanvas);
      ro.observe(specCanvas);
    }
  } catch (e) {}

  try {
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(function (entries) {
        visible = entries.some(function (en) {
          return en.isIntersecting;
        });
        if (visible) {
          dirty = true;
          schedule();
        }
      });
      io.observe(root);
    }
  } catch (e) {}

  try {
    if (p && typeof p.onSpectrum === "function") {
      offSpectrum = p.onSpectrum(function (frame) {
        if (!alive || !frame || rgPerfOn()) return;
        if (Array.isArray(frame.bins) && frame.bins.length) bins = frame.bins;
        rmsVal = rgFrameRms(frame);
        lastFrame = performance.now();
        meterEl.style.setProperty("--rgb-rms", Math.round(rmsVal * 100) + "%");
        readoutMono.textContent = "RMS " + rmsVal.toFixed(2) + " · " + bands + " bands";
        dirty = true;
        schedule();
      });
    }
  } catch (e) {
    /* Older host: the analyser stays on STANDBY. */
  }

  try {
    if (LastWave.theme && typeof LastWave.theme.onVariantChange === "function") {
      offVariant = LastWave.theme.onVariantChange(function () {
        pal = rgPalette();
        dirty = true;
        if (rgPerfOn()) draw();
        else schedule();
      });
    }
  } catch (e) {}

  try {
    if (LastWave.events && typeof LastWave.events.on === "function") {
      var benchEvents = ["trackChange", "playState", "progress", "queueUpdate"];
      for (var ei = 0; ei < benchEvents.length; ei++) {
        try {
          var eoff = LastWave.events.on(benchEvents[ei], function () {
            if (!alive) return;
            sync();
            buildRows();
            dirty = true;
            schedule();
          });
          if (typeof eoff === "function") eventOffs.push(eoff);
        } catch (e) {}
      }
    }
  } catch (e) {}

  buildRows();
  sync();
  resizeCanvases();
  draw();
  schedule();
  timer = setInterval(tick, 500);

  return function cleanupDeck() {
    if (!alive) return;
    alive = false;
    if (timer) {
      clearInterval(timer);
      timer = 0;
    }
    if (raf) {
      try {
        window.cancelAnimationFrame(raf);
      } catch (e) {}
      raf = 0;
    }
    try {
      if (ro) ro.disconnect();
    } catch (e) {}
    try {
      if (io) io.disconnect();
    } catch (e) {}
    try {
      if (typeof offSpectrum === "function") offSpectrum();
    } catch (e) {}
    try {
      if (typeof offVariant === "function") offVariant();
    } catch (e) {}
    while (eventOffs.length) {
      try {
        var eo = eventOffs.pop();
        if (typeof eo === "function") eo();
      } catch (e) {}
    }
    try {
      container.textContent = "";
    } catch (e) {}
  };
}

/* ---------------------------------------------------------------------------
   RACK GRADE MINI — custom card for the separate mini-player window
   --------------------------------------------------------------------------
   Mounted only while [data-lw="mini-player"] exists. The native card stays in
   the DOM (hidden by CSS while `body.rgm-on`), so window actions click the
   native glyph buttons and the host keeps its own minimise/expand/close logic.
   If the mount fails, the styled native card remains.
   ------------------------------------------------------------------------ */

var rgMiniCard = null;
var rgMiniEls = null;
var rgMiniArtUrl = "";
var rgMiniScrub = false;
var rgMiniPlaying = null;
var rgMiniTimer = 0;
var rgMiniOffs = [];

var rgNativeGlyph = function (labels) {
  var host = document.querySelector('[data-lw="mini-player"]');
  if (!host) return false;
  for (var i = 0; i < labels.length; i++) {
    var b = host.querySelector('button[aria-label="' + labels[i] + '"]');
    if (b) {
      try {
        b.click();
        return true;
      } catch (e) {}
    }
  }
  return false;
};

var rgToggleMiniWindow = function () {
  try {
    if (LastWave.window && typeof LastWave.window.toggleMiniPlayer === "function") {
      LastWave.window.toggleMiniPlayer();
    }
  } catch (e) {}
};

var rgMiniUnmount = function () {
  if (rgMiniCard) {
    try {
      if (rgMiniCard.parentNode) rgMiniCard.parentNode.removeChild(rgMiniCard);
    } catch (e) {}
  }
  rgMiniCard = null;
  rgMiniEls = null;
  rgMiniArtUrl = "";
  rgMiniScrub = false;
  rgMiniPlaying = null;
  try {
    document.body.classList.remove("rgm-on");
  } catch (e) {}
};

function rgMountMini() {
  if (rgDisposed) return;
  var host = document.querySelector('[data-lw="mini-player"]');
  if (!host) {
    if (rgMiniCard) rgMiniUnmount();
    return;
  }
  if (rgMiniCard && rgMiniCard.isConnected) return;
  if (!document.body) return;
  if (rgMiniCard) rgMiniUnmount();

  var p = (LastWave && LastWave.player) || {};
  var el = document.createElement("aside");
  el.id = RG_MINI_ID;
  el.className = "rgm";
  el.setAttribute("role", "region");
  el.setAttribute("aria-label", "Rack Grade mini player");
  el.innerHTML =
    '<div class="rgm-top" data-tauri-drag-region>' +
    '<span class="rgm-brand"><span class="rgm-dot"></span><b>Rack Grade</b><span class="rgm-tag">Mini</span></span>' +
    '<div class="rgm-tools">' +
    '<button type="button" class="rgm-tool" data-rgm="like" aria-label="Like track" aria-pressed="false">' +
    rgIcon("heart") +
    "</button>" +
    '<button type="button" class="rgm-tool" data-rgm="min" aria-label="Minimize">' +
    rgIcon("minimize") +
    "</button>" +
    '<button type="button" class="rgm-tool" data-rgm="expand" aria-label="Expand to window">' +
    rgIcon("maximize") +
    "</button>" +
    '<button type="button" class="rgm-tool rgm-danger" data-rgm="close" aria-label="Close mini player">' +
    rgIcon("close") +
    "</button>" +
    "</div></div>" +
    '<div class="rgm-body">' +
    '<button type="button" class="rgm-art" data-rgm="art" aria-label="Expand to window" data-empty="true">' +
    '<img alt="" decoding="async"><span>No art</span>' +
    "</button>" +
    '<div class="rgm-meta" data-tauri-drag-region>' +
    '<p class="rgm-title">Nothing loaded</p>' +
    '<p class="rgm-artist">Queue a track</p>' +
    "</div>" +
    '<div class="rgm-transport">' +
    '<button type="button" class="rgm-btn" data-rgm="prev" aria-label="Previous track">' +
    rgIcon("prev") +
    "</button>" +
    '<button type="button" class="rgm-btn rgm-play" data-rgm="play" aria-label="Play">' +
    rgIcon("play") +
    "</button>" +
    '<button type="button" class="rgm-btn" data-rgm="next" aria-label="Next track">' +
    rgIcon("next") +
    "</button>" +
    "</div></div>" +
    '<div class="rgm-foot">' +
    '<span class="rgm-time" data-rgm="cur">0:00</span>' +
    '<input class="rgm-seek" data-rgm="seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek">' +
    '<span class="rgm-time" data-rgm="dur">0:00</span>' +
    "</div>";

  document.body.appendChild(el);
  document.body.classList.add("rgm-on");
  rgMiniCard = el;
  rgMiniArtUrl = "";
  rgMiniScrub = false;
  rgMiniPlaying = null;
  rgMiniEls = {
    title: el.querySelector(".rgm-title"),
    artist: el.querySelector(".rgm-artist"),
    art: el.querySelector('[data-rgm="art"]'),
    img: el.querySelector('[data-rgm="art"] img'),
    like: el.querySelector('[data-rgm="like"]'),
    play: el.querySelector('[data-rgm="play"]'),
    seek: el.querySelector('[data-rgm="seek"]'),
    cur: el.querySelector('[data-rgm="cur"]'),
    dur: el.querySelector('[data-rgm="dur"]')
  };

  if (rgMiniEls.img) {
    rgMiniEls.img.addEventListener("error", function () {
      if (rgMiniCard === el && rgMiniArtUrl && rgMiniEls) {
        rgMiniEls.art.setAttribute("data-empty", "true");
      }
    });
  }

  var on = function (key, fn) {
    var b = el.querySelector('[data-rgm="' + key + '"]');
    if (b) b.addEventListener("click", fn);
  };

  on("prev", function () {
    try {
      p.previous();
    } catch (e) {}
  });
  on("next", function () {
    try {
      p.next();
    } catch (e) {}
  });
  on("play", function () {
    try {
      p.togglePlay();
    } catch (e) {}
    rgSyncMini();
  });
  on("like", function () {
    try {
      var cur = typeof p.getCurrentTrack === "function" ? p.getCurrentTrack() : null;
      if (cur && LastWave.library && typeof LastWave.library.toggleLike === "function") {
        LastWave.library.toggleLike();
      }
    } catch (e) {}
    rgSyncMini();
  });

  var expandMini = function () {
    if (rgNativeGlyph(["Expand to window", "Expand"])) return;
    rgToggleMiniWindow();
  };
  on("expand", expandMini);
  on("art", expandMini);
  on("min", function () {
    if (rgNativeGlyph(["Minimize"])) return;
    rgToggleMiniWindow();
  });
  on("close", function () {
    if (rgNativeGlyph(["Close mini player", "Close"])) return;
    rgToggleMiniWindow();
  });

  var seekEl = rgMiniEls.seek;
  if (seekEl) {
    seekEl.addEventListener("pointerdown", function () {
      rgMiniScrub = true;
    });
    seekEl.addEventListener("pointerup", function () {
      rgMiniScrub = false;
    });
    seekEl.addEventListener("input", function () {
      rgMiniScrub = true;
      var ratio = rgba01(Number(seekEl.value) / 1000);
      seekEl.style.setProperty("--rgm-p", (ratio * 100).toFixed(2) + "%");
      var d = 0;
      try {
        d = Number(p.getDuration()) || 0;
      } catch (e) {}
      if (d > 0) {
        try {
          if (typeof p.seek === "function") p.seek(ratio * d);
        } catch (e) {}
      }
    });
    seekEl.addEventListener("change", function () {
      rgMiniScrub = false;
      rgSyncMini();
    });
  }

  rgSyncMini();
}

function rgSyncMini() {
  if (!rgMiniEls || !rgMiniCard || !rgMiniCard.isConnected) return;
  var p = (LastWave && LastWave.player) || {};
  var t = null;
  var pos = 0;
  var dur = 0;
  var playing = false;
  try {
    t = typeof p.getCurrentTrack === "function" ? p.getCurrentTrack() : null;
    pos = Number(p.getPosition()) || 0;
    dur = Number(p.getDuration()) || 0;
    playing = Boolean(typeof p.isPlaying === "function" && p.isPlaying());
  } catch (e) {}

  var els = rgMiniEls;
  els.title.textContent = t && t.title ? String(t.title) : "Nothing loaded";
  els.artist.textContent = t
    ? [t.artist, t.album].filter(Boolean).join(" · ") || "Unknown artist"
    : "Queue a track";

  var url = t && typeof t.artworkUrl === "string" && t.artworkUrl ? t.artworkUrl : "";
  if (url !== rgMiniArtUrl) {
    rgMiniArtUrl = url;
    if (url) {
      els.img.src = url;
      els.art.setAttribute("data-empty", "false");
    } else {
      els.img.removeAttribute("src");
      els.art.setAttribute("data-empty", "true");
    }
  }

  if (rgMiniPlaying !== playing) {
    rgMiniPlaying = playing;
    els.play.innerHTML = rgIcon(playing ? "pause" : "play");
    els.play.setAttribute("aria-label", playing ? "Pause" : "Play");
  }

  var liked = false;
  try {
    liked = Boolean(
      t && LastWave.library && typeof LastWave.library.isLiked === "function" && LastWave.library.isLiked(t.id)
    );
  } catch (e) {}
  els.like.setAttribute("aria-pressed", liked ? "true" : "false");
  els.like.disabled = !t;

  var ratio = dur > 0 ? Math.min(1, Math.max(0, pos / dur)) : 0;
  if (!rgMiniScrub) {
    els.seek.value = String(Math.round(ratio * 1000));
    els.seek.style.setProperty("--rgm-p", (ratio * 100).toFixed(2) + "%");
  }
  els.cur.textContent = rgClock(pos);
  els.dur.textContent = rgClock(dur);
  els.seek.setAttribute("aria-valuetext", rgClock(pos) + " of " + rgClock(dur));
}

try {
  rgMountMini();
  rgMiniTimer = setInterval(function () {
    if (rgDisposed) return;
    rgMountMini();
    rgSyncMini();
  }, 400);
  if (LastWave.events && typeof LastWave.events.on === "function") {
    var rgMiniEvents = ["trackChange", "playState", "progress"];
    for (var mi = 0; mi < rgMiniEvents.length; mi++) {
      try {
        var moff = LastWave.events.on(rgMiniEvents[mi], rgSyncMini);
        if (typeof moff === "function") rgMiniOffs.push(moff);
      } catch (e) {}
    }
  }
} catch (e) {}

rgCleanups.push(function () {
  if (rgMiniTimer) {
    clearInterval(rgMiniTimer);
    rgMiniTimer = 0;
  }
  while (rgMiniOffs.length) {
    try {
      var moff = rgMiniOffs.pop();
      if (typeof moff === "function") moff();
    } catch (e) {}
  }
  rgMiniUnmount();
});

/* ---- Additive registrations --------------------------------------------- */

try {
  if (LastWave && LastWave.ui && typeof LastWave.ui.registerIconPack === "function") {
    var rgOffIcons = LastWave.ui.registerIconPack(RG_ICONS, pluginId);
    if (typeof rgOffIcons === "function") rgCleanups.push(rgOffIcons);
  }
} catch (e) {
  /* The icon pack is a finishing layer; failing it must never block the theme. */
}

try {
  if (LastWave && LastWave.ui) {
    if (typeof LastWave.ui.registerCustomApp === "function") {
      var rgOffDeck = LastWave.ui.registerCustomApp(
        {
          id: "rack-grade-test-bench",
          route: RG_BENCH_ROUTE,
          title: "Test Bench",
          mount: rgMountDeck
        },
        pluginId
      );
      if (typeof rgOffDeck === "function") rgCleanups.push(rgOffDeck);
    }
  }
} catch (e) {}

try {
  if (LastWave && LastWave.ui && typeof LastWave.ui.registerSidebarItem === "function") {
    var rgOffDeckNav = LastWave.ui.registerSidebarItem(
      {
        id: "rack-grade-test-bench-nav",
        label: "Test Bench",
        route: RG_BENCH_ROUTE,
        icon: "gauge"
      },
      pluginId
    );
    if (typeof rgOffDeckNav === "function") rgCleanups.push(rgOffDeckNav);
  }
} catch (e) {}

try {
  if (LastWave && LastWave.ui && typeof LastWave.ui.registerPlayerBarControl === "function") {
    var rgOffDeckBar = LastWave.ui.registerPlayerBarControl(
      {
        id: "rg-test-bench",
        label: "Test Bench",
        icon: "gauge",
        onClick: function () {
          try {
            LastWave.nav.navigate(RG_BENCH_ROUTE);
          } catch (e) {}
        }
      },
      pluginId
    );
    if (typeof rgOffDeckBar === "function") rgCleanups.push(rgOffDeckBar);
  }
} catch (e) {}


/* ---- Dynamic backdrop: album art as a stencil on the paint (v3.1) ---------- */

var RG_BG_ID = "rg-shell-bg";
var rgBgRoot = null;
var rgBgImgs = [null, null];
var rgBgSlot = 0;
var rgBgUrl = "";
var rgBgSeq = 0;
var rgBgObserver = null;
var rgBgOff = null;

function rgCreateBackdrop() {
  var wrap = document.createElement("div");
  wrap.id = RG_BG_ID;
  wrap.setAttribute("aria-hidden", "true");

  var base = document.createElement("div");
  base.className = "rg-bg-base";
  var tint = document.createElement("div");
  tint.className = "rg-bg-tint";

  var imgA = document.createElement("img");
  imgA.className = "rg-bg-art";
  imgA.alt = "";
  imgA.decoding = "async";

  var imgB = document.createElement("img");
  imgB.className = "rg-bg-art";
  imgB.alt = "";
  imgB.decoding = "async";

  var screen = document.createElement("div");
  screen.className = "rg-bg-screen";
  var scrim = document.createElement("div");
  scrim.className = "rg-bg-scrim";

  wrap.append(base, tint, imgA, imgB, screen, scrim);
  return { wrap: wrap, imgs: [imgA, imgB] };
}

function rgCommitBackdropSlot(slot, seq, url) {
  if (!rgBgRoot || seq !== rgBgSeq || url !== rgBgUrl) return;
  var nextImg = rgBgImgs[slot];
  var prevImg = rgBgImgs[1 - slot];
  if (!nextImg) return;

  var activate = function () {
    if (!rgBgRoot || seq !== rgBgSeq || url !== rgBgUrl) return;
    rgBgSlot = slot;
    nextImg.classList.add("is-active");
    if (prevImg) prevImg.classList.remove("is-active");
  };

  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(function () {
      requestAnimationFrame(activate);
    });
  } else {
    activate();
  }
}

function rgApplyBackdropTrack(track) {
  var url = track && typeof track.artworkUrl === "string" ? track.artworkUrl.trim() : "";
  if (!rgBgRoot || !rgBgImgs[0] || !rgBgImgs[1]) {
    rgBgUrl = url;
    return;
  }
  if (!url) {
    rgBgUrl = "";
    rgBgSeq += 1;
    rgBgImgs[0].classList.remove("is-active");
    rgBgImgs[1].classList.remove("is-active");
    return;
  }
  if (url === rgBgUrl) return;
  rgBgUrl = url;
  var seq = ++rgBgSeq;
  var nextSlot = rgBgImgs[rgBgSlot].classList.contains("is-active") ? 1 - rgBgSlot : rgBgSlot;
  var nextImg = rgBgImgs[nextSlot];

  nextImg.classList.remove("is-active");
  nextImg.onload = function () {
    if (nextImg.naturalWidth > 0) rgCommitBackdropSlot(nextSlot, seq, url);
  };
  nextImg.onerror = function () {
    if (seq === rgBgSeq) nextImg.classList.remove("is-active");
  };
  nextImg.src = url;
  if (nextImg.complete && nextImg.naturalWidth > 0) {
    rgCommitBackdropSlot(nextSlot, seq, url);
  }
}

function rgMountBackdrop() {
  if (rgBgRoot && rgBgRoot.isConnected) return true;
  var shell = document.querySelector('[data-lw="app-shell"]');
  if (!shell) return false;
  var old = document.getElementById(RG_BG_ID);
  if (old) old.remove();
  var made = rgCreateBackdrop();
  shell.prepend(made.wrap);
  rgBgRoot = made.wrap;
  rgBgImgs = made.imgs;
  rgBgSlot = 0;
  rgBgUrl = "";
  var track = null;
  try {
    track = LastWave.player.getCurrentTrack();
  } catch (e) {
    track = null;
  }
  rgApplyBackdropTrack(track);
  return true;
}

try {
  if (
    !document.querySelector('[data-lw="mini-player"]') &&
    !rgMountBackdrop() &&
    typeof MutationObserver === "function" &&
    document.body
  ) {
    rgBgObserver = new MutationObserver(function () {
      if (rgMountBackdrop() && rgBgObserver) {
        rgBgObserver.disconnect();
        rgBgObserver = null;
      }
    });
    rgBgObserver.observe(document.body, { childList: true, subtree: true });
  }
  if (LastWave.events && typeof LastWave.events.on === "function") {
    rgBgOff = LastWave.events.on("trackChange", function (track) {
      rgMountBackdrop();
      var next = track;
      if (!next) {
        try {
          next = LastWave.player.getCurrentTrack();
        } catch (e) {
          next = null;
        }
      }
      rgApplyBackdropTrack(next);
    });
    rgCleanups.push(function () {
      if (typeof rgBgOff === "function") rgBgOff();
    });
  }
  rgCleanups.push(function () {
    if (rgBgObserver) {
      rgBgObserver.disconnect();
      rgBgObserver = null;
    }
    var el = document.getElementById(RG_BG_ID);
    if (el) el.remove();
    rgBgRoot = null;
    rgBgImgs = [null, null];
  });
} catch (e) {
  if (window.console && console.warn) console.warn("[rack-grade] backdrop skipped:", e);
}

/* ---- Theme-switch background guard: no white flash ---------------------- */

var RG_GUARD_KEY = "__rgBgGuardTimer";

function rgPaintBaseBackground() {
  try {
    var cs = getComputedStyle(document.documentElement);
    var bg = String(cs.getPropertyValue("--rg-bg") || "").trim() || "#0c0f0a";
    document.documentElement.style.backgroundColor = bg;
    if (document.body) document.body.style.backgroundColor = bg;
  } catch (e) {}
}

try {
  if (window[RG_GUARD_KEY]) {
    clearTimeout(window[RG_GUARD_KEY]);
    window[RG_GUARD_KEY] = 0;
  }
  rgPaintBaseBackground();
  var rgGuardOff = null;
  if (LastWave.theme && typeof LastWave.theme.onVariantChange === "function") {
    rgGuardOff = LastWave.theme.onVariantChange(function () {
      if (typeof requestAnimationFrame === "function") requestAnimationFrame(rgPaintBaseBackground);
      else rgPaintBaseBackground();
    });
  }
  rgCleanups.push(function () {
    if (typeof rgGuardOff === "function") rgGuardOff();
    rgPaintBaseBackground();
    try {
      if (window[RG_GUARD_KEY]) clearTimeout(window[RG_GUARD_KEY]);
      window[RG_GUARD_KEY] = setTimeout(function () {
        try {
          document.documentElement.style.removeProperty("background-color");
          if (document.body) document.body.style.removeProperty("background-color");
        } catch (e) {}
        window[RG_GUARD_KEY] = 0;
      }, 1200);
    } catch (e) {}
  });
} catch (e) {}

/* ---- Theme cleanup ------------------------------------------------------ */

return function cleanupRackGrade() {
  if (rgDisposed) return;
  rgDisposed = true;
  while (rgCleanups.length) {
    var off = rgCleanups.pop();
    try {
      if (typeof off === "function") off();
    } catch (e) {
      /* The host may already have dropped the slot; nothing left to undo. */
    }
  }
};
