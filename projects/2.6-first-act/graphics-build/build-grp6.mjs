// build-grp6.mjs  (group 6: e01, e02, n01)
// ---------------------------------------------------------------------------
// Three right-zone overlays, each drawn ON the .sheet paper plate:
//   plate box  x1310..1888  y136..484   (canvas 1920x1080, 578 x 348)
//   shadow margin 16px: every piece of ink stays inside local x16..562, y16..332
//   (verified at BUILD time by assertInk below).
// ZERO WORDS in all three parts. The only glyphs are the named counters:
//   e01 -> 100          e02 -> 50,000 then 21,000 (one counter object)
// Cue beats are DERIVED from cutsheet.json (rel = cue[0] - part.start), never
// retyped. Durations are frames(id)/30 exactly.
//
// GSAP contract followed here: only tl.fromTo entrances, absolute seconds,
// immediateRender:true on pre-cue hidden states. Every idle loop is FINITE
// (composition review 2026-12-11: repeat:-1 drew a gsap_infinite_repeat check
// warning and fights the finite seek window): yoyo idles use ODD repeat counts
// so they land back on the rest state; the travelling carriers are constant
// speed with a build-time repeat count tuned to land exactly on the exit.
// svgOrigin for every rotation, class="dr" pathLength="1" draw-ons at
// dashoffset 1->0. Entrances: wipeUp at 0. Exits: plain opacity fades ending
// at D (wipeDown's clip collapse left sub-pixel residue on the last frame).
// Build-time seeds only (local rng).
//
// Local helpers only. Shared modules (lib.mjs / kit.mjs / so101.mjs) are read,
// never edited.
// ---------------------------------------------------------------------------
import { readFileSync } from "node:fs";
import { C, emit, panelClass, wipeUp, wipeDown, exitAt, frames, span } from "./lib.mjs";
import { dotGrid, miniPanel, lossCurve, icFlag, icPeople } from "./kit.mjs";
import { so101 } from "./so101.mjs";

const CS = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const partOf = (id) => {
  const p = CS.parts.find((x) => x.id === id);
  if (!p) throw new Error(`${id} not in cutsheet.json`);
  return p;
};
// rel = cue window START - part start (the beat the line lands on)
const cueRel = (id, i) => +(partOf(id).cues[i][0] - span(id)[0]).toFixed(3);

const f3 = (v) => (+v).toFixed(3);
const J = (v) => JSON.stringify(v);

// gold: the recurring dot key (d01/G01/chip3 gold run). brand.md has no gold
// token, so it is a LOCAL constant here, dark enough to read on the paper plate
// and clearly away from the burnt-orange accent. Reported to the lead so the
// other gold parts can match it.
const GOLD = C.accent;  // brand.md: accent is the one loud colour; #B8860B was off-token

const PLATE = { x: 1310, y: 136, w: 578, h: 348 };
const BORDER = 6;                       // .sheet border
const MARGIN = 16;                      // required shadow margin
const INK = { x0: MARGIN, x1: PLATE.w - MARGIN, y0: MARGIN, y1: PLATE.h - MARGIN };

// ---- build-time geometry gate -------------------------------------------------
// Only SOLID ink is declared (icons, panels, containers, grids). Thin decorative
// lines (threads, the return dash) are deliberately excluded: they read as
// motion. `offRight: true` marks the one deliberate overflow, e02's loss curve
// tail, which is REQUIRED to run past the plate edge (l01 pays off the flat);
// its left/top/bottom bounds are still asserted.
let boxes = [];
const declare = (id, t, x, y, w, h, opt = {}) => boxes.push({ id, t, x, y, w, h, ...opt });
const assertInk = () => {
  for (const b of boxes) {
    if (b.x < INK.x0 || b.y < INK.y0 || b.y + b.h > INK.y1 || (!b.offRight && b.x + b.w > INK.x1))
      throw new Error(`${b.id}: "${b.t}" escapes the 16px shadow margin ` +
                      `(x${b.x}..${b.x + b.w}, y${b.y}..${b.y + b.h}, ink x${INK.x0}..${INK.x1} y${INK.y0}..${INK.y1})`);
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a.offRight || b.offRight) continue;              // overflow items share the strip
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)
        throw new Error(`${a.id}: "${a.t}" overlaps "${b.t}"`);
    }
  boxes = [];
};

// deterministic build-time seed (kit uses the same LCG shape)
const rng = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

// ---- shared local scaffolding ------------------------------------------------
const css = (s) => `<style>${s}</style>`;

// The plate. The clip div is offset by -BORDER so its coordinate origin is the
// sheet's OUTER box: local (0,0) === canvas (1310,136), which is what the
// margin assertion above assumes. overflow hidden is what lets e02's curve run
// off the plate edge instead of onto the video; the clip ends exactly at the
// right ink margin (x562) so the deliberate overflow never crosses it.
// The plate id is `${id}-plate`, never `${id}`: kit lossCurve("e02") emits its
// own <svg id="e02">, and a duplicate id would make the wipe tween the curve.
const plate = (id, inner, extraCss = "") =>
  css(extraCss) +
  `<div id="${id}-plate" class="${panelClass(id)}" style="position:absolute;left:${PLATE.x}px;top:${PLATE.y}px;` +
  `width:${PLATE.w}px;height:${PLATE.h}px">` +
  `<div id="${id}-clip" style="position:absolute;left:${-BORDER}px;top:${-BORDER}px;width:${INK.x1 + BORDER}px;height:${PLATE.h}px;overflow:hidden;border-radius:2px">` +
  inner + `</div></div>`;

// counter on an inverted mini panel (kit miniPanel is the style's own inverted
// chip: ink ground, paper border). The number is an overlay sibling so the
// panel markup stays exactly as kit defines it.
const counterPanel = (id, x, y, w, h, fs) => {
  declare(id, "counter", x, y, w, h);
  return `<div style="position:absolute;left:${x}px;top:${y}px">` +
    miniPanel(`${id}-chip`, w, h) +
    `<div id="${id}" style="position:absolute;left:0;top:0;width:${w}px;height:${h}px;display:flex;` +
    `align-items:center;justify-content:center;font-family:Satoshi,sans-serif;` +
    `font-variation-settings:'wght' 900;font-size:${fs}px;line-height:1;color:${C.bg}">0</div>` +
    `</div>`;
};

