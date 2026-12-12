// build-grp8.mjs -- G01 "VERDICT: THE GIGO MACHINE" (segment / takeover).
// Full-frame paper page (1600x900 .sheet centred on the 1920x1080 stage), hard
// cut in (page composed by frame 1: 0.98 -> 1 scale, opacity-in over 0.12s),
// 3% grain, dust motes, 1.00 -> 1.03 drift across the 16.5s beat, hold to the
// end (segments hard-cut out; no wipeDown). ZERO WORDS: the audio says
// "garbage in, garbage out" verbatim; the picture shows it.
//
// The hopper is kit hopper("G01") UNMODIFIED: the same geometry d01 replays
// small (recurringObjects rule). Local svg wrappers add emphasis only (fly
// arcs, cloth overlay, ring, grid, joint pivots), never re-draw kit art.
//
// Composition review 2026-12-10 (full 4K), findings fixed here:
//   1. hero undersize: art cluster was ~1040x710 device px at 4K (27%x33%).
//      The cluster now renders at S=3.65: funnel-to-flag steady art is
//      (382-60)*3.65 = 1175 CSS px wide = ~2350 device px on the 3840 canvas
//      (measure target >= 2200), and the c1 fly scatter widens the live
//      cluster to ~1400 CSS px (~2800 device px). Kit strokes scale with the
//      cluster (silhouette 6 user = 21.9 CSS canvas = ~11 px at 1080p, over
//      the 6+ floor); every LOCAL stroke is >= 4 CSS canvas px (fly 5-6 user
//      = 18-22, block outline 2 user = 7.3, ring 14-22, joint ring 4.7+).
//   2. garbage-out unreadable: fly set is 12 FULL-INK arcs of 87-131 CSS px
//      (was 5 faint ~30-DEVICE-px dashes), flung from the grip's live flail
//      pose (launch points computed at build time from the arm tweens
//      themselves) well PAST and AROUND the enlarged 2x flag and missing it.
//   3. gold strobing: blocks REVEAL AND SETTLE, one-time fromTo per block at
//      the swap cue (y+opacity one tween; a single 0.9->1.0 scale settle; no
//      yoyo/repeat). Last block settles at c2+1.28s, inside the c2+1.3s
//      contract (asserted). A dim gold grid (opacity .25) is on the page from
//      frame 1 (second state present but quiet) and lifts to full at the
//      swap. Blocks fill C.accent with a dark ink outline so they read on
//      cream paper at 1080p.
//   4. flag win: pennant enlarged ~2x about its hoist (ink-outlined) and a
//      one-shot accent ring pulse behind the flag as the cloth fills.
//   5. arm joints: ink-filled pivot discs with a paper ring at the shoulder
//      (svgOrigin 206 238), the elbow (270 196) and the grip, part of the
//      machine composed by frame 1.
//
// Cue beats, derived from cutsheet.json cues[] minus the part start (1515.82):
//   c0  0.50  grey junk pours, arm flails at full energy
//   c1  4.09  broken dashed scribbles peak (garbage OUT), flung past the flag
//   c2  9.90  "curate your data set": grey fades out, gold blocks draw in from
//             the top on the same geometry, the flailing calms to micro-jitter
//   c3 13.77  one clean arc draws (#G01-clean), the flag lands gold + flutters
//             down to stillness, the composition settles (calm precision)
//
// GSAP seek contract followed for every hidden element (the g21 lesson): base
// hidden state lives in CSS/attributes, the ENTRANCE is fromTo with
// immediateRender:true, and any later fade-OUT is immediateRender:false so a
// pending tween never stamps its from state onto a seeked-to frame.
import { readFileSync } from "node:fs";
import { emit, C, GRAIN_HTML, grainJS, frames } from "./lib.mjs";
import { hopper, pourDots } from "./kit.mjs";

const f3 = v => (+v).toFixed(3);

const id = "G01";
const D = frames(id) / 30;                                   // 495/30 = 16.5 exact
if (Math.abs(D - 16.5) > 1e-9) throw new Error(`G01 duration ${D}s, expected 16.5s`);
const CS = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const part = CS.parts.find(p => p.id === id);
if (!part || part.kind !== "takeover" || part.class !== "segment")
  throw new Error("G01 is not a segment takeover in cutsheet.json");
const cueAt = i => {
  const t = +(part.cues[i][0] - part.start).toFixed(3);
  if (!(t > 0 && t < D)) throw new Error(`G01 cue ${i} at ${t} outside 0..${D}`);
  return t;
};
const [c0, c1, c2, c3] = [0, 1, 2, 3].map(cueAt);
console.log(`  G01 cues rel: ${[c0, c1, c2, c3].join(", ")}  (D=${D})`);

