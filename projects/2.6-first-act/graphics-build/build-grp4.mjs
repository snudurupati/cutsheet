// build-grp4.mjs — group 4 of the v3 build: s01, s02, a01, p01.
// Every part is an overlay on the measured paper plate (box x1310-1888 y136-484
// from cutsheet.json). Ink stays inside the 16px shadow margin (content coords
// 12..550 / 12..326 inside the plate, the plate div is overflow:hidden so an
// entrance never puts ink outside the paper). Zero words; a01 alone carries the
// block glyphs A, C, T (approved: the letters ARE the graphic).
//
// GSAP contract: only tl.fromTo entrances, hidden pre-cue states carry
// immediateRender:true, absolute seconds, D = frames(id)/30 exact from
// lib.mjs, build-time seeds only, svgOrigin for SVG rotations, class="dr"
// strokeDashoffset draw-ons, wipeUp at 0 and wipeDown at exitAt(D).
import { readFileSync } from "node:fs";
import { C, emit, frames, span, panelClass, wipeUp, SHADOW_PAD, exitAt } from "./lib.mjs";
import { icBracket, icCamera } from "./kit.mjs";
import { so101 } from "./so101.mjs";

const CUT = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const cuesOf = id => CUT.parts.find(p => p.id === id).cues;
const rel = (id, i) => +(cuesOf(id)[i][0] - span(id)[0]).toFixed(3);

const rng = seed => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
const f3 = v => (+v).toFixed(3);
const INK = C.ink, ACC = C.accent, MUT = C.muted, BG = C.bg;

const plateOpen = id =>
  `<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:1310px;top:136px;`
  + `width:578px;height:348px;overflow:hidden">`;

// lib.wipeDown drops the opacity fade exactly at t + d, and on a01's length the
// lint sees the two opacity tweens as sharing the boundary instant. Same exit
// semantics (clip to 100% with the shadow-pad resting inset, then opacity to 0,
// fully hidden before the last frame) with a one-frame gap between the tweens.
// Shared-module rounding reported to the lead, not edited here.
const exitPlate = (id, D, d = 0.3) => {
  const t = exitAt(D, d);
  return `tl.fromTo("#${id}",{clipPath:"inset(${SHADOW_PAD})",opacity:1},{clipPath:"inset(100% 0px 0px 0px)",opacity:1,duration:${d},ease:"power2.in",immediateRender:false},${f3(t)});\n`
    + `tl.fromTo("#${id}",{opacity:1},{opacity:0,duration:0.2,immediateRender:false},${f3(t + d + 1 / 30)});`;
};

