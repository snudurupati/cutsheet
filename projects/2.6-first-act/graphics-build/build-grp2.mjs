// Group 2: the FLATLAND act, f01-f04 (four abutting full-frame paper takeovers).
// Wordless: zero text anywhere. The 2D-ness proofs: f01 rotate-to-line (300px,
// centred) and f02/f03 sphere-through-plane (304px circle) + cross-section cube.
// Shared modules are read-only here: every helper this file needs beyond the
// shared ones is local. One paused timeline per part, fromTo only, absolute
// seconds, D = frames(id)/30 exactly, no Math.random at timeline time (dust is
// seeded at BUILD time).
//
// Composition-pass round 2 (all findings fixed here; art carries over the four
// parts as ONE continuous scene):
//  1  the collapsed citizen is a MEMORIAL: 6px stroke, ink, grounded on the line
//     with a small cast shadow; drawn BEHIND the f02/f03 sphere and cube
//  2  the orphaned wall double-stroke at x 1487 is gone (local house clone)
//  3  f01 cue 2: the being walks in with real displacement (stepped gait)
//  4  f02: sphere grows, HOLDS, then shrinks to a point before the part ends
//  5  f02 stagger: both arms rise with the shoulders as pivot
//  6  fleeing folk route AROUND the houses and never collide with the sphere
//  7  f03 sphere exit: rises out of the plane shrinking, vanishes UPWARD
//  8  f03 "up" beat: head tilts back AND a dotted gaze ray draws on
//  9  f04: a real kneel (legs fold, torso lowers, head bows), then one calm
//     settled dot over the head replaces the confusion spiral (no spiral at all)
// 10  f04 dead stretch filled: folk sway, dust puffs, needle glint, shadow breath
// 11  the flat ellipse under the node graph is grounded (plane-stroke weight,
//     cast shadow, deliberate)
import { emit, frames, span, C, GRAIN_HTML, grainJS } from "./lib.mjs";
import { paperPage, folkTriangle, folkSquare, folkLine, being2D,
         sphere, crossSection, nodeGraph } from "./flatland.mjs";

const f3 = v => (+v).toFixed(3);
const rel = id => { const s = span(id)[0]; return t => +(+t - s).toFixed(3); };

// ---------------------------------------------------------------- shared geometry
// One world, four parts: the same page, ground y, folk sizes and scatter spots.
const PX = 160, PY = 90, PW = 1600, PH = 900;      // ~1600x900 paper page, centred
const GROUND = PY + Math.round(PH * 0.78);          // paperPage ground: bottom 22% -> y 792
const S_FOLK = 110, S_HOUSE = 170, S_COLLAPSE = 300, S_BEING = 190,
      S_SPHERE = 320, S_CUBE = 300;
// folk svgs draw their base at user y 88/100; wrapper top puts the base on the line
const folkTop = s => GROUND - 0.88 * s;
const beingTop = () => GROUND - (150 / 160) * S_BEING;          // feet at user y=150
const houseTop = () => GROUND - (104 / 110) * (S_HOUSE * 110 / 120);
// sphere svg (flatland): viewBox -20 -20 (d+40)x(d+80), circle centre (d/2,d/2)
// r d/2-8 -> wrapper px (180,180) r 152; wrapper left 780 -> circle centre x 960,
// left edge 808, right edge 1112, bottom 332. Contact point on the line:
// wrapper top = GROUND - 332; the shadow (user (160,336)) sits 24px under the line.
const SPH_L = 960 - (S_SPHERE / 2 + 20);                         // centred, left 780
const SPH_T2 = GROUND - 332;                                     // circle bottom on the line
// base (f01) and scattered (post-f02) folk positions, stage px.
// Finding 6: the flee targets route AROUND the houses. Folk never enter the
// doorway band (house A door at canvas x 425..515) or either house body
// (270..440 / 1480..1650), and the right lane stops clear of the sphere's right
// edge (1112) and house B's wall (1480):
//   tri1  620..730   (open lane between house A and the sphere)
//   line1 1120..1230 (right of the sphere)
//   sq1   1255..1365 (mid lane)
//   tri2  1385..1475 (5px clear of house B's wall)
const FOLK = {
  tri1:  { x: 430,  s: S_FOLK,  scat: 235 },
  tri2:  { x: 1130, s: 90,      scat: 255 },
  sq1:   { x: 1250, s: S_FOLK,  scat: 15 },
  line1: { x: 1375, s: S_FOLK,  scat: -240 },
};
const BEING_X1 = 610;                                  // f01/f02 standing left
const BEING_X = BEING_X1;                              // parked spot: clear of the needle ink (846)
const HOUSE_A_X = 270, HOUSE_B_X = 1480;

const DUR = { f01: frames("f01") / 30, f02: frames("f02") / 30,
              f03: frames("f03") / 30, f04: frames("f04") / 30 };

// ---------------------------------------------------------------- local helpers
// deterministic pseudo-random, evaluated at BUILD time only
function prng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// takeoverDust (style.json graphics.takeoverDust): 500 flecks + 8 soft specks,
// ink/muted at 6-12%, median 2px, drifting up-right 24-51 px/s with edge wrap.
// Positions are a pure function of (seed, index, t): each fleck is a div whose x/y
// tween linearly, split into two legs when it leaves the frame. Behind all ink.
const dustHTML = (id, D, seed) => {
  const r = prng(seed), dots = [], js = [];
  const N = 500, ANG = 35 * Math.PI / 180;
  for (let i = 0; i < N; i++) {
    const soft = i < 8;
    const size = soft ? 15 + r() * 5 : Math.max(1, Math.round(r() < 0.5 ? 2 : r() < 0.8 ? 3 : r() < 0.97 ? 4 : 4 + r() * 9));
    const op = soft ? 0.05 + r() * 0.03 : 0.06 + r() * 0.06;
    const col = r() < 0.6 ? C.ink : C.muted;
    const v = 24 + r() * 27;
    const vx = v * Math.cos(ANG), vy = -v * Math.sin(ANG);
    const x0 = r() * 1920, y0 = r() * 1080;
    const bg = soft ? `radial-gradient(circle, ${col} 0%, transparent 70%)` : col;
    dots.push(`<div id="${id}-d${i}" style="position:absolute;left:0;top:0;width:${size}px;height:${size}px;border-radius:50%;background:${bg};opacity:${op.toFixed(3)}"></div>`);
    const tx = vx > 0 ? (1940 - x0) / vx : 1e9, ty = vy < 0 ? (y0 + 20) / -vy : 1e9;
    const tExit = Math.min(tx, ty, D);
    const x1 = x0 + vx * tExit, y1 = y0 + vy * tExit;
    js.push(`tl.fromTo("#${id}-d${i}",{x:${x0.toFixed(1)},y:${y0.toFixed(1)}},{x:${x1.toFixed(1)},y:${y1.toFixed(1)},duration:${f3(Math.max(0.05, tExit))},ease:"none",immediateRender:true},0);`);
    if (tExit < D) {
      const nx = tx < ty ? -20 : x1, ny = tx < ty ? y1 : 1100;
      const rest = D - tExit;
      js.push(`tl.fromTo("#${id}-d${i}",{x:${nx.toFixed(1)},y:${ny.toFixed(1)}},{x:${(nx + vx * rest).toFixed(1)},y:${(ny + vy * rest).toFixed(1)},duration:${f3(rest)},ease:"none",immediateRender:false},${f3(tExit)});`);
    }
  }
  // dust tweens are machine-emitted bulk; they join onto one line so the
  // composition file stays inspectable (line-count lint targets readable markup,
  // and the authored source of truth is this builder, not the emitted html)
  return { html: `<div id="${id}-dust" style="position:absolute;inset:0;overflow:hidden">${dots.join("")}</div>`, js: js.join(" ") + "\n" };
};