// ---------------------------------------------------------------- page geometry
const PGW = 1600, PGH = 900, PGL = (1920 - PGW) / 2, PGT = (1080 - PGH) / 2; // 160, 90
// HERO SCALE (finding 1). At S=3.9 the steady art cluster (funnel left edge
// user 60 -> 2x cloth tip user 382) is (382-60)*3.9 = 1256 CSS px wide =
// ~2511 device px on the 3840 canvas (gate: >= 2200; measured with Pillow on
// pulled frames), centred on the 1600x900 page (page x 172..1427), versus
// ~1040 device px before. The c1 fly scatter (to user ~405) widens the live
// cluster to ~1350 CSS px (~2740 device px). HL/HT centre the cluster:
// funnel mouth at page y 56, arm base at ~827, leg line at ~664.
const S = 3.9;                               // hopper user units -> page px
const HL = -16, HT = -100;                   // hopper top-left inside the page
const HOPW = Math.round(360 * S), HOPH = Math.round(320 * S);
const UM = 180;                              // funnel centre x in hopper user units
const MOUTH_Y = 40, THROAT_Y = 140;          // funnel top / throat, user units
const LAND_Y = THROAT_Y + 10;                // where a falling item is absorbed
const GREY = C.muted;                        // junk grey
const GOLD = C.accent;                       // the gold key = C.accent (direction)

// The hero-scale checks the direction asks for, asserted at build time.
if (HOPW < 1350 || HOPW > 1460)
  throw new Error(`G01 hopper ${HOPW}px wide, want 1350-1460 (hero scale)`);
{
  const steadyW = (382 - 60) * S, scatterW = (411 - 60) * S;   // 411 = solved fly scatter right edge
  if (steadyW < 1200 || steadyW > 1310) throw new Error(`G01 steady cluster ${steadyW.toFixed(0)}px CSS, want 1200-1310`);
  if (steadyW * 2 < 2200) throw new Error(`G01 steady cluster ${Math.round(steadyW * 2)} device px, want >= 2200`);
  if (scatterW < 1280 || scatterW > 1400) throw new Error(`G01 scatter cluster ${scatterW.toFixed(0)}px CSS, want 1280-1400`);
  console.log(`  G01 cluster ${steadyW.toFixed(0)} CSS px steady (~${Math.round(steadyW * 2)} device), ${scatterW.toFixed(0)} CSS with c1 scatter (~${Math.round(scatterW * 2)} device)`);
}

// grey junk: kit pourDots called three times with different seeds/radii and
// merged into one wrapper, so the stream is ragged dots of VARIED radius
// (pourDots alone draws one radius, which reads as a machine-made lattice).
// Pour geometry is kit's own pour frame; the hero size comes entirely from S.
const GREY_POURS = [
  { key: "a", n: 12, w: 150, drop: 178, seed: 7,  r: 8,  dur: 1.9, stag: 0.00 },
  { key: "b", n: 9,  w: 136, drop: 178, seed: 23, r: 11, dur: 2.3, stag: 0.35 },
  { key: "c", n: 7,  w: 118, drop: 178, seed: 51, r: 5,  dur: 1.6, stag: 0.70 },
];
// replicate pourDots' own seeded cy per dot (x draw first, then the y jitter) so
// the travel tween knows exactly where each dot starts and lands it at the throat
const dotCys = (n, drop, seed) => { const rnd = kit_rng(seed); const a = [];
  for (let i = 0; i < n; i++) { rnd(); a.push(-((i * drop) / n) - rnd() * 6); } return a; };
// deterministic pseudo-random, the same LCG kit.mjs uses (local copy; the
// shared module is FROZEN and not touched)
function kit_rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// gold blocks (finding 3): squares filled C.accent with a DARK INK OUTLINE so
// they read on cream paper at 1080p (outline 2 user = 7.3 CSS canvas px = ~4
// px at 1080p, at the secondary floor; block face 18 user = 66 CSS = 33 px),
// EVEN spacing (the curated counter-image to the ragged seeded grey scatter),
// on the same pour frame as the grey run so the swap lands on identical
// geometry. Local helper (shared modules untouched).
const GOLD_CFG = { cols: 5, rows: 3, w: 150, drop: 178, size: 18 };
const blockC = i => ({
  cx: (i % GOLD_CFG.cols + 0.5) * GOLD_CFG.w / GOLD_CFG.cols,
  cy: -GOLD_CFG.drop + (Math.floor(i / GOLD_CFG.cols) + 0.5) * GOLD_CFG.drop / GOLD_CFG.rows,
});
const goldBlocksSvg = idp => {
  const { cols, rows, w, drop, size } = GOLD_CFG;
  let out = "";
  for (let i = 0; i < cols * rows; i++) {
    const { cx, cy } = blockC(i);
    out += `<rect id="${idp}-b${i}" x="${(cx - size / 2).toFixed(1)}" y="${(cy - size / 2).toFixed(1)}" width="${size}" height="${size}" rx="3" fill="currentColor" stroke="${C.ink}" stroke-width="2"/>`;
  }
  return `<svg id="${idp}" viewBox="0 0 ${w} ${drop + 40}" width="${w}" height="${drop + 40}" style="position:absolute;overflow:visible">${out}</svg>`;
};
const goldYs = () => Array.from({ length: GOLD_CFG.cols * GOLD_CFG.rows }, (_, i) => blockC(i).cy);