// ================================================================ s01
// STATE to ACTION. The so101 arm reads its own pose: three joint dials
// (shoulder / elbow / wrist) highlight in sequence on cue 1; then a dashed
// thinking arc draws rightward to ONE bold arrow landing on a T-shape target
// on cue 2. Zero words.
const build_s01 = () => {
  const id = "s01", D = frames(id) / 30;
  const t1 = rel(id, 0), t2 = rel(id, 1);              // 0.500, 2.970
  // dial centre in the arm's own 220x260 user space + a needle angle per joint
  const dials = [[91, 188, 38], [91, 84, -24], [187, 83, 66]];
  let dialSvg = "";
  dials.forEach(([cx, cy, nd], i) => {
    const r = 15, rad = nd * Math.PI / 180;
    const x2 = (cx + Math.sin(rad) * r * 0.62).toFixed(1);
    const y2 = (cy - Math.cos(rad) * r * 0.62).toFixed(1);
    dialSvg += `<g id="${id}-d${i}" opacity="0"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ACC}" stroke-width="3.5"/>`
      + `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${ACC}"/>`
      + `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="${ACC}" stroke-width="3.5" stroke-linecap="round"/></g>`;
  });
  const body = plateOpen(id)
    + `<div id="${id}-arm" style="position:absolute;left:22px;top:122px;width:158px;height:187px;color:${INK}">`
    +   `<div style="position:absolute;left:0;top:0;width:158px;height:187px;transform:scale(0.72);transform-origin:top left">${so101(id + "-arm", 0, 0, true, INK)}</div>`
    +   `<svg style="position:absolute;left:0;top:0;overflow:visible" width="158" height="187" viewBox="0 0 220 260">${dialSvg}</svg>`
    + `</div>`
    // thinking arc + the one bold arrow (revealed by a left-to-right clip)
    + `<div id="${id}-arcw" style="position:absolute;left:168px;top:36px;width:310px;height:180px;clip-path:inset(0 100% 0 -20px)">`
    +   `<svg width="310" height="180" viewBox="0 0 310 180" style="overflow:visible">`
    +     `<path d="M14,152 C80,80 170,36 264,74" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="11 9"/>`
    +     `<g id="${id}-arrow" opacity="0"><path d="M248,57 L278,74 L246,91 L255,74 Z" fill="${ACC}" stroke="none"/></g>`
    +   `</svg></div>`
    // the T-shape target: a shape (two bars), not a letter
    + `<div id="${id}-tgt" style="position:absolute;left:418px;top:48px;width:124px;height:124px;opacity:0">`
    +   `<svg width="124" height="124" viewBox="0 0 124 124" style="overflow:visible">`
    +     `<circle cx="62" cy="62" r="54" fill="none" stroke="${MUT}" stroke-width="3.5" stroke-dasharray="10 12"/>`
    +     `<rect x="26" y="30" width="72" height="16" rx="3" fill="${INK}"/>`
    +     `<rect x="54" y="30" width="16" height="66" rx="3" fill="${INK}"/>`
    +   `</svg></div>`
    + `</div>`;
  const js = [];
  js.push(wipeUp(`#${id}`, 0));
  dials.forEach(([cx, cy], i) => js.push(
    `tl.fromTo("#${id}-d${i}",{opacity:0,scale:0.3,svgOrigin:"${cx} ${cy}"},{opacity:1,scale:1,duration:0.3,ease:"back.out(2)",immediateRender:false},${f3(t1 + i * 0.22)});`));
  // read complete: the dials settle, then breathe quietly under the second beat
  js.push(`tl.fromTo("#${id}-d0,#${id}-d1,#${id}-d2",{opacity:1},{opacity:0.45,duration:0.3,ease:"power1.out",immediateRender:false},${f3(t1 + 1.0)});`);
  js.push(`tl.fromTo("#${id}-d0,#${id}-d1,#${id}-d2",{opacity:0.45},{opacity:0.9,duration:0.55,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:false},${f3(t1 + 1.9)});`);
  js.push(`tl.fromTo("#${id}-tgt",{opacity:0,scale:0.6,transformOrigin:"50% 50%"},{opacity:1,scale:1,duration:0.35,ease:"power2.out",immediateRender:false},${f3(t2)});`);
  js.push(`tl.fromTo("#${id}-arcw",{clipPath:"inset(0 100% 0 -20px)"},{clipPath:"inset(0 -20px 0 -20px)",duration:0.6,ease:"power2.inOut",immediateRender:true},${f3(t2 + 0.15)});`);
  js.push(`tl.fromTo("#${id}-arrow",{opacity:0,scale:0.4,svgOrigin:"256 74"},{opacity:1,scale:1,duration:0.26,ease:"back.out(2.2)",immediateRender:false},${f3(t2 + 0.6)});`);
  js.push(exitPlate(id, D));
  emit(id, D, body, js.join("\n"));
};

