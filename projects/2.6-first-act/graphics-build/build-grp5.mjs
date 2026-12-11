// Group 5 builder: r01 (DRIFT), r02 (ONE ACTION vs CHUNK n), v01 (THE 49).
// Overlays on the .sheet paper plate: canvas box x1310-1888 y136-484, all ink kept
// inside the 16px shadow margin (x1326-1872 y152-468). The gates below run in
// PLATE-LOCAL coords (x16-562, y16-332) and throw at build time.
// ZERO WORDS: the only glyphs anywhere in this group are v01's counter (49).
// Every beat time derives from the part's cues array in cutsheet.json.
//
// GSAP contract: only tl.fromTo, absolute seconds, D = frames(id)/30 exact,
// immediateRender:true on hidden pre-cue states, idle loops are fromTo yoyo with a
// build-time finite repeat that ends before the exit (the shipped parts' form;
// repeat:-1 draws a check warning against the finite seek window), build-time seeds
// only, svgOrigin for SVG rotation (transformOrigin px
// only on sized div wrappers), class="dr" + strokeDashoffset for draw-ons, wipeUp
// at 0 / wipeDown at exitAt(D) from lib.
import { readFileSync } from "node:fs";
import { C, emit, frames, panelClass, wipeUp, wipeDown, exitAt } from "./lib.mjs";
import { so101 } from "./so101.mjs";
import { dotGrid, miniPanel, icFlag, icBracket } from "./kit.mjs";

// ---------------------------------------------------------------- shared kit
const CUT = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const f3 = v => (+v).toFixed(3);
const f1 = v => (+v).toFixed(1);
const J = s => JSON.stringify(s);
const partOf = id => { const p = CUT.parts.find(x => x.id === id); if (!p) throw new Error(`${id} not in cutsheet`); return p; };
const cuesRel = id => { const s = partOf(id).start; return partOf(id).cues.map(([a]) => +(a - s).toFixed(3)); };
const Dv = id => frames(id) / 30;
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// plate-local ink box (plate 578x348 at canvas 1310,136; 16px shadow margin)
const INKL = { x0: 16, y0: 16, x1: 562, y1: 332 };
const gate = (id, what, x0, y0, x1, y1) => {
  if (x0 < INKL.x0 || y0 < INKL.y0 || x1 > INKL.x1 || y1 > INKL.y1)
    throw new Error(`${id}: "${what}" leaks outside the ink box (${[x0, y0, x1, y1].map(n => +n.toFixed(1)).join(",")})`);
};
// full-bleed inner layer sits on the 566x336 padding box (the plate's 6px border
// is inside its 578x348 box, same as the shipped s02)
const FULL = { w: 566, h: 336 };
const layer = (id, inner) =>
  `<svg id="${id}-scene" style="position:absolute;left:0;top:0;overflow:visible" width="${FULL.w}" height="${FULL.h}" viewBox="0 0 ${FULL.w} ${FULL.h}">${inner}</svg>`;

// timeline helpers: every one emits tl.fromTo with absolute seconds
// Idle loops follow the SHIPPED pattern (lib pulse / every shipped part): fromTo
// + yoyo + a BUILD-TIME finite repeat count that ends before the exit wipe, not
// repeat:-1 (hyperframes check warns that infinite repeats fight the finite seek
// window). ODD leg counts so the yoyo lands back on the rest state.
let END = Infinity;                                          // exitAt(D) of the part building
const ylr = (d, t) => {                                      // "yoyo:true,repeat:N," legs fit [t, END]
  let n = Math.max(1, Math.floor((END - t) / d) - 1);
  if (n % 2 === 0) n -= 1;
  return `yoyo:true,repeat:${Math.max(1, n)},`;
};
const ft = (sel, from, to, t, d, ease, ir, extra = "") =>
  `tl.fromTo(${J(sel)},{${from}},{${to},duration:${f3(d)},ease:${J(ease)},${extra}immediateRender:${ir}},${f3(t)});\n`;
const appear = (sel, t, d = 0.3, to = 1) => ft(sel, "opacity:0", `opacity:${to}`, t, d, "power2.out", true);
const fadeTo = (sel, t, from, to, d = 0.3) => ft(sel, `opacity:${from}`, `opacity:${to}`, t, d, "power2.inOut", false);
const idle = (sel, prop, a, b, t, d, ease = "sine.inOut") =>
  ft(sel, `${prop}:${a}`, `${prop}:${b}`, t, d, ease, false, ylr(d, t));
const idleAttr = (sel, attr, a, b, t, d, ease = "sine.inOut") =>
  `tl.fromTo(${J(sel)},{attr:{${attr}:${a}}},{attr:{${attr}:${b}},duration:${f3(d)},${ylr(d, t)}ease:${J(ease)},immediateRender:false},${f3(t)});\n`;
// SVG rotation about a user-space joint (svgOrigin, never transformOrigin on svg parts)
const spin = (sel, ox, oy, from, to, t, d, ease = "power2.inOut", extra = "") =>
  `tl.fromTo(${J(sel)},{rotation:${from},svgOrigin:"${ox} ${oy}"},{rotation:${to},svgOrigin:"${ox} ${oy}",duration:${f3(d)},ease:${J(ease)},${extra}immediateRender:false},${f3(t)});\n`;
// div rotation about a px pivot of a SIZED wrapper (transformOrigin is legal there)
const divRot = (sel, ox, oy, from, to, t, d, ease = "power2.inOut", extra = "") =>
  `tl.fromTo(${J(sel)},{rotation:${from}},{rotation:${to},duration:${f3(d)},ease:${J(ease)},transformOrigin:"${ox}px ${oy}px",${extra}immediateRender:false},${f3(t)});\n`;