// pour wrapper: pour-local (w/2, 0) sits at hopper user (UM, MOUTH_Y) at scale S
const pourDiv = (wid, w, color, inner) =>
  `<div id="${wid}" style="position:absolute;left:${(HL + (UM - w / 2) * S).toFixed(1)}px;top:${(HT + MOUTH_Y * S).toFixed(1)}px;transform:scale(${S});transform-origin:top left;color:${color}">${inner}</div>`;

// dim gold grid on the paper (finding 3, contrast rule: the SECOND STATE is
// present but quiet from frame 1, and comes to full with the swap). Stroke 2
// CSS canvas px (~4 device px at 1080p), so the raised grid never reads as a
// hairline.
const GRID_STEP = 110;
const gridHtml = (() => {
  let out = "";
  for (let x = GRID_STEP; x < PGW; x += GRID_STEP)
    out += `<line x1="${x}" y1="0" x2="${x}" y2="${PGH}"/>`;
  for (let y = GRID_STEP; y < PGH; y += GRID_STEP)
    out += `<line x1="0" y1="${y}" x2="${PGW}" y2="${y}"/>`;
  return `<svg id="${id}-grid" viewBox="0 0 ${PGW} ${PGH}" width="${PGW}" height="${PGH}" style="position:absolute;left:0;top:0;opacity:0.25" stroke="${GOLD}" stroke-width="2" fill="none">${out}</svg>`;
})();

