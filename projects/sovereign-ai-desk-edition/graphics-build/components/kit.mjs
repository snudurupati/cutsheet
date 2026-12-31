// Scene kit for sovereign-ai-desk-edition: the reusable pieces every archetype
// is assembled from, so "same chip art" (recurring-object rule) is the same code,
// and the idle-motion policy (PLAN ground rule: no frozen plate over 20s) is one
// helper, not seventy reminders.
//
// Conventions:
//  * All positions are 1920x1080 canvas units (lib scales the stage 2x).
//  * A scene function returns { body, js, assets, idle } — idle counts the
//    registered continuous-motion loops so the >=20s gate can FAIL the build
//    rather than the render.
//  * Timings inside a part are RELATIVE (0 at the part start). q(k) gives the kth
//    cutsheet cue's start, already relative; cue_gate.py vouched for those.

import { C, DARKMODE } from "./lib.mjs";

export const INK = C.ink, BG = C.bg, RULE = C.rule, ACC = C.accent, ACCS = C.accentSoft, MUT = C.muted;
// The legible dim on a CREAM surface (opaque cards, dark-mode terminals): dark
// mode's muted is a light grey for the plate, which would vanish on cream.
export const DIMCREAM = DARKMODE ? "#5A534B" : "#6E665C";
// fixed dark text for an accent-soft fill: accent-soft (#F7B9A5) stays brand in
// the dark palette, so its label text is brand ink in BOTH palettes; INK flipped
// to cream and went unreadable on it (g010/g026 ribbon chips, 2026-12-30).
export const ONACC = "#14110E";
// type floor, director 2026-12-30: "make the fonts bigger, they are too small on
// a phone and on the TV". Nothing below this renders, whatever a call site asks.
export const MINFS = 28;
export const floorFs = fs => Math.max(MINFS, fs);

// ---------------------------------------------------------------- tiny html
export const el = (id, css, inner = "") =>
  `<div ${id ? `id="${id}"` : ""} style="position:absolute;${css}">${inner}</div>`;
export const span = (id, css, text) =>
  `<span ${id ? `id="${id}"` : ""} style="position:absolute;${css}">${text}</span>`;
export const svg = (id, css, vb, inner) =>
  `<div ${id ? `id="${id}"` : ""} style="position:absolute;${css}"><svg viewBox="${vb}" width="100%" height="100%" style="display:block;overflow:visible">${inner}</svg></div>`;

// path helper: class dr = pathLength-1 draw-on (lib head CSS), o = inherits color
export const P = (d, w = 3, cls = "dr o") =>
  `<path class="${cls}" d="${d}" pathLength="1" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const CIRC = (id, cx, cy, r, w = 3, fill = "none") =>
  `<circle ${id ? `id="${id}"` : ""} class="dr" cx="${cx}" cy="${cy}" r="${r}" pathLength="1" fill="${fill}" stroke="currentColor" stroke-width="${w}"/>`;
export const RECT = (id, x, y, w, h, rx = 4, sw = 3, cls = "dr") =>
  `<rect ${id ? `id="${id}"` : ""} class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" pathLength="1" fill="none" stroke="currentColor" stroke-width="${sw}"/>`;
export const LINE = (id, x1, y1, x2, y2, w = 3) =>
  P(`M${x1},${y1} L${x2},${y2}`, w) .replace("<path", `<path ${id ? `id="${id}"` : ""}`);

// ---------------------------------------------------------------- timeline atoms
export const draw = (sel, t, d = 0.5) =>
  `tl.to(${JSON.stringify(sel)},{strokeDashoffset:0,duration:${d},ease:"power1.inOut"},${t});`;