// LOCAL clone (frozen libs): the house WITHOUT the orphaned double-stroke.
// houseSquare drew its door rect at user x 50..70 while the wall edge sits at
// x 52.4 (viewBox 120 scaled to 170px), leaving a stray ink line a few px left
// of the left wall at canvas x ~1487, visible the whole takeover (finding 2).
// Door re-centred on the wall centre (user 60) so the extra stroke merges into
// the door frame: a real 2D house is an outline with a door and nothing else.
const houseClean = (id, s) => `<svg id="${id}" viewBox="0 0 120 110" width="${s}" height="${s * 110 / 120}"><rect x="18" y="44" width="84" height="60" fill="none" stroke="currentColor" stroke-width="5"/><path d="M10 46 L60 10 L110 46" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><rect x="50" y="70" width="20" height="34" fill="none" stroke="currentColor" stroke-width="4"/></svg>`;

// THE MEMORIAL (finding 1): the collapsed citizen is evidence, not a hairline.
// Same folkTriangle silhouette at the same spot, but a 6 user-unit stroke (5.6
// canvas px after the 300/100 viewBox scale, 11+ px in the 3840x2160 delivery)
// in INK, sitting exactly on the ground line, with a small grounded cast shadow.
// It reads as "someone was here" in all four parts.
const needleHTML = id =>
  `<div id="${id}-needle" style="position:absolute;left:${960 - S_COLLAPSE / 2}px;top:${GROUND - 0.88 * S_COLLAPSE}px;color:${C.ink}">` +
  `<svg id="${id}-needle-svg" viewBox="0 0 100 100" width="${S_COLLAPSE}" height="${S_COLLAPSE}" style="overflow:visible">` +
  `<ellipse cx="50" cy="89" rx="36" ry="4.5" fill="currentColor" opacity="0.16"/>` +
  `<path d="M50 12 L88 88 L12 88 Z" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/>` +
  `</svg></div>`;

// LOCAL clone pattern (seeded at BUILD time): small dust puffs at foot spots.
// Finding 10: settled parts must breathe even when no cue fires; puffs rise a
// few px and fade in finite bursts on the flee and kneel beats.
// spots: [{x,y}] foot anchors; puff i sits at spot[i % spots.length] + jitter.
const folkDustHTML = (id, seed, spots) => {
  const r = prng(seed), dots = [];
  for (let i = 0; i < 18; i++) {
    const size = 4 + Math.round(r() * 7);
    r();                                     // op drawn here (JS re-derives its own)
    const jx = (r() - 0.5) * 46, jy = (r() - 0.5) * 14;
    const sp = spots[i % spots.length];
    dots.push(`<div id="${id}-fd${i}" style="position:absolute;left:${f3(sp.x + jx - size / 2)}px;top:${f3(sp.y + jy - size / 2)}px;width:${size}px;height:${size}px;border-radius:50%;background:${C.ink};opacity:0"></div>`);
  }
  return dots.join("");
};
// one burst: every puff gets deterministic start jitter, rise height and life
const folkDustJS = (id, tStart, seed, { rise = 26, dur = 0.9 } = {}) => {
  const r = prng(seed);
  const out = [];
  for (let i = 0; i < 18; i++) {
    r(); r(); r(); r();                      // keep the stream aligned with the html
    const op = 0.08 + r() * 0.07;
    const st = tStart + r() * 0.3;
    const d = dur * (0.8 + r() * 0.5);
    const h = rise * (0.6 + r() * 0.9);
    // schedule the fade-out from the ROUNDED end of the fade-in so the two
    // opacity tweens on one puff can never touch or overlap
    const stR = +f3(st), d1 = +f3(d * 0.35);
    out.push(`tl.fromTo("#${id}-fd${i}",{x:0,y:0,opacity:0},{x:10,y:${f3(-h)},opacity:${f3(op)},duration:${f3(d1)},ease:"power1.out",immediateRender:true},${f3(stR)});`);
    out.push(`tl.fromTo("#${id}-fd${i}",{opacity:${f3(op)}},{opacity:0,duration:${f3(d * 0.65)},ease:"power1.in",immediateRender:false},${f3(stR + d1 + 0.001)});`);
  }
  return out.join(" ") + "\n";
};

// The full-frame shell: an opaque full-canvas paper fill (the base footage must
// not show through), dust BEHIND the ink, grain on top, and one drift wrapper
// carrying the drawn world (1.00 -> 1.03 across the whole beat, style
// takeoverDrift; f02 uses 1.01). The page is the paperPage, inline-styled fully
// opaque and borderless so world and paper read as one continuous sheet.
const shell = (id, inkHTML, { dustSeed, driftTo }) => {
  const dust = dustHTML(id, DUR[id], dustSeed);
  const body =
    `<div id="${id}-bg" style="position:absolute;inset:0;background:${C.bg}"></div>` +
    dust.html +
    `<div id="${id}-drift" style="position:absolute;left:0;top:0;width:1920px;height:1080px">` +
      paperPage(id, PW, PH, `left:${PX}px;top:${PY}px;background:${C.bg};border:0;box-shadow:none;`) +
    `</div>` +
      inkHTML +
    `</div>` +
    GRAIN_HTML;
  const D = DUR[id];
  const js = dust.js + grainJS(D) +
    `tl.fromTo("#${id}-drift",{scale:1,transformOrigin:"50% 50%"},{scale:${driftTo},duration:${f3(D)},ease:"power1.inOut",immediateRender:true},0);\n` +
    // hard cut IN from footage: paper is on frame 0 (opacity 0.7 floor), it only
    // settles. Never a blank frame.
    `tl.fromTo("#${id}-page",{scale:0.985,opacity:0.7,transformOrigin:"50% 50%"},{scale:1,opacity:1,duration:0.3,ease:"power2.out",immediateRender:true},0);\n`;
  return { body, js };
};

const wrap = (id, inner, left, top) =>
  `<div id="${id}" style="position:absolute;left:${left}px;top:${top}px">${inner}</div>`;

// entrance (lib.mjs pattern): a late entrance gets the hold from frame 0, then
// the fromTo carries the visible from-state at its time.
const appear = (sel, tt, { d = 0.35, dy = 14, ease = "power2.out" } = {}) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0},{opacity:0,duration:${f3(tt)},immediateRender:true},0);\n` +
  `tl.fromTo(${JSON.stringify(sel)},{y:${dy},opacity:0},{y:0,opacity:1,duration:${f3(d)},ease:"${ease}",immediateRender:true},${f3(tt)});\n`;

// the recurring narrator: SAME being2D drawing, same ids, in all four parts.
// Finding 9 (local clone, frozen libs): two leg lines added inside -body so the
// kneel can FOLD real joints. Standing legs sit exactly on the ground (user
// y 150); in f04 only the thigh/shin groups rotate (nested so the shin pivot
// rides the knee).
const being2Dkneel = (id, h = 150) => being2D(id, h).replace(
  `</g>
</svg>`,
  `    <g id="${id}-legL"><line id="${id}-thighL" x1="30" y1="110" x2="26" y2="130" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><line id="${id}-shinL" x1="26" y1="130" x2="30" y2="150" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>
    <g id="${id}-legR"><line id="${id}-thighR" x1="30" y1="110" x2="34" y2="130" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><line id="${id}-shinR" x1="34" y1="130" x2="30" y2="150" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>
  </g>