// ---------------------------------------------------------------- arm kinematics
// (defined before the fly scatter so the build-time assertions can use them)
// full-energy jagged flail from c0 to c2. steps() easing is the stop-motion
// chaos; every rotation is svgOrigin in the hopper's user space.
const UP0 = -17, UP1 = 26, FORE0 = -10, FORE1 = 12;
const flailRep = 53, flailDur = (c2 - c0) / (flailRep + 1);      // odd last pass: rests at UP0
const foreRep = 67, foreDur = (c2 - c0) / (foreRep + 1);
if (flailRep % 2 !== 1 || foreRep % 2 !== 1) throw new Error("flail repeat must be odd to rest on its from pose");
const rotPt = (x, y, cx, cy, deg) => {
  const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
  const dx = x - cx, dy = y - cy;
  return [cx + dx * co - dy * si, cy + dx * si + dy * co];
};
// build-time replica of the flail at time t (GSAP steps(n,"end") + yoyo
// semantics), so each fly stroke launches from where the grip actually is when
// it fires. Deterministic; never evaluated at render time.
function gripPivot(t) {
  const step = (e, dur, reps, a0, a1, n) => {
    const cyc = Math.min(reps, Math.floor(e / dur));
    const u = Math.min(1, (e - cyc * dur) / dur);
    const p = Math.min(n, Math.floor(u * n) + 1) / n;
    const prog = cyc % 2 === 0 ? p : 1 - p;
    return a0 + (a1 - a0) * prog;
  };
  const e = Math.max(0, Math.min(c2 - c0, t - c0));
  const au = step(e, flailDur, flailRep, UP0, UP1, 3);
  const af = step(e, foreDur, foreRep, FORE0, FORE1, 2);
  const [ex, ey] = rotPt(270, 196, 206, 238, au);   // elbow carried by the upper arm
  const [gx1, gy1] = rotPt(304, 150, ex, ey, af);   // grip carried by the forearm
  return rotPt(gx1, gy1, 206, 238, au);             // then the whole lower arm by the upper
}
// flung broken scribbles (grey run) (finding 2): TWELVE arcs (was 5), FULL INK
// (was 0.95 muted), arc bbox 85-135 CSS px (was ~30 DEVICE px), dashed like
// kit's own #G01-broken, flung from the grip's live flail pose (gripPivot
// above replays the exact arm tweens at build time) so every stroke launches
// where the gripper is when it fires, and lands PAST and AROUND the enlarged
// flag (cloth after the 2x hoist scale: user 330..382, 102..156) while MISSING
// it (build-asserted >=4 user clearance from the cloth box and on-page). Local
// drawing in the hopper's own user space; all scatter deterministic.
const FLY = [
  { dx: -30, dy: -6,  rot: 149,  len: 13, sw: 5.5 },
  { dx: -23, dy: 17,  rot: 102,  len: 12, sw: 5 },
  { dx: -23, dy: -29, rot: -164, len: 14, sw: 6 },
  { dx: 56,  dy: 45,  rot: -39,  len: 15, sw: 5 },
  { dx: 24,  dy: 45,  rot: 8,    len: 16, sw: 5.5 },
  { dx: -4,  dy: -47, rot: -117, len: 15, sw: 5 },
  { dx: 84,  dy: 35,  rot: -86,  len: 14, sw: 6 },
  { dx: 84,  dy: -47, rot: 24,   len: 12, sw: 5 },
  { dx: 56,  dy: 45,  rot: -39,  len: 15, sw: 5.5 },
  { dx: -30, dy: -6,  rot: 149,  len: 13, sw: 5.5 },
  { dx: -23, dy: -29, rot: -164, len: 14, sw: 6 },
  { dx: -23, dy: 17,  rot: 102,  len: 12, sw: 5 },
];
// Each arc's scatter rotation is BAKED into its path data here (rotating the
// quadratic control points about the tumbler centre (20,0) at build time is
// exact for a quadratic). GSAP then animates a PURE TRANSLATION. Live-DOM
// probe found GSAP rotation + svgOrigin on a <path> inside a scaled viewBox
// (360x320 -> 1404x1248) corrupts the paired x/y (measured translate -201
// where +343 was set): the strokes flung off-canvas and vanished. Baked
// rotation keeps every tumbling arc still varied in orientation.
const flyD = (len, rot) => {
  const R = (x, y) => rotPt(x, y, 20, 0, rot);
  const [sx, sy] = R(0, 0);
  const [c1x, c1y] = R(len * 0.5, -len * 0.4);
  const [mx, my] = R(len, 0);
  const [c2x, c2y] = R(len * 1.5, len * 0.4);
  const [ex, ey] = R(2 * len, -len * 0.1);
  return `M${sx.toFixed(1)} ${sy.toFixed(1)} Q${c1x.toFixed(1)} ${c1y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)} Q${c2x.toFixed(1)} ${c2y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
};
// the arc's bbox after its baked scatter rotation about its tumbler centre
// (20,0); with translate x = gx - 20 the arc centre sits exactly at the grip.
const FLY_TX = gx => gx - 20;
const flyBBox = (len, rot, sw) => {
  const q = (x0, y0, cx, cy, x1, y1, t) =>
    [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1,
     (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
  const pts = [];
  for (let s = 0; s <= 20; s++) {
    const t = s / 20;
    pts.push(t <= 0.5 ? q(0, 0, len * 0.5, -len * 0.4, len, 0, t * 2)
                      : q(len, 0, len * 1.5, len * 0.4, 2 * len, -len * 0.1, (t - 0.5) * 2));
  }
  const r = pts.map(p => rotPt(p[0], p[1], 20, 0, rot));
  return [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])),
          Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))];
};
// the flag cloth box after its 2x hoist scale (finding 4), user space
const CLOTH_BOX = { x0: 330, y0: 102, x1: 382, y1: 156 };
const XMAX = (PGW - HL) / S, YMIN = -HT / S, YMAX = (PGH - HT) / S;
const flyFire = i => c1 + i * 0.03;   // one tight burst at the cue: the whole
                                       // 12-stroke scatter is airborne together
                                       // and reads at a glance (frame 4.3)
FLY.forEach((p, i) => {
  const [gx, gy] = gripPivot(flyFire(i));
  const [bx0, by0, bx1, by1] = flyBBox(p.len, p.rot, p.sw);
  const ax = FLY_TX(gx + p.dx) + bx0 - p.sw, ay = gy + p.dy + by0 - p.sw;
  const ax1 = FLY_TX(gx + p.dx) + bx1 + p.sw, ay1 = gy + p.dy + by1 + p.sw;
  if (ax < 8 || ax1 > XMAX - 4 || ay < YMIN + 4 || ay1 > YMAX - 4)
    throw new Error(`G01 fly ${i} leaves the page: (${ax.toFixed(0)},${ay.toFixed(0)})-(${ax1.toFixed(0)},${ay1.toFixed(0)}) vs box (8,${YMIN.toFixed(0)})-(${XMAX.toFixed(0)},${YMAX.toFixed(0)})`);
  // miss the flag: stroke bbox keeps >= 4 user px clearance from the cloth
  const dx = Math.max(0, CLOTH_BOX.x0 - ax1, ax - CLOTH_BOX.x1);
  const dy = Math.max(0, CLOTH_BOX.y0 - ay1, ay - CLOTH_BOX.y1);
  if (Math.hypot(dx, dy) < 4)
    throw new Error(`G01 fly ${i} crosses the flag cloth (${Math.hypot(dx, dy).toFixed(1)} clearance)`);
});
const flySvg = `<svg id="${id}-fly" viewBox="0 0 360 320" width="${HOPW}" height="${HOPH}" data-layout-allow-orbit style="position:absolute;left:${HL}px;top:${HT}px;overflow:visible">
  ${FLY.map((p, i) => `<path id="${id}-fly${i}" d="${flyD(p.len, p.rot)}" fill="none" stroke="${C.ink}" stroke-width="${p.sw}" stroke-dasharray="8 8" stroke-linecap="round" opacity="0"/>`).join("")}
</svg>`;

// the gold flag cloth (finding 4): SAME d as kit's #G01-flag-cloth, laid over
// it (kit strokes currentColor, so a gold fill needs an overlay, not a
// modified kit call), enlarged ~2x about its hoist point (330,120) via GSAP
// scale and ink-outlined (1.5 user = 5.5 CSS canvas px) so it reads at 1080p.
const clothSvg = `<svg id="${id}-cloth" viewBox="0 0 360 320" width="${HOPW}" height="${HOPH}" data-layout-allow-orbit style="position:absolute;left:${HL}px;top:${HT}px;overflow:visible">
  <path id="${id}-goldcloth" d="M330 120 l26 9 l-26 9 z" fill="${GOLD}" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round" opacity="0"/>
</svg>`;

// one-shot accent ring pulse behind the flag as the cloth fills (finding 4):
// two concentric accent circles centred on the enlarged cloth (user
// 330..382, 102..156 -> centre ~356,129), expanding 0.55 -> 1.39 and fading
// ONCE. Not a loop: two non-overlapping tweens. Drawn BEFORE clothSvg and the
// scene so it sits BEHIND the flag. Kit frozen: local overlay svg only.
const RING_CX = 356, RING_CY = 129;
const ringSvg = `<svg id="${id}-ringwrap" viewBox="0 0 360 320" width="${HOPW}" height="${HOPH}" data-layout-allow-orbit style="position:absolute;left:${HL}px;top:${HT}px;overflow:visible">
  <g id="${id}-ring" opacity="0" fill="none">
    <circle cx="${RING_CX}" cy="${RING_CY}" r="46" stroke="${GOLD}" stroke-width="6"/>
    <circle cx="${RING_CX}" cy="${RING_CY}" r="30" stroke="${GOLD}" stroke-width="4" opacity="0.75"/>
  </g>
</svg>`;

// dust motes on the paper (build-seed fixed)
const drnd = kit_rng(1207);
const MOTES = Array.from({ length: 8 }, () => ({
  x: 70 + drnd() * 1440, y: 80 + drnd() * 740, s: 6 + drnd() * 5, o: 0.10 + drnd() * 0.10,
  ax: 14 + drnd() * 18, ay: 10 + drnd() * 14, dx: 3.1 + drnd() * 2.3, dy: 2.6 + drnd() * 2.6,
}));
const motesHtml = MOTES.map((m, i) =>
  `<div id="${id}-m${i}" style="position:absolute;left:${m.x.toFixed(1)}px;top:${m.y.toFixed(1)}px;width:${m.s.toFixed(1)}px;height:${m.s.toFixed(1)}px;border-radius:50%;background:${GREY};opacity:${m.o.toFixed(2)}"></div>`).join("");

// arm joint pivots (finding 5): ink-filled discs with a paper ring at the
// machine's real pivots so the arm reads as a machine arm. Disc r 3.8 user +
// ring 1.3 (~37 CSS canvas px outer = ~18 px at 1080p; the arm strokes are
// 22 CSS canvas px, so the pivot reads as a bolt ON the link). Placed inside
// kit's existing arm group structure (kit FROZEN; annotation only):
//   shoulder (206,238) sits OUTSIDE #G01-arm-upper so it stays put while the
//     upper arm rotates about exactly this point;
//   elbow (270,196) sits INSIDE #G01-arm-fore (the forearm's own rotation
//     origin), so it rides the upper arm and stays under the elbow joint;
//   grip (304,150) sits INSIDE #G01-grip so it rides the whole arm to the
//     gripper and reads as its pivot.
const JOINT = (cx, cy, ident) =>
  `<circle id="${ident}" cx="${cx}" cy="${cy}" r="3.8" fill="${C.ink}" stroke="${C.bg}" stroke-width="1.3" opacity="0"/>`;
const HOPPER_HTML = hopper("G01")
  .replace(
    '<g id="G01-clean" opacity="0"><path d="M210 210 Q268 96 322 132"',
    '<g id="G01-clean" opacity="0"><path class="dr" d="M210 210 Q268 96 322 132"')
  .replace('<g id="G01-grip">', `${JOINT(270, 196, "G01-j-elbow")}<g id="G01-grip">`)
  .replace('<g id="G01-grip"><path', `<g id="G01-grip">${JOINT(304, 150, "G01-j-grip")}<path`)
  .replace('<g id="G01-flag"', `${JOINT(206, 238, "G01-j-shoulder")}<g id="G01-flag"`);
for (const probe of ['<path class="dr" d="M210 210', 'id="G01-j-elbow"', 'id="G01-j-grip"', 'id="G01-j-shoulder"'])
  if (!HOPPER_HTML.includes(probe))
    throw new Error(`G01: kit hopper() changed shape; local annotation "${probe}" did not apply - check kit.mjs`);

// ---------------------------------------------------------------- body
const body = `
<style>
  #${id}{width:${HOPW}px;height:${HOPH}px;display:block}
  /* colour only, never geometry: the grey run reads grey, the verdict run gold */
  #${id}-broken{color:${GREY}}
  #${id}-clean{color:${GOLD}}
  /* kit's clean path carries pathLength=1 but not class="dr"; the same rule
     applied by id so the draw-on is strokeDashoffset 1 -> 0 like every .dr */
  #${id}-clean path{stroke-dasharray:1;stroke-dashoffset:1}
  /* base hidden states live in CSS, never only in tween from-states (seek rule) */
  #${id}-pg-a circle,#${id}-pg-b circle,#${id}-pg-c circle,#${id}-pg-gold rect{opacity:0}
</style>
<div style="position:absolute;inset:0;overflow:hidden">
  <div id="${id}-all" data-layout-allow-overflow style="position:absolute;inset:0">
    <div class="sheet" id="${id}-page" style="position:absolute;left:${PGL}px;top:${PGT}px;width:${PGW}px;height:${PGH}px;overflow:hidden;background:${C.bg}">
      ${gridHtml}
      <div id="${id}-pourgrey" style="position:absolute;inset:0">
        ${GREY_POURS.map(p => pourDiv(`${id}-pg-${p.key}`, p.w, GREY, pourDots(`${id}-pg-${p.key}`, p.n, p.w, p.drop, p.seed, p.r))).join("")}
      </div>
      <div id="${id}-pourgold" style="position:absolute;inset:0">
        ${pourDiv(`${id}-pg-goldwrap`, GOLD_CFG.w, GOLD, goldBlocksSvg(`${id}-pg-gold`))}
      </div>
      ${ringSvg}
      ${clothSvg}
      <div id="${id}-scene" data-layout-allow-orbit style="position:absolute;left:${HL}px;top:${HT}px;width:${HOPW}px;height:${HOPH}px">
        ${HOPPER_HTML}
      </div>
      ${flySvg}
      ${motesHtml}
    </div>
  </div>
  ${GRAIN_HTML}
</div>`;

// ---------------------------------------------------------------- timeline
let js = "";
// hard cut in: composed by frame 1. Opacity lands in 0.12s (4 frames), the 0.98
// scale settles over 0.28s. One property per tween (the lint flags any two
// tweens touching opacity at once). No wipeDown anywhere: segments hard-cut out.
js += `tl.fromTo("#${id}-page",{opacity:0},{opacity:1,duration:0.12,ease:"power1.out",immediateRender:true},0);\n`;
js += `tl.fromTo("#${id}-page",{scale:0.98,transformOrigin:"50% 50%"},{scale:1,duration:0.28,ease:"power2.out",immediateRender:true},0);\n`;
// the beat-long drift rides everything but the grain tile
js += `tl.fromTo("#${id}-all",{scale:1,transformOrigin:"50% 50%"},{scale:1.03,duration:${f3(D)},ease:"power1.inOut",immediateRender:true},0);\n`;
js += grainJS(D) + "\n";
// the joint pivots (finding 5) are part of the machine composed by frame 1
js += `tl.fromTo("#${id}-j-shoulder,#${id}-j-elbow,#${id}-j-grip",{opacity:0},{opacity:1,duration:0.15,ease:"power1.out",immediateRender:true},0);\n`;

// repeat count that carries a yoyo loop from t0+delay past the end of the beat,
// so nothing ever goes static before the hard cut out (the 16.5s is never still)
const fill = (t0, delay, dur) => Math.max(1, Math.ceil((D - t0 - delay) / dur));

// ---- the grey run: continuous trickling dots. y linear + opacity yoyo in one
// tween, so the loop restart is invisible and no dot ever pops at the throat.
// (This loop is the POUR CYCLE, not a state strobe: the finding was the gold
// blocks pulsing; the grey stream stops being visible when it fades at c2.)
for (const p of GREY_POURS) {
  dotCys(p.n, p.drop, p.seed).forEach((cy, i) => {
    const sel = `#${id}-pg-${p.key}-d${i}`;
    const delay = p.stag + (i * p.dur) / p.n;
    const yT = (LAND_Y - MOUTH_Y - cy).toFixed(1);
    js += `tl.fromTo("${sel}",{y:0,opacity:0},{y:${yT},opacity:1,duration:${f3(p.dur / 2)},ease:"none",yoyo:true,repeat:${2 * fill(c0, delay, p.dur) - 1},immediateRender:true},${f3(c0)});\n`;
  });
}