// one counter object, counted once per call, holds (no fade, no reset)
const countOnce = (sel, from, to, t, d) => `
(function(){ const el=document.querySelector(${J(sel)}); const o={v:${from}};
  const f=(v)=>Math.round(v).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g,",");
  tl.fromTo(o,{v:${from}},{v:${to},duration:${f3(d)},ease:"power2.out",immediateRender:false,
    onUpdate:()=>{el.textContent=f(o.v);},onComplete:()=>{el.textContent=f(${to});}},${f3(t)});
})();`;

// a hidden-until-then entrance for a group (pre-cue hidden state)
const appear = (sel, t, d = 0.35, ease = "power2.out") =>
  `tl.fromTo(${J(sel)},{opacity:0},{opacity:1,duration:${f3(d)},ease:"${ease}",immediateRender:true},${f3(t)});\n`;

// a sweep line: fades in, travels, fades out (three fromTo tweens, absolute t).
// only the middle tween touches y: a y:0 in the fade tweens would overlap it
// (overlapping_gsap_tweens)
const sweep = (sel, t, travel, dur, peak = 0.5) =>
  `tl.fromTo(${J(sel)},{opacity:0},{opacity:${peak},duration:0.22,ease:"power2.out",immediateRender:true},${f3(t)});\n` +
  `tl.fromTo(${J(sel)},{y:0},{y:${travel},duration:${f3(dur)},ease:"power1.inOut",immediateRender:false},${f3(t)});\n` +
  `tl.fromTo(${J(sel)},{opacity:${peak}},{opacity:0,duration:0.3,ease:"power2.in",immediateRender:false},${f3(t + dur - 0.3)});\n`;

// idle loop: fromTo + yoyo + a BUILD-TIME finite repeat that ends before the
// exit (composition review 2026-12-11: repeat:-1 drew a gsap_infinite_repeat
// check warning and fights the finite seek window). ODD leg counts so the yoyo
// lands back on the rest state. END is set per part before its timeline builds.
let END = Infinity;
const ylr = (d, t) => {
  let n = Math.max(1, Math.floor((END - t) / d) - 1);
  if (n % 2 === 0) n -= 1;
  return `yoyo:true,repeat:${Math.max(1, n)},`;
};
const idle = (sel, prop, a, b, t, d, ease = "sine.inOut") =>
  `tl.fromTo(${J(sel)},{${prop}:${a}},{${prop}:${b},duration:${f3(d)},${ylr(d, t)}ease:"${ease}",immediateRender:false},${f3(t)});\n`;

// a single-property FINITE scroll for the moving band carriers: constant speed,
// duration tuned so n whole legs land EXACTLY on END (nothing freezes early),
// clipped containers make the wrap invisible. A yoyo apex parks the band for a
// sampled 1s pair; a tuned scroll never slows down.
const scroll = (sel, prop, a, b, t, dDesired, ease = "none") => {
  const n = Math.max(1, Math.round((END - t) / dDesired));
  return `tl.fromTo(${J(sel)},{${prop}:${a}},{${prop}:${b},duration:${f3((END - t) / n)},ease:"${ease}",repeat:${n - 1},immediateRender:false},${f3(t)});\n`;
};