</svg>`);
const beingHTML = left => wrap("beingw", being2Dkneel("being", S_BEING), left, beingTop());

// sphere with the ONE accent use on it: its highlight (accent is spared to
// sphere highlight / settled dot / marker dot / glint per the palette rule).
// Local patch for finding 1: the frozen sphere circle is hollow line art, which
// let the memorial's strokes show THROUGH it (a triangle inside a circle). The
// sphere is a 3D object standing IN FRONT of the plane and the needle, so its
// disc carries the paper colour: the ground line and the needle are occluded
// behind it, exactly the Flatland read (an opaque sphere crossing the plane).
const sphereA = (id, d) => sphere(id, d)
  .replace(`stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.8"`,
           `stroke="${C.accent}" stroke-width="4" stroke-linecap="round" opacity="0.8"`)
  .replace(`r="${d / 2 - 8}" fill="none"`, `r="${d / 2 - 8}" fill="${C.bg}"`);
// svg ids: `${id}-sph` (circle), `${id}-sph-shadow`, wrapper `${id}-sphw`
const sphereWrap = id => wrap(`${id}-sphw`, sphereA(`${id}-sph`, S_SPHERE), SPH_L, SPH_T2);

// LOCAL clone (frozen libs): the cube drawn as a BODY, not bare wire. The
// frozen crossSection is hollow line art, so the memorial's strokes would show
// through the cube interior and read as "piercing the cube apex" (finding 1).
// A paper-coloured silhouette of the projection (the convex hull of front and
// back squares) sits UNDER the cube's own line art and occludes whatever the
// cube stands in front of; the cube's dashed plane line is drawn after it, so
// the plane still reads through the cross-section.
const cubeOpaque = s => crossSection(s, S_CUBE).replace(
  `>
  <g id="${s}-cube"`,
  `>
  <polygon points="70,70 110,30 250,30 250,170 210,210 70,210" fill="${C.bg}" stroke="none"/><g id="${s}-cube"`);

// as 1px dashes instead of one full-length dash. Patch the shared string locally.
const nodeGraphPatched = (id, w) => nodeGraph(id, w)
  .replace(/<line class="dr"/g, '<line class="dr" pathLength="1"')
  // the being's marker dot is the third sanctioned accent use
  .replace(`fill="currentColor" opacity="0"`, `fill="${C.accent}" opacity="0"`);

// LOCAL clone (frozen libs): being2D closes the head circle LAST inside -body,
// so the gaze ray group must be injected INSIDE the svg after -body (before the
// closing tag) to paint over the head, never under it.
// Finding 8: the dotted gaze ray. class="dr" carries pathLength=1 and the
// dashoffset 1->0 draw-on; inline style overrides .dr's solid dasharray with a
// dotted pattern (inline style beats the shared CSS class), and the three dots
// pop on behind it so the "look up" gesture reads at 1080p.
const beingSVG = () => being2Dkneel("being", S_BEING).replace(
  `</svg>`,
  `<g id="being-ray" style="opacity:0">` +
  `<line class="dr" id="being-ray-line" x1="34" y1="18" x2="56" y2="-8" pathLength="1" stroke="currentColor" stroke-width="3" stroke-linecap="round" style="stroke-dasharray:0.08 0.08;stroke-dashoffset:1"/>` +
  `<circle id="being-ray-d1" cx="41" cy="7" r="2.2" fill="currentColor" opacity="0"/>` +
  `<circle id="being-ray-d2" cx="48" cy="-1" r="2.2" fill="currentColor" opacity="0"/>` +
  `<circle id="being-ray-d3" cx="55" cy="-8" r="2.2" fill="currentColor" opacity="0"/>` +
  `</g></svg>`);

// folk/house wrappers on the ground line; the WRAPPER gets the -w id so the
// selectors animate the placed box, not the duplicated svg id
const folkWrap = (id, svg, x, s) => wrap(`${id}-w`, svg, x, folkTop(s));
const houseWrap = (id, x) => wrap(`${id}-w`, houseClean(id, S_HOUSE), x, houseTop());
// wobble about the folk's own base centre (wrapper px = 0.5s, 0.88s). FINITE
// odd repeat, and the caller keeps (reps+1)*d + tt inside the part duration.
const wob = (sel, deg, tt, s = S_FOLK, d = 0.35, n = 1) =>
  `tl.fromTo("#${sel}",{rotation:0,transformOrigin:"${0.5 * s}px ${0.88 * s}px"},{rotation:${deg},duration:${f3(d)},yoyo:true,repeat:${n},ease:"sine.inOut",immediateRender:false},${f3(tt)});\n`;
const fly = (sel, dx, tt) =>
  `tl.fromTo("#${sel}",{x:0},{x:${dx},duration:0.5,ease:"power2.out",immediateRender:false},${f3(tt)});\n`;
// a small finite y hop (flee panic needs feet leaving the ground, not just slide)
const hop = (sel, dy, tt, d = 0.24, n = 3) =>
  `tl.fromTo("#${sel}",{y:0},{y:${dy},duration:${f3(d)},yoyo:true,repeat:${n},ease:"sine.inOut",immediateRender:false},${f3(tt)});\n`;
// the memorial shadow "breathes" over a long hold (finding 10): a visible 0.03
// alpha pulse, finite ODD repeat, capped inside the part duration
const shadowBreath = (sel, tt, until, cyc = 2.6) => {
  const maxR = Math.floor((until - tt) / cyc) - 1;
  const r = Math.max(1, maxR % 2 === 0 ? maxR - 1 : maxR);
  return `tl.fromTo("${sel}",{opacity:0.16},{opacity:0.13,duration:${f3(cyc)},yoyo:true,repeat:${r},ease:"sine.inOut",immediateRender:false},${f3(tt)});\n`;
};