// ================================================================ s02
// NOT JUST A STRAIGHT LINE. A scatter of dots and a slope line draw through
// them on the cue; a camera-frame bracket (kit icBracket) slides in from the
// right; the dots re-densify into a pixel grid; the line shatters into four
// segments that scatter and fade. One long cue: the whole story choreographs
// inside it. Zero words.
const build_s02 = () => {
  const id = "s02", D = frames(id) / 30;
  const t1 = rel(id, 0);                                // 0.500 (single cue 0.5 -> 10.83)
  // slope line and its four shatter segments, one geometry
  const L0 = [80, 268], L1 = [490, 86];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const pts = [0, 0.25, 0.5, 0.75, 1].map(t => lerp(L0, L1, t));
  const lineY = x => L0[1] + (x - L0[0]) * (L1[1] - L0[1]) / (L1[0] - L0[0]);
  // 25 scatter dots seeded at BUILD time, in a band around the line
  const r = rng(20261210);
  const dots = [];
  for (let i = 0; i < 25; i++) {
    const x = +(70 + 425 * (i / 24) + (r() - 0.5) * 26).toFixed(1);
    const y = +Math.min(296, Math.max(30, lineY(x) + (r() - 0.5) * 64)).toFixed(1);
    const gx = 205 + (i % 5) * 34, gy = 95 + Math.floor(i / 5) * 34;  // 5x5 pixel grid
    dots.push({ x, y, gx, gy });
  }
  let dotsSvg = dots.map((d, i) =>
    `<circle id="${id}-d${i}" cx="${d.x}" cy="${d.y}" r="5.5" fill="currentColor" stroke="none" opacity="0"/>`).join("");
  let segSvg = pts.slice(0, 4).map((p, j) => {
    const q = pts[j + 1];
    return `<line id="${id}-sg${j}" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity="0"/>`;
  }).join("");
  // The plate's 6px border is inside its 578x348 box, so a full-bleed layer must
  // sit on the PADDING box (566x336) or layout-audit reports container_overflow.
  const body = `<style>.fr svg{width:100%;height:100%;display:block}</style>`
    + plateOpen(id)
    + `<svg id="${id}-scene" style="position:absolute;left:0;top:0" width="566" height="336" viewBox="0 0 566 336">`
    +   `<g id="${id}-drift">`
    +   dotsSvg
    +   `<path id="${id}-line" class="dr" d="M${L0[0]},${L0[1]} L${L1[0]},${L1[1]}" pathLength="1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    +   segSvg
    +   `</g>`
    + `</svg>`
    // the bracket's entrance comes from off the plate's right edge and is meant to
    // be clipped by the plate (that IS the slide-in), so its overflow is declared
    + `<div id="${id}-brk" class="fr" data-layout-allow-overflow style="position:absolute;left:190px;top:80px;width:200px;height:200px;color:${INK};opacity:0">${icBracket(id + "-bk")}</div>`
    + `</div>`;
  const js = [];
  js.push(wipeUp(`#${id}`, 0));
  // beat 1: scatter in, slope line draws through it
  dots.forEach((d, i) => js.push(
    `tl.fromTo("#${id}-d${i}",{opacity:0,attr:{r:0.5}},{opacity:1,attr:{r:5.5},duration:0.25,ease:"back.out(1.8)",immediateRender:false},${f3(t1 + 0.02 * i)});`));
  js.push(`tl.fromTo("#${id}-line",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.95,ease:"power2.out",immediateRender:true},${f3(t1 + 0.55)});`);
  // beat 2 (inside the same cue): the camera bracket slides in from the right
  js.push(`tl.fromTo("#${id}-brk",{x:320,opacity:0},{x:0,opacity:1,duration:0.7,ease:"power3.out",immediateRender:false},${f3(3.4)});`);
  // beat 3: the dots re-densify into a pixel grid
  dots.forEach((d, i) => {
    js.push(`tl.fromTo("#${id}-d${i}",{x:0,y:0},{x:${(d.gx - d.x).toFixed(1)},y:${(d.gy - d.y).toFixed(1)},duration:0.75,ease:"power2.inOut",immediateRender:false},${f3(4.35 + i * 0.012)});`);
    js.push(`tl.fromTo("#${id}-d${i}",{attr:{r:5.5}},{attr:{r:7},duration:0.75,ease:"power2.inOut",immediateRender:false},${f3(4.35 + i * 0.012)});`);
  });
  // beat 4: the line shatters into four segments that scatter and fade.
  // The scatter is CLAMPED at build time so every rotated endpoint stays inside
  // the plate's 16px ink margin (local 10..556 / 10..326, half-stroke 2.5).
  const segR = rng(4242);
  const MLO = 16, MX = 550, MY = 320;   // endpoint limit; + half-stroke + rotation bulge stays past local 10 / 556 / 326
  js.push(`tl.fromTo("#${id}-line",{opacity:1},{opacity:0,duration:0.15,ease:"none",immediateRender:false},${f3(5.3)});`);
  pts.slice(0, 4).forEach((p, j) => {
    const q = pts[j + 1];
    const ox = ((p[0] + q[0]) / 2), oy = ((p[1] + q[1]) / 2);
    const rot = +((segR() - 0.5) * 52).toFixed(1);
    const th = rot * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
    const rx = p[0] - ox, ry = p[1] - oy, sx = q[0] - ox, sy = q[1] - oy;
    const xs = [ox + rx * cs - ry * sn, ox + sx * cs - sy * sn];
    const ys = [oy + rx * sn + ry * cs, oy + sx * sn + sy * cs];
    const exRaw = Math.min(85, Math.max(-85, (segR() - 0.5) * 170));
    const eyRaw = (segR() - 0.35) * 130;
    const exC = Math.min(Math.max(exRaw, MLO - Math.min(...xs)), MX - Math.max(...xs));
    const eyC = Math.min(Math.max(eyRaw, MLO - Math.min(...ys)), MY - Math.max(...ys));
    js.push(`tl.fromTo("#${id}-sg${j}",{opacity:0,x:0,y:0,rotation:0,svgOrigin:"${ox.toFixed(1)} ${oy.toFixed(1)}"},{opacity:1,duration:0.1,ease:"none",immediateRender:false},${f3(5.38 + j * 0.03)});`);
    js.push(`tl.fromTo("#${id}-sg${j}",{opacity:1,x:0,y:0,rotation:0,svgOrigin:"${ox.toFixed(1)} ${oy.toFixed(1)}"},{opacity:0,x:${exC.toFixed(1)},y:${eyC.toFixed(1)},rotation:${rot},duration:0.7,ease:"power2.out",immediateRender:false},${f3(5.5 + j * 0.03)});`);
  });
  // the image wins: the bracket presses once, the scene drifts through the hold
  js.push(`tl.fromTo("#${id}-brk",{scale:1,transformOrigin:"50% 50%"},{scale:1.05,duration:0.22,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(6.3)});`);
  js.push(`tl.fromTo("#${id}-drift",{x:0},{x:3.5,duration:2.1,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(7.0)});`);
  js.push(exitPlate(id, D));
  emit(id, D, body, js.join("\n"));
};