export const fadeUp = (sel, t, d = 0.4, dy = 26) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0,y:${dy}},{opacity:1,y:0,duration:${d},ease:"power3.out",immediateRender:true},${t});`;
export const popIn = (sel, t, d = 0.32) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0,scale:.88},{opacity:1,scale:1,duration:${d},ease:"back.out(1.7)",immediateRender:true},${t});`;
export const fadeIn = (sel, t, d = 0.35) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0},{opacity:1,duration:${d},ease:"power2.out",immediateRender:true},${t});`;
export const fadeOut = (sel, t, d = 0.3) =>
  `tl.to(${JSON.stringify(sel)},{opacity:0,duration:${d},ease:"power2.in",immediateRender:false},${t});`;
// continuous idle loop: returns the js AND counts as an idle beat
export const loop = (D, sel, t, d, props, ease = "sine.inOut") => {
  const n = Math.max(1, Math.ceil((D - t) / d) - 1);
  const p = Object.entries(props).map(([k, v]) => `${k}:${JSON.stringify(v)}`).join(",");
  return `tl.to(${JSON.stringify(sel)},{${p},duration:${d},repeat:${n},yoyo:true,ease:${JSON.stringify(ease)},immediateRender:false},${t});`;
};
export const travel = (selRaw, t, d, pts, ease = "none") => {
  const sel = JSON.stringify(selRaw.startsWith("#") || selRaw.startsWith(".") ? selRaw : `#${selRaw}`);
  let js = `tl.fromTo(${sel},{attr:{cx:${pts[0][0]},cy:${pts[0][1]}},opacity:0},{attr:{cx:${pts[0][0]},cy:${pts[0][1]}},opacity:1,duration:0.01,immediateRender:true},${t});`;
  let tt = t;
  for (let k = 1; k < pts.length; k++) {
    const seg = +(d / (pts.length - 1)).toFixed(3);
    js += `
tl.to(${sel},{attr:{cx:${pts[k][0]},cy:${pts[k][1]}},duration:${seg},ease:${JSON.stringify(ease)},immediateRender:false},${(+tt).toFixed(3)});`;
    tt += seg;
  }
  return js;
};
export const caret = (id, t0, t1, d = 1.06) => loop(t1, `#${id}`, t0, d / 2, { opacity: 0 });
export const stampIn = (sel, t, rot = -6) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0,scale:1.35,rotate:${rot}},{opacity:1,scale:1,rotate:${rot / 3},duration:0.34,ease:"power4.out",immediateRender:true},${t});
tl.to(${JSON.stringify(sel)},{rotate:0,duration:0.25,ease:"power1.out",immediateRender:false},${(+t + 0.34).toFixed(3)});`;
export const countUp = (id, from, to, t, d, fmt = "int") =>
  `tl.fromTo({v:${from}},{v:${to}},{v:${to},duration:${d},ease:"power2.out",immediateRender:true,onUpdate:function(){document.getElementById(${JSON.stringify(id)}).textContent=${
    fmt === "money" ? '"$"+this.targets()[0].v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})'
    : fmt === "int" ? 'Math.round(this.targets()[0].v).toLocaleString("en-US")'
    : 'this.targets()[0].v.toFixed(1)'}}},${t});`;
// full-frame takeoverDrift: the paper breathes so a held beat never freezes.
// Default target is #dw, the inner drift layer (lib CSS): animating #stage's
// transform clobbers the scale(2) and quarter-renders the comp (2026-12-30).
export const drift = (D, sel = "#dw", s = 1.03, t = 0) =>
  `tl.fromTo(${JSON.stringify(sel)},{scale:1},{scale:${s},duration:${D - t},ease:"none",transformOrigin:"50% 50%"},${t});`;
// scroll a tall inner strip by a few lines: gentle output motion
export const scrollLoop = (D, sel, t, px = 26, d = 3.2) => loop(D, sel, t, d, { y: -px }, "steps(" + Math.max(2, Math.round(d * 6)) + ")");

// ---------------------------------------------------------------- brand furniture
export const EYEBROW = (id, css, text) =>
  span(id, `font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:${floorFs(30)}px;letter-spacing:.16em;text-transform:uppercase;color:${MUT};white-space:nowrap;${css}`, text);
export const DISPLAY = (id, css, text, fs = 110) =>
  span(id, `font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:${floorFs(fs)}px;line-height:1.02;color:${INK};${css}`, text);
export const CAPTION = (id, css, text, fs = 32) =>
  span(id, `font-family:SatoshiBold,Satoshi,sans-serif;font-weight:700;font-size:${floorFs(fs)}px;color:${MUT};${css}`, text);
export const chipHTML = (id, css, text, { fg = INK, bg = BG, border = RULE, fs = 26, mono = false } = {}) =>
  // single quotes inside style="..." only: double quotes close the attribute and silently drop the rest of the css (lesson 2)
  span(id, `font-family:${mono ? "'PlexMono',monospace" : "SatoshiBold,Satoshi,sans-serif"};font-size:${floorFs(fs)}px;color:${fg};background:${bg};border:2px solid ${border};border-radius:999px;padding:8px 22px;white-space:nowrap;${css}`, text);
export const accentRule = (id, css, w) =>
  el(id, `height:10px;width:${w}px;background:${ACC};border-radius:5px;${css}`);
export const numHero = (id, css, text, fs = 220) =>
  span(id, `font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:${floorFs(fs)}px;color:${INK};white-space:nowrap;${css}`, text);

// ---------------------------------------------------------------- designed terminal
// NOT a macOS Terminal replica: the brand's own terminal, $ink sheet + $bg paper
// text + PlexMono, so a replayed capture reads as designed chrome (PLAN
// Rendered-UI rule) while the LINES are the real captured bytes.
export function terminal(id, { x, y, w, h, title, chip, fs = 26, lh = 1.55, pad = 34, dark = true, lines = [], win = true }) {
  // dark palette: the "dark" terminal is the BRAND-CREAM one (INK card, BG text).
  // Its dim line colour is the cream-surface grey, not the plate grey: #B9B2A8
  // on cream measures about 1.2:1, invisible (the light-palette value, left
  // literal, was the g049 "black curl body" on top of the scale bug).
  fs = floorFs(fs);
  const bgc = dark ? INK : BG, txt = dark ? BG : INK, sub = dark ? DIMCREAM : MUT;
  const rows = lines.map((L, k) => {
    const t = L.t ?? 0.2 + k * 0.18;
    const col = L.hi ? ACC : (L.dim ? sub : txt);
    const fw = L.bold ? 500 : 400;
    const type = L.type
      ? `tl.fromTo("#${id}-l${k}",{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:${L.type},ease:"none",immediateRender:true},${t});`
      : `tl.fromTo("#${id}-l${k}",{opacity:0},{opacity:1,duration:0.2,immediateRender:true},${t});`;
    const js = type + (L.flash ? `tl.fromTo("#${id}-l${k}",{color:${L.hi ? ACC : txt}},{color:${col},duration:1.1,immediateRender:false},${(+t + (L.type || 0.2)).toFixed(3)});` : "");
    return { html: `<div id="${id}-l${k}" style="font-family:'PlexMono',monospace;font-size:${fs}px;line-height:${lh};color:${col};font-weight:${fw};white-space:pre;opacity:0">${L.html ?? esc(L.text ?? "")}</div>`, js };
  });
  const chrome = `
  <div style="display:flex;align-items:center;gap:16px;padding:20px ${pad}px;border-bottom:2px solid ${dark ? RULE : RULE}">
    <span style="width:16px;height:16px;border-radius:50%;background:${sub};display:inline-block"></span>
    <span style="width:16px;height:16px;border-radius:50%;background:${sub};opacity:.6;display:inline-block"></span>
    <span style="width:16px;height:16px;border-radius:50%;background:${sub};opacity:.35;display:inline-block"></span>
    <span style="margin-left:14px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:${floorFs(26)}px;letter-spacing:.08em;text-transform:uppercase;color:${sub}">${esc(title || "")}</span>
    ${chip ? `<span style="margin-left:auto;font-family:SatoshiBold,Satoshi,sans-serif;font-size:${floorFs(24)}px;letter-spacing:.1em;text-transform:uppercase;color:${DARKMODE ? "#14110E" : INK};background:${ACCS};border:2px solid ${ACC};border-radius:999px;padding:4px 15px">${esc(chip)}</span>` : ""}
  </div>`;
  const body = el(id, `left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bgc};color:${txt};border-radius:14px;box-shadow:0 16px 52px rgba(0,0,0,.5);overflow:hidden;border:6px solid ${dark ? BG : INK}`,
    (win ? chrome : "") + `<div style="padding:${pad}px">${rows.map(r => r.html).join("")}</div>`);
  const js = rows.map(r => r.js).join("\n");
  return { body, js };
}
export const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// chip overlaid on a terminal to tag real vs rendered (PLAN honesty rule)
export const tagChip = (id, css, text, { fg = BG, bg = INK, fs = 20 } = {}) =>
  span(id, `font-family:SatoshiBold,Satoshi,sans-serif;font-size:${floorFs(fs)}px;letter-spacing:.1em;text-transform:uppercase;color:${fg};background:${bg};border-radius:999px;padding:6px 16px;white-space:nowrap;${css}`, text);

// ---------------------------------------------------------------- photo Ken Burns
export function photo(id, { src, x, y, w, h, t = 0, d, s0 = 1, s1 = 1.03, dx = 0, dy = 0, r = 14, overlay = "" }) {
  // The Ken Burns transform drives the INNER wrapper, not the img, so overlay
  // children (privacy cover bars over a real capture) ride the same scale and
  // cannot slide off their text mid-drift (2026-12-30 privacy pass).
  const body = el(id, `left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${r}px;overflow:hidden;background:${RULE}`,
    `<div id="${id}-img" style="position:absolute;inset:0;transform-origin:50% 50%">` +
    `<img src="assets/${src}" style="width:100%;height:100%;object-fit:cover;display:block" />` + overlay + `</div>`);
  const js = `tl.fromTo("#${id}-img",{scale:${s0},x:0,y:0},{scale:${s1},x:${dx},y:${dy},duration:${d},ease:"none"},${t});`;
  return { body, js };
}

// ---------------------------------------------------------------- the MAP stack
// The five-layer stack (g011 build, g028 lens of a node, g066 all lit payoff).
// Same geometry, same ids, one definition. Node k lights via litClass.
export const STACK = {
  x: 360, w: 1200, rowH: 148, gap: 22, yBottom: 950,
  layers: [
    { key: "hw", label: "HARDWARE", detail: "DGX Spark box", icon: "box" },
    { key: "srv", label: "SERVER", detail: "vLLM :8000", icon: "rack" },
    { key: "model", label: "MODEL", detail: "262,144 ctx", icon: "brain" },
    { key: "gate", label: "GATE", detail: "ufw + tailnet", icon: "gate" },
    { key: "harness", label: "HARNESS", detail: "harness + Sync", icon: "laptop" },
  ],
};
// opts.w narrows the rows for scenes that place something right of the stack
// (g028's lens). Full width stays 1200 for the build/payoff scenes.
export function stackNodes(id, opts = {}) {
  let body = "", js = "";
  const { x, w: w0, rowH, gap, yBottom } = STACK;
  const w = opts.w || w0;
  STACK.layers.forEach((L, k) => {
    const y = yBottom - (k + 1) * rowH - k * gap;
    body += el(`${id}-node${k}`, `left:${x}px;top:${y}px;width:${w}px;height:${rowH}px;color:${INK}`, `
      <div style="position:absolute;inset:0;border:4px solid currentColor;border-radius:12px;background:${BG}"></div>
      <div style="position:absolute;left:26px;top:50%;transform:translateY(-50%);width:76px;height:76px">${nodeIcon(L.icon, `${id}-ic${k}`)}</div>
      ${span(`${id}-lab${k}`, `left:132px;top:34px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:34px;letter-spacing:.14em;color:${INK}`, L.label)}
      ${span("", `left:132px;top:82px;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT}`, L.detail)}
      <div id="${id}-lit${k}" style="position:absolute;right:26px;top:50%;transform:translateY(-50%);width:22px;height:22px;border-radius:50%;background:${ACC};opacity:0"></div>`);
    js += `tl.set("#${id}-node${k}",{opacity:.28},0);\n`;
  });
  // edges between consecutive landed layers (22px short of nodes, labels on paper)
  for (let k = 0; k < 4; k++) {
    const yLo = yBottom - k * (rowH + gap) - rowH, yHi = yLo - gap;
    const cx = x + w / 2;
    body += `<svg style="position:absolute;left:${cx - 6}px;top:${yHi}px;width:12px;height:${gap + 4}px;overflow:visible" viewBox="0 0 12 30"><line x1="6" y1="0" x2="6" y2="30" stroke="${MUT}" stroke-width="4" stroke-linecap="round"/></svg>`;
    // the travelling link dot is MOTION, not payoff: it runs for the rest of
    // the part (repeat:999). In ACC it stacked 4 permanent accents on top of
    // the lit indicators and icon dots (g011 review 2026-12-30: 13 simultaneous
    // orange elements). Ink-muted; the lit${k} indicator stays the accent.
    body += `<div id="${id}-dot${k}" style="position:absolute;left:${cx - 7}px;top:${yHi - 7}px;width:14px;height:14px;border-radius:50%;background:${MUT};opacity:0"></div>`;
  }
  return { body, js };
}
function nodeIcon(kind, id) {
  const s = { color: INK };
  const o = (d, w = 4) => P(d, w, "dr o");
  const box = `<svg viewBox="0 0 80 80" width="80" height="80" style="overflow:visible">${o("M14,22 L66,22 C70,22 72,25 72,28 L72,58 C72,61 70,64 66,64 L14,64 C10,64 8,61 8,58 L8,28 C8,25 10,22 14,22 Z")}${o("M20,34 L60,34", 3)}<circle cx="60" cy="52" r="5" fill="${ACC}"/></svg>`;
  const rack = `<svg viewBox="0 0 80 80" width="80" height="80" style="overflow:visible">${o("M12,14 L68,14 L68,34 L12,34 Z")}${o("M12,44 L68,44 L68,64 L12,64 Z")}<circle cx="20" cy="24" r="4" fill="${ACC}"/><circle cx="20" cy="54" r="4" fill="${MUT}"/></svg>`;
  const brain = `<svg viewBox="0 0 80 80" width="80" height="80" style="overflow:visible">${o("M22,52 C12,46 12,30 22,24 C22,14 34,10 40,16 C48,10 60,14 60,24 C68,30 68,46 58,52 C56,60 46,62 40,58 C34,62 24,60 22,52 Z")}${o("M40,18 L40,56", 3)}</svg>`;
  const gate = `<svg viewBox="0 0 80 80" width="80" height="80" style="overflow:visible">${o("M14,20 L66,20 L66,62 L14,62 Z")}${o("M14,34 L66,34", 3)}${o("M24,46 L34,46", 4)}${o("M44,46 L56,46", 4)}</svg>`;
  const laptop = `<svg viewBox="0 0 80 80" width="80" height="80" style="overflow:visible">${o("M18,20 L62,20 C65,20 66,22 66,24 L66,48 L14,48 L14,24 C14,22 15,20 18,20 Z")}${o("M8,56 L72,56", 5)}</svg>`;
  return { box, rack, brain, gate, laptop }[kind] || box;
}
// light a node in (payoff / per-cue landing)
export const nodeLight = (id, k, t, d = 0.4) =>
  `tl.to("#${id}-node${k}",{opacity:1,duration:${d},ease:"power2.out",immediateRender:false},${t});