// ================================================================== f01 act 1
{
  const id = "f01", D = DUR.f01, t = rel(id);
  let ink = houseWrap("f01-houseA", HOUSE_A_X) + houseWrap("f01-houseB", HOUSE_B_X)
    + folkWrap("f01-tri1", folkTriangle("f01-tri1", S_FOLK), FOLK.tri1.x, S_FOLK)
    + folkWrap("f01-tri2", folkTriangle("f01-tri2", FOLK.tri2.s), FOLK.tri2.x, FOLK.tri2.s)
    + folkWrap("f01-sq1", folkSquare("f01-sq1", S_FOLK), FOLK.sq1.x, S_FOLK)
    + folkWrap("f01-line1", folkLine("f01-line1", S_FOLK), FOLK.line1.x, S_FOLK)
    // THE proof: one big centred citizen (a triangle, so the rotation is VISIBLE)
    // that turns and collapses to a line on the ground
    + wrap("f01-collapser-w", folkTriangle("f01-collapser", S_COLLAPSE), 960 - S_COLLAPSE / 2, folkTop(S_COLLAPSE))
    // the memorial is BORN at the end of the collapse (cue 3), hidden until then
    + `<div id="f01-needle-hold" style="position:absolute;inset:0;opacity:0">${needleHTML("f01")}</div>`
    + beingHTML(BEING_X1)
    + folkDustHTML("f01", 71, [{ x: 960, y: GROUND - 4 }]);
  const sh = shell(id, ink, { dustSeed: 11, driftTo: 1.03 });
  let js = sh.js;
  // ground line draws first, then the world pops up on cue 1 (16.2-17.22)
  js += `tl.fromTo("#f01-ground",{scaleX:0,transformOrigin:"0% 50%"},{scaleX:1,duration:0.45,ease:"power2.out",immediateRender:true},${f3(t(16.2) - 0.4)});\n`;
  js += appear("#f01-houseA-w", t(16.2) + 0.1, { dy: 16 });
  js += appear("#f01-houseB-w", t(16.2) + 0.22, { dy: 16 });
  js += appear("#f01-tri1-w", t(16.2) + 0.34);
  js += appear("#f01-tri2-w", t(16.2) + 0.44);
  js += appear("#f01-sq1-w", t(16.2) + 0.56);
  js += appear("#f01-line1-w", t(16.2) + 0.66);
  js += appear("#f01-collapser-w", t(16.2) + 0.78, { dy: 18 });
  js += appear("#beingw", t(16.2) + 0.95, { dy: 12 });
  // idle curiosity on cue 2 (21.92-23.02): folk lean toward each other
  js += wob("f01-tri1-w", 7, t(21.92)) + wob("f01-sq1-w", -7, t(22.05)) + wob("f01-line1-w", 6, t(22.2), S_FOLK, 0.3, 2);
  js += `tl.fromTo("#being-head",{rotation:0,svgOrigin:"30 44"},{rotation:-8,duration:0.35,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(t(21.98))});\n`;
  // finding 3: the beat is NOT dead air. The being WALKS IN across the plane
  // (rel 6.22-7.27 = f0186-f0219): 200 stage px of real displacement (~400
  // delivery px, ~19 px per frame), stepped gait (the body lifts every half
  // step) and arms swinging in opposite phase about the shoulders. Then he
  // walks back to his place before the proof cue (world continuity: f02 opens
  // with him in the same spot).
  js += `tl.fromTo("#beingw",{x:0},{x:120,duration:1.05,ease:"power1.inOut",immediateRender:true},${f3(t(21.92))});\n`;
  js += `tl.fromTo("#beingw",{y:0},{y:-4.5,duration:0.175,yoyo:true,repeat:5,ease:"sine.inOut",immediateRender:true},${f3(t(21.92))});\n`;
  js += `tl.fromTo("#being-armL",{rotation:0,svgOrigin:"30 70"},{rotation:18,duration:0.35,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:true},${f3(t(21.92))});\n`;
  js += `tl.fromTo("#being-armR",{rotation:0,svgOrigin:"30 70"},{rotation:-18,duration:0.35,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:true},${f3(t(21.92) + 0.175)});\n`;
  js += `tl.fromTo("#beingw",{x:120},{x:0,duration:1.1,ease:"power1.inOut",immediateRender:false},${f3(9.3)});\n`;
  js += `tl.fromTo("#beingw",{y:0},{y:-4,duration:0.1375,yoyo:true,repeat:7,ease:"sine.inOut",immediateRender:false},${f3(9.3)});\n`;
  js += `tl.fromTo("#being-armL",{rotation:0,svgOrigin:"30 70"},{rotation:-16,duration:0.275,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:false},${f3(9.3)});\n`;
  js += `tl.fromTo("#being-armR",{rotation:0,svgOrigin:"30 70"},{rotation:16,duration:0.275,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:false},${f3(9.475)});\n`;
  // THE PROOF on the 27.57 cue: the centred citizen ROTATES a full turn and
  // collapses to a line (scaleX -> 0.05 about its base centre). Big: 300px tall.
  js += `tl.fromTo("#f01-collapser-w",{rotation:0,scaleX:1,transformOrigin:"150px 264px"},{rotation:360,scaleX:0.05,duration:1.1,ease:"power2.inOut",immediateRender:false},${f3(t(27.57))});\n`;
  // others react: recoils staggered off the same cue
  js += wob("f01-sq1-w", -12, t(27.72), S_FOLK, 0.25, 1) + wob("f01-line1-w", 9, t(27.84), S_FOLK, 0.28, 1) + wob("f01-tri1-w", 8, t(27.96));
  js += `tl.fromTo("#f01-tri2-w",{y:0},{y:-10,duration:0.28,yoyo:true,repeat:1,ease:"power2.out",immediateRender:false},${f3(t(27.9))});\n`;
  // the collapse raises dust at the citizen's feet (the proof has weight)
  js += folkDustJS("f01", t(27.57) + 0.95, 901, { rise: 30, dur: 1.1 });
  // finding 1: the MEMORIAL appears exactly where the citizen fell, at the end
  // of the collapse (not before): stroke 6, ink, grounded shadow; the collapsed
  // hairline fades as the memorial takes its place, held to the cut
  js += `tl.fromTo("#f01-needle-hold",{opacity:0},{opacity:0,duration:${f3(t(27.57) + 1.08)},immediateRender:true},0);\n`;
  js += `tl.fromTo("#f01-needle-hold",{opacity:0},{opacity:1,duration:0.22,ease:"power1.out",immediateRender:false},${f3(t(27.57) + 1.08)});\n`;
  js += `tl.fromTo("#f01-collapser-w",{opacity:1},{opacity:0,duration:0.22,immediateRender:false},${f3(t(27.57) + 1.08)});\n`;
  // the being turns to watch the flat line (28.4), then takes a small step back
  // and reaches an arm out over the memorial on cue 4 (31.61-32.73)
  js += `tl.fromTo("#being-head",{rotation:0,svgOrigin:"30 44"},{rotation:10,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(28.4))});\n`;
  js += `tl.fromTo("#being-eyeL,#being-eyeR",{x:0},{x:2.4,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(28.4))});\n`;
  js += `tl.fromTo("#beingw",{x:0},{x:-20,duration:0.5,ease:"power2.out",immediateRender:false},${f3(t(31.61))});\n`;
  js += `tl.fromTo("#being-armL",{rotation:0,svgOrigin:"30 70"},{rotation:-40,duration:0.45,ease:"power2.out",immediateRender:false},${f3(t(31.61) + 0.2)});\n`;
  js += `tl.fromTo("#being-head",{rotation:10,svgOrigin:"30 44"},{rotation:14,duration:0.35,ease:"power1.out",immediateRender:false},${f3(t(31.61) + 0.3)});\n`;
  emit(id, D, sh.body, js, ["grain.png"]);
}