// left-to-right wipe of a whole DIV layer (clip-path on a div is dependable; on a
// bare <path> the reference box is not, so revealed ink always gets its own div)
const reveal = (sel, t, d = 0.9) => ft(sel, `clipPath:${J("inset(0px 100% 0px 0px)")}`, `clipPath:${J("inset(0px -14px 0px 0px)")}`, t, d, "power2.inOut", false);
const setClip = (sel, t, v) => ft(sel, `clipPath:${J(v)}`, `clipPath:${J(v)}`, t, 0.001, "none", false);
const drawOn = (sel, t, d = 0.5) =>
  `tl.fromTo(${J(sel)},{strokeDashoffset:1},{strokeDashoffset:0,duration:${f3(d)},ease:"power2.out",immediateRender:false},${f3(t)});\n`;

// geometry helpers
const rotPt = ([ox, oy], deg, [x, y]) => {
  const r = deg * Math.PI / 180, dx = x - ox, dy = y - oy;
  return [ox + dx * Math.cos(r) - dy * Math.sin(r), oy + dx * Math.sin(r) + dy * Math.cos(r)];
};
// so101 rig joints in its own 220x260 user space (so101.mjs doc comment)
const SHOULDER = [91, 188], ELBOW = [91, 84], TIP = [204, 83];
// tip of the gripper after (upper-arm deg about the shoulder, forearm deg about elbow)
const armTip = (uDeg, fDeg, scale = 0.5) => {
  const p = rotPt(ELBOW, fDeg, rotPt(SHOULDER, uDeg, TIP));
  return [p[0] * scale, p[1] * scale];
};