// ---------------------------------------------------------------------------
//  e01   CONTEXT  ->  DECODER          640.01 .. 729.39
//  token dots stack into a context bundle, attention threads fan into the
//  10x10 decoder grid, the grid lights in tens, the 100 counter counts and
//  holds, then the grid brightens column by column as the weights improve.
//  Idle across the whole 89s: dots shimmer, threads breathe, unlit cells flicker.
// ---------------------------------------------------------------------------
function buildE01() {
  const id = "e01";
  const D = frames(id) / 30;
  const EX = exitAt(D, 0.3);                 // the opacity fade; loops end before it
  END = EX;
  const [t0, t1, t2, t3, t4, t5, t6] = [0, 1, 2, 3, 4, 5, 6].map((i) => cueRel(id, i));
  const F = C.ink, M = C.muted;

  // ---- geometry (local plate px) -------------------------------------------
  const BUNDLE = { x: 30, y: 132, w: 150, h: 100 };
  const GRID = { x: 320, y: 108, n: 10, cell: 18 };   // kit dotGrid n=10 cell 18
  const GRID_S = GRID.n * GRID.cell;                    // 180
  const CELLC = GRID.cell / 2;
  const cx = (col) => GRID.x + CELLC + col * GRID.cell;
  const cy = (row) => GRID.y + CELLC + row * GRID.cell;
  declare(id, "bundle", BUNDLE.x, BUNDLE.y, BUNDLE.w, BUNDLE.h);
  declare(id, "decoder grid", GRID.x, GRID.y, GRID_S, GRID_S);
  const CNT = { x: 412, y: 26, w: 126, h: 54 };
  // counter + grid must not touch: counter bottom 80, grid top 108 (assertInk)

  // ---- token dots: 10 discs inside the bundle (2 rows of 5) ----------------
  const TOK = [];
  for (let i = 0; i < 10; i++) {
    const col = i % 5, row = (i / 5) | 0;
    TOK.push({ x: BUNDLE.x + 28 + col * 23.5, y: BUNDLE.y + 34 + row * 32 });
  }
  const tokHtml = TOK.map((p, i) =>
    `<circle id="${id}-tok${i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="currentColor" stroke="none" opacity="0"/>`).join("");

  // ---- attention threads: 6 thin curves, bundle -> grid slots --------------
  const THREADS = [];
  for (let i = 0; i < 6; i++) {
    const y0 = BUNDLE.y + 18 + i * 15;
    const y1 = GRID.y + 8 + i * 26;
    THREADS.push(`M${BUNDLE.x + BUNDLE.w + 2} ${y0} C ${BUNDLE.x + BUNDLE.w + 58} ${y0 - 4}, ${GRID.x - 62} ${y1 - 12}, ${GRID.x - 2} ${y1}`);
  }
  // no stroke-width on the paths: the GROUP owns it so the breathe tween on the
  // group is what the children inherit (a per-path attribute would lock it)
  const threadHtml = THREADS.map((d, i) =>
    `<path id="${id}-th${i}" class="dr" d="${d}" pathLength="1" fill="none" stroke="currentColor" stroke-linecap="round" opacity="0.7"/>`).join("");

  // ---- flicker layer: unlit cells at low alpha (seeded, build time) --------
  // drawn in GRID-LOCAL coords (its own 0..180 viewBox), behind the grid, same
  // radius as a kit cell, so a flicker reads as an unlit cell breathing
  const rnd = rng(0xe01);
  const flick = [];
  for (let k = 0; k < 26; k++) {
    const row = (rnd() * GRID.n) | 0, col = (rnd() * GRID.n) | 0;
    flick.push({ x: CELLC + col * GRID.cell, y: CELLC + row * GRID.cell, i: k });
  }
  const flickHtml = flick.map((p) =>
    `<circle id="${id}-fk${p.i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.4" fill="currentColor" stroke="none" opacity="0.12"/>`).join("");

  // ---- markup --------------------------------------------------------------
  const svgBox = (sid, x, y, w, h) =>
    `<svg id="${sid}" style="position:absolute;left:${x}px;top:${y}px;overflow:visible" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">`;

  const body = plate(id, [
    // context bundle: container draws on, dots tween in
    svgBox(`${id}-bsvg`, BUNDLE.x, BUNDLE.y, BUNDLE.w, BUNDLE.h) +
      `<rect id="${id}-bundle" class="dr" x="${BUNDLE.x}" y="${BUNDLE.y}" width="${BUNDLE.w}" height="${BUNDLE.h}" rx="14" fill="none" stroke="currentColor" stroke-width="3" pathLength="1" opacity="0.45"/>` +
      tokHtml + `</svg>`,
    // attention threads
    svgBox(`${id}-thsvg`, BUNDLE.x + BUNDLE.w + 1, GRID.y - 8, GRID.x - BUNDLE.x - BUNDLE.w - 3, GRID_S + 16) +
      `<g id="${id}-threads" fill="none" stroke="${M}" stroke-width="2">${threadHtml}</g></svg>`,
    // decoder: 10x10 grid (kit dotGrid) + the flicker layer behind it
    `<div id="${id}-dec" style="position:absolute;left:${GRID.x}px;top:${GRID.y}px;width:${GRID_S}px;height:${GRID_S}px;opacity:0">` +
      `<svg id="${id}-flick" viewBox="0 0 ${GRID_S} ${GRID_S}" width="${GRID_S}" height="${GRID_S}" style="position:absolute;left:0;top:0;color:${F};overflow:visible">${flickHtml}</svg>` +
      `<div style="position:absolute;left:0;top:0;color:${F}">${dotGrid(`${id}-g`, GRID.n, GRID.cell)}</div>` +
    `</div>`,
    // attention scan line (one sweep per re-scan beat)
    `<div id="${id}-scan" style="position:absolute;left:${GRID.x}px;top:${GRID.y}px;width:${GRID_S}px;height:14px;border-radius:7px;background:${M};opacity:0"></div>`,
    // IDLE carriers (composition review 2026-12-11: the 89s part must never sit
    // dead for a second). A soft accent band travels the bundle (scan) and one
    // travels the decoder grid (glint): moving geometry over paper beats the
    // threshold-30 test wherever they run. Both are clipped to their box.
    `<div style="position:absolute;left:${BUNDLE.x}px;top:${BUNDLE.y}px;width:${BUNDLE.w}px;height:${BUNDLE.h}px;overflow:hidden;border-radius:14px;pointer-events:none">` +
      `<div id="${id}-bscan" style="position:absolute;left:0;top:-12px;width:${BUNDLE.w}px;height:12px;background:${GOLD};opacity:0"></div></div>`,
    `<div style="position:absolute;left:${GRID.x}px;top:${GRID.y}px;width:${GRID_S}px;height:${GRID_S}px;overflow:hidden;pointer-events:none">` +
      `<div id="${id}-glint" style="position:absolute;left:-16px;top:0;width:16px;height:${GRID_S}px;background:${GOLD};opacity:0"></div></div>`,
    // the only glyph: 100
    counterPanel(`${id}-num`, CNT.x, CNT.y, CNT.w, CNT.h, 34),
  ].join(""), `#${id}-dec svg{display:block}`);

  // ---- timeline ------------------------------------------------------------
  // kit dotGrid ids are `${gridId}-c<row><col>` and gridId is `${id}-g`
  const rowSel = (r) => Array.from({ length: GRID.n }, (_, c) => `#${id}-g-c${r}${c}`).join(",");
  const colSel = (c) => Array.from({ length: GRID.n }, (_, r) => `#${id}-g-c${r}${c}`).join(",");

  let js = wipeUp(`#${id}-plate`, 0) + "\n";
  // beat 1 (rel .5): context. bundle draws, dots tween in
  js += `tl.fromTo(${J(`#${id}-bundle`)},{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:0.45,duration:0.55,ease:"power2.out",immediateRender:true},${f3(t0)});\n`;
  TOK.forEach((_, i) => {
    js += `tl.fromTo(${J(`#${id}-tok${i}`)},{opacity:0},{opacity:1,duration:0.24,ease:"power2.out",immediateRender:true},${f3(t0 + 0.2 + i * 0.085)});\n`;
  });
  // IDLE: token dots shimmer (starts after the last entrance ends: 0.2+.765+.24)
  TOK.forEach((_, i) => { js += idle(`#${id}-tok${i}`, "opacity", 0.45, 0.95, t0 + 1.35, 0.62 + 0.11 * (i % 4)); });
  // IDLE carrier 1: the bundle scan band travels the bundle top to bottom and
  // back, legs of ~3.6s from just after the dots land until the exit fade.
  // Constant velocity (ease none) so no 1s window ever lands on a slow phase;
  // the scroll helper lands a whole leg exactly on END. Starts as the last dots
  // settle: the t1..t2 sample pair caught the old start (t0+1.55) with the band
  // still invisible (4212px).
  js += `tl.fromTo(${J(`#${id}-bscan`)},{opacity:0},{opacity:0.55,duration:0.3,ease:"power2.out",immediateRender:true},${f3(t0 + 0.45)});\n` +
        scroll(`#${id}-bscan`, "y", 0, BUNDLE.h + 12, t0 + 0.75, 3.6, "none");
  // beat 2 (rel 22.9): attention threads fan out
  js += `tl.fromTo(${J(`#${id}-threads > path`)},{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:0.7,duration:0.9,ease:"power2.out",immediateRender:true},${f3(t1)});\n`;
  // IDLE: threads breathe (stroke-width on the group; dashoffset owns the draw)
  js += idle(`#${id}-threads`, "strokeWidth", 2, 3.4, t1 + 1.1, 2.4);
  // beat 3 (rel 27.1): the DECODER arrives and lights in tens (10 at a time)
  js += appear(`#${id}-dec`, t2, 0.45);
  for (let r = 0; r < GRID.n; r++)
    js += `tl.fromTo(${J(rowSel(r))},{opacity:0.18},{opacity:0.95,duration:0.45,ease:"power2.out",immediateRender:false},${f3(t2 + 0.3 + r * 0.2)});\n`;
  // IDLE: unlit cells flicker at low alpha (wide swing so the flicker itself
  // crosses the pixel threshold too: composition review 2026-12-11)
  flick.forEach((p) => { js += idle(`#${id}-fk${p.i}`, "opacity", 0.08, 0.5, t2 + 0.4, 0.5 + 0.13 * (p.i % 5)); });
  // IDLE carrier 2: the grid glint band travels the decoder grid left to right
  // and back once the grid has lit, until the exit fade. Constant velocity.
  js += `tl.fromTo(${J(`#${id}-glint`)},{opacity:0},{opacity:0.45,duration:0.3,ease:"power2.out",immediateRender:true},${f3(t2 + 2.6)});\n` +
        scroll(`#${id}-glint`, "x", 0, GRID_S + 16, t2 + 2.9, 3.1, "none");
  // beat 4 (rel 42.2): attention re-scan sweeps the grid
  js += sweep(`#${id}-scan`, t3, GRID_S - 14, 1.3, 0.5);
  // beat 5 (rel 46.6): the 100 counter counts ONCE and HOLDS
  js += appear(`#${id}-num-chip`, t4, 0.3) + appear(`#${id}-num`, t4, 0.3);
  js += countOnce(`#${id}-num`, 0, 100, t4 + 0.12, 1.0);
  // beat 6 (rel 64.9): weights improve, the grid brightens COLUMN BY COLUMN
  for (let c = 0; c < GRID.n; c++) {
    const tc = t5 + c * 0.14;
    js += `tl.fromTo(${J(colSel(c))},{opacity:0.95},{opacity:0.18,duration:0.12,ease:"power1.in",immediateRender:false},${f3(tc)});\n`;
    js += `tl.fromTo(${J(colSel(c))},{opacity:0.18,fill:${J(F)}},{opacity:1,fill:${J(C.accent)},duration:0.5,ease:"power2.out",immediateRender:false},${f3(tc + 0.13)});\n`;
  }
  js += `tl.fromTo(${J(`#${id}-flick`)},{opacity:1},{opacity:0,duration:0.6,ease:"power2.out",immediateRender:false},${f3(t5)});\n`;
  // beat 7 (rel 87.1): the other 99 vectors line up, grid settles full + one
  // last scan so the 22s tail never freezes
  js += sweep(`#${id}-scan`, t6, GRID_S - 14, 1.2, 0.4);
  for (let c = 0; c < GRID.n; c++)
    js += `tl.fromTo(${J(colSel(c))},{opacity:0.82},{opacity:1,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t6 + 0.1 + c * 0.05)});\n`;
  // exit (composition review 2026-12-11): a plain opacity fade over the last
  // 0.3s matching the sibling set. No clip wipe: wipeDown's clip collapse left
  // a sub-pixel bottom-border row on the final frame and let the plate slide.
  js += `tl.fromTo(${J(`#${id}-plate`)},{opacity:1},{opacity:0,duration:0.3,ease:"power2.in",immediateRender:false},${f3(EX)});\n`;

  emit(id, D, body, js);
  assertInk();
}