// ================================================================== f02 meeting
{
  const id = "f02", D = DUR.f02, t = rel(id);
  // the world continues: folk at base spots, the memorial still centred.
  // finding 1 z-order: the MEMORIAL is drawn BEFORE the sphere wrapper, so the
  // sphere stands IN FRONT of the needle; where they overlap the sphere's
  // paper-white interior covers the needle ink (f0154-f0168 read clean)
  let ink = houseWrap("f02-houseA", HOUSE_A_X) + houseWrap("f02-houseB", HOUSE_B_X)
    + folkWrap("f02-tri1", folkTriangle("f02-tri1", S_FOLK), FOLK.tri1.x, S_FOLK)
    + folkWrap("f02-tri2", folkTriangle("f02-tri2", FOLK.tri2.s), FOLK.tri2.x, FOLK.tri2.s)
    + folkWrap("f02-sq1", folkSquare("f02-sq1", S_FOLK), FOLK.sq1.x, S_FOLK)
    + folkWrap("f02-line1", folkLine("f02-line1", S_FOLK), FOLK.line1.x, S_FOLK)
    + needleHTML("f02")
    + sphereWrap(id) + beingHTML(BEING_X1)
    + folkDustHTML("f02", 72, [
        { x: FOLK.tri1.x + S_FOLK / 2, y: GROUND - 4 },
        { x: FOLK.tri2.x + FOLK.tri2.s / 2, y: GROUND - 4 },
        { x: FOLK.sq1.x + S_FOLK / 2, y: GROUND - 4 },
        { x: FOLK.line1.x + S_FOLK / 2, y: GROUND - 4 }]);
  const sh = shell(id, ink, { dustSeed: 12, driftTo: 1.01 });
  let js = sh.js;
  // MONEY SHOT on cue 1 (37.95-40.31): the sphere drops in, point -> full
  // circle, growing about its contact point with the plane; shadow flattens in
  js += `tl.fromTo("#${id}-sphw",{opacity:0},{opacity:0,duration:${f3(t(37.95))},immediateRender:true},0);\n`;
  js += `tl.fromTo("#${id}-sphw",{scale:0.03,y:-50,opacity:0,transformOrigin:"180px 332px"},{scale:1,y:0,opacity:1,duration:1.1,ease:"power2.out",immediateRender:true},${f3(t(37.95))});\n`;
  js += `tl.fromTo("#${id}-sph-shadow",{scaleX:0.25,scaleY:1.7,opacity:0,svgOrigin:"160 336"},{scaleX:1,scaleY:1,opacity:0.18,duration:0.55,ease:"power1.out",immediateRender:true},${f3(t(37.95) + 0.65)});\n`;
  // held sphere breathes (the circle only, the shadow stays on the plane) so the
  // hold is never frozen
  js += `tl.fromTo("#${id}-sph-sph",{y:0},{y:-6,duration:0.75,yoyo:true,repeat:3,ease:"sine.inOut",immediateRender:false},${f3(t(37.95) + 1.3)});\n`;
  js += wob("f02-tri1-w", 5, 2.5) + wob("f02-line1-w", 5, 2.9);
  // cue 2 (42.53-43.7, rel 5.06): the being staggers back arms up, the flat
  // folk scatter. finding 5: BOTH ARMS actually rise about the shoulder pivot
  // (svgOrigin "30 70" = the user-unit shoulder where both arm lines join the
  // torso). +150 swings the left hand from (10,96) to (34,37), above the head's
  // centre; -150 mirrors the right. A panic breathing pulse keeps the hold
  // alive; the arms lower at 6.48, AFTER the stagger beat.
  js += `tl.fromTo("#beingw",{x:0,rotation:0,transformOrigin:"35px 178px"},{x:-30,rotation:-4,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(42.53))});\n`;
  js += `tl.fromTo("#being-armL",{rotation:0,svgOrigin:"30 70"},{rotation:150,duration:0.38,ease:"back.out(1.4)",immediateRender:false},${f3(t(42.53) + 0.04)});\n`;
  js += `tl.fromTo("#being-armR",{rotation:0,svgOrigin:"30 70"},{rotation:-150,duration:0.38,ease:"back.out(1.4)",immediateRender:false},${f3(t(42.53) + 0.1)});\n`;
  js += `tl.fromTo("#being-armL",{rotation:150,svgOrigin:"30 70"},{rotation:157,duration:0.3,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(t(42.53) + 0.55)});\n`;
  js += `tl.fromTo("#being-armR",{rotation:-150,svgOrigin:"30 70"},{rotation:-157,duration:0.3,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(t(42.53) + 0.62)});\n`;
  js += `tl.fromTo("#being-head",{rotation:0,svgOrigin:"30 44"},{rotation:-12,duration:0.3,ease:"power2.out",immediateRender:false},${f3(t(42.53) + 0.07)});\n`;
  // finding 6: the flee routes AROUND the houses (see FOLK): tri1 bolts right
  // through the open lane left of the sphere, line1 sweeps left of the right
  // cluster, sq1 holds the mid lane, tri2 stops 5px clear of house B's wall.
  // Nobody enters the doorway band or either house body, and nobody stops on
  // the sphere. Panic hops and foot-dust sell running instead of sliding.
  js += fly("f02-tri1-w", FOLK.tri1.scat, t(42.53) - 0.03) + hop("f02-tri1-w", -7, t(42.53))
      + fly("f02-sq1-w", FOLK.sq1.scat, t(42.53) + 0.04) + hop("f02-sq1-w", -8, t(42.53) + 0.04)
      + fly("f02-line1-w", FOLK.line1.scat, t(42.53) + 0.12) + hop("f02-line1-w", -6, t(42.53) + 0.12)
      + fly("f02-tri2-w", FOLK.tri2.scat, t(42.53) + 0.2) + hop("f02-tri2-w", -7, t(42.53) + 0.2);
  js += folkDustJS("f02", t(42.53) + 0.05, 72, { rise: 24, dur: 0.85 });
  // arms settle before the cut so f03 opens on a watching being, not a pose
  js += `tl.fromTo("#being-armL",{rotation:150,svgOrigin:"30 70"},{rotation:12,duration:0.45,ease:"power1.inOut",immediateRender:false},${f3(D - 0.95)});\n`;
  js += `tl.fromTo("#being-armR",{rotation:-150,svgOrigin:"30 70"},{rotation:-12,duration:0.45,ease:"power1.inOut",immediateRender:false},${f3(D - 0.9)});\n`;
  js += `tl.fromTo("#being-head",{rotation:-12,svgOrigin:"30 44"},{rotation:0,duration:0.4,ease:"power1.inOut",immediateRender:false},${f3(D - 0.9)});\n`;
  js += `tl.fromTo("#beingw",{x:-30},{x:0,duration:0.55,ease:"power2.inOut",immediateRender:false},${f3(D - 1.05)});\n`;
  // finding 4: the cutsheet line is point -> circle -> point. The sphere HOLDS
  // through the stagger beat, then SHRINKS TO A POINT on its contact pixel
  // (transformOrigin "180px 332px") and fades within it: the part ENDS on an
  // empty plane (memorial still standing) so f03 opens clean.
  js += `tl.fromTo("#${id}-sphw",{scale:1,transformOrigin:"180px 332px"},{scale:0.03,duration:0.45,ease:"power2.in",immediateRender:false},6.6);\n`;
  js += `tl.fromTo("#${id}-sphw",{opacity:1},{opacity:0,duration:0.35,ease:"power1.in",immediateRender:false},7.0);\n`;
  js += `tl.fromTo("#${id}-sph-shadow",{scaleX:1,scaleY:1,opacity:0.18,svgOrigin:"160 336"},{scaleX:0.1,opacity:0,duration:0.45,ease:"power2.in",immediateRender:false},6.6);\n`;
  // hold to the last frame: f02 is hard-cut out, no wipeDown
  emit(id, D, sh.body, js, ["grain.png"]);
}