tl.to("#${id}-lit${k}",{opacity:1,duration:${d},immediateRender:false},${t});`;
export const dotRun = (id, k, t, d) => {
  const { x, w, rowH, gap, yBottom } = STACK;
  const cx = x + w / 2;
  const yHi = yBottom - (k + 1) * rowH - k * gap - gap;
  return `tl.fromTo("#${id}-dot${k}",{opacity:0,translateY:0},{opacity:1,translateY:0,duration:0.01,immediateRender:true},${t});
tl.to("#${id}-dot${k}",{opacity:0,y:${gap + rowH - 20},duration:${d},ease:"power1.in",immediateRender:false},${t});`;
};
// the repeated version: link dots keep travelling the edge between landed layers
// (this is the >=20s idle for MAP beats; edge k sits between node k and node k+1)
export const dotLoop = (id, k, t, d = 1.4) => {
  const { rowH, gap } = STACK;
  return `tl.fromTo("#${id}-dot${k}",{opacity:0,y:0},{opacity:1,y:0,duration:0.01,immediateRender:true},${t});
tl.fromTo("#${id}-dot${k}",{y:0,opacity:1},{y:${gap + rowH - 20},opacity:.15,duration:${d},repeat:999,ease:"power1.in",immediateRender:false},${t});`;
};