// ---------------------------------------------------------------------------
//  e02   STEPS + THE FIRST LOSS CURVE      748.39 .. 776.31
//  kit lossCurve EXACTLY (same viewBox, same paths, ids e02-c1/e02-c2, so l01
//  pays off this same object). Counter climbs to 50,000 and holds; the curve
//  draws down and KEEPS GOING (the dot traces the tail, the curve runs off the
//  plate edge); then the same counter re-counts to 21,000.
// ---------------------------------------------------------------------------
function buildE02() {
  const id = "e02";
  const D = frames(id) / 30;
  const EX = exitAt(D, 0.3);                 // opacity fade start; loops end before
  END = EX;
  const [t1, t2, t3] = [0, 1, 2].map((i) => cueRel(id, i));   // .5 / 3.97 / 25.52

  // kit lossCurve is viewBox 0 0 340 220, path M20 40 C... C220 197 280 198
  // 320 198. Same object for l01: same viewBox, same paths, ids e02-c1/e02-c2
  // (c2 stays hidden here, l01 draws it). A caller-side flat TAIL continues
  // past x=320 and runs off the plate edge: "draws down and keeps going", the
  // payoff in l01 is this same curve gone flat.
  const SC = 1.15, VW = 340, VH = 220;
  const CURVE = { x: 120, y: 46, w: Math.round(VW * SC), h: Math.round(VH * SC) };  // 391 x 253
  const px = (x) => CURVE.x + x * SC, py = (y) => CURVE.y + y * SC;
  declare(id, "loss curve", Math.round(px(20)), Math.round(py(12)),
          Math.round(px(320) - px(20)), Math.round(py(198) - py(12)));
  declare(id, "curve tail", Math.round(px(310)), Math.round(py(198) - 7),
          Math.round(px(408) - px(310)), 14, { offRight: true });
  const CNT = { x: 20, y: 26, w: 120, h: 52 };        // right edge 140 < axis x 143
  const TAIL = `M320 198 L408 198`;                    // viewBox space, past the frame
  const CURVE_D = "M20 40 C60 150 110 186 170 192 C220 197 280 198 320 198";  // kit's exact path (l01 pays this one off)

  const body = plate(id, [
    counterPanel(`${id}-num`, CNT.x, CNT.y, CNT.w, CNT.h, 30),
    `<div id="${id}-cw" style="position:absolute;left:${CURVE.x}px;top:${CURVE.y}px;width:${CURVE.w}px;height:${CURVE.h}px;color:${C.ink}">` +
      lossCurve(id) + `</div>`,
    // tail + tracing dot share the curve's user space exactly
    `<div id="${id}-dw" style="position:absolute;left:${CURVE.x}px;top:${CURVE.y}px;width:${CURVE.w}px;height:${CURVE.h}px">` +
      `<svg viewBox="0 0 ${VW} ${VH}" width="${CURVE.w}" height="${CURVE.h}" style="overflow:visible">` +
      `<path id="${id}-tail" class="dr" d="${TAIL}" pathLength="1" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>` +
      // IDLE carrier 1 (composition review 2026-12-11: dead windows 4.5-25.8s,
      // and t1.6-3.9 before the draw). An oscilloscope sampling line sweeps the
      // chart left/right at constant speed on a finite yoyo: moving accent over
      // paper is always a >30 luma delta across a >4000 4K px area.
      `<line id="${id}-scan" x1="20" y1="12" x2="20" y2="198" stroke="${C.accent}" stroke-width="6" opacity="0"/>` +
      // IDLE carrier 2. An accent CURRENT DASH rides the combined curve+tail path
      // once the run is drawn: the same d as c1+tail, a short dash on a
      // normalized pathLength, circulating with a finite yoyo.
      `<path id="${id}-rider" d="${CURVE_D} L408 198" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="9" stroke-linecap="round" stroke-dasharray="0.14 0.86" stroke-dashoffset="1" opacity="0"/>` +
      `<circle id="${id}-dot" cx="20" cy="40" r="6" fill="${C.accent}" stroke="none" opacity="0"/></svg></div>`,
  ].join(""), `#${id}-cw svg,#${id}-dw svg{display:block;width:100%;height:100%}`);

  let js = wipeUp(`#${id}-plate`, 0) + "\n";
  // the axes arrive with the counter beat; c1/c2/tail stay hidden on their own
  // dashoffsets (c2 never draws here: l01 owns it)
  js += appear(`#${id}-cw`, t1, 0.4);
  // the sampling line starts sweeping as soon as the axes are up (t1=1.65) and
  // runs to the fade: constant speed, finite yoyo, odd legs land it back home
  js += `tl.fromTo(${J(`#${id}-scan`)},{opacity:0},{opacity:0.4,duration:0.3,ease:"power2.out",immediateRender:true},${f3(t1 + 0.35)});\n` +
        scroll(`#${id}-scan`, "x", 20, 320, t1 + 0.35, 3.0, "none");
  // beat 1 (rel .5): the step counter climbs to 50,000 and holds
  js += appear(`#${id}-num-chip`, t1, 0.3) + appear(`#${id}-num`, t1, 0.3);
  js += countOnce(`#${id}-num`, 0, 50000, t1 + 0.1, 1.15);
  // beat 2 (rel 3.97): the curve DRAWS DOWN (power2.out over 2.5s)...
  js += `tl.fromTo(${J(`#${id}-c1`)},{strokeDashoffset:1},{strokeDashoffset:0,duration:2.5,ease:"power2.out",immediateRender:true},${f3(t2)});\n`;
  // ...and KEEPS GOING: the tail draws on at constant speed, the dot traces the
  // whole run and rides the tail off the right ink margin (the clip cuts it at
  // x562; l01 pays the flat off). getPointAtLength of the tweened progress is a
  // pure function of the seek position, so any seek lands identically.
  const tTail = t2 + 2.5;
  const dTail = Math.max(1, EX - 0.05 - tTail);        // complete the tail before the fade
  js += `tl.fromTo(${J(`#${id}-tail`)},{strokeDashoffset:1},{strokeDashoffset:0,duration:${f3(dTail)},ease:"none",immediateRender:true},${f3(tTail)});\n`;
  js += `
(function(){ const c1=document.querySelector(${J(`#${id}-c1`)});
  const tl2=document.querySelector(${J(`#${id}-tail`)});
  const dot=document.querySelector(${J(`#${id}-dot`)});
  const L1=c1.getTotalLength(), L2=tl2.getTotalLength();
  const o={seg:1,k:0};
  const put=()=>{ const p=o.seg===1?c1:tl2, L=o.seg===1?L1:L2;
    const q=p.getPointAtLength(Math.min(1,Math.max(0,o.k))*L);
    dot.setAttribute("cx",q.x.toFixed(2)); dot.setAttribute("cy",q.y.toFixed(2)); };
  tl.fromTo(${J(`#${id}-dot`)},{opacity:0},{opacity:1,duration:0.25,ease:"power2.out",immediateRender:true},${f3(t2)});\n` +
  // two tweens on the same proxy object, staggered by 0.02s so they never count
  // as overlapping (segment 2 starts after segment 1 releases seg/k)
  `  tl.fromTo(o,{seg:1,k:0},{seg:1,k:1,duration:2.5,ease:"power2.out",immediateRender:false,onUpdate:put,onComplete:put},${f3(t2)});\n` +
  `  tl.fromTo(o,{seg:2,k:0},{seg:2,k:1,duration:${f3(dTail - 0.02)},ease:"none",immediateRender:false,onUpdate:put,onComplete:put},${f3(tTail + 0.02)});\n` +
  `})();\n`;
  // the dot breathes on r (a CSS scale on a circle would pivot about the svg
  // origin and knock it off the path). Finite yoyo, odd legs, ends before the fade.
  js += `tl.fromTo(${J(`#${id}-dot`)},{attr:{r:6}},{attr:{r:8.6},duration:0.85,${ylr(0.85, tTail)}ease:"sine.inOut",immediateRender:false},${f3(tTail)});\n`;
  // the accent current dash starts riding the whole run once the tail has begun
  // (finite yoyo, odd legs): the curve is never a static line again.
  js += `tl.fromTo(${J(`#${id}-rider`)},{opacity:0},{opacity:0.55,duration:0.4,ease:"power2.out",immediateRender:true},${f3(tTail + 1.6)});\n` +
        scroll(`#${id}-rider`, "strokeDashoffset", 1, 0, tTail + 1.6, 3.4, "none");
  // beat 3 (rel 25.5): one counter object, the second number replaces the first
  js += countOnce(`#${id}-num`, 50000, 21000, t3 + 0.1, 1.1);
  // exit: plain opacity fade (wipeDown's clip collapse left a sub-pixel
  // bottom-border line on the final frame; the fade kills the artifact and the
  // partial-alpha slide over the bulb band).
  js += `tl.fromTo(${J(`#${id}-plate`)},{opacity:1},{opacity:0,duration:0.3,ease:"power2.in",immediateRender:false},${f3(EX)});\n`;

  emit(id, D, body, js);
  assertInk();
}

