// Group 1 builder: h01 (the STRINGS hook), x01 (flatland seal callback), x02 (DGX
// sweat test). Overlays only, transparent bg, everything inside the measured plate
// box x1310-1888 y136-484 with the 16px shadow margin (effective x1326-1872,
// y152-468, asserted at build time). Zero words except the single numeral "3" on
// x02's counter panel. No grain: style.md puts none on overlays over footage.
//
// GSAP contract: only tl.fromTo, absolute seconds, seeds at build time, svgOrigin
// for SVG rotations, .dr paths draw with strokeDashoffset 1->0 + opacity 0->1
// immediateRender:true (round caps paint a stray dot at offset 1, so the from-state
// carries opacity 0). Entrances are wipeUp at 0 (or a stamp with an opacity 0
// from-state); every exit is wipeDown at exitAt(D) so nothing hard-cuts.
import { C, emit, span, frames, panelClass, fg, wipeUp, wipeDown, exitAt, assertClear } from "./lib.mjs";
import { readFileSync } from "node:fs";
import { humanoid, humArm, humHand, humReach, humIdle } from "./hum.mjs";
import { so101 } from "./so101.mjs";
import { icClock } from "./kit.mjs";
import { sphere, being2D, spiral } from "./flatland.mjs";

const CUTSHEET = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const durOf = id => frames(id) / 30;                       // D = frames/30 exactly
const f3 = v => (+v).toFixed(3);
const cuesRel = id => { const [s] = span(id);
  return CUTSHEET.parts.find(x => x.id === id).cues.map(([a]) => +(a - s).toFixed(3)); };

// ---------------------------------------------------------------- local helpers
// draw-on for a class="dr" path (pathLength="1"). opacity comes up with the draw.
const draw = (sel, t, d = 0.5, ease = "power2.out") =>
  `tl.fromTo(${JSON.stringify(sel)},{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:1,duration:${f3(d)},ease:"${ease}",immediateRender:true},${f3(t)});\n`;
const fade = (sel, t, d = 0.3, to = 1) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0},{opacity:${to},duration:${f3(d)},ease:"power2.out",immediateRender:true},${f3(t)});\n`;
// a pulse that cannot run past the exit wipe: whole yoyo legs of `half`.
const pulse = (sel, t, half, legs) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0.5},{opacity:1,duration:${f3(half)},ease:"sine.inOut",yoyo:true,repeat:${legs - 1},immediateRender:false},${f3(t)});\n`;
// rotate an svg group about its own user-space joint (svgOrigin, never transformOrigin)
const spin = (sel, ox, oy, from, to, t, d, ease = "power2.inOut", extra = "") =>
  `tl.fromTo(${JSON.stringify(sel)},{rotation:${from},svgOrigin:"${ox} ${oy}"},{rotation:${to},svgOrigin:"${ox} ${oy}",duration:${f3(d)},ease:"${ease}",${extra}immediateRender:false},${f3(t)});\n`;
// build-time containment: the measured gate comes later, so fail HERE instead
const assertInBox = (id, pts, box, what) => {
  for (const [x, y] of pts)
    if (x < box[0] || x > box[0] + box[2] || y < box[1] || y > box[1] + box[3])
      throw new Error(`${id}: ${what} point ${(+x).toFixed(1)},${(+y).toFixed(1)} leaves the plate box ${box.join(",")}`);
};
const rotPt = ([ox, oy], deg, [x, y]) => { const r = deg * Math.PI / 180, dx = x - ox, dy = y - oy;
  return [ox + dx * Math.cos(r) - dy * Math.sin(r), oy + dx * Math.sin(r) + dy * Math.cos(r)]; };
// a wobble that hugs the line A->B and deviates +/-amp perpendicular to it, so the
// echo reads against the clean arc (amplitudes are perpendicular, >=10px by build)
const wobblePath = ([ax, ay], [bx, by], amp = 12) => {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const nx = uy, ny = -ux;                                  // left-hand normal
  const pt = (f, k) => [ax + dx * f + nx * k * amp, ay + dy * f + ny * k * amp];
  const ks = [0, 1, -1, 1, 0];
  let d = `M ${pt(0, 0).map(f3).join(",")}`;
  for (let i = 1; i < ks.length; i++) {
    const fMid = (i - 0.5) / (ks.length - 1), [mx, my] = pt(fMid, ks[i] * 2);   // quad ctrl overshoots half
    const [px, py] = pt(i / (ks.length - 1), ks[i]);
    d += ` Q ${f3(mx)},${f3(my)} ${f3(px)},${f3(py)}`;
  }
  return d;
};

// the measured plate box, minus the 16px shadow margin for the panel drop shadow
const BOX = [1326, 152, 546, 316];

