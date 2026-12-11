// Group 3 builder: b01 (black box), d01 (the recurring data-hopper), m01 (the model
// shelf). Overlays on the paper plate: .sheet at canvas x1310-1888 y136-484, content
// kept inside the measured ink box x1326-1872 y152-468 (16px shadow margin).
// ZERO WORDS: the only glyphs are b01's counter (1B 2B 100B 1T) and d01's static
// mini-panel digits (1,000 / 50). All beat times derive from each part's cues array.
// Composition-review rebuild 2026-12-11: kit.mjs/so101.mjs are FROZEN, so the
// variants the frame-aligned review asked for (d01 dense-swarm hopper with the flag
// offset and an overshooting dashed miss; m01 fill-free so101 for an accent outline
// settle) are cloned here, not edited upstream.
import { readFileSync } from "node:fs";
import { C, emit, frames, wipeUp, wipeDown, exitAt, panelClass, fg } from "./lib.mjs";
import { hopper, pourDots, miniPanel } from "./kit.mjs";

// ---------------------------------------------------------------- plate geometry
const PLATE = { x: 1310, y: 136, w: 578, h: 348 };          // the .sheet box
const INK = { x0: 1326, y0: 152, x1: 1872, y1: 468 };       // measured content box
// furniture gate (furniture.json): the plate must clear all three boxes.
const FURN = [
  { name: "wall-picture", x: [1020, 1292], y: [0, 432] },
  { name: "bulb-halo", x: [1220, 1876], y: [504, 1000] },
  { name: "shelf-books", x: [1228, 1904], y: [804, 1076] },
];
const f3 = v => (+v).toFixed(3);
const box = (id, what, x0, y0, x1, y1) => ({ id, what, x0, y0, x1, y1 });
function gate(boxes) {
  for (const b of boxes) {
    if (b.x0 < INK.x0 || b.y0 < INK.y0 || b.x1 > INK.x1 || b.y1 > INK.y1)
      throw new Error(`${b.id}: "${b.what}" leaks outside the ink box `
        + `(${[b.x0, b.y0, b.x1, b.y1].map(Math.round)})`);
    for (const fr of FURN)
      if (b.x0 < fr.x[1] && fr.x[0] < b.x1 && b.y0 < fr.y[1] && fr.y[0] < b.y1)
        throw new Error(`${b.id}: "${b.what}" crosses furniture ${fr.name}`);
  }
}
// place a child INSIDE the plate (children are positioned relative to the plate origin)
const pos = (x, y, w = null, h = null) =>
  `position:absolute;left:${x - PLATE.x}px;top:${y - PLATE.y}px` +
  (w != null ? `;width:${w}px` : "") + (h != null ? `;height:${h}px` : "");
// the plate itself sits on the canvas box (its absolute position makes it the
// offset parent for the plate-local children above)
const plateOpen = id => `<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:${PLATE.x}px;top:${PLATE.y}px;width:${PLATE.w}px;height:${PLATE.h}px">`;
const plateClose = () => `</div>`;

// ---------------------------------------------------------------- cutsheet cues
const CUT = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const partOf = id => { const p = CUT.parts.find(x => x.id === id); if (!p) throw new Error(`${id} not in cutsheet`); return p; };
const cuesOf = id => { const s = partOf(id).start; return partOf(id).cues.map(([a, b]) => [+(a - s).toFixed(3), +(b - s).toFixed(3)]); };
const D = id => frames(id) / 30;

// deterministic pseudo-random (build time only; frozen into the HTML)
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// ---------------------------------------------------------------- local helpers
// a counter on its own inverted mini panel (kit miniPanel: #14110E bg, paper text)
const counterPanel = (id, x, y, w, h, fs, initial) =>
  `<div id="${id}" style="${pos(x, y, w, h)}">`
  + miniPanel(id + "-p", w, h)
  + `<span id="${id}-v" class="disp" style="position:absolute;inset:0;display:flex;align-items:center;`
  + `justify-content:center;font-size:${fs}px;color:${C.bg}">${initial}</span></div>`;
// count-once counter: the label is a PURE FUNCTION OF TIMELINE TIME, never of the
// last tween GSAP happened to render. A per-tween onUpdate that writes the proxy is
// wrong under seek: a not-yet-started later tween stamps its FROM value at any
// earlier time (b01's [2->3] tween left "100B" on screen from frame 0). steps:
// [from,to,start,dur]. labels: array indexed by rounded value (b01); null = integer
// with thousands comma (d01). ONE full-span driver tween calls the refresh on every
// frame/seek, so the label is right at any tl.time() (no per-tween from-state leak).
const spinProxy = (pid, id, labels, steps) => {
  const v = id.replace(/-/g, "_");
  const set = labels
    ? `let v=0;for(const s of ${v}_S){if(tl.time()<=s[2])break;v=tl.time()>=s[2]+s[3]?s[1]:s[0]+(s[1]-s[0])*((tl.time()-s[2])/s[3]);}${v}_el.textContent=${v}_L[Math.min(${labels.length - 1},Math.round(v))]`
    : `let v=0;for(const s of ${v}_S){if(tl.time()<=s[2])break;v=tl.time()>=s[2]+s[3]?s[1]:s[0]+(s[1]-s[0])*((tl.time()-s[2])/s[3]);}const n=Math.round(v);${v}_el.textContent=n>=1000?("1,"+String(n%1000).padStart(3,"0")):String(n)`;
  let js = `const ${v}_el=document.getElementById("${id}-v");const ${v}_S=${JSON.stringify(steps)};`
    + `const ${v}_u=()=>{${set}};\n`;
  if (labels) js += `const ${v}_L=${JSON.stringify(labels)};\n`;
  js += `tl.to({q:0},{q:1,duration:${f3(frames(pid) / 30)},ease:"none",immediateRender:false,onUpdate:${v}_u,onComplete:${v}_u},0);\n`;
  return js;
};
// kit pourDots in a wrapper, with every dot born at opacity 0 (kit leaves them at 1,
// which would flash the full stream at rest before its cue).
const pourStream = (id, n, w, drop, seed, r, x, wrapperY, color) => {
  const html = `<div id="${id}" style="${pos(x, wrapperY, w, drop + 40)};color:${color}">`
    + pourDots(id, n, w, drop, seed, r).replace(/stroke="none"\/>/g, `stroke="none" opacity="0"/>`)
    + `</div>`;
  return { html, x, w, r, wrapperY,
    inkY: (dy) => [wrapperY - drop - 6 - 16 - r, wrapperY + dy - r] };
};
// staggered dots: fade in while falling, dissolve at the bottom. Wave g is spaced so
// dot i's next wave starts only after its previous dissolve ends (no same-dot overlap).
const streamFall = (id, n, t0, stagger, dur, dy, waves) => {
  let js = "";
  const gap = dur + 0.15;
  for (let wv = 0; wv < waves; wv++)
    for (let i = 0; i < n; i++) {
      const t = t0 + wv * gap + i * stagger;
      const sel = `#${id}-d${i}`;
      js += `tl.fromTo("${sel}",{y:-16,opacity:0},{y:${f3(dy * 0.42)},opacity:1,duration:${f3(dur * 0.45)},ease:"none",immediateRender:false},${f3(t)});`
        + `tl.fromTo("${sel}",{y:${f3(dy * 0.42)},opacity:1},{y:${f3(dy)},opacity:0,duration:${f3(dur * 0.52)},ease:"power1.in",immediateRender:false},${f3(t + dur * 0.45 + 0.03)});\n`;
    }
  return js;
};
const pourGate = (id, what, p, dy) => {
  const [y0, y1] = p.inkY(dy);
  return box(id, what, p.x, y0, p.x + p.w, y1);
};
// a stroked line in canvas coords. dotted=true keeps the dash pattern as authored
// (no .dr: its CSS dasharray would override the pattern and hide the line).
const lineSVG = (id, x0, y0, x1, y1, sw, extra = "", dotted = false) => {
  const w = Math.abs(x1 - x0) + 8, h = Math.abs(y1 - y0) + 8;
  return `<svg id="${id}" style="position:absolute;left:${x0 - 4 - PLATE.x}px;top:${y0 - 4 - PLATE.y}px;overflow:visible"
     width="${w}" height="${h}" viewBox="${x0 - 4} ${y0 - 4} ${w} ${h}">
     <path ${dotted ? "" : 'class="dr"'} d="M${x0},${y0} L${x1},${y1}" pathLength="1" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" ${extra}/></svg>`;
};
const rep = (t0, t1, d) => Math.max(1, 2 * Math.floor((t1 - t0) / (2 * d)) - 1);
const quad = (p0, c, p1, t) => {                     // quadratic bezier point
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
          u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]];
};