// ---------------------------------------------------------------------------
//  n01   NEXT WEEK LOOP            1551.36 .. 1575.32
//  A self-demonstrating cycle on the plate: community + tele-op rig feed gold
//  dots along the circuit into the TRAIN GEAR, which turns while the so101 arm
//  reaches the flag; a faint dashed return line closes the loop = next week we
//  run it again. Gold is on the dots and the flag cloth ONLY.
// ---------------------------------------------------------------------------
function buildN01() {
  const id = "n01";
  const D = frames(id) / 30;
  const EX = exitAt(D, 0.3);                 // the opacity fade; loops end before it
  END = EX;
  const [t0, t1, t2, t3] = [0, 1, 2, 3].map((i) => cueRel(id, i));   // .5/13.64/18.78/21.91
  const F = C.ink, M = C.muted;

  // ---- circuit: a rounded-rect loop in PLATE coordinates -------------------
  const L = { x0: 52, y0: 66, x1: 526, y1: 286, r: 42 };
  const LOOP = `M ${L.x0 + L.r} ${L.y0} H ${L.x1 - L.r} A ${L.r} ${L.r} 0 0 1 ${L.x1} ${L.y0 + L.r}` +
    ` V ${L.y1 - L.r} A ${L.r} ${L.r} 0 0 1 ${L.x1 - L.r} ${L.y1} H ${L.x0 + L.r}` +
    ` A ${L.r} ${L.r} 0 0 1 ${L.x0} ${L.y1 - L.r} V ${L.y0 + L.r} A ${L.r} ${L.r} 0 0 1 ${L.x0 + L.r} ${L.y0} Z`;
  // the loop CLOSES: faint dashed return, pole base -> bottom run -> left wire
  // (the community side of the circuit). "next week we run it again".
  const RET = "M 360 221 C 330 288 200 292 74 250";

  const PEOPLE = { x: 84, y: 41, w: 76, h: 50 };
  const RIG = { x: 372, y: 38, w: 76, h: 59 };
  const GEAR = { x: 494, y: 132, w: 64, h: 64 };        // centred on the right wire
  const ARM = { x: 230, y: 136, w: 110, h: 130 };       // so101 at 0.5 scale
  const FLAG = { x: 344, y: 170, w: 56, h: 56 };
  [PEOPLE, RIG, GEAR, ARM, FLAG].forEach((b, i) =>
    declare(id, ["community", "tele-op rig", "train gear", "so101 arm", "flag"][i], b.x, b.y, b.w, b.h));

  // ---- arm solve, build time (two-link IK, shoulder -> flag) ---------------
  // so101 local joints: shoulder (91,188), elbow (91,84), grip tip (206,83).
  // Rest pose (rotation 0): upper vertical, forearm horizontal, tip 11px short
  // of the flag. One tween per joint (svgOrigin per the so101 header) lands the
  // gripper exactly on the flag cloth.
  const AS = 0.5, FS = FLAG.w / 64;
  const SHx = ARM.x + 91 * AS, SHy = ARM.y + 188 * AS;
  const L1 = 104 * AS, L2 = Math.hypot(206 - 91, 83 - 84) * AS;
  const Tx = FLAG.x + 18 * FS, Ty = FLAG.y + 21 * FS;   // cloth, on the pole
  const dxy = Math.atan2(Ty - SHy, Tx - SHx);
  const dd = Math.min(Math.hypot(Tx - SHx, Ty - SHy), L1 + L2 - 0.01);
  const b1 = Math.acos((dd * dd + L1 * L1 - L2 * L2) / (2 * dd * L1));
  const b2 = Math.acos((dd * dd + L2 * L2 - L1 * L1) / (2 * dd * L2));
  const psiU0 = -Math.PI / 2, psiF0 = Math.atan2(83 - 84, 206 - 91);
  const TH_U = +(((dxy - b1) - psiU0) * 180 / Math.PI).toFixed(2);
  const TH_F = +(((dxy + b2) - psiF0) * 180 / Math.PI - TH_U).toFixed(2);

  const chip = `background:${C.bg}EB;border-radius:6px;`;   // identical to .sheet paint
  // chips only where a wire passes underneath (community, rig, gear); the arm
  // and flag sit off the wire and must not mask the arm's reaching forearm
  const icon = (wid, html, b, pad = 4, masked = true) =>
    `<div id="${wid}" style="position:absolute;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;` +
    `${masked ? chip : ""}padding:${pad}px;opacity:0">` +
    `<div style="width:100%;height:100%;color:${F}">${html}</div></div>`;

  // Local toothed gear (composition review 2026-12-11: kit icGear's eight butt
  // strokes read as an 8-spoke asterisk at card scale). Trapezoid teeth packed
  // on the rim, a rim ring, hub and three spokes: unmistakably a gear at 64px.
  const tooth = (a) => {
    const p = (r, deg) => { const t = ((a + deg) * Math.PI) / 180; return `${(32 + r * Math.cos(t)).toFixed(1)},${(32 + r * Math.sin(t)).toFixed(1)}`; };
    return `<polygon points="${p(22.5, -12)} ${p(30, -7)} ${p(30, 7)} ${p(22.5, 12)}" fill="currentColor"/>`;
  };
  const gearInner =
    [0, 45, 90, 135, 180, 225, 270, 315].map(tooth).join("") +
    `<circle cx="32" cy="32" r="19" fill="none" stroke="currentColor" stroke-width="6"/>` +
    `<circle cx="32" cy="32" r="7.5" fill="none" stroke="currentColor" stroke-width="5"/>` +
    [90, 210, 330].map((a) => { const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return `<line x1="${(32 + 8 * c).toFixed(1)}" y1="${(32 + 8 * s).toFixed(1)}" x2="${(32 + 16 * c).toFixed(1)}" y2="${(32 + 16 * s).toFixed(1)}" stroke="currentColor" stroke-width="5"/>`; }).join("");

  // Local tele-op pendant (composition review 2026-12-11: kit icRig's circle
  // under a gantry read as a hanging bulb and echoed the real bulb below the
  // plate). Rail at top, cable, a rounded housing with a d-pad cross and two
  // buttons: a handheld pendant controller, nothing lamp-like about it.
  const ln = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`;
  const pendantSvg =
    `<svg viewBox="0 0 76 59">` + ln("M24 5 H52 M38 5 V15", 4) +
    `<rect x="24" y="15" width="28" height="27" rx="7" fill="none" stroke="currentColor" stroke-width="4"/>` +
    ln("M29 28 H37 M33 24 V32", 3.5) +
    `<circle cx="45" cy="24.5" r="3" fill="currentColor" stroke="none"/>` +
    `<circle cx="45" cy="33.5" r="3" fill="currentColor" stroke="none"/></svg>`;
  // the kit so101 fills its plates with C.bg; the arm's plate sits on .sheet
  // paper of the same colour, so no repaint is needed. filled=true per plan.

  const ND = 7;                                          // gold current dots (review 12-11: creeping along ALL FOUR edges from t~2)
  // r=9 canvas px: seven beads must beat the 4K threshold-30 pixel gate on their
  // own across the whole pre-roll (measured: r5 beads landed at ~4.6k px/window)
  const dots = Array.from({ length: ND }, (_, i) =>
    `<circle id="${id}-d${i}" cx="${L.x0 + L.r}" cy="${L.y0}" r="9" fill="${GOLD}" stroke="none" opacity="0"/>`).join("");

  const body = plate(id, [
    // the circuit, the travelling "current" dash and the closing return share
    // one plate-coordinate svg so the dots can ride the loop path directly
    `<svg id="${id}-loop-svg" style="position:absolute;left:0;top:0;overflow:visible" width="${PLATE.w}" height="${PLATE.h}" viewBox="0 0 ${PLATE.w} ${PLATE.h}">` +
      `<path id="${id}-loop" class="dr" d="${LOOP}" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" opacity="0.72"/>` +
      `<path id="${id}-live" class="pl" d="${LOOP}" pathLength="1" fill="none" stroke="${M}" stroke-width="4" opacity="0"/>` +
      // four accent current pulses in lockstep: the dash pattern sums to exactly
      // 1.0 of the pathLength, so scrolling strokeDashoffset 1 -> 0 is seamless
      // (offset 1 and 0 render identically) and reads as current flowing the
      // whole circuit. 9px wide over paper at 0.55 is a ~60 luma delta, so the
      // moving beads alone carry the pixel gate; the dots are texture on top.
      `<path id="${id}-pulse" d="${LOOP}" pathLength="1" fill="none" stroke="${GOLD}" stroke-width="9" stroke-linecap="round" stroke-dasharray="0.05 0.2 0.05 0.2 0.05 0.2 0.05 0.2" stroke-dashoffset="1" opacity="0"/>` +
      `<path id="${id}-ret" d="${RET}" pathLength="1" fill="none" stroke="${M}" stroke-width="3" stroke-linecap="round" stroke-dasharray="9 11" opacity="0"/>` +
    `</svg>`,
    icon(`${id}-people`, icPeople(`${id}-people-i`), PEOPLE),
    icon(`${id}-rig`, pendantSvg, RIG),
    `<div id="${id}-gearwrap" style="position:absolute;left:${GEAR.x}px;top:${GEAR.y}px;width:${GEAR.w}px;height:${GEAR.h}px;${chip}padding:4px;opacity:0">` +
      `<div style="width:100%;height:100%;color:${F}"><svg viewBox="0 0 64 64" style="overflow:visible">` +
      `<g id="${id}-gear">${gearInner}</g></svg></div></div>`,
    // the so101 arm reaching the flag (no chip: its forearm overflows the box)
    `<div id="${id}-armwrap" style="position:absolute;left:${ARM.x}px;top:${ARM.y}px;width:${ARM.w}px;height:${ARM.h}px;opacity:0">` +
      `<div style="width:220px;height:260px;transform:scale(0.5);transform-origin:top left;color:${F}">` +
      so101(`${id}-arm`, 0, 0, true, "currentColor", 4) + `</div></div>`,
    `<div id="${id}-flagwrap" style="position:absolute;left:${FLAG.x}px;top:${FLAG.y}px;width:${FLAG.w}px;height:${FLAG.h}px;opacity:0">` +
      `<div style="width:100%;height:100%;color:${F}">${icFlag(`${id}-flag`)}</div></div>`,
    // gold dots ride #n01-loop in the same user space, above the icon chips so
    // the current reads continuous (entering the gear, visiting the nodes).
    // The box is only as wide as the ink margin: the dots never leave the loop.
    `<svg id="${id}-dot-svg" style="position:absolute;left:0;top:0" width="${INK.x1}" height="${PLATE.h}" viewBox="0 0 ${INK.x1} ${PLATE.h}">${dots}</svg>`,
  ].join(""), `#${id}-flagwrap path:nth-of-type(2){fill:${GOLD};stroke:none}
#${id}-people svg,#${id}-rig svg,#${id}-gearwrap svg,#${id}-flagwrap svg{display:block;width:100%;height:100%}
#${id}-armwrap svg{display:block}`);

  let js = wipeUp(`#${id}-plate`, 0) + "\n";
  // beat 1 (rel .5): the circuit draws on, then its pieces arrive
  js += `tl.fromTo(${J(`#${id}-loop`)},{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:0.72,duration:1.1,ease:"power2.out",immediateRender:true},${f3(t0)});\n`;
  js += appear(`#${id}-people`, t0 + 0.5, 0.35) + appear(`#${id}-rig`, t0 + 0.7, 0.35);
  js += appear(`#${id}-gearwrap`, t0 + 0.9, 0.35) + appear(`#${id}-armwrap`, t0 + 1.05, 0.35);
  js += `tl.fromTo(${J(`#${id}-live`)},{opacity:0},{opacity:0.4,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t0 + 1.5)});\n`;
  js += idle(`#${id}-people`, "opacity", 0.85, 1, t0 + 1.6, 1.7) + idle(`#${id}-rig`, "opacity", 0.85, 1, t0 + 2.0, 1.9);
  // IDLE current (composition review 2026-12-11: the 1.6..13.6 pre-roll was
  // dead). Seven accent dots creep the FULL loop (all four edges + corners of
  // the rounded rect, phase 1/ND apart) at constant speed from t~2.1 to just
  // before the fade: four whole laps, one plain finite tween per dot (no
  // repeat at all, so nothing can read as infinite). The dots ride #n01-loop in
  // the plate svg above the icon chips, so the current reads as flowing through
  // community, rig, gear and arm alike. getPointAtLength of a tweened progress
  // is a pure function of the seek position, so any seek lands identically.
  const tDots = t0 + 1.6;
  const LAPS = 4;
  const dRun = END - tDots;                                // ends exactly at the fade
  // the pulse beads are driven by the same mechanism as the dots (a plain finite
  // tween + onUpdate attribute write, seek-proven to move): the dash period sums
  // to exactly 1.0 of pathLength, so strokeDashoffset 1->0 per lap is seamless
  // and the four pulses flow the circuit at ~244 user px/s. One finite tween,
  // no repeat.
  const tPulse = tDots - 0.5;
  const dPulse = END - tPulse;
  const PLAPS = +(dPulse / 5.4).toFixed(6);
  js += `tl.fromTo(${J(`#${id}-pulse`)},{opacity:0},{opacity:0.55,duration:0.3,ease:"power2.out",immediateRender:true},${f3(tPulse)});\n`
    + `(function(){ const el=document.querySelector(${J(`#${id}-pulse`)}); const o={u:0};
  const put=()=>{ el.setAttribute("stroke-dashoffset", (1-(o.u%1)).toFixed(4)); };
  tl.fromTo(o,{u:0},{u:${PLAPS},duration:${f3(dPulse)},ease:"none",immediateRender:false,onUpdate:put,onComplete:put},${f3(tPulse)});
  put();
})();\n`;
  js += `