// ---- arm: full-energy jagged flail from c0 to c2 (constants and gripPivot
// are defined above with the arm kinematics). Every rotation is svgOrigin in
// the hopper's user space: arm-upper about "206 238", arm-fore about "270 196".
js += `tl.fromTo("#${id}-arm-upper",{rotation:${UP0},svgOrigin:"206 238"},{rotation:${UP1},svgOrigin:"206 238",duration:${f3(flailDur)},yoyo:true,repeat:${flailRep},ease:"steps(3)",immediateRender:false},${f3(c0)});\n`;
js += `tl.fromTo("#${id}-arm-fore",{rotation:${FORE0},svgOrigin:"270 196"},{rotation:${FORE1},svgOrigin:"270 196",duration:${f3(foreDur)},yoyo:true,repeat:${foreRep},ease:"steps(2)",immediateRender:false},${f3(c0)});\n`;

// ---- c1 4.09 garbage OUT: kit #G01-broken flashes (hard on/off pulses), its
// small kit scribbles enlarged 2x about their own centre to match the hero
// scale (finding 1), and the 12 full-ink fly arcs are flung from the grip's
// live pose (finding 2).
js += `tl.fromTo("#${id}-broken",{opacity:0,scale:2,svgOrigin:"288 133"},{opacity:1,scale:2,svgOrigin:"288 133",duration:0.13,yoyo:true,repeat:9,ease:"steps(1)",immediateRender:true},${f3(c1)});\n`;
js += `tl.fromTo("#${id}-broken",{opacity:0,scale:2,svgOrigin:"288 133"},{opacity:0.85,scale:2,svgOrigin:"288 133",duration:0.16,yoyo:true,repeat:5,ease:"steps(1)",immediateRender:true},${f3(c1 + 3.0)});\n`;
FLY.forEach((p, i) => {
  const sel = `#${id}-fly${i}`;
  const t = flyFire(i);
  const [gx, gy] = gripPivot(t);
  // one property group per tween: travel (x/y/rotation) never overlaps the
  // opacity in/out windows, so the lint sees no two tweens on one property.
  // opacity windows do not overlap and the fade-out is immediateRender:false
  // (pending tweens must never stamp their from state on a seeked-to frame).
  js += `tl.fromTo("${sel}",{x:${FLY_TX(gx).toFixed(1)},y:${gy.toFixed(1)}},{x:${FLY_TX(gx + p.dx).toFixed(1)},y:${(gy + p.dy).toFixed(1)},duration:0.85,ease:"power1.out",immediateRender:true},${f3(t)});\n`;
  js += `tl.fromTo("${sel}",{opacity:0},{opacity:1,duration:0.18,ease:"power1.out",immediateRender:true},${f3(t)});\n`;
  js += `tl.fromTo("${sel}",{opacity:1},{opacity:0,duration:0.3,ease:"power1.in",immediateRender:false},${f3(t + 0.55)});\n`;
});