// ================================================================ a01
// A-C-T lockup. Three heavy ink blocks stamp staggered (6 frames apart) on the
// spelled cue. "A stands": the A block opens an arc-arrow icon. "C stands": the
// C block bundles ten small arrows under a kit bracket. No T icon.
const build_a01 = () => {
  const id = "a01", D = frames(id) / 30;
  const t1 = rel(id, 0), t2 = rel(id, 1), t3 = rel(id, 2);   // 0.490, 2.550, 8.860
  const blocks = [["A", 38], ["C", 214], ["T", 390]];
  // A: arc-arrow in a small paper-outlined well, in the clear strip below the glyph
  const aIcon = `<div id="${id}-abox" style="position:absolute;left:30px;top:192px;width:90px;height:40px;border:3px solid ${BG};border-radius:9px;opacity:0">`
    + `<svg width="90" height="40" viewBox="0 0 90 40" style="overflow:visible;position:absolute;left:-3px;top:-3px">`
    +   `<path id="${id}-aarc" class="dr" d="M12,30 C22,8 56,6 68,22" pathLength="1" fill="none" stroke="${BG}" stroke-width="3.5" stroke-linecap="round"/>`
    +   `<g id="${id}-ahead" opacity="0"><path d="M61,13 L76,23 L60,31 Z" fill="${BG}"/></g>`
    + `</svg></div>`;
  // C: fan of ten tiny arrows radiating from the bottom centre, kit bracket over them
  const r = rng(31337);
  let fan = "";
  for (let i = 0; i < 10; i++) {
    const a = (-150 + (120 / 9) * i + (r() - 0.5) * 3) * Math.PI / 180;
    const ex = (55 + Math.cos(a) * 36).toFixed(1), ey = (48 + Math.sin(a) * 36).toFixed(1);
    const hx = Math.cos(a), hy = Math.sin(a);
    const bx = (ex - hx * 7).toFixed(1), by = (ey - hy * 7).toFixed(1);
    const px = (-hy * 3.4).toFixed(1), py = (hx * 3.4).toFixed(1);
    fan += `<g id="${id}-ca${i}" opacity="0"><line x1="55" y1="48" x2="${bx}" y2="${by}" stroke="${BG}" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="M${bx},${by} L${(+bx + +px).toFixed(1)},${(+by + +py).toFixed(1)} L${ex},${ey} L${(+bx - +px).toFixed(1)},${(+by - +py).toFixed(1)} Z" fill="${BG}"/></g>`;
  }
  // kit bracket BEHIND the fan of ten tiny arrows (fan last = on top)
  const cIcon = `<div id="${id}-cbrk" class="fr" style="position:absolute;left:14px;top:180px;width:122px;height:52px;color:${BG};opacity:0">${icBracket(id + "-cb")}</div>`
    + `<div id="${id}-cbox" style="position:absolute;left:20px;top:184px;width:110px;height:52px;opacity:0">`
    + `<svg width="110" height="52" viewBox="0 0 110 52" style="overflow:visible">${fan}</svg></div>`;
  // Satoshi wght 900 at 150px measures ~187px tall, so the glyph box gets 190px of
  // line box (layout-audit measures the font box, not the cap height) and the icon
  // wells sit below the glyph ink, inside the block.
  const blockHtml = blocks.map(([k, left]) =>
    `<div id="${id}-b${k}" style="position:absolute;left:${left}px;top:48px;width:150px;height:240px;background:${INK};border-radius:18px;opacity:0">`
    + `<div class="disp" style="position:absolute;left:0;top:0;width:150px;height:190px;line-height:190px;text-align:center;font-size:150px;color:${BG}">${k}</div>`
    + (k === "A" ? aIcon : k === "C" ? cIcon : "")
    + `</div>`).join("");
  const body = `<style>.fr svg{width:100%;height:100%;display:block}</style>`
    + plateOpen(id)
    + `<div id="${id}-row" style="position:absolute;left:0;top:0;width:566px;height:336px">${blockHtml}</div>`
    + `</div>`;
  const js = [];
  js.push(wipeUp(`#${id}`, 0));
  // stamp the three blocks, 6 frames (0.2s) apart, on the spelled cue. The
  // overshoot is bounded (1.18) so the block edge never enters the 16px shadow
  // margin while it is opaque: at scale 1.18 the widest block sits >=10px local.
  blocks.forEach((_, i) => js.push(
    `tl.fromTo("#${id}-b${["A", "C", "T"][i]}",{opacity:0,scale:1.18,y:-10,transformOrigin:"50% 50%"},{opacity:1,scale:1,y:0,duration:0.16,ease:"power3.in",immediateRender:false},${f3(t1 + i * 0.2)});`));
  // "A stands": the A block settles and its arc-arrow opens (draw-on)
  js.push(`tl.fromTo("#${id}-bA",{scale:1,transformOrigin:"50% 50%"},{scale:1.045,duration:0.14,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(t2)});`);
  js.push(`tl.fromTo("#${id}-abox",{opacity:0,scale:0.7,transformOrigin:"50% 50%"},{opacity:1,scale:1,duration:0.2,ease:"power2.out",immediateRender:false},${f3(t2 + 0.05)});`);
  js.push(`tl.fromTo("#${id}-aarc",{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:1,duration:0.55,ease:"power2.out",immediateRender:true},${f3(t2 + 0.2)});`);
  js.push(`tl.fromTo("#${id}-ahead",{opacity:0,scale:0.3,svgOrigin:"70 22"},{opacity:1,scale:1,duration:0.22,ease:"back.out(2)",immediateRender:false},${f3(t2 + 0.72)});`);
  // a quiet drift through the gap so the hold is never frozen
  js.push(`tl.fromTo("#${id}-row",{x:0},{x:3.5,duration:2,ease:"sine.inOut",yoyo:true,repeat:1,immediateRender:false},${f3(4.4)});`);
  // "C stands": the C block settles and bundles ten arrows under a bracket
  js.push(`tl.fromTo("#${id}-bC",{scale:1,transformOrigin:"50% 50%"},{scale:1.045,duration:0.14,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(t3)});`);
  js.push(`tl.fromTo("#${id}-cbox",{opacity:0},{opacity:1,duration:0.15,ease:"power1.out",immediateRender:false},${f3(t3 + 0.05)});`);
  for (let i = 0; i < 10; i++) js.push(
    `tl.fromTo("#${id}-ca${i}",{opacity:0,scale:0.2,svgOrigin:"55 48"},{opacity:1,scale:1,duration:0.18,ease:"back.out(1.8)",immediateRender:false},${f3(t3 + 0.15 + i * 0.045)});`);
  js.push(`tl.fromTo("#${id}-cbrk",{opacity:0,scaleX:0.5,transformOrigin:"50% 50%"},{opacity:1,scaleX:1,duration:0.3,ease:"power3.out",immediateRender:false},${f3(t3 + 0.6)});`);
  js.push(exitPlate(id, D));
  emit(id, D, body, js.join("\n"));
};