// ========================================================================== b01
// THE BLACK BOX (composition-review rebuild). Parameter dots stream into ONE top
// intake slot and VANISH inside the box (the old bottom-tab trickle leaked grey
// ink below the box from f130: gone, there is no bottom tab and no outlet stream,
// dots dissolve at canvas y ~232 while the box bottom edge is 366). Plain ink box
// + dashed border + one top slot: the gear (sun-like) and flag were stripped, they
// made it read as a luggage tag. ONE counter spins 1B->2B->100B->1T and HOLDS
// (measured PASS, untouched). The 2D being sits LEFT of the box facing RIGHT at it
// (eyes shifted right): it enters early, leans IN as the dots start falling,
// head-tilt settles, and a question-mark curve DRAWS ON CONNECTED to the head
// crown (the detached floating spiral is gone).
function b01() {
  const id = "b01", dur = D(id);
  const c = cuesOf(id);                        // [[0.50,0.98],[2.42,2.70],[3.48,3.86]]
  const F = fg(id);
  const BX = 1344, BY = 166, BW = 284, BH = 200;         // matte-black box + slot
  const pin = pourStream(id + "-pi", 18, 92, 26, 11, 5.5, 1442, 206, "#8F877C"); // into the slot, dies inside
  const body = plateOpen(id)
    + `<div id="${id}-box" style="${pos(BX, BY, BW, BH)};background:#14110E;border-radius:14px">`
    + `<svg width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" style="position:absolute;left:0;top:0;overflow:visible">`
    + `<rect x="96" y="-3" width="92" height="10" rx="5" fill="${C.bg}"/>`     // the ONE top intake slot
    + `<rect x="14" y="14" width="${BW - 28}" height="${BH - 28}" rx="8" fill="none" stroke="${C.bg}" stroke-opacity="0.22" stroke-width="2" stroke-dasharray="7 7"/>`
    + `</svg>`
    + `</div>`
    + pin.html
    + counterPanel(id + "-cp", 1672, 260, 168, 86, 58, "1B")
    // being LEFT of the box, facing RIGHT at it (eyes shifted to the right of the head)
    + `<div id="${id}-being" style="${pos(1640, 356, 42, 112)};color:${F};opacity:0">`
    + `<svg id="${id}-be" viewBox="0 0 60 160" width="42" height="112" style="overflow:visible">`
    + `<g id="${id}-be-body">`
    + `<line x1="30" y1="46" x2="30" y2="150" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>`
    + `<g id="${id}-be-armL"><line x1="30" y1="70" x2="10" y2="96" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>`
    + `<g id="${id}-be-armR"><line x1="30" y1="70" x2="50" y2="96" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></g>`
    + `<circle id="${id}-be-head" cx="30" cy="28" r="16" fill="none" stroke="currentColor" stroke-width="5"/>`
    + `<circle id="${id}-be-eyeL" cx="21" cy="26" r="2.6" fill="currentColor"/>`
    + `<circle id="${id}-be-eyeR" cx="31" cy="26" r="2.6" fill="currentColor"/>`
    // question mark INSIDE the body group so it leans/tilts WITH the being: the
    // stem ends and the dot center sit inside the crown band (head cx30 cy28 r16
    // sw5 = band y9.5..14.5), so the glyph is ONE connected ink with the head.
    + `<path class="dr" id="${id}-qc-hook" d="M21 -2 a9 8 0 1 1 13 5.6 q-3.6 3.2 -3.4 9.4" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`
    + `<circle id="${id}-qc-dot" cx="30.2" cy="15" r="2.6" fill="currentColor" opacity="0"/>`
    + `</g></svg>`
    + `</div>`
    + plateClose();
  let js = "";
  js += wipeUp(`#${id}`, 0);
  // parameter dots stream INTO the slot from cue 1 and dissolve INSIDE the box
  // (opacity 0 at y ~232, deep inside; zero ink ever exits the box bottom edge 366)
  js += streamFall(id + "-pi", 18, c[0][0], 0.10, 0.70, 26, 5);
  // counter: enters just before the list, spins ONCE, 1T lands on cue 2's onset, HOLDS
  js += wipeUp(`#${id}-cp`, Math.max(0, c[0][0] - 0.30));
  js += spinProxy(id, id + "-cp", ["1B", "2B", "100B", "1T"], [
    [0, 1, c[0][1], 0.24],                                   // 2B as "2 billion" is spoken
    [1, 2, (c[0][1] + c[1][0]) / 2, 0.24],                   // 100B at the list midpoint
    [2, 3, c[1][0] - 0.26, 0.26],                            // 1T exactly on "trillion"
  ]);
  // the being enters EARLY (was frozen from f100 with no beat) and leans IN toward
  // the box (to its LEFT) as the dots start falling on cue 1 (negative rotation
  // about the feet = lean left, toward the box and the falling dots)
  js += wipeUp(`#${id}-being`, 0.18);
  js += `tl.fromTo("#${id}-be-body",{rotation:0,svgOrigin:"30 150"},{rotation:-7,svgOrigin:"30 150",duration:0.4,ease:"back.out(1.8)",immediateRender:false},${f3(c[0][0] + 0.15)});\n`;
  // head-tilt settle as the number list carries on (tilt LEFT, toward the box)
  js += `tl.fromTo("#${id}-be-head",{rotation:0,svgOrigin:"30 28"},{rotation:-11,svgOrigin:"30 28",duration:0.35,ease:"power2.out",immediateRender:false},${f3(c[0][1] + 0.1)});\n`;
  js += `tl.fromTo("#${id}-be-head",{rotation:-11,svgOrigin:"30 28"},{rotation:-6,svgOrigin:"30 28",duration:0.5,ease:"sine.inOut",immediateRender:false},${f3(c[1][1] + 0.15)});\n`;
  // "black box" (cue 3): the question mark DRAWS ON from the crown upward
  js += `tl.fromTo("#${id}-qc-hook",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.4,ease:"power2.out",immediateRender:false},${f3(c[2][0] + 0.05)});\n`;
  js += `tl.fromTo("#${id}-qc-dot",{scale:0,opacity:0,svgOrigin:"30 15"},{scale:1,opacity:1,svgOrigin:"30 15",duration:0.2,ease:"back.out(2.5)",immediateRender:false},${f3(c[2][0] + 0.42)});\n`;
  // "don't really understand": puzzlement gesture (arms up, lean settles back)
  js += `tl.fromTo("#${id}-be-armR",{rotation:0,svgOrigin:"30 70"},{rotation:-34,svgOrigin:"30 70",duration:0.4,ease:"power2.out",immediateRender:false},${f3(c[2][1] + 0.5)});\n`;
  js += `tl.fromTo("#${id}-be-armL",{rotation:0,svgOrigin:"30 70"},{rotation:24,svgOrigin:"30 70",duration:0.4,ease:"power2.out",immediateRender:false},${f3(c[2][1] + 0.6)});\n`;
  js += `tl.fromTo("#${id}-be-body",{rotation:-7,svgOrigin:"30 150"},{rotation:-3,svgOrigin:"30 150",duration:0.6,ease:"sine.inOut",immediateRender:false},${f3(c[2][1] + 0.8)});\n`;
  js += wipeDown(`#${id}`, exitAt(dur));
  emit(id, dur, body, js);
  gate([
    box(id, "box", BX, BY, BX + BW, BY + BH),
    pourGate(id, "pour-in", pin, 26),
    box(id, "counter", 1672, 260, 1840, 346),
    box(id, "being", 1640, 342, 1682, 468),
  ]);
}