// a dashed ghost so101: the shipped so101() drawing with a dash pattern on strokes
const ghostArm = (id, x, y, scale, F = C.ink) => {
  const w = Math.round(220 * scale), h = Math.round(260 * scale);
  return `<div id="${id}-arm" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px">`
    + `<div style="width:100%;height:100%;transform:scale(${scale});transform-origin:top left">`
    + so101(id, 0, 0, false, F, 4).replace(/stroke-width="/g, 'stroke-dasharray="6 7" stroke-width="')
    + `</div></div>`;
};
// a small solid so101 in a sized wrapper (rotatable groups: #id-u / #id-f)
const smallArm = (id, x, y, scale = 0.5) => {
  const w = Math.round(220 * scale), h = Math.round(260 * scale);
  return `<div id="${id}-arm" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px">`
    + `<div style="width:100%;height:100%;transform:scale(${scale});transform-origin:top left">`
    + so101(id, 0, 0, false, C.ink, 4) + `</div></div>`;
};
// kit icFlag in a wrapper. The cloth is the SECOND path (the first is the pole).
const flagAt = (id, x, y, w, op = 1) =>
  `<div id="${id}-flag" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${w}px;color:${C.ink};opacity:${op}">`
  + `<div style="width:100%;height:100%">${icFlag(id + "-flg")}</div></div>`;
const flutter = (id, t) => { const d = 0.6; return spin(`#${id}-flg path:nth-of-type(2)`, 18, 10, -4, 4, t, d, "sine.inOut", ylr(d, t)); };

// ================================================================ r01  DRIFT
// A dashed ghost so101 traces a dashed path toward a flag. Predicted steps nudge
// further off-line until the path wanders PAST the flag (a miss); on the last cue
// the old path fades and the clean loop redraws. Motion stays alive all 15s.
{
  const id = "r01", D = Dv(id), INK = C.ink; END = exitAt(D);
  const [cPath, cDrift, cRedraw] = cuesRel(id);          // 0.500  7.610  12.630
  const SC = 0.42, AW = Math.round(220 * SC), AH = Math.round(260 * SC);
  const REST = [22, 176];                                  // ghost arm wrapper (plate-local)

  // ---- the dashed path: 5 nodes over 4 quad segments, k = perpendicular offset
  const P0 = [40, 292], P4 = [452, 214];
  const dx = P4[0] - P0[0], dy = P4[1] - P0[1], len = Math.hypot(dx, dy);
  const NRM = [dy / len, -dx / len];
  const FS = [0, 0.25, 0.5, 0.75, 1];
  const node = (i, k) => [P0[0] + dx * FS[i] + NRM[0] * k * 8, P0[1] + dy * FS[i] + NRM[1] * k * 8];
  const build = ks => {
    let d = `M${node(0, ks[0]).map(f1).join(",")}`;
    for (let i = 0; i < 4; i++) {
      const a = node(i, ks[i]), b = node(i + 1, ks[i + 1]);
      const cx = (a[0] + b[0]) / 2 + NRM[0] * ks[i] * 12, cy = (a[1] + b[1]) / 2 + NRM[1] * ks[i] * 12;
      d += ` Q${f1(cx)},${f1(cy)} ${f1(b[0])},${f1(b[1])}`;
    }
    return d;
  };
  const qPoint = (i, k, u) => {                            // evaluate segment i
    const a = node(i, k), b = node(i + 1, k);
    const cx = (a[0] + b[0]) / 2 + NRM[0] * k * 12, cy = (a[1] + b[1]) / 2 + NRM[1] * k * 12;
    return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * cx + u ** 2 * b[0],
            (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * cy + u ** 2 * b[1]];
  };
  const at = (f, ks) => { let i = 0; while (i < 3 && f > FS[i + 1]) i++; return qPoint(i, ks[i], (f - FS[i]) / (FS[i + 1] - FS[i])); };
  const KC = [0.3, 0.6, -0.5, 0.9, 0];                     // on-line predictions
  const KD = [0.4, 2.4, 4.4, 5.6, 6.7];                    // each step nudges further off
  const CLEAN = build(KC), DRIFT = build(KD);
  if (CLEAN.replace(/-\d/g, "#") === DRIFT.replace(/-\d/g, "#") || CLEAN === DRIFT)
    throw new Error("r01: clean and drift path strings must differ in shape");
  const FR = [0.2, 0.4, 0.6, 0.8, 1];
  const MC = FR.map(f => at(f, KC)), MD = FR.map(f => at(f, KD));
  const stepDev = FR.map((f, i) => Math.hypot(MD[i][0] - MC[i][0], MD[i][1] - MC[i][1]));
  if (Math.min(...stepDev.slice(1)) < 20) throw new Error(`r01: drift step divergence ${stepDev.map(d => d.toFixed(0))} below 20px`);

  const FLG = [470, 196];
  gate(id, "flag", FLG[0], FLG[1], FLG[0] + 40, FLG[1] + 40);
  gate(id, "ghost arm rest", REST[0], REST[1], REST[0] + AW, REST[1] + AH);
  gate(id, "path clean", Math.min(...MC.map(p => p[0])) - 10, Math.min(...MC.map(p => p[1])) - 10,
       Math.max(...MC.map(p => p[0])) + 10, Math.max(...MC.map(p => p[1])) + 10);
  gate(id, "path drift", Math.min(...MD.map(p => p[0])) - 10, Math.min(...MD.map(p => p[1])) - 10,
       Math.max(...MD.map(p => p[0])) + 10, Math.max(...MD.map(p => p[1])) + 10);
  // the arm stands with its base centred on a path point (base centre in its box)
  const STAND = [38, 101];
  const W = p => [p[0] - STAND[0], p[1] - STAND[1]];
  MC.concat(MD).forEach((p, i) => gate(id, `arm visit ${i}`, W(p)[0], W(p)[1], W(p)[0] + AW, W(p)[1] + AH));

  const marks = MC.map(([x, y], i) =>
    `<circle id="${id}-mk${i}" cx="${f1(x)}" cy="${f1(y)}" r="6.5" fill="none" stroke="${C.accent}" stroke-width="3" stroke-dasharray="4 4" opacity="0"/>`).join("");

  const body = `
<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:1310px;top:136px;width:578px;height:348px">
  <div id="${id}-drift" style="position:absolute;left:0;top:0;width:${FULL.w}px;height:${FULL.h}px">
    <div id="${id}-pathclip" style="position:absolute;left:0;top:0;width:${FULL.w}px;height:${FULL.h}px;clip-path:inset(0px 100% 0px 0px)">
      ${layer(id + "-p", `<path id="${id}-path" d="${CLEAN}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-dasharray="10 10" stroke-linecap="round" stroke-opacity="0.9"/>`)}
    </div>
    ${layer(id + "-m", marks)}
  </div>
  ${ghostArm(id + "-g", REST[0], REST[1], SC, INK)}
  ${flagAt(id, FLG[0], FLG[1], 40)}
</div>`;

  let js = wipeUp(`#${id}`, 0);
  const ARM = `#${id}-g-arm`;
  // GSAP x/y on the arm wrapper are TRANSFORMS on top of the CSS left/top at REST,
  // so walk targets are home-relative (measured-gate fix 2026-12-10: passing plate
  // coords absolute rendered the arm 176px low, ink at y526 on the lit bulb).
  const walk = (from, to, t) => ft(ARM,
    `x:${f1(from[0] - REST[0])},y:${f1(from[1] - REST[1])}`,
    `x:${f1(to[0] - REST[0])},y:${f1(to[1] - REST[1])}`, t, 0.34, "power2.inOut", false);
  // cue 1 (rel 0.50): the dashed path reveals L->R, predicted step markers pop along
  // it, the ghost arm walks the predictions.
  js += reveal(`#${id}-pathclip`, cPath, 0.95);
  MC.forEach((_, i) => { js += appear(`#${id}-mk${i}`, cPath + 0.2 + i * 0.14, 0.25); });
  js += walk(REST, W(MC[1]), cPath + 0.45);
  js += walk(W(MC[1]), W(MC[2]), cPath + 0.8);
  js += walk(W(MC[2]), W(MC[3]), cPath + 1.15);
  js += walk(W(MC[3]), W(MC[4]), cPath + 1.5);
  // IDLE (covers every gap to the exit): marching dashes, marker bob, flag flutter,
  // a slow sway on the standing arm.
  js += idle(`#${id}-path`, "strokeDashoffset", 0, -20, cPath + 1.2, 0.9, "none");
  MC.forEach((_, i) => { js += idleAttr(`#${id}-mk${i}`, "cy", +f1(MC[i][1]), +(MC[i][1] + 1.8).toFixed(1), cPath + 2.0 + i * 0.18, 0.95); });
  js += flutter(id, cPath + 0.6);
  js += divRot(ARM, 40, 101, 0, 2.2, cPath + 2.6, 1.5, "sine.inOut", ylr(1.5, cPath + 2.6));
  // cue 2 (rel 7.61): DRIFT. Every predicted step nudges further off-line (the last
  // lands ${Math.round(stepDev[4])}px off), and the arm follows the wandering path.
  js += ft(`#${id}-path`, `attr:{d:"${CLEAN}"}`, `attr:{d:"${DRIFT}"}`, cDrift, 1.2, "power2.inOut", false);
  MC.forEach((p, i) => {
    const to = [MD[i][0] - p[0], MD[i][1] - p[1]];
    js += ft(`#${id}-mk${i}`, "x:0", `x:${f1(to[0])}`, cDrift + 0.05 + i * 0.15, 0.5, "power2.out", false);
  });
  js += walk(W(MC[4]), W(MD[1]), cDrift + 0.9);
  js += walk(W(MD[1]), W(MD[3]), cDrift + 1.35);
  js += walk(W(MD[3]), W(MD[4]), cDrift + 1.8);
  // cue 3 (rel 12.63): the old path fades out, resets clean and REDRAWS; markers and
  // the arm snap home while hidden, then the loop runs again into the exit.
  js += fadeTo(`#${id}-drift`, cRedraw, 1, 0, 0.26);
  js += setClip(`#${id}-pathclip`, cRedraw + 0.2, "inset(0px 100% 0px 0px)");
  js += ft(`#${id}-path`, `attr:{d:"${CLEAN}"}`, `attr:{d:"${CLEAN}"}`, cRedraw + 0.2, 0.001, "none", false);
  MC.forEach((_, i) => { js += ft(`#${id}-mk${i}`, "x:0", "x:0", cRedraw + 0.2, 0.001, "none", false); });
  js += ft(ARM, `x:${f1(W(MD[4])[0] - REST[0])},y:${f1(W(MD[4])[1] - REST[1])}`, "x:0,y:0", cRedraw + 0.05, 0.4, "power2.in", false);
  js += fadeTo(`#${id}-drift`, cRedraw + 0.34, 0, 1, 0.001);
  js += reveal(`#${id}-pathclip`, cRedraw + 0.38, 0.85);
  MC.forEach((_, i) => { js += appear(`#${id}-mk${i}`, cRedraw + 0.55 + i * 0.13, 0.22); });
  js += walk(REST, W(MC[2]), cRedraw + 0.65);
  js += walk(W(MC[2]), W(MC[4]), cRedraw + 1.1);
  js += wipeDown(`#${id}`, exitAt(D));
  emit(id, D, body, js);
}

// ==================================================== r02  ONE ACTION vs CHUNK n
// LEFT: one so101 takes ONE pebble-step (pebble lifts, arm moves it) then topples
// about its base. RIGHT: a bracket scoops 100 arrows at once and surges to a flag
// while the arm strides the burst. Idle across the 7s/7s/21s gaps.
{
  const id = "r02", D = Dv(id), INK = C.ink; END = exitAt(D);
  const [cStep, cTopple, cScoop, cHold, cBurst, cFlag] = cuesRel(id);  // .50 5.38 11.03 18.00 39.05 45.07

  // ---- LEFT half (plate-local) ----------------------------------------------
  const LW = { x: 22, y: 162, w: 150, h: 140 };            // topple wrapper (pivot at base)
  const PIV = [45, 121];                                    // base bottom centre, wrapper px
  gate(id, "left arm", LW.x + 16, LW.y + 30, LW.x + 110, LW.y + 125);
  gate(id, "left arm toppled", LW.x, LW.y + 90, LW.x + 160, LW.y + 132);
  const LGS = { x: 168, y: 268, s: 28 };                    // left dashed ghost step
  gate(id, "left ghost step", LGS.x, LGS.y, LGS.x + LGS.s, LGS.y + LGS.s);
  const DIV = 218;                                          // faint divider between halves
  // pebble poses ride the gripper tip (nested shoulder/elbow rotations)
  const POSE = { rest: [0, 0], grab: [0, 40], lift: [26, -18], carry: [26, -6], set: [26, 34] };
  const TIPAT = k => armTip(POSE[k][0], POSE[k][1], 0.5);
  const PS = 16;
  const pebAt = k => { const t = TIPAT(k); return { x: t[0] - PS / 2, y: t[1] - PS / 2 }; };
  const P0 = pebAt("grab"), P1 = pebAt("lift"), P2 = pebAt("set");
  [["grab", P0], ["lift", P1], ["set", P2]].forEach(([n, p]) =>
    gate(id, `pebble ${n}`, LW.x + p.x, LW.y + p.y, LW.x + p.x + PS, LW.y + p.y + PS));
  gate(id, "left arm carried", LW.x + 16, LW.y + 18, LW.x + 132, LW.y + 125);

  // ---- RIGHT half -----------------------------------------------------------
  const ENV = { x: 300, y: 108, w: 118, h: 150 };           // bracket envelope
  gate(id, "envelope", ENV.x - 4, ENV.y - 4, ENV.x + ENV.w + 4, ENV.y + ENV.h + 4);
  const SURGE = 24;
  gate(id, "surged envelope", ENV.x + SURGE - 4, ENV.y - 4, ENV.x + ENV.w + SURGE + 4, ENV.y + ENV.h + 4);
  const RW = { x: 436, y: 196 }, RSC = 0.5, RWs = [Math.round(220 * RSC), Math.round(260 * RSC)];
  gate(id, "right arm", RW.x + 16, RW.y + 30, RW.x + 110, RW.y + 125);
  const RGS = [314, 342, 370, 398].map(x => ({ x, y: 228, s: 18 }));   // inside the envelope
  RGS.forEach((g, i) => gate(id, `right ghost step ${i}`, ENV.x, ENV.y, g.x + g.s, g.y + g.s));
  const FLG = [498, 106];
  gate(id, "flag", FLG[0], FLG[1], FLG[0] + 42, FLG[1] + 42);

  // 100 arrows, seeded at build time, scattered inside the envelope above the steps
  const rnd = rng(50226);
  const EX0 = ENV.x + 14, EX1 = ENV.x + ENV.w - 14, EY0 = ENV.y + 18, EY1 = 214;
  const arrows = [];
  for (let i = 0; i < 100; i++) {
    const x = EX0 + rnd() * (EX1 - EX0), y = EY0 + rnd() * (EY1 - EY0);
    const tx = ENV.x + ENV.w / 2 + (rnd() - 0.5) * 28, ty = ENV.y + ENV.h / 2 + (rnd() - 0.5) * 40;
    arrows.push({ x, y, tx, ty });
  }
  arrows.forEach(a => gate(id, "arrow", a.x - 5, a.y - 5, a.x + 5, a.y + 5));
  const arrowSvg = arrows.map((a, i) =>
    `<path id="${id}-ar${i}" d="M${f1(a.x - 4)},${f1(a.y - 4)} L${f1(a.x)},${f1(a.y)} L${f1(a.x - 4)},${f1(a.y + 4)}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>`).join("");
  const gsSvg = RGS.map((g, i) =>
    `<rect id="${id}-gs${i}" x="${g.x}" y="${g.y}" width="${g.s}" height="${g.s}" rx="5" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="5 5" opacity="0.85"/>`).join("");

  const body = `
<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:1310px;top:136px;width:578px;height:348px">
  ${layer(id + "-b", `<line x1="${DIV}" y1="46" x2="${DIV}" y2="300" stroke="${C.muted}" stroke-width="2" stroke-dasharray="2 10" stroke-opacity="0.5" stroke-linecap="round"/>
    <rect id="${id}-lgs" x="${LGS.x}" y="${LGS.y}" width="${LGS.s}" height="${LGS.s}" rx="7" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="5 5" opacity="0.8"/>`)}
  <div id="${id}-lw" style="position:absolute;left:${LW.x}px;top:${LW.y}px;width:${LW.w}px;height:${LW.h}px">
    <div style="width:110px;height:130px;transform:scale(0.5);transform-origin:top left">${so101(id + "-L", 0, 0, false, INK, 4)}</div>
    <svg style="position:absolute;left:0;top:0;overflow:visible" width="${LW.w}" height="${LW.h}" viewBox="0 0 ${LW.w} ${LW.h}">
      <rect id="${id}-pebble" x="${f1(P0.x)}" y="${f1(P0.y)}" width="${PS}" height="${PS}" rx="3" fill="${INK}"/>
    </svg>
  </div>
  <div id="${id}-envw" style="position:absolute;left:0;top:0;width:${FULL.w}px;height:${FULL.h}px">
    ${layer(id + "-e", `<g id="${id}-env">
      <rect id="${id}-envbox" x="${ENV.x}" y="${ENV.y}" width="${ENV.w}" height="${ENV.h}" rx="16" fill="none" stroke="${INK}" stroke-width="1.5" stroke-opacity="0.28"/>
      <g id="${id}-brk" transform="translate(${ENV.x + 6},${ENV.y + 4}) scale(1.5,2.2)" color="${INK}">
        ${icBracket(id + "-bk").replace("<svg ", '<svg width="64" height="64" ')}
      </g>
      ${gsSvg}
      <g id="${id}-arrows" color="${C.accent}">${arrowSvg}</g>
    </g>`)}
  </div>
  ${smallArm(id + "-R", RW.x, RW.y, RSC)}
  ${flagAt(id, FLG[0], FLG[1], 42, 0.3)}
</div>`;

  let js = wipeUp(`#${id}`, 0);
  // ---- LEFT, cue 1 (rel 0.50): ONE pebble-step, nothing repeated. Forearm down to
  // the pebble, lift, carry forward, set it down ahead, arm returns to rest.
  js += spin(`#${id}-L-f`, ELBOW[0], ELBOW[1], 0, 40, cStep, 0.45, "power2.out");
  js += spin(`#${id}-L-u`, SHOULDER[0], SHOULDER[1], 0, 26, cStep + 0.5, 0.45, "power2.inOut");
  js += spin(`#${id}-L-f`, ELBOW[0], ELBOW[1], 40, -18, cStep + 0.55, 0.5, "power2.out");
  const pw = (from, to, t, d, ease = "power2.inOut") =>
    ft(`#${id}-pebble`, `attr:{x:${f1(from.x)},y:${f1(from.y)}}`, `attr:{x:${f1(to.x)},y:${f1(to.y)}}`, t, d, ease, false);
  js += pw(P0, P1, cStep + 0.62, 0.5, "power2.out");
  js += spin(`#${id}-L-f`, ELBOW[0], ELBOW[1], -18, -6, cStep + 1.25, 0.4, "power2.inOut");
  js += pw(P1, { x: (P1.x + P2.x) / 2, y: (P1.y + P2.y) / 2 - 4 }, cStep + 1.28, 0.4);
  js += spin(`#${id}-L-f`, ELBOW[0], ELBOW[1], -6, 34, cStep + 1.8, 0.5, "power2.inOut");
  js += pw({ x: (P1.x + P2.x) / 2, y: (P1.y + P2.y) / 2 - 4 }, P2, cStep + 1.85, 0.5);
  js += spin(`#${id}-L-f`, ELBOW[0], ELBOW[1], 34, 0, cStep + 2.5, 0.5, "power2.inOut");
  js += spin(`#${id}-L-u`, SHOULDER[0], SHOULDER[1], 26, 0, cStep + 2.5, 0.5, "power2.inOut");
  js += ft(`#${id}-pebble`, `attr:{y:${f1(P2.y)}}`, `attr:{y:${f1(P2.y + 2)}}`, cStep + 3.1, 0.1, "power1.in", false);
  js += ft(`#${id}-pebble`, `attr:{y:${f1(P2.y + 2)}}`, `attr:{y:${f1(P2.y)}}`, cStep + 3.21, 0.24, "elastic.out(1,0.5)", false);
  // ---- LEFT, cue 2 (rel 5.38): TOPPLE about the base (svgOrigin is illegal on a
  // div; the wrapper is sized, so a px transformOrigin is the right tool here).
  js += divRot(`#${id}-lw`, PIV[0], PIV[1], 0, 78, cTopple, 0.5, "power2.in");
  js += divRot(`#${id}-lw`, PIV[0], PIV[1], 78, 72, cTopple + 0.5, 0.16, "sine.out");
  js += divRot(`#${id}-lw`, PIV[0], PIV[1], 72, 76, cTopple + 0.66, 0.14, "sine.inOut");
  js += divRot(`#${id}-lw`, PIV[0], PIV[1], 76, 74.5, cTopple + 0.8, 0.14, "sine.inOut");
  // ---- RIGHT, cue 3 (rel 11.03): the bracket scoops 100 arrows at once.
  arrows.forEach((_, i) => { js += appear(`#${id}-ar${i}`, cScoop + (i % 25) * 0.05 + ((i / 25) | 0) * 0.035, 0.3); });
  // ---- IDLE across the 7s / 7s / 21s gaps: the envelope breathes, the dashed ghost
  // steps drift 1-2px, the flag flutters, the arrows breathe, the arm sways.
  js += idle(`#${id}-env`, "scaleY", 1, 1.02, cScoop + 1.6, 2.7);
  RGS.forEach((_, i) => { js += idle(`#${id}-gs${i}`, "y", 0, 1.2 + 0.4 * (i % 3), cScoop + 2 + i * 0.3, 1.9 + 0.35 * i); });
  js += idle(`#${id}-lgs`, "y", 0, 1.6, cTopple + 1.4, 2.3);
  js += flutter(id, cTopple + 1.2);
  js += divRot(`#${id}-R-arm`, 45, 121, 0, 1.8, cHold, 2.1, "sine.inOut", ylr(2.1, cHold));
  js += fadeTo(`#${id}-arrows`, cHold, 1, 0.82, 1.3);
  js += fadeTo(`#${id}-arrows`, cHold + 2.2, 0.82, 1, 1.3);
  // ---- RIGHT, cue 5 (rel 39.05): the CHUNK BURST. All 100 arrows tween from the
  // scatter into the bracket at once, then the bracket surges right and the arm
  // strides the burst toward the flag.
  arrows.forEach((a, i) => {
    js += ft(`#${id}-ar${i}`, "x:0,y:0", `x:${f1(a.tx - a.x)},y:${f1(a.ty - a.y)}`, cBurst + (i % 20) * 0.022, 0.6, "power2.inOut", false);
  });
  js += ft(`#${id}-envw`, "x:0", `x:${SURGE}`, cBurst + 0.85, 0.9, "power3.inOut", false);
  js += spin(`#${id}-R-u`, SHOULDER[0], SHOULDER[1], 0, -26, cBurst + 0.2, 0.5, "power2.out");
  js += spin(`#${id}-R-f`, ELBOW[0], ELBOW[1], 0, -16, cBurst + 0.35, 0.4, "power2.out");
  js += spin(`#${id}-R-u`, SHOULDER[0], SHOULDER[1], -26, 0, cBurst + 1.0, 0.7, "power2.inOut");
  js += spin(`#${id}-R-f`, ELBOW[0], ELBOW[1], -16, 0, cBurst + 1.15, 0.6, "power2.inOut");
  // ---- RIGHT, cue 6 (rel 45.07): the flag is reached. It comes up to full ink.
  js += fadeTo(`#${id}-flag`, cFlag, 0.3, 1, 0.25);
  js += ft(`#${id}-flag`, "scale:0.8", "scale:1", cFlag, 0.42, "back.out(2)", false);
  js += wipeDown(`#${id}`, exitAt(D));
  emit(id, D, body, js);
}

// =============================================================== v01  THE 49
// Camera corner-brackets fill with a 7x7 dot grid lighting in scan order; the 49
// counter (inverted mini panel) counts once and HOLDS. A smaller twin bracket+grid
// slides in for two cameras. A joint-angle dial adds a state vector dot. A thin
// dimension tick with end caps and no number. Idle: scan-order shimmer + needle
// micro-oscillation across the 15s and 22s gaps.
{
  // HOLD to the end (composition review 2026-12-11): v01 keeps its full composed
  // state on the LAST frame (no exit wipe: wipeDown's clip collapse left a
  // sub-pixel bottom-border row on the final frame). Loops run to the last frame.
  const id = "v01", D = Dv(id), INK = C.ink; END = +(D - 1 / 30).toFixed(3);
  const [cCam, cCount, cTwin, cDial, cTick] = cuesRel(id);   // .500 2.710 18.240 30.760 53.110
  const N = 7, CELL = 34, GS = N * CELL;                      // kit dotGrid n=7 cell=34
  const G = { x: 54, y: 62 };                                 // main grid, plate-local
  gate(id, "main grid", G.x - 12, G.y - 12, G.x + GS + 12, G.y + GS + 12);
  const CNT = { x: 470, y: 150, w: 84, h: 58 };
  gate(id, "counter", CNT.x, CNT.y, CNT.x + CNT.w, CNT.y + CNT.h);
  const DL = { x: 510, y: 262, r: 32 };
  gate(id, "dial", DL.x - DL.r - 5, DL.y - DL.r - 5, DL.x + DL.r + 5, DL.y + DL.r + 5);
  const TK = { x0: 62, x1: 300, y: 320 };
  gate(id, "tick", TK.x0, TK.y - 6, TK.x1, TK.y + 6);
  const TW = { x: 300, y: 70, s: 0.6, o: 0.6 };               // twin camera (dimmer)
  const TS = GS * TW.s;
  gate(id, "twin", TW.x - 12, TW.y - 12, TW.x + TS + 12, TW.y + TS + 12);
  if (TW.x + TS + 12 > CNT.x) throw new Error("v01: twin overlaps the counter panel");

  const arm = (k, x, y, sx, sy, sw) =>
    `<path${k ? ` id="${id}-cn${k}"` : ""} d="M${f1(x + 26 * sx)},${y} L${x},${y} L${x},${f1(y + 26 * sy)}" pathLength="1" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const corners = arm(1, G.x - 8, G.y - 8, 1, 1, 4) + arm(2, G.x + GS + 8, G.y - 8, -1, 1, 4)
                + arm(3, G.x - 8, G.y + GS + 8, 1, -1, 4) + arm(4, G.x + GS + 8, G.y + GS + 8, -1, -1, 4);
  const twinCorners = arm(0, TW.x - 8, TW.y - 8, 1, 1, 5) + arm(0, TW.x + TS + 8, TW.y - 8, -1, 1, 5)
                    + arm(0, TW.x - 8, TW.y + TS + 8, 1, -1, 5) + arm(0, TW.x + TS + 8, TW.y + TS + 8, -1, -1, 5);
  const cnr = [1, 2, 3, 4].map(k => `#${id}-cn${k}`).join(",");
  // kit dotGrid ids are `${gridId}-c<row><col>` and the gridIds here are `${id}-m`
  // and `${id}-t` (lib's own grp6 note about this exact trap)
  const cellSel = i => `#${id}-m-c${((i / N) | 0)}${i % N}`;
  const tcellSel = i => `#${id}-t-c${((i / N) | 0)}${i % N}`;
  const vecDot = [DL.x + 26 * Math.sin(24 * Math.PI / 180), DL.y - 26 * Math.cos(24 * Math.PI / 180)];

  const body = `
<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:1310px;top:136px;width:578px;height:348px">
  <div style="position:absolute;left:${G.x}px;top:${G.y}px;width:${GS}px;height:${GS}px;color:${C.accent}">${dotGrid(`${id}-m`, N, CELL)}</div>
  <div id="${id}-glowclip" style="position:absolute;left:${G.x}px;top:${G.y}px;width:${GS}px;height:${GS}px;overflow:hidden;pointer-events:none">
    <div id="${id}-glow" style="position:absolute;left:-6px;top:-16px;width:${GS + 12}px;height:16px;background:${C.accent};opacity:0"></div>
  </div>
  ${layer(id + "-c", `<g id="${id}-corners" opacity="0">${corners}</g>
    <g id="${id}-dialg" opacity="0">
      <circle cx="${DL.x}" cy="${DL.y}" r="${DL.r}" fill="none" stroke="${INK}" stroke-width="3.5"/>
      <path id="${id}-needle" d="M${DL.x},${DL.y} L${DL.x},${f1(DL.y - DL.r + 7)}" fill="none" stroke="${C.accent}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${DL.x}" cy="${DL.y}" r="4" fill="${INK}"/>
      <circle id="${id}-vecdot" cx="${f1(vecDot[0])}" cy="${f1(vecDot[1])}" r="5.5" fill="${C.accent}" opacity="0"/>
    </g>`)}
  <div id="${id}-tickclip" style="position:absolute;left:0;top:0;width:${FULL.w}px;height:${FULL.h}px;clip-path:inset(0px 100% 0px 0px);opacity:0">
    ${layer(id + "-t", `<g stroke="${C.muted}" stroke-linecap="round">
      <line x1="${TK.x0}" y1="${TK.y}" x2="${TK.x1}" y2="${TK.y}" stroke-width="2.5"/>
      <line x1="${TK.x0}" y1="${TK.y - 6}" x2="${TK.x0}" y2="${TK.y + 6}" stroke-width="3"/>
      <line x1="${TK.x1}" y1="${TK.y - 6}" x2="${TK.x1}" y2="${TK.y + 6}" stroke-width="3"/>
    </g>`)}
  </div>
  <div id="${id}-twinw" data-layout-allow-overflow style="position:absolute;left:0;top:0;width:${FULL.w}px;height:${FULL.h}px;opacity:0">
    ${layer(id + "-tw", `<g stroke-opacity="${TW.o}">${twinCorners}</g>`)}
    <div style="position:absolute;left:${TW.x}px;top:${TW.y}px;width:${TS}px;height:${TS}px;color:${INK};transform:scale(${TW.s});transform-origin:top left">${dotGrid(`${id}-t`, N, CELL)}</div>
  </div>
  <div id="${id}-panel" style="position:absolute;left:${CNT.x}px;top:${CNT.y}px;opacity:0">
    ${miniPanel(`${id}-chip`, CNT.w, CNT.h)}
    <span id="${id}-num" class="disp" style="position:absolute;left:0;top:0;width:${CNT.w}px;height:${CNT.h}px;display:flex;align-items:center;justify-content:center;font-size:38px;color:${C.bg}">0</span>
  </div>
</div>`;

  let js = wipeUp(`#${id}`, 0);
  // cue 1 (rel 0.50): the four camera L-corners draw; the 7x7 grid appears dim and
  // the first 25 cells LIGHT IN SCAN ORDER (accent fill, staggered opacity per cell).
  js += ft(`#${id}-corners`, "opacity:0", "opacity:1", cCam, 0.3, "power2.out", true);
  js += drawOn(cnr, cCam + 0.05, 0.5);
  js += appear(`#${id}-m-grid`, cCam + 0.25, 0.3);
  for (let i = 0; i < 25; i++) js += ft(cellSel(i), "opacity:0.18", "opacity:0.8", cCam + 0.45 + i * 0.045, 0.3, "power2.out", false);
  // cue 2 (rel 2.71): the remaining cells light in scan order. The counter stamps and
  // counts 0 -> 49 ONCE over 0.6s, then HOLDS (proxy tween, textContent in onUpdate).
  for (let i = 25; i < 49; i++) js += ft(cellSel(i), "opacity:0.18", "opacity:0.86", cCount + (i - 25) * 0.04, 0.3, "power2.out", false);
  js += ft(`#${id}-panel`, "scale:0.6,opacity:0", "scale:1,opacity:1", cCount, 0.3, "back.out(1.8)", true);
  js += `(() => { const el = document.getElementById("${id}-num"); const o = { v: 0 };\n`
     +  `  tl.fromTo(o,{v:0},{v:49,duration:0.6,ease:"power2.out",immediateRender:false,\n`
     +  `    onUpdate: () => { el.textContent = String(Math.round(o.v)); },\n`
     +  `    onComplete: () => { el.textContent = "49"; }},${f3(cCount + 0.15)});\n})();\n`;
  // IDLE (covers the 15s and 22s gaps; composition review 2026-12-11 blocker:
  // every 1s window must move >=8000 4K px at threshold 30). The CARRIER is a
  // travelling accent glow band that sweeps the grid top to bottom: moving
  // geometry over the paper always beats the threshold (a 0.6-alpha accent band
  // over paper EB is a ~74 luma delta across 250x16 canvas px). The per-cell
  // shimmer stays as texture, but the DOM probe proved re-tweening an already
  // lit accent dot (0.88 -> 0.95) is a SUB-THRESHOLD change and carries nothing.
  {
    const t0 = cCount + 0.4;   // starts as the counter stamps: no dark gap after the entrances
    // ONE opacity fade to a constant 0.62, then ONLY y motion. Constant peak is
    // deliberate: the earlier same-period opacity yoyo parked the band near 0 at
    // every leg boundary and the 1s samples caught those dark frames (the t14
    // 2357px window). The y carrier is tuned so n whole legs land EXACTLY on the
    // last frame (v01 holds to the end): the band is never parked, and it is in
    // motion in every sampled pair from t~3.1 to the final frame.
    const n = Math.max(1, Math.round((END - t0) / 4.22));
    js += ft(`#${id}-glow`, "opacity:0", "opacity:0.62", t0, 0.3, "power2.out", true);
    js += ft(`#${id}-glow`, "y:0", `y:${GS + 16}`, t0, +((END - t0) / n).toFixed(4), "none", false, `repeat:${n - 1},`);
  }
  js += idle(`#${id}-panel`, "scale", 1, 1.05, cCount + 1.2, 2.6);
  for (let i = 0; i < 49; i++) js += idle(cellSel(i), "opacity", 0.5, 0.95, cCount + 2.4 + (i % 14) * 0.07, 0.55);
  // cue 3 (rel 18.24): a smaller twin bracket + grid (same geometry, dimmer) SLIDES IN.
  js += ft(`#${id}-twinw`, "x:160,opacity:0", "x:0,opacity:1", cTwin, 0.8, "power3.out", true);
  // twin dots at ~65% of the main grid's lit intensity (was ~40%: composition review)
  for (let i = 0; i < 49; i++) js += idle(tcellSel(i), "opacity", 0.2, 0.55, cTwin + 1.1 + (i % 14) * 0.07, 0.65);
  // cue 4 (rel 30.72): the joint-angle dial arrives, the needle swings to its angle,
  // the state vector dot lights at the needle tip, then the needle micro-oscillates.
  js += ft(`#${id}-dialg`, "opacity:0", "opacity:1", cDial, 0.35, "power2.out", true);
  js += spin(`#${id}-needle`, DL.x, DL.y, -44, 24, cDial + 0.25, 0.7, "power2.out");
  js += appear(`#${id}-vecdot`, cDial + 0.95, 0.25);
  js += spin(`#${id}-needle`, DL.x, DL.y, 24, 27.5, cDial + 1.15, 1.7, "sine.inOut", ylr(1.7, cDial + 1.15));
  // cue 5 (rel 53.07): the thin dimension tick reveals L->R, no number on it.
  js += ft(`#${id}-tickclip`, "opacity:0", "opacity:1", cTick, 0.2, "power2.out", true);
  js += reveal(`#${id}-tickclip`, cTick + 0.05, 0.6);
  // hold the full composed state on the LAST frame: no exit wipe (review fix 2;
  // wipeDown's clip collapse also left a sub-pixel bottom-border row)
  emit(id, D, body, js);
}

console.log("grp5: r01, r02, v01 emitted");