// ---- c2 9.90 "curate your data set": the junk SWAPS. Grey dots fade out; the
// gold grid lifts .25 -> 1; gold blocks REVEAL AND SETTLE (finding 3): one-time
// fromTo (fall + opacity 0->1 in ONE tween) plus a single 0.9 -> 1.0 scale
// settle per block. NO yoyo, NO repeat anywhere on the gold state. The last
// block completes its settle at c2 + maxDelay + gdur + gset = 0.43 + 0.70 +
// 0.15 = 1.28s, inside the cue + 1.3s contract (asserted below). The flail has
// ended (it rests on its from pose exactly at c2) and calms to micro-jitter.
const gdur = 0.70, gset = 0.15;
const gDelay = i => 0.05 + (i % GOLD_CFG.cols) * 0.07 + Math.floor(i / GOLD_CFG.cols) * 0.05;
{
  const last = GOLD_CFG.cols * GOLD_CFG.rows - 1;
  const settleEnd = gDelay(last) + gdur + gset;
  if (settleEnd > 1.3 + 1e-9)
    throw new Error(`G01 gold reveal completes at c2+${settleEnd.toFixed(2)}, contract is c2+1.3`);
}
js += `tl.fromTo("#${id}-pourgrey",{opacity:1},{opacity:0,duration:0.5,ease:"power1.inOut",immediateRender:false},${f3(c2)});\n`;
js += `tl.fromTo("#${id}-grid",{opacity:0.25},{opacity:1,duration:0.7,ease:"power1.out",immediateRender:false},${f3(c2 + 0.1)});\n`;
goldYs().forEach((y0, i) => {
  const sel = `#${id}-pg-gold-b${i}`;
  const delay = gDelay(i);
  const yT = (LAND_Y - MOUTH_Y - y0).toFixed(1);
  const { cx, cy } = blockC(i);
  const so = `"${cx.toFixed(1)} ${cy.toFixed(1)}"`;   // settle about the block's own centre
  // travel + opacity in ONE tween (nothing left that could strobe it), then the
  // single scale settle as its own short one-shot at the landing. No repeat.
  js += `tl.fromTo("${sel}",{y:0,opacity:0},{y:${yT},opacity:1,duration:${f3(gdur)},ease:"power1.in",immediateRender:true},${f3(c2 + delay)});\n`;
  js += `tl.fromTo("${sel}",{scale:0.9,svgOrigin:${so}},{scale:1,svgOrigin:${so},duration:${f3(gset)},ease:"power2.out",immediateRender:true},${f3(c2 + delay + gdur)});\n`;
});
const MJ_UP0 = UP0, MJ_UP1 = -11, MJ_F0 = FORE0, MJ_F1 = -4;
const mjRep = 5, mjDur = (c3 - c2) / (mjRep + 1);              // odd last pass: rests on MJ_UP0
if (mjRep % 2 !== 1) throw new Error("micro-jitter repeat must be odd");
js += `tl.fromTo("#${id}-arm-upper",{rotation:${MJ_UP0},svgOrigin:"206 238"},{rotation:${MJ_UP1},svgOrigin:"206 238",duration:${f3(mjDur)},yoyo:true,repeat:${mjRep},ease:"sine.inOut",immediateRender:true},${f3(c2)});\n`;
js += `tl.fromTo("#${id}-arm-fore",{rotation:${MJ_F0},svgOrigin:"270 196"},{rotation:${MJ_F1},svgOrigin:"270 196",duration:${f3(mjDur * 1.3)},yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:true},${f3(c2)});\n`;