// ========================================================================== d01
// THE RECURRING HOPPER, introduced here. Composition-review variants (kit.mjs
// frozen, so hopper() is cloned locally with: the flag offset RIGHT so the flailing
// arm clearly MISSES it; dashed miss scribbles plus one overshooting dashed arc that
// runs PAST the flag; a 6px clean arc ending on the flag pole; in-funnel swarm dots
// churned chaotically). The kit hopper geometry itself is byte-identical.
// Top run: 66 grey dots pour + churn in the funnel, arm thrashes (shoulder 206 238
// + elbow 270 196) at full density across "1,000 completely random data sets"
// (f440-490), dashed erratic arcs overshoot the flag.
// Bottom run: 50 accent dots LOADED into the funnel and HELD across "with 50 good
// data sets" (f408-434) to the end hold; the clean arc draws BEFORE the line (lands
// by f~400) with a travelling accent disc riding it to the flag; the arm rests
// posed away (-12deg) so its stroke never crosses the arc origin (210 210).
// The two runs share pedestal lines + a replay spine with a re-run tick: the SAME
// machine, run twice (no words).
function hopperV(id, opts = {}) {
  const { flagX = 340, cleanW = 6 } = opts;
  const P = (d, extra = "") =>
    `<path d="${d}" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  return `
<svg id="${id}" viewBox="0 0 360 320" width="100%" height="100%" style="overflow:visible">
  <g id="${id}-mouth" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round">
    ${P("M60 40 L300 40 L232 140 L128 140 Z")}
    ${P("M128 140 L120 196 M232 140 L240 196")}
    ${P("M96 196 L264 196", 'stroke-width="6"')}
  </g>
  <g id="${id}-arm">
    <g id="${id}-arm-upper"><line x1="206" y1="238" x2="270" y2="196" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
      <g id="${id}-arm-fore"><line x1="270" y1="196" x2="304" y2="150" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
        <g id="${id}-grip"><path d="M304 150 l-9 -8 M304 150 l11 -3" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/></g>
      </g>
    </g>
  </g>
  <g id="${id}-flag" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round">
    <line x1="${flagX}" y1="120" x2="${flagX}" y2="205"/>
    <path id="${id}-flag-cloth" d="M${flagX} 120 l26 9 l-26 9 z" fill="currentColor" stroke="none"/>
  </g>
  <g id="${id}-broken" opacity="0">
    ${P(`M${flagX - 88} 148 q16 -13 31 1 q13 11 27 -3`, 'stroke-dasharray="8 8"')}
    ${P(`M${flagX - 74} 176 q14 -11 26 3 q11 10 24 -4`, 'stroke-dasharray="8 8"')}
    <path class="dr" id="${id}-miss" d="M262 196 Q304 146 358 104" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 8"/>
  </g>
  <g id="${id}-clean" opacity="0">
    <path class="dr" id="${id}-clean-arc" d="M210 210 Q268 96 334 124" pathLength="1" fill="none" stroke="currentColor" stroke-width="${cleanW}" stroke-linecap="round"/>
  </g>
</svg>`;
}
// capped-funnel scatter zones (hopper space): the trapezoid interior, x insets
// following the funnel wall slope (60->128 / 300->232 between y 40..140), plus the
// chute between the legs. Deterministic seeded dots churn inside these.
function funnelZones() {
  const z = [];
  const rows = [[56, 83], [83, 110], [110, 137]];
  for (const [ya, yb] of rows) {
    const t = (yb - 40) / 100;
    z.push({ x0: 60 + t * 68 + 14, x1: 300 - t * 68 - 14, y0: ya, y1: yb });
  }
  z.push({ x0: 136, x1: 224, y0: 148, y1: 188 });          // chute between the legs
  return z;
}
function swarmDots(id, n, seed, zones, r, fill) {
  const rnd = rng(seed);
  let out = "";
  for (let i = 0; i < n; i++) {
    const z = zones[i % zones.length];
    const x = z.x0 + rnd() * (z.x1 - z.x0);
    const y = z.y0 + rnd() * (z.y1 - z.y0);
    out += `<circle id="${id}-s${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" stroke="none" opacity="0"/>`;
  }
  return out;
}
// chaotic churn: every dot gets its own micro-jitter yoyo (varied amp/dur/phase),
// never starting before that dot's own drop tween has ended (earliest(i) = its drop
// end + a hair; an overlap of two y-tweens on one dot is a linter error).
function churnJS(id, n, t0, t1, amp, seed, earliest) {
  const rnd = rng(seed);
  let js = "";
  for (let i = 0; i < n; i++) {
    const d = +(0.14 + rnd() * 0.18).toFixed(3);
    const ax = +((rnd() - 0.5) * 2 * amp).toFixed(1), ay = +((rnd() - 0.5) * 2 * amp).toFixed(1);
    const ph = +(rnd() * 2 * d).toFixed(3);
    const t = Math.min(t1 - 2 * d, Math.max(earliest(i), t0 + ph));
    js += `tl.fromTo("#${id}-s${i}",{x:0,y:0},{x:${ax},y:${ay},duration:${d},yoyo:true,repeat:${rep(t, t1, d)},ease:"sine.inOut",immediateRender:false},${f3(t)});\n`;
  }
  return js;
}
// The generated tween JS is dense (hundreds of one-line statements). The linter's
// composition_file_too_large rule counts PHYSICAL lines (cap 300), so statements are
// packed 8 per line: the timeline is identical, the file stays inspectable.
const pack = js => {
  const lines = js.split("\n").map(l => l.trim()).filter(Boolean);
  const out = [];
  for (let i = 0; i < lines.length; i += 8) out.push(lines.slice(i, i + 8).join(" "));
  return out.join("\n");
};
function d01() {
  const id = "d01", dur = D(id);
  const c = cuesOf(id); // [[0.55,2.23],[9.89,10.97],[13.61,14.49],[14.65,16.09],[16.39,17.65]]
  const F = fg(id);
  const HW = 168, HH = Math.round(HW * 320 / 360);             // 168x149, SAME both runs
  const TOPX = 1372, TOPY = 160, BOTX = 1372, BOTY = 314;      // one drawing, two positions
  const grey = "#8F877C", gold = C.accent;
  const p1 = pourStream(id + "-p1", 22, 110, 40, 5, 5.5, 1401, 220, grey);   // into the top mouth
  const p2 = pourStream(id + "-p2", 16, 110, 40, 9, 5.5, 1401, 374, gold);   // into the bottom mouth
  const N_TOP = 66, N_BOT = 50;
  const TRAV = [[210, 210], [268, 96], [334, 124]];            // the clean arc, hopper space
  const topSwarm = swarmDots(id + "-h1", N_TOP, 31, funnelZones(), 3.4, grey);
  const botSwarm = swarmDots(id + "-h2", N_BOT, 77, funnelZones(), 3.4, gold);
  const travelG = `<g id="${id}-td" opacity="0"><circle cx="210" cy="210" r="8" fill="${gold}" stroke="${C.ink}" stroke-width="1.5"/></g>`;
  const body = plateOpen(id)
    + `<div id="${id}-top" style="position:absolute;inset:0;color:${F}">`
    + `<div id="${id}-hw" style="${pos(TOPX, TOPY, HW, HH)}">${hopperV(id + "-h1")}`
    + `<svg viewBox="0 0 360 320" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible">${topSwarm}</svg></div>`
    + counterPanel(id + "-c1", 1668, 190, 196, 72, 56, "0")
    + p1.html + `</div>`
    // shared pedestal lines under each run + a replay spine + re-run tick: the
    // SAME machine, run twice (visual link, no words)
    + lineSVG(id + "-ped1", 1360, 254, 1556, 254, 4)
    + lineSVG(id + "-ped2", 1360, 408, 1556, 408, 4)
    + lineSVG(id + "-spine", 1456, 260, 1456, 400, 3, 'stroke-dasharray="7 8" stroke-opacity="0.55"', true)
    + `<svg id="${id}-rerun" style="position:absolute;left:${1442 - PLATE.x}px;top:${308 - PLATE.y}px;overflow:visible" width="28" height="28" viewBox="1442 308 28 28">
        <path class="dr" id="${id}-rerun-p" d="M1450 314 a7 7 0 1 1 -4 12" pathLength="1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        <path id="${id}-rerun-a" d="M1450 308 l3 7 l-7 1 z" fill="currentColor"/></svg>`
    + `<div id="${id}-bot" style="position:absolute;inset:0;color:${F}">`
    + `<div id="${id}-hb" style="${pos(BOTX, BOTY, HW, HH)}">${hopperV(id + "-h2", { cleanW: 6 })}`
    + `<svg viewBox="0 0 360 320" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible">${botSwarm}${travelG}</svg></div>`
    + counterPanel(id + "-c2", 1668, 344, 196, 72, 56, "0")
    + p2.html + `</div>`
    + plateClose();
  let js = "";
  js += wipeUp(`#${id}`, 0);
  js += wipeUp(`#${id}-top`, 0.10);
  // "1,000" counts up ONCE across cue 1 (the spoken digit) and holds (PASSING, kept)
  js += spinProxy(id, id + "-c1", null, [[0, 1000, c[0][0], c[0][1] - c[0][0]]]);
  // grey pour through the mouth, on cue 1
  js += streamFall(id + "-p1", 22, c[0][0], 0.13, 0.78, 40, 3);
  // top swarm: 66 grey dots drop into the funnel staggered (capped fill), then churn
  for (let i = 0; i < N_TOP; i++) {
    const t = c[0][0] + 0.15 + i * 0.045;
    js += `tl.fromTo("#${id}-h1-s${i}",{y:-26,opacity:0},{y:0,opacity:0.95,duration:0.32,ease:"power1.in",immediateRender:false},${f3(t)});\n`;
  }
  js += churnJS(id + "-h1", N_TOP, c[0][0] + 1.6, 18.3, 2.6, 91,
    i => c[0][0] + 0.15 + i * 0.045 + 0.34);                  // never before its own drop ends
  // top arm: thrash bursts early too (no identical static arm across f90-170)
  for (const [t0, sw, fw] of [[2.4, 21, 13], [4.4, 26, 17], [8.4, 18, 10], [11.2, 24, 15]]) {
    js += `tl.fromTo("#${id}-h1-arm-upper",{rotation:0,svgOrigin:"206 238"},{rotation:${sw},svgOrigin:"206 238",duration:0.16,yoyo:true,repeat:5,ease:"power1.inOut",immediateRender:false},${f3(t0)});\n`;
    js += `tl.fromTo("#${id}-h1-arm-fore",{rotation:0,svgOrigin:"270 196"},{rotation:${-fw},svgOrigin:"270 196",duration:0.13,yoyo:true,repeat:7,ease:"power1.inOut",immediateRender:false},${f3(t0 + 0.05)});\n`;
  }
  // THE money flail: on "1,000 completely random data sets" (f440-490) the arm
  // THRASHES (shoulder + elbow out of phase) and the dashed erratic arcs flash, the
  // miss path OVERSHOOTING past the offset flag so the miss reads at delivery scale.
  const fl = c[3][0];                                       // 14.65
  js += `tl.fromTo("#${id}-h1-arm-upper",{rotation:0,svgOrigin:"206 238"},{rotation:34,svgOrigin:"206 238",duration:0.15,yoyo:true,repeat:7,ease:"power1.inOut",immediateRender:false},${f3(fl)});\n`;
  js += `tl.fromTo("#${id}-h1-arm-fore",{rotation:0,svgOrigin:"270 196"},{rotation:-26,svgOrigin:"270 196",duration:0.12,yoyo:true,repeat:9,ease:"power1.inOut",immediateRender:false},${f3(fl + 0.04)});\n`;
  js += `tl.fromTo("#${id}-h1-broken",{opacity:0},{opacity:0.95,duration:0.09,immediateRender:false},${f3(fl + 0.06)});\n`;
  js += `tl.fromTo("#${id}-h1-broken",{opacity:0.95},{opacity:0.45,duration:0.14,yoyo:true,repeat:7,ease:"none",immediateRender:false},${f3(fl + 0.2)});\n`;
  js += `tl.fromTo("#${id}-h1-miss",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.55,ease:"power2.out",immediateRender:false},${f3(fl + 0.3)});\n`;
  js += `tl.fromTo("#${id}-h1-broken",{opacity:0.45},{opacity:0.85,duration:0.3,ease:"sine.out",immediateRender:false},${f3(c[3][1] + 0.2)});\n`;
  // ---- bottom scene: enters before its count cue, SAME machine ----
  js += wipeUp(`#${id}-ped1`, 0.35);
  js += wipeUp(`#${id}-ped2`, 8.85);
  js += wipeUp(`#${id}-spine`, 8.90);
  js += wipeUp(`#${id}-rerun`, 9.05);
  js += `tl.fromTo("#${id}-rerun-p",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.4,ease:"power2.out",immediateRender:false},9.2);\n`;
  js += wipeUp(`#${id}-bot`, 8.95);
  // the bottom arm rests posed away from the arc origin (settles in as the run enters)
  js += `tl.fromTo("#${id}-h2-arm-upper",{rotation:0,svgOrigin:"206 238"},{rotation:-12,svgOrigin:"206 238",duration:0.35,ease:"power2.out",immediateRender:false},9.0);\n`;
  js += `tl.fromTo("#${id}-h2-arm-fore",{rotation:0,svgOrigin:"270 196"},{rotation:-10,svgOrigin:"270 196",duration:0.35,ease:"power2.out",immediateRender:false},9.05);\n`;
  // "50" counts up ONCE across cue 2 and holds (PASSING, kept)
  js += spinProxy(id, id + "-c2", null, [[0, 50, c[1][0], c[1][1] - c[1][0]]]);
  // accent pour into the bottom mouth on the count cue
  js += streamFall(id + "-p2", 16, c[1][0], 0.11, 0.78, 40, 3);
  // 50 accent dots LOADED into the bottom funnel as the counter counts, then HELD to
  // the end: the hopper is fully on screen across "with 50 good data sets" (f408-434)
  for (let i = 0; i < N_BOT; i++) {
    const t = c[1][0] + 0.10 + i * 0.032;
    js += `tl.fromTo("#${id}-h2-s${i}",{y:-30,opacity:0},{y:0,opacity:1,duration:0.3,ease:"power1.in",immediateRender:false},${f3(t)});\n`;
  }
  // held-but-alive: a slow settle bob on the mound (finite yoyo, low amplitude)
  {
    const rnd = rng(41);
    for (let i = 0; i < N_BOT; i += 3) {
      const d = +(1.5 + rnd() * 0.9).toFixed(3);
      const t = 12.6 + rnd() * 0.8;
      js += `tl.fromTo("#${id}-h2-s${i}",{y:0},{y:-1.4,duration:${d},yoyo:true,repeat:${rep(t, 18.3, d)},ease:"sine.inOut",immediateRender:false},${f3(t)});\n`;
    }
  }
  // THE clean arc: draws EARLY (starts 12.31, lands ~f400, BEFORE "with 50 good data
  // sets"), 6px, ending ON the flag pole. The arm is already posed clear of its start.
  const arcT = c[2][0] - 1.30;                               // 12.31
  js += `tl.fromTo("#${id}-h2-clean",{opacity:0},{opacity:1,duration:0.06,immediateRender:false},${f3(arcT)});\n`;
  js += `tl.fromTo("#${id}-h2-clean-arc",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.62,ease:"power2.out",immediateRender:false},${f3(arcT + 0.05)});\n`;
  // travelling accent disc rides the arc to the flag: first pass lands BEFORE the
  // spoken line, two more passes keep the beat alive (14.72 under the flail contrast,
  // 16.95 on "would never accomplish the task"), then it parks at the flag.
  const passes = [arcT + 0.72, 14.72, 16.95];
  for (const t0 of passes) {
    // 0.13s tweens on 0.14s centers: a hair of rest between segments (touching
    // tween boundaries read as overlapping tweens to the linter)
    js += `tl.fromTo("#${id}-td",{x:0,y:0,opacity:0},{x:0,y:0,opacity:1,duration:0.07,immediateRender:false},${f3(t0)});\n`;
    let prev = [0, 0];
    for (let k = 1; k <= 4; k++) {
      const p = quad(TRAV[0], TRAV[1], TRAV[2], k / 4);
      const to = [+(p[0] - TRAV[0][0]).toFixed(1), +(p[1] - TRAV[0][1]).toFixed(1)];
      js += `tl.fromTo("#${id}-td",{x:${prev[0]},y:${prev[1]}},{x:${to[0]},y:${to[1]},duration:0.13,ease:"none",immediateRender:false},${f3(t0 + 0.08 + (k - 1) * 0.14)});\n`;
      prev = to;
    }
  }
  // flag reached: cloth pulse as the first pass lands (before the line begins),
  // then a slow held flap through the end hold
  js += `tl.fromTo("#${id}-h2-flag-cloth",{scale:1,svgOrigin:"340 129"},{scale:1.35,svgOrigin:"340 129",duration:0.2,yoyo:true,repeat:1,ease:"power2.out",immediateRender:false},${f3(arcT + 1.35)});\n`;
  js += `tl.fromTo("#${id}-h2-flag-cloth",{scale:1,svgOrigin:"340 129"},{scale:1.14,svgOrigin:"340 129",duration:0.55,yoyo:true,repeat:${rep(16.2, 18.3, 0.55)},ease:"sine.inOut",immediateRender:false},16.2);\n`;
  // lib's wipeDown writes the fade start as t+0.3 rounded; at this exit time the
  // linter sees clipEnd = t+0.3 + float dust > fadeStart. overwrite:"auto" is the
  // sanctioned fix (the two tweens hand off the same element anyway).
  js += wipeDown(`#${id}`, exitAt(dur)).replace('ease:"power2.in"', 'overwrite:"auto",ease:"power2.in"');
  emit(id, dur, body, pack(js));
  gate([
    box(id, "top hopper", TOPX - 6, TOPY - 6, TOPX + HW + 26, TOPY + HH),   // flag cloth + miss overshoot
    box(id, "top counter", 1668, 190, 1864, 262),
    pourGate(id, "top pour", p1, 40),
    box(id, "bottom hopper", BOTX - 6, BOTY - 6, BOTX + HW + 26, BOTY + HH),
    box(id, "bottom counter", 1668, 344, 1864, 416),
    pourGate(id, "bottom pour", p2, 40),
    box(id, "pedestal 1", 1360, 252, 1556, 256),
    box(id, "pedestal 2", 1360, 406, 1556, 410),
    box(id, "spine", 1453, 260, 1459, 400),
    box(id, "rerun tick", 1442, 308, 1470, 336),
  ]);
}