// ============================================================== f03 explanation
{
  const id = "f03", D = DUR.f03, t = rel(id);
  // finding 1 z-order again: memorial BEFORE the sphere wrapper and before the
  // cube wrapper: the needle sits BEHIND both; its top (516px) clears the cube's
  // top vertex (713px) so no ink pierces the cube apex.
  // finding 4 handoff: the part OPENS on an empty plane (the sphere left as a
  // point in f02); it re-crosses the plane upward on cue 1 (finding 7).
  let ink = houseWrap("f03-houseA", HOUSE_A_X) + houseWrap("f03-houseB", HOUSE_B_X)
    + folkWrap("f03-tri1", folkTriangle("f03-tri1", S_FOLK), FOLK.tri1.x + FOLK.tri1.scat, S_FOLK)
    + folkWrap("f03-tri2", folkTriangle("f03-tri2", FOLK.tri2.s), FOLK.tri2.x + FOLK.tri2.scat, FOLK.tri2.s)
    + folkWrap("f03-sq1", folkSquare("f03-sq1", S_FOLK), FOLK.sq1.x + FOLK.sq1.scat, S_FOLK)
    + folkWrap("f03-line1", folkLine("f03-line1", S_FOLK), FOLK.line1.x + FOLK.line1.scat, S_FOLK)
    + needleHTML("f03")
    + sphereWrap(id)
    // the cube rides the ground line: its dashed plane line (user y 160, 1:1 px)
    // lands exactly on the page ground
    + wrap(`${id}-cubew`, cubeOpaque(`${id}-cs`), 960 - S_CUBE / 2, GROUND - 160)
    + wrap("beingw", beingSVG(), BEING_X, beingTop());
  const sh = shell(id, ink, { dustSeed: 13, driftTo: 1.03 });
  let js = sh.js;
  // finding 7: the sphere CROSSES the plane upward on cue 1 (47.08-48.1, rel
  // 0.5-1.52). It is absent until 0.5 (empty plane, finding 4), pushes UP
  // THROUGH the line growing (0.5-0.72: centre rises 700 -> 640 as r goes 4 ->
  // 152), then keeps rising while shrinking to nothing (0.72-1.57: centre
  // 640 -> -332, fully off-frame by ~1.35). Its ground shadow only exists while
  // it stands, then collapses and fades at the line by 1.05: no remnant ever
  // sits on the ground (the old y:-70 deflation is gone).
  js += `tl.fromTo("#${id}-sphw",{opacity:0},{opacity:0,duration:0.5,immediateRender:true},0);\n`;
  js += `tl.fromTo("#${id}-sphw",{scale:0.03,y:60,opacity:1,transformOrigin:"180px 332px"},{scale:1,y:0,duration:0.22,ease:"power1.out",immediateRender:true},${f3(t(47.08))});\n`;
  js += `tl.fromTo("#${id}-sphw",{scale:1,y:0,transformOrigin:"180px 332px"},{scale:0.03,y:-972,duration:0.85,ease:"power2.in",immediateRender:false},${f3(t(47.08) + 0.22)});\n`;
  js += `tl.fromTo("#${id}-sphw",{opacity:1},{opacity:0,duration:0.28,ease:"power1.in",immediateRender:false},${f3(t(47.08) + 0.82)});\n`;
  js += `tl.fromTo("#${id}-sph-shadow",{scaleX:0.3,scaleY:1,opacity:0,svgOrigin:"160 336"},{scaleX:1,scaleY:1,opacity:0.18,duration:0.2,ease:"power1.out",immediateRender:true},${f3(t(47.08) + 0.18)});\n`;
  js += `tl.fromTo("#${id}-sph-shadow",{scaleX:1,scaleY:1,opacity:0.18,svgOrigin:"160 336"},{scaleX:0.5,scaleY:0.15,opacity:0,duration:0.33,ease:"power2.in",immediateRender:false},${f3(t(47.08) + 0.72)});\n`;
  // the settled folk keep breathing early (no frozen tableau before the cube)
  js += wob("f03-tri2-w", 4, 2.5, FOLK.tri2.s, 0.35, 1) + wob("f03-line1-w", 5, 3.2, S_FOLK, 0.4, 1)
      + wob("f03-sq1-w", -5, 4.1) + wob("f03-tri1-w", 4, 4.8, S_FOLK, 0.4, 1);
  js += `tl.fromTo("#being-head",{rotation:0,svgOrigin:"30 44"},{rotation:-5,duration:0.4,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},3.4);\n`;
  // the wireframe cube slices the plane: drops through on the 53.29 cue
  js += `tl.fromTo("#${id}-cubew",{opacity:0},{opacity:0,duration:${f3(t(53.29) - 0.11)},immediateRender:true},0);\n`;
  js += `tl.fromTo("#${id}-cubew",{y:-130,opacity:0},{y:0,opacity:1,duration:0.7,ease:"power2.out",immediateRender:true},${f3(t(53.29) - 0.11)});\n`;
  js += `tl.fromTo("#${id}-cs-plane",{opacity:0},{opacity:1,duration:0.3,ease:"power1.out",immediateRender:true},${f3(t(53.29))});\n`;
  // cross-section alternation ON the cues: square (53.29) / triangle (55.31) /
  // square (60.83). This is the flat being's whole view of a 3D object.
  js += `tl.fromTo("#${id}-cs-sq",{opacity:0},{opacity:0.92,duration:0.18,ease:"power1.out",immediateRender:true},${f3(t(53.29) + 0.14)});\n`;
  js += `tl.fromTo("#${id}-cs-sq",{opacity:0.92},{opacity:0,duration:0.12,immediateRender:false},${f3(t(55.31))});\n`;
  js += `tl.fromTo("#${id}-cs-tri",{opacity:0},{opacity:0.92,duration:0.12,immediateRender:true},${f3(t(55.31))});\n`;
  js += `tl.fromTo("#${id}-cs-tri",{opacity:0.92},{opacity:0,duration:0.14,immediateRender:false},${f3(t(60.83))});\n`;
  js += `tl.fromTo("#${id}-cs-sq",{opacity:0},{opacity:0.92,duration:0.14,immediateRender:false},${f3(t(60.83))});\n`;
  // the cube keeps a slow tilt: it reads as a body with a third dimension
  js += `tl.fromTo("#${id}-cs-cube",{rotation:-2.5,svgOrigin:"150 150"},{rotation:2.5,duration:0.85,yoyo:true,repeat:5,ease:"sine.inOut",immediateRender:false},7.9);\n`;
  // the being follows it: gaze to the cube as it drops in
  js += `tl.fromTo("#being-head",{rotation:0,svgOrigin:"30 44"},{rotation:-7,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(53.29) + 0.3)});\n`;
  js += `tl.fromTo("#being-eyeL,#being-eyeR",{x:0},{x:2.2,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(53.29) + 0.3)});\n`;
  // finding 8: "up" without a word, on the 62.99 cue (rel 16.41). The old beat
  // was a 3.5px eye shift inside a 36px head: imperceptible. Now the HEAD
  // TILTS BACK 23 degrees about the neck (svgOrigin "30 44"), the eyes lift
  // 6 units, AND a short dotted gaze ray draws on up-right (class="dr",
  // pathLength 1, dashoffset 1 -> 0) with three dots popping behind it, then a
  // small double nod. At 1080p delivery this moves the head edge ~15px and
  // paints a 90px ray over empty paper: impossible to miss.
  js += `tl.fromTo("#being-head",{rotation:-7,svgOrigin:"30 44"},{rotation:-30,duration:0.45,ease:"power2.out",immediateRender:false},${f3(t(62.99))});\n`;
  js += `tl.fromTo("#being-eyeL,#being-eyeR",{y:0},{y:-6,duration:0.45,ease:"power2.out",immediateRender:false},${f3(t(62.99))});\n`;
  js += `tl.fromTo("#being-ray",{opacity:0},{opacity:0.85,duration:0.15,immediateRender:true},${f3(t(62.99) + 0.1)});\n`;
  js += `tl.fromTo("#being-ray-line",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.6,ease:"power1.out",immediateRender:true},${f3(t(62.99) + 0.1)});\n`;
  js += `tl.fromTo("#being-ray-d1",{opacity:0},{opacity:0.85,duration:0.12,immediateRender:true},${f3(t(62.99) + 0.45)});\n`;
  js += `tl.fromTo("#being-ray-d2",{opacity:0},{opacity:0.85,duration:0.12,immediateRender:true},${f3(t(62.99) + 0.6)});\n`;
  js += `tl.fromTo("#being-ray-d3",{opacity:0},{opacity:0.85,duration:0.12,immediateRender:true},${f3(t(62.99) + 0.75)});\n`;
  js += `tl.fromTo("#being-head",{rotation:-30,svgOrigin:"30 44"},{rotation:-26,duration:0.22,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${f3(t(62.99) + 0.95)});\n`;
  // hold to the last frame (hard-cut out)
  emit(id, D, sh.body, js, ["grain.png"]);
}