// dark-plate variant of so101 (so101.mjs is frozen, so the variant is cloned
// here): ink fill with paper strokes, so the rig reads as line art on the
// inverted h01 plate instead of a solid cream silhouette on cream.
const so101Dark = (id, x, y, sw = 4) => {
  const fill = C.ink, s = `stroke="${C.bg}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  return `<svg style="position:absolute;left:${x}px;top:${y}px;overflow:visible" width="220" height="260" viewBox="0 0 220 260">
    <rect x="40" y="216" width="100" height="26" rx="6" fill="${fill}" ${s}/>
    <rect x="72" y="186" width="36" height="32" rx="6" fill="${fill}" ${s}/>
    <g id="${id}-u"><rect x="80" y="86" width="22" height="104" rx="8" fill="${fill}" ${s}/><circle cx="91" cy="188" r="10" fill="${fill}" ${s}/>
      <g id="${id}-f"><rect x="91" y="72" width="96" height="22" rx="8" fill="${fill}" ${s}/><circle cx="91" cy="84" r="10" fill="${fill}" ${s}/>
        <path d="M187,76 L206,66 M187,92 L206,100" fill="none" ${s}/></g></g></svg>`;
};

// seal variant of the flatland sphere (flatland.mjs is frozen): circle plus
// ground shadow, WITHOUT the highlight curl. The curl overlapped the circle and
// the pair read as an ink digit "9" inside the seal at delivery scale
// (composition review, x01 finding 6).
// rounded clone of lib.mjs wipeDown (frozen): the lib version computes the
// second tween start as t + d in float, and for h01's exit that lands 1e-15
// past the first tween's end, which the HyperFrames overlap check reports as a
// zero-width tween collision. Rounding the start to the ms kills the epsilon.
const wipeDownR = (sel, t) => `tl.fromTo(${JSON.stringify(sel)},{clipPath:"inset(-90px -90px -110px -90px)"},{clipPath:"inset(100% 0px 0px 0px)",duration:0.3,ease:"power2.in",immediateRender:false},${t});
tl.fromTo(${JSON.stringify(sel)},{opacity:1},{opacity:0,duration:0.2,immediateRender:false},${(+t + 0.299).toFixed(3)});
`;

// finding 6: flatland's spiral at 30px read as the digit 9 (two fat turns).
// A finer local clone: 2.75 turns at 1.6 stroke on a 40px box.
const sealSpiral = (id, s = 40) => {
  const pts = [];
  for (let i = 0; i <= 66; i++) {
    const a = (i / 66) * Math.PI * 5.5, r = 2.5 + (i / 66) * 15;
    pts.push(`${(20 + r * Math.cos(a)).toFixed(2)},${(20 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `<svg id="${id}" viewBox="0 0 40 40" width="${s}" height="${s}" style="overflow:visible"><path d="M${pts.join(" L")}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
};

const sealSphere = (id, d = 46) => `<svg id="${id}" viewBox="-20 -20 ${d + 40} ${d + 60}" width="${d + 40}" height="${d + 80}" style="overflow:visible">
  <ellipse id="${id}-shadow" cx="${d / 2}" cy="${d + 16}" rx="${d * 0.42}" ry="9" fill="currentColor" opacity="0.18"/>
  <circle id="${id}-sph" cx="${d / 2}" cy="${d / 2}" r="${d / 2 - 8}" fill="none" stroke="currentColor" stroke-width="6"/>
</svg>`;

// ============================================================ h01  THE STRINGS
{
  const id = "h01", D = durOf(id);
  const [cStrings, cArc, cFollow, cSlip] = cuesRel(id);
  // the LEAD DECISION override: h01 runs the inverted plate (92% ink, 6px border,
  // tightened drop shadow), so the foreground is paper and the rig art is ink fill
  // with paper strokes, not the panelClass default.
  const INK = C.bg;
  const PLATE = { x: BOX[0], y: BOX[1], w: BOX[2], h: BOX[3] };
  const loc = ([x, y]) => [x - PLATE.x, y - PLATE.y];            // canvas -> plate local

  const HUM_POS = { left: 1344, top: 176, scale: 0.52 };
  const SO = { x: 1612, y: 190 };                                  // so101 svg origin, canvas px
  const u2c = ([x, y]) => [HUM_POS.left + x * HUM_POS.scale, HUM_POS.top + y * HUM_POS.scale];

  // the free hand's poses along the arc, solved by IK in the humanoid's 240x520 space
  const P0 = { a: 0, b: 0, g: 0.25 };
  const P1 = humReach("R", [205, 300], P0);
  const P2 = humReach("R", [240, 252], P1);
  const P3 = humReach("R", [292, 176], P2);
  const SLIP = humReach("R", [292, 214], P3);
  const H0 = u2c(humHand("R", P0)), H1 = u2c(humHand("R", P1)),
        H2 = u2c(humHand("R", P2)), H3 = u2c(humHand("R", P3)),
        HS = u2c(humHand("R", SLIP));

  // the rig's joints in canvas px. so101 user space: shoulder [91,188], elbow
  // [91,84], gripper tips about [204,83].
  const ELBOW = [SO.x + 91, SO.y + 84];
  const TIP0 = [SO.x + 204, SO.y + 83];
  const LIFT = -38;                                     // elbow deg that lifts the tip onto the arc
  const TIPL = rotPt(ELBOW, LIFT, TIP0);
  const TIPM = rotPt(ELBOW, LIFT / 2, TIP0);

  const L0 = loc(H0), L1 = loc(H1), L2 = loc(H2), L3 = loc(H3), LS = loc(HS),
        L0B = [L0[0], L0[1] + 8],
        LE = loc(ELBOW), LT0 = loc(TIP0), LTM = loc(TIPM), LTL = loc(TIPL);

  const arcD = `M ${f3(L0[0])},${f3(L0[1])} C ${f3(L0[0] + 16)},${f3(L0[1] - 32)} `
             + `${f3(L3[0] - 22)},${f3(L3[1] - 22)} ${f3(L3[0])},${f3(L3[1])}`;
  // the slip echo: the same sweep, wobbled. Perpendicular deviation peaks at
  // ~12-24px off the clean arc, above the 10px readability floor.
  const wobD = wobblePath(L2, L3, 12);

  // Two strings, each a thin accent core (3px) over a wider low-alpha twin for the
  // glow. The checker counts ANY two attr tweens on one element as overlapping, even
  // on different attrs, so each string gets exactly one tweened property:
  // s1 (gripper -> elbow) never moves its elbow end, so it is a <line> with only
  // x1/y1 tweened. s2 (gripper -> tip) moves BOTH ends, so it is a <path> whose whole
  // d is patched by one tween at a time. Scheduling keeps s2's d tweens disjoint:
  // the hand finishes its two follow legs before the tip lift starts.
  const seg = (a, b) => `M ${f3(a[0])},${f3(a[1])} L ${f3(b[0])},${f3(b[1])}`;
  const glowCore = `<path fill="none" stroke="${C.accent}" stroke-width="3" stroke-linecap="round"/>`;
  const glowTwin = `<path fill="none" stroke="${C.accent}" stroke-width="8" stroke-opacity="0.38" stroke-linecap="round"/>`;
  const str1 = { x: L0[0], y: L0[1] };
  const moveHand = (t, d, to, ease = "power2.inOut") => {
    const A = { x1: +str1.x, y1: +str1.y }, B = { x1: +to[0], y1: +to[1] };
    str1.x = to[0]; str1.y = to[1];
    return ["#h01-s1", "#h01-s1-g"].map(sel =>
      `tl.fromTo(${JSON.stringify(sel)},{attr:${JSON.stringify(A)}},{attr:${JSON.stringify(B)},duration:${f3(d)},ease:"${ease}",immediateRender:false},${f3(t)});\n`).join("");
  };
  const s2 = { a: L0B, b: LT0 };
  const moveBoth = (t, d, patch, ease = "power2.inOut") => {
    const A = seg(s2.a, s2.b);
    if (patch.a) s2.a = [patch.a[0], patch.a[1] + 8];
    if (patch.b) s2.b = patch.b;
    const B = seg(s2.a, s2.b);
    return ["#h01-s2", "#h01-s2-g"].map(sel =>
      `tl.fromTo(${JSON.stringify(sel)},{attr:${JSON.stringify({ d: A })}},{attr:${JSON.stringify({ d: B })},duration:${f3(d)},ease:"${ease}",immediateRender:false},${f3(t)});\n`).join("");
  };

  const body = `
<div id="${id}" style="position:absolute;left:${PLATE.x}px;top:${PLATE.y}px;width:${PLATE.w}px;height:${PLATE.h}px;overflow:hidden;background:${C.ink}EB;border:6px solid ${C.bg};box-shadow:0 12px 24px -14px rgba(0,0,0,.50);color:${C.bg};border-radius:4px">
  <svg id="${id}-ink" data-layout-allow-overflow style="position:absolute;left:0;top:0;overflow:visible" width="${PLATE.w}" height="${PLATE.h}" viewBox="0 0 ${PLATE.w} ${PLATE.h}">
    <path id="${id}-arc" class="dr" d="${arcD}" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="4" stroke-linecap="round" opacity="0"/>
    <path id="${id}-wob" class="dr" d="${wobD}" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="3.5" stroke-linecap="round" opacity="0"/>
  </svg>
  <svg id="${id}-str" data-layout-allow-overflow style="position:absolute;left:0;top:0;overflow:visible" width="${PLATE.w}" height="${PLATE.h}" viewBox="0 0 ${PLATE.w} ${PLATE.h}">
    <g id="${id}-strings" opacity="0">
      <line id="h01-s1-g" x1="${f3(L0[0])}" y1="${f3(L0[1])}" x2="${f3(LE[0])}" y2="${f3(LE[1])}" stroke="${C.accent}" stroke-width="8" stroke-opacity="0.38" stroke-linecap="round"/>
      <line id="h01-s1" x1="${f3(L0[0])}" y1="${f3(L0[1])}" x2="${f3(LE[0])}" y2="${f3(LE[1])}" stroke="${C.accent}" stroke-width="3" stroke-linecap="round"/>
      <path id="h01-s2-g" d="${seg(L0B, LT0)}" fill="none" stroke="${C.accent}" stroke-width="8" stroke-opacity="0.38" stroke-linecap="round"/>
      <path id="h01-s2" d="${seg(L0B, LT0)}" fill="none" stroke="${C.accent}" stroke-width="3" stroke-linecap="round"/>
    </g>
  </svg>
  <div data-layout-allow-orbit style="position:absolute;left:${SO.x - PLATE.x}px;top:${SO.y - PLATE.y}px;width:220px;height:260px">
    ${so101Dark("h01-so", 0, 0, 4)}
  </div>
  ${humanoid("h01-hum", HUM_POS.left - PLATE.x, HUM_POS.top - PLATE.y, HUM_POS.scale, { fill: C.ink, visor: C.bg, sw: 8 })}
</div>`;

  // gates: the puppet and the rig never touch, and nothing leaves the plate box
  assertClear(id, [
    { t: "humanoid", x0: HUM_POS.left, x1: HUM_POS.left + 240 * HUM_POS.scale, y0: HUM_POS.top, y1: HUM_POS.top + 520 * HUM_POS.scale },
    { t: "so101", x0: SO.x, x1: SO.x + 206, y0: SO.y + 60, y1: SO.y + 244 },
  ], 8);
  assertInBox(id, [H0, H1, H2, H3, HS, ELBOW, TIP0, TIPL, TIPM], BOX, "string/hand");
  assertInBox(id, [[HUM_POS.left, HUM_POS.top], [HUM_POS.left + 240 * HUM_POS.scale, HUM_POS.top + 520 * HUM_POS.scale],
                   [SO.x, SO.y], [SO.x + 220, SO.y + 260]], BOX, "artwork");

  let js = "";
  js += wipeUp(`#${id}`, 0);
  // beat 1 (rel 0.32): the strings appear, taut from the resting gripper to the
  // joints. Before that window they are not merely transparent but unrendered
  // (visibility), so a stale seed line can never paint as a stray blob (review
  // finding 3). After the slip they hide again for the same reason.
  js += `tl.fromTo("#${id}-strings",{visibility:"hidden"},{visibility:"visible",duration:0.001,immediateRender:true},0);\n`;
  js += fade(`#${id}-strings`, cStrings, 0.3);
  // the puppet never goes pixel-frozen after its settle pose: a slow breath
  // sway runs on the wrapper until one yoyo leg before the exit (rel 11.71).
  js += `tl.fromTo("#${id}-hum",{y:0},{y:1.2,duration:0.55,ease:"sine.inOut",yoyo:true,repeat:17,immediateRender:false},${f3(cArc - 0.25)});\n`;
  // beat 2 (rel 2.28): the free hand skims the arc while the arc is sketched in
  js += humIdle("h01-hum", 0, cArc - 0.25, 2.5);                  // settle, then pose
  js += draw(`#${id}-arc`, cArc, 0.85);
  js += humArm("h01-hum", "R", { ...P0 }, { ...P1 }, cArc, 0.9);
  js += moveHand(cArc, 0.9, L1);
  js += moveBoth(cArc, 0.9, { a: L1 });
  // beat 3 (rel 5.49): the hand traces the SAME arc; half a beat late the strings
  // lift the rig along it (38 deg at r=113 moves the tip ~75px along the same sweep)
  // chained legs end one frame before the next starts: back-to-back fromTo tweens on
  // the same property read as overlapping_gsap_tweens. A 33ms hold at an eased end
  // is invisible and the fromTo seeds keep the value continuous. The hand legs also
  // finish before the lift begins (6.79 < 5.79 + 1.5 overlap window is avoided by
  // tweening s2's d as one property per phase, sequenced: legs, then lift).
  const CH = 0.65 - 1 / 30;
  js += humArm("h01-hum", "R", { ...P1 }, { ...P2 }, cFollow, CH);
  js += humArm("h01-hum", "R", { ...P2 }, { ...P3 }, cFollow + 0.65, 0.65);
  js += moveHand(cFollow, CH, L2);
  js += moveBoth(cFollow, CH, { a: L2 });
  js += moveHand(cFollow + 0.65, 0.65, L3);
  js += moveBoth(cFollow + 0.65, 0.65, { a: L3 });
  // The lift starts only after BOTH of s2's hand legs are done (cFollow+1.3 = 6.79):
  // one d tween at a time on s2. The lift is THREE synced linear legs (55/25/20 of
  // the travel: a yank, an ease, a settle). Linear chords are exact: the string's d
  // and the arm's rotation interpolate the same segment between the same endpoints,
  // so the string stays chord-attached to the gripper every frame of the lift.
  const lag = 0.3, liftD = 1.5, tLift = Math.max(cFollow + lag, cFollow + 0.65 + 0.65);
  const fL = [0, 0.55, 0.8, 1];
  const TIPS = fL.map(k => rotPt(ELBOW, LIFT * k, TIP0));
  const LTS = TIPS.map(loc);
  js += spin("#h01-so-u", 91, 188, 0, -10, tLift, liftD);
  for (let i = 0; i < 3; i++) {
    const t0 = tLift + liftD * fL[i], dd = liftD * (fL[i + 1] - fL[i]) - 1 / 30;
    js += spin("#h01-so-f", 91, 84, LIFT * fL[i], LIFT * fL[i + 1], t0, dd, "none");
    js += moveBoth(t0, dd, { b: LTS[i + 1] }, "none");
  }
  // beat 4 (rel 8.95, long): the hand slips, the wobble is drawn, the rig faithfully
  // reproduces it (6 deg at r=113 is 12px of deviation, above the 10px floor), and
  // the humanoid looks at its own hand (head tilts about the neck joint 120 104).
  js += draw(`#${id}-wob`, cSlip + 0.05, 0.4);
  js += humArm("h01-hum", "R", { ...P3 }, { ...SLIP }, cSlip + 0.05, 0.25, "power2.in");
  js += moveHand(cSlip + 0.05, 0.25, LS, "power2.in");
  js += moveBoth(cSlip + 0.05, 0.25, { a: LS }, "power2.in");
  js += spin("#h01-so-f", 91, 84, LIFT, LIFT - 4, cSlip + 0.05, 0.25, "power2.in");
  js += spin("#h01-so-f", 91, 84, LIFT - 4, LIFT + 8, cSlip + 0.32, 0.14, "none", "yoyo:true,repeat:7,");
  js += spin("#h01-so-u", 91, 188, -10, -13.5, cSlip + 0.32, 0.16, "none", "yoyo:true,repeat:5,");
  js += spin("#h01-hum-head", 120, 104, 0, 12, cSlip + 0.4, 0.45, "power2.out");
  // finding 2 (composition review): the wobble beat must MOVE the body, not just
  // draw a squiggle. The upper arm twitches at the shoulder (7 deg, whole yoyo
  // legs), the elbow yanks 16 deg on the same onset as the rig's tick and eases
  // back, the whole puppet tilts about the pelvis (svgOrigin on the inner svg,
  // 120 286 in user units), and the wobble rides the slip to the gripper.
  js += `tl.fromTo("#${id}-hum-armR",{rotation:${SLIP.a},svgOrigin:"168 134"},{rotation:${SLIP.a + 7},svgOrigin:"168 134",duration:0.12,ease:"sine.inOut",yoyo:true,repeat:3,immediateRender:false},${f3(cSlip + 0.34)});\n`;
  js += `tl.fromTo("#${id}-hum-foreR",{rotation:${SLIP.b},svgOrigin:"180 214"},{rotation:${SLIP.b - 16},svgOrigin:"180 214",duration:0.11,ease:"power2.out",immediateRender:false},${f3(cSlip + 0.32)});\n`;
  js += `tl.fromTo("#${id}-hum-foreR",{rotation:${SLIP.b - 16},svgOrigin:"180 214"},{rotation:${SLIP.b},svgOrigin:"180 214",duration:0.3,ease:"power2.inOut",immediateRender:false},${f3(cSlip + 0.45)});\n`;
  js += `tl.fromTo("#${id}-hum",{rotation:0,transformOrigin:"50% 55%"},{rotation:3.5,transformOrigin:"50% 55%",duration:0.16,ease:"sine.inOut",yoyo:true,repeat:5,immediateRender:false},${f3(cSlip + 0.05)});\n`;
  js += `tl.fromTo("#${id}-wob",{x:0,y:0},{x:${f3(LS[0] - L3[0])},y:${f3(LS[1] - L3[1])},duration:0.25,ease:"power2.in",immediateRender:false},${f3(cSlip + 0.05)});\n`;
  js += `tl.fromTo("#${id}-strings",{visibility:"visible"},{visibility:"hidden",duration:0.001,immediateRender:false},${f3(cSlip + 1.1)});\n`;
  // aftershocks: the slip is not over when the strings hide. A decaying tremor
  // runs on the arm, forearm, gripper and head to rel 11.7 so the body keeps
  // moving through the whole wobble window (frames 268-343). Whole yoyo legs;
  // last leg ends 11.71, ahead of the exit at 12.333.
  js += `tl.fromTo("#${id}-hum-armR",{rotation:${SLIP.a},svgOrigin:"168 134"},{rotation:${SLIP.a + 2.5},svgOrigin:"168 134",duration:0.2,ease:"sine.inOut",yoyo:true,repeat:5,immediateRender:false},${f3(cSlip + 1.0)});\n`;
  js += `tl.fromTo("#${id}-hum-armR",{rotation:${SLIP.a + 2.5},svgOrigin:"168 134"},{rotation:${SLIP.a},svgOrigin:"168 134",duration:0.2,ease:"sine.inOut",yoyo:true,repeat:3,immediateRender:false},${f3(cSlip + 2.2)});\n`;
  js += `tl.fromTo("#${id}-hum-foreR",{rotation:${SLIP.b},svgOrigin:"180 214"},{rotation:${SLIP.b + 3},svgOrigin:"180 214",duration:0.18,ease:"sine.inOut",yoyo:true,repeat:4,immediateRender:false},${f3(cSlip + 1.1)});\n`;
  js += `tl.fromTo("#${id}-hum-gripR",{scaleX:1,svgOrigin:"184 288"},{scaleX:0.85,svgOrigin:"184 288",duration:0.14,ease:"sine.inOut",yoyo:true,repeat:5,immediateRender:false},${f3(cSlip + 0.5)});\n`;
  js += `tl.fromTo("#${id}-hum-gripR",{scaleX:1,svgOrigin:"184 288"},{scaleX:0.9,svgOrigin:"184 288",duration:0.16,ease:"sine.inOut",yoyo:true,repeat:1,immediateRender:false},${f3(cSlip + 1.55)});\n`;
  js += `tl.fromTo("#${id}-hum-head",{rotation:12,svgOrigin:"120 104"},{rotation:9,svgOrigin:"120 104",duration:0.22,ease:"sine.inOut",yoyo:true,repeat:4,immediateRender:false},${f3(cSlip + 1.3)});\n`;
  js += `tl.fromTo("#${id}-hum-head",{rotation:9,svgOrigin:"120 104"},{rotation:11,svgOrigin:"120 104",duration:0.2,ease:"sine.inOut",yoyo:true,repeat:1,immediateRender:false},${f3(cSlip + 2.4)});\n`;
  js += `tl.fromTo("#${id}-wob",{y:${f3(LS[1] - L3[1])}},{y:${f3(LS[1] - L3[1] + 3)},duration:0.25,ease:"sine.inOut",yoyo:true,repeat:6,immediateRender:false},${f3(cSlip + 0.4)});\n`;
  js += wipeDownR(`#${id}`, exitAt(D));
  emit(id, D, body, js);
}

// ============================================================ x01  FLATLAND SEAL
{
  const id = "x01", D = durOf(id);
  const [cStamp, cSpiral] = cuesRel(id);
  const S = 160, CX = 1599, CY = 310;                     // ~160px line-art stamp, right zone
  const wrap = { x: CX - S / 2, y: CY - S / 2 };
  assertInBox(id, [[wrap.x, wrap.y], [wrap.x + S, wrap.y + S]], BOX, "seal");

  const body = `
<div id="${id}" style="position:absolute;left:${wrap.x}px;top:${wrap.y}px;width:${S}px;height:${S}px;opacity:0">
  <div id="${id}-plate" style="position:absolute;inset:0;border-radius:50%;background:${C.bg}EB;border:5px solid #FFFFFF;box-shadow:0 10px 30px rgba(0,0,0,.35)"></div>
  <svg style="position:absolute;left:0;top:0;overflow:visible" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
    <circle id="${id}-ring" class="dr" cx="80" cy="80" r="72" pathLength="1" fill="none" stroke="${C.ink}" stroke-width="2.5" opacity="0"/>
  </svg>
  <div style="position:absolute;left:${(S - 86) / 2}px;top:4px">${sealSphere("x1-s", 46)}</div>
  <div id="${id}-being" style="position:absolute;left:${(S - 28) / 2}px;top:84px">${being2D("x1-b", 74)}</div>
  <div id="${id}-spiral" style="position:absolute;left:102px;top:54px;width:40px;height:40px;color:${C.ink};opacity:0">${sealSpiral("x1-spir", 40)}</div>
</div>`;

  let js = "";
  // beat 1 (rel 0.50): the seal stamps down (scale 1.15 -> 1 with a slight rotate),
  // the thin rule ring draws on, and the 2D being staggers on its feet (the f02
  // money shot: sphere above, being staggering below it).
  js += `tl.fromTo("#${id}",{scale:1.15,rotation:-7,opacity:0},{scale:1,rotation:0,opacity:1,duration:0.34,ease:"back.out(1.6)",immediateRender:true},${f3(cStamp)});\n`;
  js += draw(`#${id}-ring`, cStamp + 0.12, 0.5);
  js += spin("#x1-b-body", 30, 150, 0, -7, cStamp + 0.42, 0.16, "sine.inOut", "yoyo:true,repeat:5,");
  // beat 2 (rel 3.10): the confusion spiral pops over the being's head
  js += `tl.fromTo("#${id}-spiral",{scale:0.3,rotation:-40,opacity:0},{scale:1,rotation:0,opacity:1,duration:0.32,ease:"back.out(2)",immediateRender:true},${f3(cSpiral)});\n`;
  // finding 7 (composition review): cue 2 was pixel-frozen. The seal gets a
  // stamp-settle (1.04 -> 1 with a rotate tick) exactly on the cue in, then three
  // whole yoyo ring pulses so the beat is visibly alive until the spiral exits.
  js += `tl.fromTo("#${id}",{scale:1,rotation:0},{scale:1.04,rotation:1.2,duration:0.09,ease:"power2.out",immediateRender:false},${f3(cSpiral)});\n`;
  js += `tl.fromTo("#${id}",{scale:1.04,rotation:1.2},{scale:1,rotation:0,duration:0.13,ease:"back.out(2)",immediateRender:false},${f3(cSpiral + 0.09)});\n`;
  js += `tl.fromTo("#${id}-ring",{strokeWidth:2.5},{strokeWidth:4,stroke:"#E8542F",duration:0.16,ease:"sine.inOut",yoyo:true,repeat:13,immediateRender:false},${f3(cSpiral + 0.26)});\n`;
  js += `tl.fromTo("#${id}-spiral",{rotation:0,transformOrigin:"50% 50%"},{rotation:150,transformOrigin:"50% 50%",duration:1.6,ease:"none",immediateRender:false},${f3(cSpiral + 0.35)});\n`;
  js += wipeDown(`#${id}`, exitAt(D));
  emit(id, D, body, js);
}

// ============================================================ x02  DGX SWEAT TEST
{
  const id = "x02", D = durOf(id);
  const [cBox, cClock, cBrow] = cuesRel(id);
  const INK = fg(id), X0 = BOX[0], Y0 = BOX[1];

  const DGX = { x: 1350, y: 336 };                        // drawn slab, lower left of the zone
  const CORE = [DGX.x + 85, DGX.y + 65];                  // glowing core dot on the slab
  const CLOCK = { x: 1544, y: 226 };                      // clock-face icon (kit icClock)
  const PANEL = { x: 1528, y: 306, w: 92, h: 104 };       // inverted counter panel, "3" only
  const BROW = { x: 1360, y: 336 };                        // brow arc seated over the DGX unit

  const body = `
<div id="${id}" style="position:absolute;left:${X0}px;top:${Y0}px;width:${BOX[2]}px;height:${BOX[3]}px;overflow:hidden">
  <svg style="position:absolute;left:${DGX.x - X0}px;top:${DGX.y - Y0}px;overflow:visible" width="200" height="110" viewBox="0 0 200 110">
    <rect id="${id}-slab" class="dr" x="0" y="52" width="170" height="26" rx="13" pathLength="1" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round" opacity="0"/>
    <path id="${id}-slot" class="dr" d="M30,40 L140,40" pathLength="1" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity="0"/>
  </svg>
  <div id="${id}-core-halo" style="position:absolute;left:${CORE[0] - X0 - 11}px;top:${CORE[1] - Y0 - 11}px;width:22px;height:22px;border-radius:50%;background:${C.accent};opacity:0"></div>
  <div id="${id}-core" style="position:absolute;left:${CORE[0] - X0 - 5}px;top:${CORE[1] - Y0 - 5}px;width:10px;height:10px;border-radius:50%;background:${C.accent};opacity:0"></div>
  <div id="${id}-clock" style="position:absolute;left:${CLOCK.x - X0}px;top:${CLOCK.y - Y0}px;width:64px;height:64px;color:${INK};opacity:0">${icClock("x2-c")}</div>
  <div id="${id}-panel" style="position:absolute;left:${PANEL.x - X0}px;top:${PANEL.y - Y0}px;width:${PANEL.w}px;height:${PANEL.h}px;background:#14110E;border:4px solid ${C.bg};border-radius:4px;display:flex;align-items:center;justify-content:center;opacity:0">
    <div id="${id}-three" class="disp" style="font-size:66px;line-height:1;color:${C.bg};opacity:0">3</div>
  </div>
  <svg id="${id}-browsvg" style="position:absolute;left:${BROW.x - X0}px;top:${BROW.y - Y0}px;overflow:visible" width="150" height="36" viewBox="0 0 150 36">
    <path id="${id}-brow" class="dr" d="M6,26 C40,8 108,6 144,26" pathLength="1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity="0"/>
  </svg>
  <div id="${id}-cloth" style="position:absolute;left:${BROW.x - X0 + 4}px;top:${BROW.y - Y0 + 2}px;width:48px;height:36px;border:4px solid ${INK};border-radius:6px;background:${C.bg}CC;opacity:0"></div>
</div>`;

  assertClear(id, [
    { t: "dgx", x0: DGX.x, x1: DGX.x + 170, y0: DGX.y + 40, y1: DGX.y + 78 },
    { t: "clock", x0: CLOCK.x, x1: CLOCK.x + 64, y0: CLOCK.y, y1: CLOCK.y + 64 },
    { t: "panel", x0: PANEL.x, x1: PANEL.x + PANEL.w, y0: PANEL.y, y1: PANEL.y + PANEL.h },
    { t: "brow", x0: BROW.x, x1: BROW.x + 150, y0: BROW.y, y1: BROW.y + 32 },
  ], 6);
  assertInBox(id, [[DGX.x, DGX.y + 40], [DGX.x + 170, DGX.y + 78],
                   [CLOCK.x, CLOCK.y], [CLOCK.x + 64, CLOCK.y + 64],
                   [PANEL.x, PANEL.y], [PANEL.x + PANEL.w, PANEL.y + PANEL.h],
                   [BROW.x - 2, BROW.y], [BROW.x + 152, BROW.y + 34]], BOX, "artwork");

  let js = "";
  // beat 1 (rel 0.50): the DGX slab and its slot draw on; the core lights, then pulses.
  js += wipeUp(`#${id}`, 0);
  js += draw(`#${id}-slab`, cBox, 0.5);
  js += draw(`#${id}-slot`, cBox + 0.15, 0.35);
  js += fade(`#${id}-core`, cBox + 0.5, 0.2);
  js += fade(`#${id}-core-halo`, cBox + 0.5, 0.3, 0.22);
  const half = 0.8, pStart = cBox + 0.85;
  js += pulse(`#${id}-core`, pStart, half, Math.max(2, Math.floor((exitAt(D) - pStart) / (2 * half)) * 2));
  // beat 2 (rel 7.10): the clock pops, its hand spins three laps, the counter panel
  // stamps and the numeral 3 lands ONCE and holds (the clock carries "hours").
  js += `tl.fromTo("#${id}-clock",{scale:0.4,rotation:-25,opacity:0},{scale:1,rotation:0,opacity:1,duration:0.3,ease:"back.out(1.8)",immediateRender:true},${f3(cClock)});\n`;
  // finding 9 (composition review): the hand froze after the 3-lap spin while the
  // numeral held. It now decelerates to a stop ON the "3" landing (0.66s, ending
  // at cClock + 0.85 when the numeral pops), ticks a settle right after the
  // landing, then rests with whole yoyo legs before the exit. Whole legs only.
  js += spin("#x2-c path", 32, 32, 0, 1080, cClock + 0.15, 0.66, "power2.inOut");
  // the hand keeps ticking in short chained legs until one frame before the
  // exit (9.90 < exitAt 9.933): no dead zone while the counter holds. All legs
  // whole and CONTANT-SPEED ("none"): eased ticks dwelled at their apex and
  // measured as frozen pairs; constant angular velocity moves the hand tip
  // 0.8-1.3px every frame. Alternating amplitudes keep it reading as ticks.
  js += spin("#x2-c path", 32, 32, 1080, 1095, cClock + 0.83, 0.12, "sine.out", "yoyo:true,repeat:3,");
  js += spin("#x2-c path", 32, 32, 1080, 1112, cClock + 1.33, 0.30, "none", "yoyo:true,repeat:1,");
  js += spin("#x2-c path", 32, 32, 1080, 1096, cClock + 1.95, 0.16, "none", "yoyo:true,repeat:1,");
  js += spin("#x2-c path", 32, 32, 1080, 1108, cClock + 2.29, 0.14, "none", "yoyo:true,repeat:1,");
  js += spin("#x2-c path", 32, 32, 1080, 1090, cClock + 2.59, 0.12, "none", "yoyo:true,repeat:1,");
  js += `tl.fromTo("#${id}-panel",{scale:0.6,opacity:0},{scale:1,opacity:1,duration:0.25,ease:"back.out(1.8)",immediateRender:true},${f3(cClock + 0.1)});\n`;
  js += `tl.fromTo("#${id}-three",{scale:1.7,opacity:0},{scale:1,opacity:1,duration:0.3,ease:"power3.out",immediateRender:true},${f3(cClock + 0.85)});\n`;
  // beat 3 (rel 8.48): the brow draws across the DGX unit's top (composition
  // review finding 8: the arc used to end in mid-air up and right of the unit),
  // and the cloth (finding 10: 48x36 with an ink border, visible at 1080p)
  // travels the full brow (dry: nothing drips, no second gag).
  js += draw(`#${id}-brow`, cBrow, 0.35);
  js += `tl.fromTo("#${id}-cloth",{opacity:0,x:0},{opacity:1,x:0,duration:0.2,immediateRender:true},${f3(cBrow + 0.3)});\n`;
  js += `tl.fromTo("#${id}-cloth",{x:0},{x:92,duration:0.6,ease:"power1.inOut",immediateRender:false},${f3(cBrow + 0.5)});\n`;
  js += `tl.fromTo("#${id}-cloth",{opacity:1},{opacity:0,duration:0.2,immediateRender:false},${f3(cBrow + 1.15)});\n`;
  js += wipeDown(`#${id}`, exitAt(D));
  emit(id, D, body, js);
}

console.log("grp1: 3 parts emitted");