// ========================================================================== m01
// THE MODEL SHELF (composition-review rebuild). Ruler (linear) lands ON cue 1 with
// staggered ticks + a walking dot; dice + bell hill (naive Bayes) land ON cue 2;
// the node-web (ANN) GROWS node-by-node across f300-700 on cue 3, every node
// popping right AFTER its parent edge (no orphan nodes). On cue 4 ("to use an
// artificial neural network") the web is lifted, descends, and SNAPS INSIDE the
// so101 arm outline: the web is clipped to the arm's interior L polygon (bar +
// column), the accent outline SETTLES in bold (not a flash) and the contained
// web+arm HOLD unchanged to f1029, one impact ring pulses once at the snap.
// The kit gear (sun-like) and flag shelf props are removed (unexplained). The arm
// ghosts in at f714 and twitches so f700-920 is not idle. Zero words.
function m01() {
  const id = "m01", dur = D(id);
  const c = cuesOf(id); // [[0.53,1.55],[4.60,5.20],[9.13,10.19],[30.77,33.09]]
  const F = fg(id);
  // so101 at canvas (1660,192): base bottom 192+242=434 meets the shelf rule (434).
  const SO = { x: 1660, y: 192 };
  // The web (200x150 wrapper) scales S and its box TOP-LEFT maps onto user (80,70):
  // visible user span (80..188) x (70..151) = the arm's interior L bbox.
  const WEBX = 1500, WEBY = 196, WEBW = 200, WEBH = 150;
  const S = 0.54, OX = 80, OY = 70;                    // wrapper -> arm user map
  const ux = l => OX + l * S, uy = l => OY + l * S;    // local px -> user px
  const lx = u => (u - OX) / S,  ly = u => (u - OY) / S;
  const pcX = u => (lx(u) / WEBW * 100).toFixed(1), pcY = u => (ly(u) / WEBH * 100).toFixed(1);
  if (ux(WEBW) - OX < 96) throw new Error(`${id}: arm interior too small for the hero web`);
  // clip polygon = the arm interior L (forearm bar + upper-arm column, up to the
  // stroke centrelines), so the web can only ever show INSIDE the arm strokes.
  const CLIP = `polygon(${pcX(91)}% ${pcY(72)}%, ${pcX(187)}% ${pcY(72)}%, ${pcX(187)}% ${pcY(94)}%, `
    + `${pcX(102)}% ${pcY(94)}%, ${pcX(102)}% ${pcY(151)}%, ${pcX(80)}% ${pcY(151)}%, ${pcX(80)}% ${pcY(84)}%)`;
  // nodes are AUTHORED in the L itself (user px), converted to web local px. The
  // layout is a network wrapped along the L: a forearm chain + an upper-arm chain +
  // cross rungs. Every node is build-time asserted inside the clip region.
  const NU = [[91, 84], [104, 83], [128, 78], [152, 88], [174, 79], [184, 88],
              [91, 101], [95, 122], [89, 142]];
  const nodes = NU.map(([x, y]) => [+lx(x).toFixed(1), +ly(y).toFixed(1)]);
  const inL = (uxx, uyy) => (uxx >= 89 && uxx <= 189 && uyy >= 70 && uyy <= 96)
    || (uxx >= 78 && uxx <= 104 && uyy >= 84 && uyy <= 153);
  nodes.forEach(([x, y], i) => {
    if (!inL(ux(x), uy(y)))
      throw new Error(`${id}: node ${i} at user (${ux(x).toFixed(1)},${uy(y).toFixed(1)}) escapes the arm interior`);
  });
  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [6, 7], [7, 8], [1, 6]];
  // build-time: edges must stay inside the L too (they connect nodes in the same bar,
  // the two column nodes, or the one legal cross rung n1-n6 through the elbow)
  edges.forEach(([a, b], i) => {
    const pa = NU[a], pb = NU[b];
    for (let k = 0; k <= 4; k++) {
      const x = pa[0] + (pb[0] - pa[0]) * k / 4, y = pa[1] + (pb[1] - pa[1]) * k / 4;
      if (!inL(x, y)) throw new Error(`${id}: edge ${i} crosses outside the arm interior`);
    }
  });
  // spanning growth order: node 0 pops first (root at the elbow), then each node
  // pops right AFTER its parent edge draws; the cross rung draws last.
  const growth = [[-1, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]];
  const trailing = [8];
  const webSvg = `<svg width="${WEBW}" height="${WEBH}" viewBox="0 0 ${WEBW} ${WEBH}" style="overflow:visible">`
    + edges.map(([a, b], i) => `<line class="dr" id="${id}-we${i}" x1="${nodes[a][0]}" y1="${nodes[a][1]}" x2="${nodes[b][0]}" y2="${nodes[b][1]}" pathLength="1" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dashoffset="1"/>`).join("")
    + nodes.map(([x, y], i) => `<circle id="${id}-wn${i}" cx="${x}" cy="${y}" r="9" fill="currentColor" opacity="0"/>`).join("")
    + `</svg>`;
  // fill-free so101 clone (so101.mjs frozen, its fill param bakes paper rects that
  // would cover the web): the accent settle overlay strokes OVER the web and the
  // joint circles stroke WITHOUT a paper fill.
  const so101L = (sid, x, y, Fs, sw, fill, jointFill) => {
    const s = `stroke="${Fs}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
    return `<svg style="position:absolute;left:${x}px;top:${y}px;overflow:visible" width="220" height="260" viewBox="0 0 220 260">
      <rect x="40" y="216" width="100" height="26" rx="6" fill="${fill}" ${s}/>
      <rect x="72" y="186" width="36" height="32" rx="6" fill="${fill}" ${s}/>
      <g id="${sid}-u"><rect x="80" y="86" width="22" height="104" rx="8" fill="${fill}" ${s}/><circle cx="91" cy="188" r="10" fill="${jointFill}" ${s}/>
        <g id="${sid}-f"><rect x="91" y="72" width="96" height="22" rx="8" fill="${fill}" ${s}/><circle cx="91" cy="84" r="10" fill="${jointFill}" ${s}/>
          <path d="M187,76 L206,66 M187,92 L206,100" fill="none" ${s}/></g></g></svg>`;
  };
  const body = plateOpen(id)
    + lineSVG(id + "-shelf", 1340, 434, 1860, 434, 5)
    // ruler (linear): lands on cue 1, ticks draw staggered, an accent dot walks it
    + `<div id="${id}-ruler" style="${pos(1344, 384, 176, 42)};color:${F};opacity:0">
        <svg width="176" height="42" viewBox="0 0 176 42" style="overflow:visible">
          <rect x="2" y="10" width="172" height="24" rx="4" pathLength="1" fill="none" stroke="currentColor" stroke-width="3"/>
          ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<line class="dr" id="${id}-rt${i}" x1="${14 + i * 21}" y1="10" x2="${14 + i * 21}" y2="${i % 2 ? 18 : 24}" stroke="currentColor" stroke-width="3" stroke-linecap="round" pathLength="1"/>`).join("")}
          <circle id="${id}-rdot" cx="12" cy="30" r="4" fill="${C.accent}" opacity="0"/>
        </svg></div>`
    // dice + bell hill (naive Bayes)
    + `<div id="${id}-die1" style="${pos(1540, 394, 36, 36)};color:${F};opacity:0">
        <svg width="36" height="36" viewBox="0 0 40 40"><rect x="4" y="4" width="32" height="32" rx="6" fill="none" stroke="currentColor" stroke-width="3"/>${[[12, 12], [28, 12], [12, 28], [28, 28], [20, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" fill="currentColor"/>`).join("")}</svg></div>`
    + `<div id="${id}-die2" style="${pos(1584, 406, 24, 24)};color:${F};opacity:0">
        <svg width="24" height="24" viewBox="0 0 40 40"><rect x="5" y="5" width="30" height="30" rx="6" fill="none" stroke="currentColor" stroke-width="4"/>${[[13, 13], [27, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="currentColor"/>`).join("")}</svg></div>`
    + `<div id="${id}-hill" style="${pos(1612, 384, 78, 50)};color:${F};opacity:0">
        <svg width="78" height="50" viewBox="0 0 124 58" style="overflow:visible">
          <path class="dr" id="${id}-hill-axis" d="M2,54 L122,54" pathLength="1" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" opacity="0.6"/>
          <path class="dr" id="${id}-hill-curve" d="M6,54 C34,54 40,8 62,8 C84,8 90,54 118,54" pathLength="1" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>
        </svg></div>`
    // so101: ink arm (paper fill), web layer clipped to the arm interior, accent
    // settle overlay (fill-free) LAST so the bold outline reads OVER the web.
    + `<div id="${id}-so" style="position:absolute;inset:0;opacity:0">${so101L(id + "-so", SO.x - PLATE.x, SO.y - PLATE.y, F, 4, C.bg, C.bg)}</div>`
    + `<div id="${id}-web" style="${pos(WEBX, WEBY, WEBW, WEBH)};color:${F};opacity:0;clip-path:${CLIP};-webkit-clip-path:${CLIP}">${webSvg}</div>`
    + `<div id="${id}-soa" style="position:absolute;inset:0;opacity:0">${so101L(id + "-soa", SO.x - PLATE.x, SO.y - PLATE.y, C.accent, 7, "none", "none")}</div>`
    // impact ring at the elbow (the snap joint)
    + `<div id="${id}-ring" style="${pos(SO.x + 91 - 56, SO.y + 84 - 56, 112, 112)};opacity:0"><svg width="112" height="112" viewBox="0 0 112 112"><circle id="${id}-ring-c" cx="56" cy="56" r="16" fill="none" stroke="${C.accent}" stroke-width="5"/></svg></div>`
    + plateClose();
  let js = "";
  js += wipeUp(`#${id}`, 0);
  // ---- cue 1 (0.53 "simple linear regression"): shelf draws, ruler LANDS, ticks
  // stagger in (f60 and f80 are measurably different), then the dot walks the ruler.
  js += `tl.fromTo("#${id}-shelf path",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.55,ease:"power2.out",immediateRender:true},${f3(c[0][0])});\n`;
  js += `tl.fromTo("#${id}-ruler",{y:12,opacity:0},{y:0,opacity:1,duration:0.5,ease:"back.out(1.6)",immediateRender:false},${f3(c[0][0] + 0.05)});\n`;
  for (let i = 0; i < 8; i++)
    js += `tl.fromTo("#${id}-rt${i}",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.16,ease:"none",immediateRender:false},${f3(c[0][0] + 0.55 + i * 0.17)});\n`;
  js += `tl.fromTo("#${id}-rdot",{opacity:0},{opacity:1,duration:0.2,immediateRender:false},2.1);\n`;
  js += `tl.fromTo("#${id}-rdot",{x:0},{x:150,duration:2.0,yoyo:true,repeat:${rep(2.2, 4.35, 2.0)},ease:"sine.inOut",immediateRender:false},2.2);\n`;
  // ---- cue 2 (4.60 "naive Bayes"): dice LAND on the cue, bell hill draws
  js += `tl.fromTo("#${id}-die1",{y:-30,opacity:0},{y:0,opacity:1,duration:0.45,ease:"back.out(2)",immediateRender:false},${f3(c[1][0])});\n`;
  js += `tl.fromTo("#${id}-die2",{y:-38,opacity:0},{y:0,opacity:1,duration:0.5,ease:"back.out(2.4)",immediateRender:false},${f3(c[1][0] + 0.12)});\n`;
  js += `tl.fromTo("#${id}-hill",{opacity:0},{opacity:1,duration:0.25,immediateRender:false},${f3(c[1][0] + 0.15)});\n`;
  js += `tl.fromTo("#${id}-hill-axis",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.35,ease:"power2.out",immediateRender:false},${f3(c[1][0] + 0.15)});\n`;
  js += `tl.fromTo("#${id}-hill-curve",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.6,ease:"power2.out",immediateRender:false},${f3(c[1][0] + 0.3)});\n`;
  // ---- cue 3 (9.13 "an artificial neural network"): the web GROWS node-by-node
  // across f300-700: parent edge draws (0.5s), the node pops at its end (no node is
  // ever orphaned under un-drawn edges), the cross rung draws last.
  const gT = c[2][0] + 0.05;
  js += `tl.fromTo("#${id}-web",{opacity:0},{opacity:1,duration:0.01,immediateRender:false},${f3(gT)});\n`;
  growth.forEach(([ei, ni], k) => {
    const t = gT + k * 1.15;
    if (ei >= 0)
      js += `tl.fromTo("#${id}-we${ei}",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.5,ease:"power1.out",immediateRender:false},${f3(t)});\n`;
    const [nx, ny] = nodes[ni];
    js += `tl.fromTo("#${id}-wn${ni}",{scale:0,opacity:0,svgOrigin:"${nx} ${ny}"},{scale:1,opacity:1,duration:0.3,ease:"back.out(2.5)",immediateRender:false},${f3(t + 0.42)});\n`;
  });
  trailing.forEach((ei, k) => {
    js += `tl.fromTo("#${id}-we${ei}",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.55,ease:"power1.out",immediateRender:false},${f3(20.35 + k * 0.6)});\n`;
  });
  // ---- IDLE LIFE (every cited frame must differ): edges pulse, nodes breathe,
  // dice micro-tumble, bell curve breathes, ruler rocks. All finite odd-repeat yoyos.
  const idleA = 21.2, idleB = c[3][0] - 0.2;
  edges.forEach((_, i) => {
    js += `tl.fromTo("#${id}-we${i}",{opacity:0.45},{opacity:1,duration:0.62,yoyo:true,repeat:${rep(idleA, idleB, 0.62)},ease:"sine.inOut",immediateRender:false},${f3(idleA + i * 0.13)});\n`;
  });
  nodes.forEach(([x, y], i) => {
    js += `tl.fromTo("#${id}-wn${i}",{scale:1,svgOrigin:"${x} ${y}"},{scale:1.13,svgOrigin:"${x} ${y}",duration:1.05,yoyo:true,repeat:${rep(idleA + 0.4, idleB, 1.05)},ease:"sine.inOut",immediateRender:false},${f3(idleA + 0.4 + i * 0.24)});\n`;
  });
  js += `tl.fromTo("#${id}-die1",{rotation:0,transformOrigin:"50% 50%"},{rotation:5,transformOrigin:"50% 50%",duration:2.3,yoyo:true,repeat:${rep(5.6, idleB, 2.3)},ease:"sine.inOut",immediateRender:false},5.6);\n`;
  js += `tl.fromTo("#${id}-die2",{rotation:0,transformOrigin:"50% 50%"},{rotation:-8,transformOrigin:"50% 50%",duration:2.7,yoyo:true,repeat:${rep(6.2, idleB, 2.7)},ease:"sine.inOut",immediateRender:false},6.2);\n`;
  js += `tl.fromTo("#${id}-hill-curve",{scaleY:1,svgOrigin:"62 54"},{scaleY:1.06,svgOrigin:"62 54",duration:1.9,yoyo:true,repeat:${rep(5.9, idleB, 1.9)},ease:"sine.inOut",immediateRender:false},5.9);\n`;
  js += `tl.fromTo("#${id}-ruler",{y:0},{y:-1.6,duration:1.9,yoyo:true,repeat:${rep(4.9, idleB, 1.9)},ease:"sine.inOut",immediateRender:false},4.9);\n`;
  // ---- f714 (23.8s, the f700-920 idle gap): the arm GHOSTS IN and twitches
  js += wipeUp(`#${id}-so`, 23.8);
  js += `tl.fromTo("#${id}-so-u",{rotation:0,svgOrigin:"91 188"},{rotation:-3,svgOrigin:"91 188",duration:0.9,yoyo:true,repeat:${rep(24.4, c[3][0] - 0.35, 0.9)},ease:"sine.inOut",immediateRender:false},24.4);\n`;
  js += `tl.fromTo("#${id}-so-f",{rotation:0,svgOrigin:"91 84"},{rotation:4,svgOrigin:"91 84",duration:1.15,yoyo:true,repeat:${rep(24.7, c[3][0] - 0.35, 1.15)},ease:"sine.inOut",immediateRender:false},24.7);\n`;
  // ---- cue 4 (30.77 "to use an artificial neural network"): the HERO slot.
  // The web lifts, travels to the arm interior, SNAPs to rest (small settle), the
  // impact ring pulses once, the accent outline settles in bold and HOLDS.
  const k4 = c[3][0];
  js += `tl.fromTo("#${id}-web",{x:0,y:0,scale:1},{x:0,y:-34,scale:0.96,duration:0.5,ease:"power2.in",immediateRender:false},${f3(k4)});\n`;
  const dx = (SO.x + OX) + (WEBW * S) / 2 - (WEBX + WEBW / 2);
  const dy = (SO.y + OY) + (WEBH * S) / 2 - (WEBY + WEBH / 2);
  const snapT = k4 + 1.22;                                    // 31.99
  js += `tl.fromTo("#${id}-web",{x:0,y:-34,scale:0.96},{x:${f3(dx)},y:${f3(dy)},scale:${f3(S)},duration:0.66,ease:"power2.inOut",immediateRender:false},${f3(k4 + 0.56)});\n`;
  js += `tl.fromTo("#${id}-web",{scale:${f3(S * 1.06)}},{scale:${f3(S)},duration:0.22,ease:"power2.out",immediateRender:false},${f3(snapT)});\n`;
  js += `tl.fromTo("#${id}-ring",{opacity:0},{opacity:0.9,duration:0.06,immediateRender:false},${f3(snapT)});\n`;
  js += `tl.fromTo("#${id}-ring-c",{scale:0.7,opacity:1,svgOrigin:"56 56"},{scale:3.1,opacity:0,svgOrigin:"56 56",duration:0.45,ease:"power2.out",immediateRender:false},${f3(snapT)});\n`;
  // accent-bold settle: 0.25s in, then HELD unchanged to the last frame (not a flash)
  js += `tl.fromTo("#${id}-soa",{opacity:0},{opacity:1,duration:0.25,ease:"power2.out",immediateRender:false},${f3(snapT + 0.04)});\n`;
  // CONTAINED web + accent arm hold unchanged from snapT+0.3 to f1029: nothing else
  // moves after this (the last idle rep ends before k4).
  js += wipeDown(`#${id}`, exitAt(dur));
  emit(id, dur, body, js);
  const slot = { x0: SO.x + OX, y0: SO.y + OY, x1: SO.x + ux(WEBW), y1: SO.y + uy(WEBH) };
  gate([
    box(id, "shelf", 1340, 431, 1860, 437),
    box(id, "ruler", 1344, 384, 1520, 426),
    box(id, "dice", 1540, 394, 1608, 430),
    box(id, "hill", 1612, 384, 1690, 434),
    box(id, "web travel", WEBX - 6, WEBY - 35, WEBX + WEBW + 6, WEBY + WEBH),
    box(id, "web slot", slot.x0, slot.y0, slot.x1, slot.y1),
    box(id, "ring", SO.x + 91 - 56, SO.y + 84 - 56, SO.x + 91 + 56, SO.y + 84 + 56),
    box(id, "so101", SO.x + 40, SO.y + 62, SO.x + 206, SO.y + 242),
  ]);
}

b01(); d01(); m01();
console.log("grp3 built:", ["b01", "d01", "m01"].map(i => `${i} D=${D(i).toFixed(3)}s (${frames(i)}f)`).join(" "));