// ---- c3 13.77 THE VERDICT: one smooth arc draws, the arm traces one deliberate
// sweep, the flag lands gold (2x hoist scale + ink outline) behind a one-shot
// accent ring pulse, and flutters down to stillness; the scene settles.
// kit bakes opacity="0" on #G01-clean (its dimmed-until-cue state); the group
// reveals AT the cue, then the .dr-style path draws once 1 -> 0
js += `tl.fromTo("#${id}-clean",{opacity:0},{opacity:1,duration:0.2,ease:"power1.out",immediateRender:false},${f3(c3 + 0.1)});\n`;
js += `tl.fromTo("#${id}-clean path",{strokeDashoffset:1},{strokeDashoffset:0,duration:1.3,ease:"power2.inOut",immediateRender:false},${f3(c3 + 0.1)});\n`;
js += `tl.fromTo("#${id}-arm-upper",{rotation:${MJ_UP0},svgOrigin:"206 238"},{rotation:6,svgOrigin:"206 238",duration:1.25,ease:"power2.inOut",immediateRender:false},${f3(c3)});\n`;
js += `tl.fromTo("#${id}-arm-fore",{rotation:${MJ_F0},svgOrigin:"270 196"},{rotation:14,svgOrigin:"270 196",duration:1.15,ease:"power2.inOut",immediateRender:false},${f3(c3 + 0.05)});\n`;
// the emphasis beat (finding 4): one-shot accent ring expanding behind the flag
// as the cloth fills, then fading ONCE. Entrance IR:true (stamps hidden 0),
// fade-out IR:false; two tweens, no repeat, over inside the flutter chain.
js += `tl.fromTo("#${id}-ring",{opacity:0,scale:0.55,svgOrigin:"${RING_CX} ${RING_CY}"},{opacity:0.9,scale:1.39,svgOrigin:"${RING_CX} ${RING_CY}",duration:0.34,ease:"power2.out",immediateRender:true},${f3(c3 + 0.55)});\n`;
js += `tl.fromTo("#${id}-ring",{opacity:0.9},{opacity:0,duration:0.4,ease:"power1.in",immediateRender:false},${f3(c3 + 0.91)});\n`;
// the cloth lands at the ring's peak, enlarged ~2x about its hoist (finding 4).
// A zero-motion scale stamp sets the 2x hoist scale BEFORE the cloth is
// visible (so it never pops at kit size then jumps), and every flutter tween
// carries the same scale so it never resets mid-chain.
const CLOTH_SO = "330 120";
js += `tl.fromTo("#${id}-goldcloth",{scale:2,svgOrigin:"${CLOTH_SO}"},{scale:2,svgOrigin:"${CLOTH_SO}",duration:0.05,ease:"none",immediateRender:true},${f3(c3 + 0.85)});\n`;
js += `tl.fromTo("#${id}-goldcloth",{opacity:0},{opacity:1,duration:0.3,ease:"power1.out",immediateRender:true},${f3(c3 + 0.9)});\n`;
let ft = c3 + 1.0, prevRot = 0, lastEnd = 0;
// gaps of 0.06s between flutters: the checker flags tweens that even TOUCH at a
// boundary, and the chain must still finish before the hard cut at 16.5
for (const [a, d] of [[9, 0.26], [-6, 0.24], [4, 0.28], [-2, 0.36], [0, 0.33]]) {
  for (const [sel, sc] of [[`#${id}-flag-cloth`, 1], [`#${id}-goldcloth`, 2]])
    js += `tl.fromTo("${sel}",{rotation:${prevRot},svgOrigin:"${CLOTH_SO}",scale:${sc}},{rotation:${a},svgOrigin:"${CLOTH_SO}",scale:${sc},duration:${f3(d)},ease:"sine.inOut",immediateRender:true},${f3(ft)});\n`;
  prevRot = a; lastEnd = ft + d; ft += d + 0.06;
}
if (lastEnd > D) throw new Error(`G01 flutter chain ends ${lastEnd.toFixed(2)} past ${D}s`);
js += `tl.fromTo("#${id}-scene",{y:0},{y:3,duration:1.0,ease:"power2.out",immediateRender:false},${f3(c3 + 0.6)});\n`;

// ---- continuous life: dust motes drift on the paper for the whole 16.5s
MOTES.forEach((m, i) => {
  const rx = Math.max(1, Math.floor(D / m.dx) - 1) * 2 - 1;
  const ry = Math.max(1, Math.floor(D / m.dy) - 1) * 2 - 1;
  js += `tl.fromTo("#${id}-m${i}",{x:0},{x:${m.ax.toFixed(1)},duration:${f3(m.dx)},yoyo:true,repeat:${rx},ease:"sine.inOut",immediateRender:true},0);\n`;
  js += `tl.fromTo("#${id}-m${i}",{y:0},{y:${(-m.ay).toFixed(1)},duration:${f3(m.dy)},yoyo:true,repeat:${ry},ease:"sine.inOut",immediateRender:true},0);\n`;
});

emit(id, D, body, js, ["grain.png"]);
console.log("build-grp8 done");