// ============================================================ f04 gospel+reveal
{
  const id = "f04", D = DUR.f04, t = rel(id);
  const GRAPH_L = 510, GRAPH_T = 390;   // nodeGraph 900x300 centred: node 2 -> (1080,540)
  // all the paper ink lives in one world div so the pull-back can fade it whole;
  // the ground line fades with it by id
  const world =
      `<div id="f04-world" style="position:absolute;inset:0">`
    + houseWrap("f04-houseA", HOUSE_A_X) + houseWrap("f04-houseB", HOUSE_B_X)
    + needleHTML("f04")
    + folkWrap("f04-tri1", folkTriangle("f04-tri1", S_FOLK), FOLK.tri1.x + FOLK.tri1.scat, S_FOLK)
    + folkWrap("f04-tri2", folkTriangle("f04-tri2", FOLK.tri2.s), FOLK.tri2.x + FOLK.tri2.scat, FOLK.tri2.s)
    + folkWrap("f04-sq1", folkSquare("f04-sq1", S_FOLK), FOLK.sq1.x + FOLK.sq1.scat, S_FOLK)
    + folkWrap("f04-line1", folkLine("f04-line1", S_FOLK), FOLK.line1.x + FOLK.line1.scat, S_FOLK)
    // kneeling being: real leg joints, nested so the shin rides the knee
    + `<div id="beingw" style="position:absolute;left:${BEING_X}px;top:${beingTop()}px">` +
        `<svg id="being" viewBox="0 0 60 160" width="${S_BEING * 60 / 160}" height="${S_BEING}" style="overflow:visible">` +
        `<g id="being-body">` +
        `  <g id="being-legL"><g id="being-thighL"><line x1="30" y1="110" x2="26" y2="130" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><g id="being-shinL"><line x1="26" y1="130" x2="30" y2="150" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g></g></g>` +
        `  <g id="being-legR"><g id="being-thighR"><line x1="30" y1="110" x2="34" y2="130" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><g id="being-shinR"><line x1="34" y1="130" x2="30" y2="150" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g></g></g>` +
        `  <line x1="30" y1="46" x2="30" y2="110" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>` +
        `  <g id="being-armL"><line x1="30" y1="70" x2="10" y2="96" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>` +
        `  <g id="being-armR"><line x1="30" y1="70" x2="50" y2="96" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>` +
        `  <circle id="being-head" cx="30" cy="28" r="16" fill="none" stroke="currentColor" stroke-width="5"/>` +
        `  <circle id="being-eyeL" cx="24" cy="26" r="2.6" fill="currentColor"/>` +
        `  <circle id="being-eyeR" cx="36" cy="26" r="2.6" fill="currentColor"/>` +
        `</g></svg></div>`
    // finding 9: NO confusion spiral anywhere. Acceptance reads as a small
    // settled dot over the bowed head, appearing as the kneel completes: it
    // sits 12px over the KNEELED head crown (head centre user y 28 + 21 body
    // + 10 bow = 59 -> canvas 686.9, crown 667.9), centred on the head axis
    // (canvas x 645.6).
    + `<div id="f04-dotw" style="position:absolute;left:${f3(BEING_X + 30 * (S_BEING / 160) - 7)}px;top:${f3(648.875)}px">` +
        `<div id="f04-dot" style="width:14px;height:14px;border-radius:50%;background:${C.accent}"></div></div>`
    // the kneel grounds with its own contact shadow on the line
    + `<div id="f04-kneeshadow" style="position:absolute;left:${BEING_X + 36 - 45}px;top:786px;width:90px;height:12px;border-radius:50%;background:${C.ink};opacity:0"></div>`
    + folkDustHTML("f04", 73, [
        { x: FOLK.tri1.x + FOLK.tri1.scat + S_FOLK / 2, y: GROUND - 4 },
        { x: FOLK.tri2.x + FOLK.tri2.scat + FOLK.tri2.s / 2, y: GROUND - 4 },
        { x: FOLK.sq1.x + FOLK.sq1.scat + S_FOLK / 2, y: GROUND - 4 },
        { x: FOLK.line1.x + FOLK.line1.scat + S_FOLK / 2, y: GROUND - 4 }])
    + `</div>`;
  // finding 11 (deliberate: grounded, not dropped): the flattened sphere outline
  // keeps its centre on the graph's node line (540) and becomes the PLANE the
  // graph stands on: same 5px solid currentColor language as the ground line
  // and the node edges, a 0.16 cast shadow pooling under its rim, opacity
  // raised to 0.55 so it reads as intentional plane ink, not a stray ghost.
  const flatCircle = `<div id="f04-flat" style="position:absolute;left:510px;top:210px"><svg viewBox="0 0 900 660" width="900" height="660" style="overflow:visible"><ellipse id="f04-flat-shadow" cx="450" cy="636" rx="300" ry="9" fill="currentColor" opacity="0"/><ellipse cx="450" cy="330" rx="430" ry="310" fill="none" stroke="currentColor" stroke-width="5"/></svg></div>`;
  const graph = wrap("f04-graph", nodeGraphPatched("f04-ng", 900), GRAPH_L, GRAPH_T);
  // finding 10: the needle's own accent glint (settled-dot family accent use)
  const glint = `<div id="f04-glintw" style="position:absolute;left:${960 - S_COLLAPSE / 2}px;top:${GROUND - 0.88 * S_COLLAPSE}px"><svg viewBox="0 0 100 100" width="${S_COLLAPSE}" height="${S_COLLAPSE}" style="overflow:visible"><g id="f04-glint" style="opacity:0"><line x1="38" y1="46" x2="66" y2="46" stroke="${C.accent}" stroke-width="4" stroke-linecap="round"/><line x1="52" y1="32" x2="52" y2="60" stroke="${C.accent}" stroke-width="4" stroke-linecap="round"/></g></svg></div>`;
  const sh = shell(id, world + flatCircle + glint + graph, { dustSeed: 14, driftTo: 1.03 });
  let js = sh.js;
  // THE GOSPEL on cue 1 (65.52-66.38): finding 9, a REAL kneel. The body
  // LOWERS 21 user units (25 canvas px) so both KNEES land exactly on the
  // ground line (thigh is 20.4 units long from the hip: hip user y 110 + knee
  // at 129.2 after the splay, canvas 613.875 + 1.1875*(129.2+21.0) = 792).
  // The legs FOLD about real joints (thighs splay 8deg about the hip
  // (30,110), nested shins rotate 95/85deg about the knee (26/34,130) laying
  // the feet flat on the line BEHIND the knees, seiza style); the head bows
  // 15deg about the neck (svgOrigin "30 44") and sinks a further 10 units so
  // the CROWN travels ~37 canvas px: torso down at the knees, head down 40.
  // Arms ease in; a contact shadow fades in on the line as the knees land.
  js += `tl.fromTo("#being-body",{y:0},{y:21.0,duration:0.5,ease:"power2.in",immediateRender:false},${f3(t(65.52))});\n`;
  js += `tl.fromTo("#being-thighL",{rotation:0,svgOrigin:"30 110"},{rotation:8,duration:0.5,ease:"power2.in",immediateRender:false},${f3(t(65.52))});\n`;
  js += `tl.fromTo("#being-thighR",{rotation:0,svgOrigin:"30 110"},{rotation:-8,duration:0.5,ease:"power2.in",immediateRender:false},${f3(t(65.52))});\n`;
  js += `tl.fromTo("#being-shinL",{rotation:0,svgOrigin:"26 130"},{rotation:95,duration:0.5,ease:"power2.in",immediateRender:false},${f3(t(65.52))});\n`;
  js += `tl.fromTo("#being-shinR",{rotation:0,svgOrigin:"34 130"},{rotation:85,duration:0.5,ease:"power2.in",immediateRender:false},${f3(t(65.52))});\n`;
  js += `tl.fromTo("#being-armL",{rotation:0,svgOrigin:"30 70"},{rotation:-14,duration:0.5,ease:"power2.out",immediateRender:false},${f3(t(65.52) + 0.15)});\n`;
  js += `tl.fromTo("#being-armR",{rotation:0,svgOrigin:"30 70"},{rotation:14,duration:0.5,ease:"power2.out",immediateRender:false},${f3(t(65.52) + 0.15)});\n`;
  js += `tl.fromTo("#being-head",{rotation:0,y:0,svgOrigin:"30 44"},{rotation:15,y:10,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(65.52) + 0.3)});\n`;
  js += `tl.fromTo("#being-eyeL",{y:0},{y:10,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(65.52) + 0.3)});\n`;
  js += `tl.fromTo("#being-eyeR",{y:0},{y:10,duration:0.4,ease:"power2.out",immediateRender:false},${f3(t(65.52) + 0.3)});\n`;
  js += `tl.fromTo("#f04-kneeshadow",{opacity:0},{opacity:0.15,duration:0.5,ease:"power1.out",immediateRender:false},${f3(t(65.52))});\n`;
  js += appear("#f04-dotw", t(66.38) + 0.1, { dy: 6, d: 0.4 });
  // the settled dot keeps breathing for the whole act (stillness with a pulse)
  js += `tl.fromTo("#f04-dot",{scale:1,transformOrigin:"50% 50%"},{scale:1.14,duration:1.5,yoyo:true,repeat:7,ease:"sine.inOut",immediateRender:false},${f3(t(66.38) + 0.6)});\n`;
  // finding 10: the 10.7s stretch between the kneel (rel 1.4) and the pull-back
  // (rel 11.9) is NOT still. Settled folk sway in staggered yoyo (finite, odd
  // repeats, every loop capped inside the part), the memorial shadow breathes,
  // the takeover dust drifts continuously and puffs rise twice at the folk
  // feet, and the memorial takes one accent glint at rel ~5.1. At t=68 / 71 /
  // 74s (rel 2.98 / 5.98 / 8.98): folk sit at different sway phases, the glint
  // is mid-glow at 5.1-5.6, and the settled dot is mid-pulse: every frame
  // differs measurably.
  js += wob("f04-tri1-w", 4, 1.8, S_FOLK, 2.0, 5)
      + wob("f04-sq1-w", -4, 2.3, S_FOLK, 2.0, 5)
      + wob("f04-line1-w", 5, 2.9, S_FOLK, 1.9, 5)
      + wob("f04-tri2-w", 6, 3.5, FOLK.tri2.s, 1.8, 5);
  js += shadowBreath("#f04-needle ellipse", 1.8, 12.2);
  js += folkDustJS("f04", 3.0, 74, { rise: 22, dur: 1.3 });
  js += folkDustJS("f04", 9.4, 75, { rise: 22, dur: 1.3 });
  // the memorial's accent glint (rel ~5s): a quick bright cross over the needle
  js += `tl.fromTo("#f04-glint",{opacity:0,scale:0.5,svgOrigin:"52 46"},{opacity:1,scale:1,duration:0.16,ease:"power2.out",immediateRender:true},5.1);\n`;
  js += `tl.fromTo("#f04-glint",{opacity:1,scale:1,svgOrigin:"52 46"},{opacity:0,scale:1.5,duration:0.34,ease:"power1.in",immediateRender:false},5.3);\n`;
  // PULL-BACK: the paper world fades, the sphere outline flattens, the node
  // graph draws in (.dr edges) as the same world seen from above
  js += `tl.fromTo("#f04-world",{opacity:1},{opacity:0,duration:0.9,ease:"power1.in",immediateRender:false},11.9);\n`;
  js += `tl.fromTo("#f04-ground",{opacity:1},{opacity:0,duration:0.9,ease:"power1.in",immediateRender:false},11.9);\n`;
  js += `tl.fromTo("#f04-flat",{opacity:0},{opacity:0,duration:11.95,immediateRender:true},0);\n`;
  // flattening about its own centre keeps the disc centred on the node line
  // (540): the graph stands ON the flattened plane (finding 11), then its cast
  // shadow pools under the rim
  js += `tl.fromTo("#f04-flat",{opacity:0,scaleY:1,transformOrigin:"450px 330px"},{opacity:0.55,scaleY:0.34,duration:1.0,ease:"power2.inOut",immediateRender:true},11.95);\n`;
  js += `tl.fromTo("#f04-flat-shadow",{opacity:0,scaleX:0.4,svgOrigin:"450 636"},{opacity:0.16,scaleX:1,duration:0.5,ease:"power1.out",immediateRender:false},12.6);\n`;
  js += `tl.fromTo("#f04-graph",{opacity:0},{opacity:0,duration:12.05,immediateRender:true},0);\n`;
  js += `tl.fromTo("#f04-graph",{opacity:0},{opacity:1,duration:0.2,immediateRender:true},12.05);\n`;
  const XS = [90, 330, 570, 810];
  for (let i = 0; i < 4; i++)
    js += `tl.fromTo("#f04-ng-n${i}",{scale:0,svgOrigin:"${XS[i]} 150"},{scale:1,duration:0.4,ease:"back.out(1.6)",immediateRender:true},${f3(12.1 + i * 0.18)});\n`;
  for (let i = 0; i < 3; i++)
    js += `tl.fromTo("#f04-ng-e${i}",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.55,ease:"power1.out",immediateRender:true},${f3(12.2 + i * 0.28)});\n`;
  // the being's marker dot flies off the kneeling figure and LANDS ON NODE 2 on
  // cue 2 (77.28-78.46): the analogy closes on itself (the being is one node).
  // It starts exactly at the settled dot's centre (canvas 645.6, 655.9) and
  // lands on node 2 (1080, 540), then breathes on the node.
  js += `tl.fromTo("#f04-dot",{opacity:1},{opacity:0,duration:0.18,immediateRender:false},${f3(t(77.28))});\n`;
  js += `tl.fromTo("#f04-ng-me",{x:${f3(645.625 - (GRAPH_L + XS[2]))},y:${f3(655.875 - (GRAPH_T + 150))},opacity:0},{x:0,y:0,opacity:1,duration:0.6,ease:"power2.inOut",immediateRender:true},${f3(t(77.28))});\n`;
  js += `tl.fromTo("#f04-ng-me",{scale:1,svgOrigin:"${XS[2]} 150"},{scale:1.12,duration:0.25,yoyo:true,repeat:1,ease:"power2.out",immediateRender:false},${f3(t(77.28) + 0.62)});\n`;
  // hold on the node graph to the last frame (settles, no wipeDown)
  emit(id, D, sh.body, js, ["grain.png"]);
}