(function(){ const p=document.querySelector(${J(`#${id}-loop`)}); const L=p.getTotalLength();
  for (let i = 0; i < ${ND}; i++) { const dot=document.querySelector(${J(`#${id}-d`)}+i); const o={k:i/${ND}};
    const put=()=>{ const q=p.getPointAtLength(o.k%1*L); dot.setAttribute("cx",q.x.toFixed(2)); dot.setAttribute("cy",q.y.toFixed(2)); };
    tl.fromTo(dot,{opacity:0},{opacity:1,duration:0.3,ease:"power2.out",immediateRender:true},${f3(tDots)});
    tl.fromTo(o,{k:i/${ND}},{k:i/${ND}+${LAPS},duration:${f3(dRun)},ease:"none",immediateRender:false,onUpdate:put,onComplete:put},${f3(tDots)});
    put();
  }
})();\n`;
  // beat 3 (rel 18.78): the train gear turns while the arm reaches the flag
  // (build-time IK angles, one tween per joint). The gear rocks on a finite
  // yoyo (review 12-11: idle life; svgOrigin, odd repeat, lands back on 0).
  js += `tl.fromTo(${J(`#${id}-gear`)},{rotation:0,svgOrigin:"32 32"},{rotation:20,svgOrigin:"32 32",duration:2.3,ease:"sine.inOut",yoyo:true,repeat:1,immediateRender:false},${f3(t2)});\n`;  js += `tl.fromTo(${J(`#${id}-arm-u`)},{rotation:0,svgOrigin:"91 188"},{rotation:${TH_U},svgOrigin:"91 188",duration:0.9,ease:"power2.inOut",immediateRender:true},${f3(t2)});\n`;
  js += `tl.fromTo(${J(`#${id}-arm-f`)},{rotation:0,svgOrigin:"91 84"},{rotation:${TH_F},svgOrigin:"91 84",duration:0.9,ease:"power2.inOut",immediateRender:true},${f3(t2 + 0.15)});\n`;
  // the flag arrives under the arriving gripper, then flutters: the cloth rocks
  // about the pole top (svgOrigin "18 10", finite yoyo, ODD repeat -> lands on 0)
  js += `tl.fromTo(${J(`#${id}-flagwrap`)},{opacity:0,scale:0.7,transformOrigin:"50% 100%"},{opacity:1,scale:1,duration:0.45,ease:"back.out(2)",immediateRender:true},${f3(t2 + 0.35)});\n`;
  js += `tl.fromTo(${J(`#${id}-flag path:nth-of-type(2)`)},{rotation:0,svgOrigin:"18 10"},{rotation:3.5,svgOrigin:"18 10",duration:0.34,ease:"sine.inOut",yoyo:true,repeat:9,immediateRender:false},${f3(t2 + 0.8)});\n`;
  // the loop closes: the faint dashed return appears
  js += `tl.fromTo(${J(`#${id}-ret`)},{opacity:0},{opacity:0.24,duration:0.6,ease:"power2.out",immediateRender:true},${f3(t2 + 0.5)});\n`;
  // beat 4 (rel 21.91): the closing return pulses ONCE, dashes marching toward
  // the community. the cycle will run again. (the cliffhanger, one beat before
  // the smile)
  js += `tl.fromTo(${J(`#${id}-ret`)},{opacity:0.24},{opacity:0.6,duration:0.35,ease:"power2.out",immediateRender:false},${f3(t3)});\n`;
  js += `tl.fromTo(${J(`#${id}-ret`)},{strokeDashoffset:0},{strokeDashoffset:-20,duration:0.9,ease:"power1.inOut",immediateRender:false},${f3(t3)});\n`;
  js += `tl.fromTo(${J(`#${id}-ret`)},{opacity:0.6},{opacity:0.34,duration:0.5,ease:"power2.in",immediateRender:false},${f3(t3 + 0.9)});\n`;
  js += wipeDown(`#${id}-plate`, exitAt(D, 0.3), 0.3);

  emit(id, D, body, js);
  assertInk();
}

// ---------------------------------------------------------------------------
const BUILDERS = { e01: buildE01, e02: buildE02, n01: buildN01 };
const mine = Object.keys(BUILDERS);
const want = process.argv.slice(2).filter((a) => mine.includes(a));
for (const id of (want.length ? want : mine)) {
  console.log(`[${id}]`);
  BUILDERS[id]();
}