// ================================================================ p01
// THREE PHASES pipeline: camera (kit icCamera) -> bracket bundle over three
// stacked bars (encoder) -> five-line fan from a node (decoder), each landing
// on its cue with a 1.04 -> 1 settle, joined by a spine that draws on after
// each block lands. Zero words.
const build_p01 = () => {
  const id = "p01", D = frames(id) / 30;
  const tc = rel(id, 0), te = rel(id, 1), td = rel(id, 2);  // 0.500, 1.690, 3.550
  const encBars = `<svg viewBox="0 0 64 64" style="position:absolute;left:24px;top:24px;width:72px;height:72px;overflow:visible">`
    + `<rect x="20" y="14" width="24" height="8" rx="4" fill="currentColor"/>`
    + `<rect x="20" y="28" width="24" height="8" rx="4" fill="currentColor"/>`
    + `<rect x="20" y="42" width="24" height="8" rx="4" fill="currentColor"/></svg>`
    + `<div class="icw" style="position:absolute;left:24px;top:24px;width:72px;height:72px">${icBracket(id + "-enc")}</div>`;
  const decFan = `<svg viewBox="0 0 64 64" style="position:absolute;left:24px;top:24px;width:72px;height:72px;overflow:visible">`
    + `<circle cx="12" cy="32" r="5.5" fill="currentColor"/>`
    + [8, 20, 32, 44, 56].map(y => `<line x1="18" y1="32" x2="58" y2="${y}" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>`).join("")
    + `</svg>`;
  const block = (n, left, inner) =>
    `<div id="${id}-b${n}" style="position:absolute;left:${left}px;top:105px;width:120px;height:120px;border:5px solid ${INK};border-radius:18px;color:${INK};opacity:0">${inner}</div>`;
  const spine = (n, x0, x1) =>
    `<path id="${id}-sp${n}" class="dr" d="M${x0},165 L${x1},165" pathLength="1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
    + `<path id="${id}-fa${n}" class="pl" d="M${x0},165 L${x1},165" pathLength="1" fill="none" stroke="${ACC}" stroke-width="5" stroke-linecap="round" opacity="0"/>`;
  const body = `<style>.icw svg{width:100%;height:100%;display:block}</style>`
    + plateOpen(id)
    + `<svg id="${id}-spines" style="position:absolute;left:0;top:0" width="566" height="336" viewBox="0 0 566 336">`
    + spine(1, 172, 208) + spine(2, 332, 368) + `</svg>`
    + block(1, 50, `<div class="icw" style="position:absolute;left:24px;top:24px;width:72px;height:72px">${icCamera(id + "-cam")}</div>`)
    + block(2, 210, encBars)
    + block(3, 370, decFan)
    + `</div>`;
  const js = [];
  js.push(wipeUp(`#${id}`, 0));
  [[1, tc], [2, te], [3, td]].forEach(([n, t]) => js.push(
    `tl.fromTo("#${id}-b${n}",{opacity:0,scale:1.04,transformOrigin:"50% 50%"},{opacity:1,scale:1,duration:0.32,ease:"power2.out",immediateRender:false},${f3(t)});`));
  // the spine draws on after each block lands
  js.push(`tl.fromTo("#${id}-sp1",{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:1,duration:0.28,ease:"power2.out",immediateRender:true},${f3(te + 0.16)});`);
  js.push(`tl.fromTo("#${id}-sp2",{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:1,duration:0.28,ease:"power2.out",immediateRender:true},${f3(td + 0.16)});`);
  // data flows along the spine through the hold
  js.push(`tl.fromTo("#${id}-fa1,#${id}-fa2",{opacity:0},{opacity:0.95,duration:0.2,ease:"power1.out",immediateRender:false},${f3(4.5)});`);
  js.push(`tl.fromTo("#${id}-fa1,#${id}-fa2",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.85,repeat:2,ease:"none",immediateRender:false},${f3(4.7)});`);
  js.push(exitPlate(id, D));
  emit(id, D, body, js.join("\n"));
};

console.log("grp4: s01 s02 a01 p01");
build_s01();
build_s02();
build_a01();
build_p01();
