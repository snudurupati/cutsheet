// 2.5-robotics-dq graphics build. One composition project per part under
// parts/<id>/, generated from here, never hand-written per graphic.
//
// Art kit (art.mjs, hum.mjs, lib.mjs) is the 2.1-robotics-as-de kit per the human's
// art-reference message 2026-12-01; so101() is the SO-101 arm from 2.1 build.mjs.
//
// Every timing is DERIVED: part spans from cutsheet.json (span/frames), cue times
// from outputs/transcript-cut-v8.json (cueIn), punch-in marks through demo-spec.json
// + screen-ocr-v8.json with the SAME zoompan clamp as demo_scene.py (lib.mapZoom).
//
// GSAP contract (graphics skill): one paused timeline per part on
// window.__timelines[id]; absolute seconds; every entrance a fromTo; no random at
// render time (rain uses a seeded PRNG evaluated at BUILD time); no CSS transform
// on a property GSAP tweens; clip-path wipes, never blur; svgOrigin for SVG
// rotation; visibility by opacity tween.
//
// Card geometry for THIS job (zones.json + human ruling 2026-12-01): the room has a
// measured NO-CLEAR-ZONE; the human allowed cards over the books and lamp on the
// RIGHT, never the speaker. All cards sit in the right column x1420-1880 (canvas),
// 100px clear of the measured head extent x360-1320 y110-620. g017 sits above the
// demo face inset (inset canvas rect x1368-1848 y528-1008). Every part gets a
// watch-subagent silhouette check on composited frames before the full build (rule 6).
import { C, emit, span, frames, cueIn, panelClass, fg, dim, wipeUp, wipeDown, exitAt,
         GRAIN_HTML, grainJS, markSVG, mapZoom, plateau, zoomItem, struck, strikeIn,
         ART_CSS, PANELS } from "./lib.mjs";
import { humanoid, humIdle } from "./hum.mjs";
import { readFileSync } from "node:fs";

const ONLY = process.argv[2] || "";
const want = id => !ONLY || ONLY.split(",").includes(id);
const dur = id => frames(id) / 30;
const f3 = v => (+v).toFixed(3);
const BRAND = JSON.parse(readFileSync("../../../brand.md", "utf8").match(/```json\s*(\{[\s\S]*\})\s*```/)[1]);

// ------------------------------------------------------------- shared helpers
const drawAll = (sel, t, d = 0.4) =>
  `tl.fromTo(${JSON.stringify(sel)},{strokeDashoffset:1},{strokeDashoffset:0,duration:${d},ease:"power2.out"},${f3(t)});\n`;
const show = (sel, t, d = 0.3, from = "", to = "") =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0${from ? "," + from : ""}},{opacity:1${to ? "," + to : ""},duration:${d},ease:"power2.out"},${f3(t)});\n`;
const hide = (sel, t, d = 0.3) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:1},{opacity:0,duration:${d},immediateRender:false},${f3(t)});\n`;
// rows RISE in (opacity + 14px), never clip-path (2.1 review: absolute-positioned
// text makes clip boxes 0px tall and cuts rows in half)
const rowUp = (sel, t, d = 0.35) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0,y:14},{opacity:1,y:0,duration:${d},ease:"power3.out"},${f3(t)});\n`;
const ruleIn = (sel, t, d = 0.45) =>
  `tl.fromTo(${JSON.stringify(sel)},{scaleX:0,transformOrigin:"left center"},{scaleX:1,duration:${d},ease:"power2.out"},${f3(t)});\n`;
// travelling dash on a flow line (continuous motion, one repeat tween, seek-safe)
const dashLoop = (sel, t0, t1, period = 1.6) => {
  const n = Math.max(1, Math.floor((t1 - t0) / period));
  return `tl.fromTo(${JSON.stringify(sel)},{strokeDashoffset:1},{strokeDashoffset:0,duration:${f3(period)},ease:"none",repeat:${n - 1},immediateRender:false},${f3(t0)});\n`;
};
const countUp = (sel, from, to, t0, d0, dec = 0, prefix = "", suffix = "", init = true) => `
(function(){ const el=document.querySelector(${JSON.stringify(sel)}); const o={v:${from}};
  const f=v=>${JSON.stringify(prefix)}+v.toFixed(${dec}).replace(/\\B(?=(\\d{3})+(?!\\d))/g,",")+${JSON.stringify(suffix)};
  ${init ? `el.textContent=f(${from});` : ""}
  tl.fromTo(o,{v:${from}},{v:${to},duration:${d0},ease:"power2.out",immediateRender:false,onUpdate:()=>{el.textContent=f(o.v);}},${f3(t0)});
})();`;
// slow drift so a held card is never frozen (style continuousMotion)
const breathe = (sel, t0, t1, to = 1.03) =>
  `tl.fromTo(${JSON.stringify(sel)},{scale:1,transformOrigin:"50% 50%"},{scale:${to},duration:${f3(t1 - t0)},ease:"power1.inOut",immediateRender:false},${f3(t0)});\n`;
const card = (id, x, y, w, h, inner, extra = "") =>
  `<div id="${id}" class="${panelClass(id.split("-")[0])}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${extra}">${inner}</div>`;
const T = (txt, x, y, size, opts = {}) => {
  const { w = null, weight = 700, color = "currentColor", cls = "", id = "", align = "left", lh = 1.12, ls = 0, upper = false } = opts;
  return `<div ${id ? `id="${id}"` : ""} class="${cls}" style="position:absolute;left:${x}px;top:${y}px;${w ? `width:${w}px;` : "white-space:nowrap;"}font-family:Satoshi,sans-serif;font-variation-settings:'wght' ${weight};font-size:${size}px;line-height:${lh};color:${color};text-align:${align};letter-spacing:${ls}em;${upper ? "text-transform:uppercase;" : ""}">${txt}</div>`;
};
const EYEBROW = (txt, x, y, color, id = "", size = 24, opts = {}) => T(txt, x, y, size, { weight: 700, color, ls: 0.18, upper: true, id, ...opts });
const PLANP = JSON.parse(readFileSync("cutsheet.json", "utf8")).parts;
const exitIfFree = (id, D, sels) => {
  const i = PLANP.findIndex(p => p.id === id), nx = PLANP[i + 1];
  if (nx && Math.abs(nx.start - PLANP[i].end) < 0.02) return "";
  return sels.map(sel => wipeDown(sel, exitAt(D, 0.3), 0.3)).join("\n") + "\n";
};
const prng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

// right column (this job): x1420 w460; padding 32 puts text at x1452 w396
const RX = 1420, RW = 460, TX = RX + 32, TW = RW - 64;
const CHECK = (x, y, s, col) => `<path class="dr" d="M${x},${y + s * 0.52} L${x + s * 0.38},${y + s * 0.9} L${x + s},${y + s * 0.08}" pathLength="1" fill="none" stroke="${col}" stroke-width="${Math.max(2.5, s * 0.22)}" stroke-linecap="round" stroke-linejoin="round"/>`;

// the SO-101 arm in line art (the 2.1 kit's so101, scaled for the g008 IDLE glyph)
const so101 = (id, x, y, F, sw = 4) => {
  const s = `stroke="${F}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"`;
  return `<g transform="translate(${x},${y})">
    <rect x="20" y="96" width="60" height="16" rx="4" fill="none" ${s}/>
    <rect x="39" y="78" width="22" height="20" rx="4" fill="none" ${s}/>
    <g><rect x="44" y="26" width="13" height="62" rx="5" fill="none" ${s}/><circle cx="50" cy="86" r="6" fill="none" ${s}/>
      <g><rect x="50" y="17" width="58" height="13" rx="5" fill="none" ${s}/><circle cx="50" cy="24" r="6" fill="none" ${s}/>
        <path d="M108,19 L120,13 M108,29 L120,35" fill="none" ${s}/></g></g></g>`;
};

// =================================================================== g001 HOOK
// Human pick: test-suite rain, one bug leaks. Program box draws on, quote lands by
// 0.8s, rain starts on "hopelessly", a green-suite chip lands on "green testing"
// while one accent bug dot slips the floor crack. The bug is the ONLY accent.
if (want("g001")) {
  const id = "g001", D = dur(id), F = fg(id), M = dim(id);
  const BX = TX + 48, BY = 190, BW = 300, BH = 170;   // the program box
  const r = prng(41), drops = [], rain = [];
  for (let i = 0; i < 26; i++) {
    const x = BX - 30 + r() * (BW + 60), delay = r() * 1.9, v = 0.72 + r() * 0.5;
    drops.push(`<div id="g001-t${i}" style="position:absolute;left:${x.toFixed(1)}px;top:0;width:2px;height:11px;background:${F};opacity:.5;border-radius:1px"></div>`);
    const t0 = 5.01 + delay, n = Math.max(1, Math.floor((D - t0 - 0.2) / v));
    // spawn BELOW the two eyebrow lines (TURING bottom ~171): the old BY-60 spawn
    // let ticks fall straight through DIJKSTRA.1972 / TURING AWARD LECTURE (minor)
    rain.push(`tl.fromTo("#g001-t${i}",{y:${BY - 140},opacity:0},{y:${BY - 140},opacity:0,duration:0.001,immediateRender:true},0);`);
    rain.push(`tl.fromTo("#g001-t${i}",{y:${BY - 14},opacity:.55},{y:${BY + 8},opacity:.55,duration:${f3(v)},ease:"none",repeat:${2 * n},immediateRender:false},${f3(t0)});`);
  }
  // check sparks at the box roof: 6 ticks that blink on impact cadence
  for (let i = 0; i < 6; i++) {
    rain.push(`tl.fromTo("#g001-sp${i}",{opacity:0},{opacity:0,duration:0.001,immediateRender:true},0);`);
    rain.push(`tl.fromTo("#g001-sp${i}",{opacity:0},{opacity:0.9,duration:0.09,immediateRender:false,yoyo:true,repeat:${Math.max(1, 2 * Math.floor((D - 6.2 - i * 0.31) / 1.7))}},${f3(6.2 + i * 0.31)});`);
  }
  const sparkSVG = `<g>` + [0, 1, 2, 3, 4, 5].map(i => {
    const x = BX + 22 + i * (BW - 44) / 5;
    return `<path id="g001-sp${i}" d="M${x},${BY - 14 + 12 * 0.52} L${x + 12 * 0.38},${BY - 14 + 12 * 0.9} L${x + 12},${BY - 14 + 12 * 0.08}" pathLength="1" fill="none" stroke="${F}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>`;
  }).join("") + `</g>`;
  const boxSVG = `<svg style="position:absolute;left:${BX - 14}px;top:${BY - 14}px;overflow:visible" width="${BW + 28}" height="${BH + 42}" viewBox="${BX - 14} ${BY - 14} ${BW + 28} ${BH + 42}">
    <path class="dr" id="g001-win" d="M${BX},${BY} h${BW} v${BH} h-${BW} Z" pathLength="1" fill="${C.bg}22" stroke="${F}" stroke-width="3.5" stroke-linejoin="round"/>
    <path class="dr" id="g001-bar" d="M${BX},${BY + 26} h${BW}" pathLength="1" fill="none" stroke="${F}" stroke-width="2.5"/>
    ${[0, 1, 2, 3].map(i => `<circle cx="${BX + 14 + i * 16}" cy="${BY + 13}" r="3.5" fill="${M}"/>`).join("")}
    ${[0, 1, 2].map(i => `<path class="dr" id="g001-row${i}" d="M${BX + 18},${BY + 56 + i * 34} h${120 + ((i * 53) % 90)}" pathLength="1" fill="none" stroke="${M}" stroke-width="5" stroke-linecap="round"/>`).join("")}
    <path id="g001-crack" d="M${BX + BW * 0.62},${BY + BH} l6,-9 l5,9" fill="none" stroke="${F}" stroke-width="2.5"/>
    ${sparkSVG}
  </svg>`;
  const body = card(id, RX, 90, RW, 640, ``) +
    EYEBROW("DIJKSTRA. 1972", TX, 118, M) +
    EYEBROW("TURING AWARD LECTURE", TX, 146, M, "", 20) +
    boxSVG +
    drops.join("") +
    `<div id="g001-quit" style="position:absolute;left:${TX}px;top:${BY + BH + 34}px;width:${TW}px">` +
      T("“Program testing can be an effective way of showing bugs, but hopelessly inadequate for showing their absence.”", 0, 0, 28, { w: TW, weight: 700, color: F, lh: 1.3 }) +
    `</div>` +
    `<div id="g001-suite" class="${panelClass(id)}" style="position:absolute;left:${TX}px;top:600px;width:${TW}px;height:124px;background:${C.ink};border:5px solid ${C.bg}">
      ${T("SUITE PASSED. NOTHING FAILED.", 20, 16, 24, { w: TW - 40, weight: 700, color: C.bg })}
      <svg style="position:absolute;left:20px;top:78px" width="${TW - 40}" height="40">${[...Array(15).keys()].map(i => CHECK(6 + (i % 8) * 44, 4 + Math.floor(i / 8) * 16, 11, C.bg)).join("")}</svg>
    </div>` +
    // 15px -> 30px canvas (15px delivered at 1080): the 15px dot read as an
    // artifact, not the motif the g012 return depends on (composition review r1).
    `<div id="g001-bug" style="position:absolute;left:${BX + BW * 0.6}px;top:${BY + BH - 4}px;width:30px;height:30px;border-radius:50%;background:${C.accent}"></div>` +
    // Human 2026-12-02: "i dont see any humanoid robot anywhere, i think opening should be a
    // humanoid". The series robot (style.json recurringObjects.robot HUMANOID) stands in the
    // empty wall band left of the card: ruler-verified x1170-1362 y322-738 on the opening
    // frame, below the mural bottom edge (y~330), above the bookshelf tops (y~740), clear of
    // the card (x1420) and the rain column. Idle sway only; enters with the card.
    humanoid("g001-hum", 1170, 322, 0.8, { fill: C.bg, stroke: C.ink, visor: C.ink, sw: 4 });
  let js = rain.join("") + "\n" +
    // humanoid: hidden until the card is drawn (seed at 0, opacity 0), rises in after the
    // quote lands, idles (arm sway + head tilt) to the exit; seek-safe, one repeat tween.
    `tl.fromTo("#g001-hum",{opacity:0,y:18},{opacity:0,y:18,duration:0.001,immediateRender:true},0);
tl.fromTo("#g001-hum",{opacity:0,y:18},{opacity:1,y:0,duration:0.45,ease:"power3.out",immediateRender:false},1.15);
` +
    // Human 2026-12-02 "it doesn't do much": at the mid-beat it raises its right
    // arm toward the quote card, waves twice with the forearm, holds, then lowers.
    // Idle splits around the gesture so no two tweens ever own the same rotation.
    // armR ownership: idle1 1.7-20.5, gesture 21.0-24.3, idle2 24.6-D.
    humIdle("g001-hum", 1.7, 20.5, 3) +
    `tl.fromTo("#g001-hum-armR",{rotation:0,svgOrigin:"168 134"},{rotation:-38,svgOrigin:"168 134",duration:0.5,ease:"power2.out",immediateRender:false},21.0);
tl.fromTo("#g001-hum-foreR",{rotation:0,svgOrigin:"180 214"},{rotation:-55,svgOrigin:"180 214",duration:0.5,ease:"power2.out",immediateRender:false},21.0);
tl.fromTo("#g001-hum-gripR",{scaleX:1,svgOrigin:"184 288"},{scaleX:0.6,svgOrigin:"184 288",duration:0.3,ease:"power2.out",immediateRender:false},21.2);
tl.fromTo("#g001-hum-foreR",{rotation:-55,svgOrigin:"180 214"},{rotation:-30,svgOrigin:"180 214",duration:0.25,ease:"sine.inOut",yoyo:true,repeat:3,immediateRender:false},21.7);
tl.fromTo("#g001-hum-foreR",{rotation:-55,svgOrigin:"180 214"},{rotation:0,svgOrigin:"180 214",duration:0.4,ease:"power2.inOut",immediateRender:false},23.5);
tl.fromTo("#g001-hum-gripR",{scaleX:0.6,svgOrigin:"184 288"},{scaleX:1,svgOrigin:"184 288",duration:0.3,ease:"power2.out",immediateRender:false},23.6);
tl.fromTo("#g001-hum-armR",{rotation:-38,svgOrigin:"168 134"},{rotation:0,svgOrigin:"168 134",duration:0.5,ease:"power2.inOut",immediateRender:false},23.8);
` +
    humIdle("g001-hum", 24.6, D - 1.0, 3) +
    drawAll("#g001-win", 0.15, 0.5) + drawAll("#g001-bar", 0.35, 0.3) +
    [0, 1, 2].map(i => drawAll(`#g001-row${i}`, 0.5 + i * 0.12, 0.3)).join("") +
    show("#g001-crack", 0.85, 0.2) +
    rowUp("#g001-quit", 0.35, 0.45) +
    wipeUp("#g001-suite", cueIn(id, "green testing"), 0.35) +
    drawAll("#g001-suite path", cueIn(id, "green testing") + 0.2, 0.25) +
    `tl.fromTo("#g001-bug",{x:0,y:0,opacity:0},{x:0,y:0,opacity:0,duration:0.001,immediateRender:true},0);
// drift runs to the end of the beat (was 2.6s, hidden 3s after the chip): the
// direction wants the bug leaking out across the rest of the 38s beat (r1).
tl.fromTo("#g001-bug",{x:0,y:-2,opacity:1},{x:150,y:404,opacity:1,duration:6.0,ease:"power1.in",immediateRender:false},${f3(cueIn(id, "green testing") + 0.25)});
tl.fromTo("#g001-bug",{opacity:1},{opacity:0,duration:0.4,immediateRender:false},${f3(D - 0.9)});\n` +
    exitIfFree(id, D, [`#${id}`, "#g001-quit", "#g001-suite", "#g001-bug", "#g001-hum"]);
  // the card itself wipes in at frame 0; box art and quote ride inside it
  js = wipeUp(`#${id}`, 0, 0.3) + js;
  emit(id, D, `<style>${ART_CSS}</style>` + body, js, ["grain.png"]);
}

// =================================================================== g004 PROFILER
if (want("g004")) {
  const id = "g004", D = dur(id), F = fg(id), M = dim(id);
  const Y0 = 200;
  const chip = (i, y, txt) => `<div id="${id}-c${i}" style="position:absolute;left:${TX}px;top:${y}px;width:${TW / 2 - 8}px;height:56px;border:3px solid ${F};border-radius:8px;padding:10px 8px;text-align:center">
      ${T(txt, 0, 0, 24, { w: TW / 2 - 24, weight: 700, color: F, align: "center" })}</div>`;
  // flow paths get explicit ids: the earlier id was d.length, and the two arrows
  // collided on "#g004-a33", so the second drawAll tweened the first arrow again
  const flow = (kid, d, w = 3) => `<path class="dr" id="${id}-${kid}" d="${d}" pathLength="1" fill="none" stroke="${F}" stroke-width="${w}" stroke-linecap="round"/>`;
  // T() is an HTML div: it must sit OUTSIDE <svg> to lay out (in foreign content a
  // div is not rendered unless wrapped in foreignObject, and never gets a box).
  // card 560 -> 430 (r1): the old bottom held a dead third (content ended ~534,
  // card bottom 700). The dashed queue box now lives under "ready to train?" and
  // the noise wave drops INTO it: bigger zigzag (~48px tall, was ~16), no stray
  // stub leg (the old v-190 h-(TW-110) tail floated mid-card).
  const body = card(id, RX, 140, RW, 430, ``) +
    EYEBROW("THE PROFILER. AND WHAT IT MISSES", TX, 168, M, "", 18) +
    chip(0, Y0, "COMMUNITY DATASETS") + chip(1, Y0 + 64, "SIMULATED") +
    `<svg style="position:absolute;left:0;top:0;width:1920px;height:1080px" viewBox="0 0 1920 1080">
      ${flow("a1", `M${TX + 92},${Y0 + 58} v26`)} ${flow("a2", `M${TX + TW / 2 + 24},${Y0 + 122} v-18`)}
      <path class="dr" id="g004-ab" d="M${TX + 40},${Y0 + 150} h${TW - 80}" pathLength="1" fill="none" stroke="${F}" stroke-width="3"/>
      <g id="g004-tick" opacity="0">${CHECK(TX + TW / 2 + 96, Y0 + 208, 26, F)}</g>
      ${flow("a3", `M${TX + TW / 2},${Y0 + 242} v20`)}
      <rect id="g004-q" x="${TX + 116}" y="${Y0 + 312}" width="164" height="56" rx="10" fill="none" stroke="${F}" stroke-width="3" stroke-dasharray="10 8" opacity="0"/>
      <path class="pl" id="g004-wave" d="M${TX + TW - 20},${Y0 + 250} h-20 l-12,-24 l-16,48 l-16,-48 l-16,48 l-12,-24 h-60 v62" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="3.5" stroke-linecap="round"/>
    </svg>` +
    // r1: PROFILER was a full-width TW box whose right edge overlapped the noise
    // label's box (checker content_overlap). Text is ~200px wide; the box is now
    // clipped to the glyphs so the two boxes cannot touch.
    T("PROFILER", TX + TW / 2 - 85, Y0 + 168, 30, { w: 170, weight: 900, color: F, align: "center" }) +
    T("accurate?", TX, Y0 + 214, 24, { w: TW, weight: 500, color: M, align: "center" }) +
    T("ready to train?", TX, Y0 + 314, 28, { w: TW, weight: 700, color: F, align: "center", id: "g004-qt" }) +
    // noise label rides right of the tick and above the wave start (was inside
    // the PROFILER div's box: checker content_overlap; PROFILER is now clipped
    // to the glyphs and the label clears it, the tick, and "accurate?").
    T("noise", TX + TW - 84, Y0 + 182, 22, { weight: 700, color: C.accent });
  let js = wipeUp(`#${id}`, 0, 0.3) +
    rowUp(`#${id}-c0`, cueIn(id, "data sets"), 0.3) +
    rowUp(`#${id}-c1`, +(cueIn(id, "simulated") + 0.3).toFixed(2), 0.3) +
    drawAll("#g004-a1", 0.4, 0.35) + drawAll("#g004-a2", 0.55, 0.3) +
    drawAll("#g004-ab", 0.9, 0.35) + drawAll("#g004-a3", 1.4, 0.3) +
    show("#g004-tick", cueIn(id, "accurate"), 0.3) + drawAll("#g004-tick path", cueIn(id, "accurate"), 0.3) +
    show("#g004-q", cueIn(id, "conducive"), 0.35) +
    show("#g004-qt", cueIn(id, "conducive"), 0.35) +
    drawAll("#g004-wave", cueIn(id, "noise"), 0.5) +
    dashLoop("#g004-wave", cueIn(id, "noise") + 0.5, D - 0.5, 1.8) +
    breathe(`#${id}`, 3, D - 0.6, 1.02) +
    exitIfFree(id, D, [`#${id}`, `#${id}-c0`, `#${id}-c1`, "#g004-tick", "#g004-q"]);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =================================================================== g005 LABELS
if (want("g005")) {
  const id = "g005", D = dur(id), F = fg(id), M = dim(id);
  // h 420 -> 460: the verdict block (2 wrapped lines + its accent rule) overflowed
  // the card floor (measured: rule bottom ~606 vs card bottom 590). Strikes carry
  // $accent (cutsheet: "2px $accent rule"); they rendered in $ink.
  const body = card(id, RX, 170, RW, 460, ``) +
    EYEBROW("THE OBVIOUS SHORTCUT", TX, 196, M) +
    T("Why not just use the success labels?", TX, 236, 38, { id, w: TW, weight: 900, color: F, lh: 1.16 }) +
    `<div id="${id}-r1" style="position:absolute;left:${TX}px;top:412px;opacity:0">${T(struck(`${id}-s1`, "not reliable", C.accent, 4), 0, 0, 30, { weight: 700, color: F })}</div>` +
    `<div id="${id}-r2" style="position:absolute;left:${TX}px;top:470px;opacity:0">${T(struck(`${id}-s2`, "sometimes absent", C.accent, 4), 0, 0, 30, { weight: 700, color: F })}</div>` +
    `<div id="${id}-ver" style="position:absolute;left:${TX}px;top:528px;opacity:0">
      ${T("not reliable. sometimes missing.", 0, 0, 30, { w: TW, weight: 900, color: F, lh: 1.2 })}
      <div id="${id}-vr" style="position:absolute;left:0;top:78px;width:${TW}px;height:3px;background:${C.accent};transform:scaleX(0);transform-origin:left center"></div>
    </div>`;
  let js = wipeUp(`#${id}`, 0, 0.3) +
    show(`#${id}-r1`, cueIn(id, "not reliable", 98), 0.3) + strikeIn(`${id}-s1`, cueIn(id, "not reliable", 98) + 0.25) +
    show(`#${id}-r2`, cueIn(id, "completely absent"), 0.3) + strikeIn(`${id}-s2`, cueIn(id, "completely absent") + 0.25) +
    rowUp(`#${id}-ver`, cueIn(id, "in conclusion", 100), 0.35) +
    `tl.fromTo("#${id}-vr",{scaleX:0},{scaleX:1,duration:0.45,ease:"power2.out"},${f3(cueIn(id, "in conclusion", 100) + 0.4)});\n` +
    exitIfFree(id, D, [`#${id}`, `#${id}-r1`, `#${id}-r2`, `#${id}-ver`]);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =================================================================== g006 10,000
if (want("g006")) {
  const id = "g006", D = dur(id), F = fg(id), M = dim(id);
  // number + sub live INSIDE the card div: as #stage siblings (the old shape) the
  // card's breathe transform creates a stacking context that paints over them
  // (hyperframes check text_occluded, the same trap as the g022 EYEBROW)
  const body = card(id, RX, 230, RW, 300, `` +
    EYEBROW("THE EYEBALL PROBLEM", 32, 26, M) +
    T("10,000", 0, 70, 120, { id: `${id}-n`, w: RW, weight: 900, color: F, align: "center", lh: 1.05 }) +
    T("episodes. no one can eyeball them.", 0, 222, 26, { id: `${id}-s`, w: RW, weight: 500, color: M, align: "center" }));
  const t = cueIn(id, "10,000 episodes");
  let js = wipeUp(`#${id}`, 0, 0.3) +
    `tl.fromTo("#${id}-n",{opacity:0},{opacity:0,duration:0.001,immediateRender:true},0);
tl.fromTo("#${id}-s",{opacity:0},{opacity:0,duration:0.001,immediateRender:true},0);` +
    show(`#${id}-n`, t, 0.05) + countUp(`#${id}-n`, 0, 10000, t, 1.1) +
    rowUp(`#${id}-s`, t + 0.7, 0.35) +
    breathe(`#${id}`, t + 1.4, D - 0.5, 1.03) +
    exitIfFree(id, D, [`#${id}`, `#${id}-n`, `#${id}-s`]);
  // the count-up element must not show its end value before its cue
  js = `document.querySelector("#${id}-n").textContent="0";\n` + js;
  emit(id, D, body, js);
}

// =================================================================== g007 THREE
if (want("g007")) {
  const id = "g007", D = dur(id), F = fg(id), M = dim(id);
  const row = (i, y, txt, extra = "") => `<div id="${id}-r${i}" style="position:absolute;left:${TX}px;top:${y}px;width:${TW}px;opacity:0">
      ${T(`<span style="color:${M};font-size:24px">0${i + 1}</span>&nbsp;&nbsp;${txt}`, 0, 0, 30, { w: TW - 8, weight: 700, color: F, lh: 1.2 })}${extra}</div>`;
  const drop = `<svg id="${id}-glyph" style="position:absolute;left:${TX + 300}px;top:612px;opacity:0" width="76" height="40" viewBox="0 0 76 40">
      <rect x="2" y="6" width="64" height="26" rx="4" fill="none" stroke="${F}" stroke-width="3"/>
      <rect x="10" y="12" width="14" height="14" rx="2" fill="${F}"/>
      <rect x="28" y="12" width="14" height="14" rx="2" fill="${F}"/>
      <rect x="46" y="12" width="14" height="14" rx="2" fill="none" stroke="${F}" stroke-width="2.5" stroke-dasharray="4 4"/></svg>`;
  const body = card(id, RX, 150, RW, 560, ``) +
    EYEBROW("THREE THINGS I SAW", TX, 178, M) +
    `<svg style="position:absolute;left:${RX + 22}px;top:166px" width="${RW - 44}" height="528" viewBox="0 0 ${RW - 44} 528">
      <rect id="${id}-frame" class="dr" x="1" y="1" width="${RW - 46}" height="526" rx="10" fill="none" stroke="${C.rule}" stroke-width="3" pathLength="1"/></svg>` +
    row(0, 230, "robot frozen. same action over and over") +
    row(1, 354, "jitter. jumping point to point") +
    row(2, 478, "timing mismatches. dropped frames") +
    drop;
  // r1 (r1 review): each row lands ON its own cue (the old -5.3 hack landed row 1
  // 5.3s before "frozen" was spoken). Even 124px gaps (were 156/86).
  let js = wipeUp(`#${id}`, 0, 0.3) + drawAll(`#${id}-frame`, 0.15, 0.5) +
    rowUp(`#${id}-r0`, cueIn(id, "robot"), 0.3) +
    rowUp(`#${id}-r1`, cueIn(id, "jumping"), 0.3) +
    rowUp(`#${id}-r2`, cueIn(id, "timing", 224), 0.3) +
    show(`#${id}-glyph`, cueIn(id, "dropped frames", 224), 0.3) +
    breathe(`#${id}`, 12, D - 0.5, 1.02) +
    exitIfFree(id, D, [`#${id}`, `#${id}-r0`, `#${id}-r1`, `#${id}-r2`, `#${id}-glyph`]);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =================================================================== g008 GRID
// Six metric cells fill one by one on their spoken cue; exactly one accent: the
// JERK zigzag, the villain. 98s beat: after all six land the cells pulse in turn.
if (want("g008")) {
  const id = "g008", D = dur(id), F = fg(id), M = dim(id);
  // CH 168 -> 200: at 168 the two-line labels ("JERK NORMALIZED") grew past the
  // cell rule and "IDLE FRACTION" collided with the arm glyph (composition review).
  const CW = 196, CH = 200, X0 = TX, Y0 = 246;
  const cellPos = i => [X0 + (i % 2) * (CW + 4), Y0 + Math.floor(i / 2) * (CH + 8)];
  const glyph = (i, [x, y]) => {
    // cls defaults to "" (plain): these glyph paths are revealed by show() (opacity),
    // never drawn; class="dr" (stroke-dashoffset:1) left cells 1-5 glyph-less forever.
    // No pathLength either: the render harness hides pathLength paths that no dash
    // tween ever draws (the arm, plain rects without it, renders fine).
    const g = (d, w = 3, col = F, cls = "") => `<path ${cls ? `class="${cls}" ` : ""}d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const px = x + 26, py = y + 18;
    switch (i) {
      // arm glyph at 0.72 inside the 196x200 cell: at full scale its forearm
      // reached the label line
      case 0: return `<g transform="translate(${x + 20},${y + 16}) scale(0.72)">${so101(`g008-so`, 0, 0, F, 4.4)}</g>`;
      case 1: return g(`M${px},${py + 30} l14,-24 l12,44 l14,-44 l12,32 l14,-20 l10,12`, 3.5, C.accent);  // jerk zigzag
      case 2: return g(`M${px},${py + 30} l14,-20 l12,36 l14,-36 l12,26 l10,-10`, 3, F) +
                     g(`M${px},${py + 56} h86`, 2, M) + [0, 1, 2, 3, 4].map(k => g(`M${px + k * 21},${py + 52} v8`, 1.8, M)).join("") +
                     // the "0"/"1" HTML divs MUST live outside the <svg>: a <div> in
                     // SVG foreign content is a parser breakout tag, and every element
                     // after it (cells 1-5 rects, glyphs g1-g5) was parsed as inert HTML
                     (extras.push(`<div id="${id}-num" style="opacity:0">${T("0", px - 16, py + 44, 16, { color: M, weight: 500 })}${T("1", px + 88, py + 44, 16, { color: M, weight: 500 })}</div>`), "");
      case 3: return g(`M${px},${py + 50} C${px + 16},${py} ${px + 60},${py - 4} ${px + 86},${py + 26}`, 3, F) +
                     [0, 1, 2, 3].map(k => g(`M${px + 14 + k * 22},${py + 56} v10`, 2, M)).join("") +
                     g(`M${px},${py + 66} h${86}`, 2, M);
      case 4: return `<circle cx="${px + 26}" cy="${py + 30}" r="17" fill="none" stroke="${F}" stroke-width="3"/>` +
                     g(`M${px + 26},${py + 30} v-12 M${px + 26},${py + 30} h9`, 2.6, F) +
                     `<circle cx="${px + 66}" cy="${py + 36}" r="17" fill="none" stroke="${M}" stroke-width="3" stroke-dasharray="5 5"/>` +
                     g(`M${px + 66},${py + 36} v-11 M${px + 66},${py + 36} h7`, 2.6, M);
      case 5: return [0, 1, 2].map(k => k === 1
        ? `<rect x="${px + k * 30}" y="${py + 12}" width="24" height="38" rx="3" fill="none" stroke="${F}" stroke-width="3" stroke-dasharray="5 5"/>`
        : `<rect x="${px + k * 30}" y="${py + 12}" width="24" height="38" rx="3" fill="none" stroke="${F}" stroke-width="3"/>`).join("");
    }
  };
  const names = ["IDLE FRACTION", "JERK", "JERK NORMALIZED", "PATH LENGTH", "TIMESTAMP MISMATCH", "DROPPED FRAMES"];
  const cues = ["idle", "jerk", "normalized", "path length", "timestamp", "dropped frames"];
  let inner = "", js = "", extras = [];
  for (let i = 0; i < 6; i++) {
    const [x, y] = cellPos(i);
    inner += `<rect id="${id}-cell${i}" class="dr" x="${x}" y="${y}" width="${CW}" height="${CH}" rx="10" fill="none" stroke="${C.rule}" stroke-width="3" pathLength="1"/>`;
    inner += `<g id="${id}-g${i}" opacity="0">${glyph(i, [x, y])}</g>`;
    // name labels are HTML divs: they live OUTSIDE the <svg> (a <div> in SVG
    // foreign content is a parser breakout and turns every later svg element inert)
    // label top y+CH-60: at CH-44 the two-line labels crossed the cell's bottom rule
    extras.push(`<div id="${id}-n${i}" style="opacity:0">${T(names[i], x + 14, y + CH - 60, 24, { w: CW - 28, weight: 700, color: F, lh: 1.1 })}</div>`);
  }
  const gridSVG = `<svg style="position:absolute;left:0;top:0;width:1920px;height:1080px" viewBox="0 0 1920 1080">${inner}</svg>` + extras.join("");
  const body = card(id, RX, 150, RW, 810, ``) +
    EYEBROW("SIX METRICS", TX, 178, M, `${id}-eyebrow`) +
    gridSVG;
  // eyebrow enters with the card (t=0.3). The old expression subtracted the part
  // start off cueIn's part-relative time (" - 236.21 - 6"): the tween landed at
  // -242.2s, shifting the whole timeline left so the card's wipe-in sat outside the
  // render window and the sheet never painted (M5 root cause).
  js += wipeUp(`#${id}`, 0, 0.3) +
    rowUp(`#${id}-eyebrow`, 0.3, 0.3);
  js += [...Array(6).keys()].map(i => drawAll(`#${id}-cell${i}`, 0.3 + i * 0.12, 0.3)).join("");
  for (let i = 0; i < 6; i++) {
    const t = cueIn(id, cues[i], 240);
    js += show(`#${id}-g${i}`, t, 0.3) + rowUp(`#${id}-n${i}`, t + 0.15, 0.3);
    if (i === 2) js += show(`#${id}-num`, t, 0.3);   // 0/1 numerals ride the scale glyph
  }
  // cells pulse a 1px rule glow in sequence every 3s once all six have landed
  const t0 = cueIn(id, "dropped frames", 320) + 0.8;
  for (let i = 0; i < 6; i++) {
    const n = Math.max(1, Math.floor((D - t0 - 0.5) / (3 * 6)));
    js += `tl.fromTo("#${id}-cell${i}",{stroke:"${C.rule}"},{stroke:"${F}",duration:0.35,repeat:${2 * n - 1},yoyo:true,ease:"sine.inOut",immediateRender:false},${f3(t0 + i * 3)});\n`;
  }
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =================================================================== g009 + g018
// One object, one silhouette (style trial): the 6 -> 3 -> 1 flow returns as the recap.
const flowScene = (id, opts) => {
  const { D, F, M, tDots, tBox, tScore, recap } = opts;
  // merge column widened (composition pass v2): the old mid 1602 / bus 1758 / rx 1760
  // left the join stubs 6px long and the whole merge read as two ticks. Boxes start
  // right of the dots, bus sits 30px right of the boxes, chip clears the card padding.
  const lx = TX + 10, mid = TX + 108, rx = 1740, bus = 1722;
  // score chip right-aligned inside the card (inner right edge 1848): the old
  // rx-8 = 1722 put it ON TOP of the SMOOTHNESS box right edge (g018 chip overlap)
  const boxes = ["IDLE", "SMOOTHNESS", "INTEGRITY"];
  let inner = `<g id="${id}-dots" opacity="0">` + [...Array(6).keys()].map(i =>
    `<circle cx="${lx + 12}" cy="${240 + i * 33}" r="7" fill="${M}"/>`).join("") + `</g>`;
  let labels = "";                                  // HTML labels live OUTSIDE the svg
  boxes.forEach((b, i) => {
    inner += `<g id="${id}-b${i}" opacity="0">
      <rect x="${mid}" y="${236 + i * 62}" width="150" height="46" rx="8" fill="none" stroke="${F}" stroke-width="3"/></g>`;
    labels += `<div id="${id}-l${i}" style="position:absolute;left:${mid}px;top:${236 + i * 62}px;width:150px;height:46px;display:flex;align-items:center;justify-content:center;opacity:0">
      <span style="font-family:Satoshi;font-variation-settings:'wght' 700;font-size:18px;color:${F}">${b}</span></div>`;
    // solid base line (always visible once shown) + a travelling accent pulse on top.
    // The old single path carried class="pl" (7% dasharray), so drawAll only ever
    // revealed one 7% dash: the connectors measured invisible between pulses.
    inner += `<g id="${id}-li${i}" opacity="0"><path d="M${lx + 24},285 H${mid - 8} V${259 + i * 62} H${mid}" fill="none" stroke="${M}" stroke-width="2.5"/></g>
      <path class="pl" id="${id}-pl${i}" opacity="0" d="M${lx + 24},285 H${mid - 8} V${259 + i * 62} H${mid}" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="3"/>`;
    inner += `<g id="${id}-bj${i}" opacity="0"><path d="M${mid + 150},${259 + i * 62} H${bus}" fill="none" stroke="${M}" stroke-width="2.5"/></g>`;
  });
  inner += `<g id="${id}-log" opacity="0"><path d="M${bus},259 V383 M${bus},321 H${rx}" fill="none" stroke="${M}" stroke-width="2.5"/></g>
    <path class="pl" id="${id}-plb" opacity="0" d="M${bus},259 V383 M${bus},321 H${rx}" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="3"/>`;
  inner += `<g id="${id}-score" opacity="0">
      <rect x="${rx}" y="288" width="88" height="66" rx="10" fill="none" stroke="${F}" stroke-width="3.5"/></g>`;
  labels += `<div id="${id}-sl" style="position:absolute;left:${rx}px;top:288px;width:88px;height:66px;display:flex;align-items:center;justify-content:center;opacity:0">
      <span style="font-family:Satoshi;font-variation-settings:'wght' 900;font-size:22px;color:${F}">SCORE</span></div>
    <div id="${id}-rule" style="position:absolute;left:${rx}px;top:360px;width:88px;height:4px;background:${C.accent};transform:scaleX(0);transform-origin:left center"></div>`;
  if (recap) {
    inner = `<g id="${id}-src" opacity="0">` + [...Array(3).keys()].map(i =>
      `<rect x="${lx - 4}" y="${228 + i * 62}" width="34" height="34" rx="7" fill="none" stroke="${M}" stroke-width="2.6"/>`).join("") + `</g>` + inner;
  }
  const svg = `<svg style="position:absolute;left:0;top:0;width:1920px;height:1080px" viewBox="0 0 1920 1080">${inner}</svg>`;
  const eyebrow = recap ? "THE RECIPE AGAIN" : "SIX METRICS. THREE PARAMETERS. ONE SCORE.";
  // size 18 + wrap: the 24px nowrap eyebrow hung past the card's right edge
  const body = card(id, RX, 150, RW, 300, ``) + EYEBROW(eyebrow, TX, 176, M, `${id}-eyebrow`, 18, { w: TW, lh: 1.25 }) + svg + labels;
  let js = wipeUp(`#${id}`, 0, 0.3);
  if (recap) js += show(`#${id}-src`, tDots, 0.3);
  else js += show(`#${id}-dots`, tDots, 0.3);
  boxes.forEach((_, i) => {
    js += show(`#${id}-b${i}`, tBox[i], 0.3) + show(`#${id}-l${i}`, tBox[i], 0.3) +
      show(`#${id}-li${i}`, Math.max(0.2, tBox[i] - 0.25), 0.3) +
      show(`#${id}-bj${i}`, Math.max(0.2, tBox[i] - 0.25), 0.3) +
      show(`#${id}-pl${i}`, tBox[i] + 0.05, 0.2) +
      dashLoop(`#${id}-pl${i}`, tBox[i] + 0.2, D - 0.4, 1.5);
  });
  js += show(`#${id}-log`, Math.max(0.3, tScore - 0.4), 0.3) +
    show(`#${id}-plb`, tScore, 0.2) +
    show(`#${id}-score`, tScore, 0.3) + show(`#${id}-sl`, tScore, 0.3) +
    `tl.fromTo("#${id}-rule",{scaleX:0},{scaleX:1,duration:0.35,ease:"power2.out"},${f3(tScore + 0.2)});\n`;
  js += dashLoop(`#${id}-plb`, tScore + 0.2, D - 0.4, 1.5);
  return { body, js };
};
if (want("g009")) {
  const id = "g009", D = dur(id), F = fg(id), M = dim(id);
  const { body, js } = flowScene(id, { D, F, M,
    tDots: 0.3, tBox: [cueIn(id, "idle parameter"), cueIn(id, "smoothness"), cueIn(id, "integrity")],
    tScore: cueIn(id, "final score"), recap: false });
  emit(id, D, `<style>${ART_CSS}</style>` + body, js + exitIfFree(id, D, [`#${id}`]));
}
if (want("g018")) {
  const id = "g018", D = dur(id), F = fg(id), M = dim(id);
  // r1: direction says the three source squares arrive ON "these are the three
  // things I took" (rel 6.68). The old tDots fired them at 2.9s, ~3.7s before the
  // speaker starts the recap, so the object sat half-built with nobody talking.
  const { body, js } = flowScene(id, { D, F, M,
    tDots: cueIn(id, "these are"), tBox: [cueIn(id, "three parameters"), +(cueIn(id, "three parameters") + 0.3).toFixed(2), +(cueIn(id, "three parameters") + 0.6).toFixed(2)],
    tScore: cueIn(id, "six metrics") + 6.5, recap: true });
  emit(id, D, `<style>${ART_CSS}</style>` + body, js + exitIfFree(id, D, [`#${id}`]));
}

// =================================================================== g010 WEIGHTS
if (want("g010")) {
  const id = "g010", D = dur(id), F = fg(id), M = dim(id);
  // weights are the notebook's own constants (screen-ocr at the weight beat):
  // "smoothness 0.40, idle 0.30, integrity 0.30". Bar widths are proportional to
  // those, and each bar ends with its numeral (A3: the old bars had no numerals
  // and a 1.0/0.55/0.3 spread that matched nothing on screen).
  const bars = [["SMOOTHNESS", 0.40, "smoothness"], ["IDLE", 0.30, "frozen"], ["INTEGRITY", 0.30, "weighted"]];
  let inner = "", labels = "", js = wipeUp(`#${id}`, 0, 0.3) + rowUp(`#${id}-eyebrow`, 0.4, 0.3);
  bars.forEach(([n, wgt, cuePhrase], i) => {
    const y = 276 + i * 108;
    const wFull = (TW * wgt).toFixed(0);
    // width tween, not a scaleX transform: GSAP transformOrigin on an SVG rect
    // (no transform-box: fill-box) scales around the VIEWPORT origin, and the
    // bar swept in from x=0 through the frame edge. check_parts caught it.
    inner += `<g id="${id}-b${i}" opacity="0">
      <rect x="${TX}" y="${y}" width="${TW}" height="30" rx="6" fill="none" stroke="${C.rule}" stroke-width="2.5"/>
      <rect id="${id}-f${i}" x="${TX}" y="${y}" width="0" height="30" rx="6" fill="${F}"/></g>`;
    labels += `<div id="${id}-n${i}" style="position:absolute;left:${TX}px;top:${y - 30}px;white-space:nowrap;font-family:Satoshi;font-variation-settings:'wght' 700;font-size:26px;color:${F};opacity:0">${n}</div>`;
    labels += `<div id="${id}-v${i}" style="position:absolute;left:${(+wFull + TX + 14)}px;top:${y - 2}px;white-space:nowrap;font-family:Satoshi;font-variation-settings:'wght' 700;font-size:26px;color:${M};opacity:0">0.${String(Math.round(wgt * 100)).padStart(2, "0")}</div>`;
    const t = cueIn(id, cuePhrase, 357);
    js += show(`#${id}-b${i}`, t, 0.01) + show(`#${id}-n${i}`, t, 0.25) +
      `(() => { const el = document.querySelector("#${id}-f${i}"); const o = { w: 0 };
   tl.fromTo(o,{w:0},{w:${wFull},duration:0.6,ease:"power2.out",immediateRender:false,onUpdate:()=>el.setAttribute("width",o.w.toFixed(1))},${f3(t + 0.05)});
 })();\n` +
      rowUp(`#${id}-v${i}`, t + 0.55, 0.3);
  });
  const svg = `<svg style="position:absolute;left:0;top:0;width:1920px;height:1080px" viewBox="0 0 1920 1080">${inner}</svg>`;
  const body = card(id, RX, 190, RW, 480, ``) +
    EYEBROW("NOT ALL CARRY EQUAL WEIGHT", TX, 216, M, `${id}-eyebrow`, 18) + svg + labels;
  emit(id, D, `<style>${ART_CSS}</style>` + body, js +
    breathe(`#${id}`, 10, D - 0.5, 1.015) + exitIfFree(id, D, [`#${id}`]));
}

// =================================================================== g011 FORMULA
if (want("g011")) {
  const id = "g011", D = dur(id), F = fg(id), M = dim(id);
  const tok = (i, txt, color, x, w, top) => `<div id="${id}-t${i}" style="position:absolute;left:${x}px;top:${top}px;width:${w}px;opacity:0;clip-path:inset(0 100% 0 0)">
    <div style="font-family:Satoshi;font-variation-settings:'wght' 700;font-size:44px;color:${color};white-space:nowrap">${txt}</div></div>`;
  const A = `<span style="color:${C.accent};font-variation-settings:'wght' 900">a</span>`;
  const B = `<span style="color:${C.accent};font-variation-settings:'wght' 900">b</span>`;
  const Cq = `<span style="color:${C.accent};font-variation-settings:'wght' 900">c</span>`;
  // stacked formula lines (460px column cannot carry it on one line), each with its
  // own top: no placeholder string surgery after the fact.
  // Widths must fit the RENDERED nowrap text: the clip-path token is a fixed-width
  // div wiping over a nowrap child, and a too-narrow W clips glyphs mid-letter at
  // rest ("smoot", "AVERAGE"). 44px Satoshi: ~24px/char, generous.
  const lines = [["score =", F, TX, 200], [`${A} idle`, F, TX + 40, 180],
                 [`+ ${B} smooth`, F, TX + 40, 310], [`+ ${Cq} integrity`, F, TX + 40, 360]];
  // card tall enough to hold the sup line (top 536 + 26px lh) inside the panel with
  // 8px breathing room off the border (r1: measured flush at 4px from the floor)
  const body = card(id, RX, 210, RW, 372, ``) +
    EYEBROW("WHY NOT JUST AN AVERAGE?", TX, 236, M, "", 18) +
    lines.map(([txt, color, x, w], i) => tok(i, txt, color, x, w, 290 + i * 58)).join("") +
    T("weight = what hurts training most", TX, 536, 26, { id: `${id}-sup`, w: TW, weight: 500, color: M });
  const t0 = cueIn(id, "average");
  let js = wipeUp(`#${id}`, 0, 0.3);
  const starts = [t0, cueIn(id, "average") + 0.5, cueIn(id, "jittery"), cueIn(id, "jittery") + 0.6];
  [0, 1, 2, 3].forEach(i => { js += `tl.fromTo("#${id}-t${i}",{opacity:0,clipPath:"inset(0 100% 0 0)"},{opacity:1,clipPath:"inset(0 0% 0 0)",duration:0.35,ease:"power2.out"},${f3(starts[i])});\n`; });
  js += rowUp(`#${id}-sup`, cueIn(id, "weighted", 420), 0.35) +
    exitIfFree(id, D, [`#${id}`, `#${id}-sup`]);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =================================================================== g012 PAYOFF
if (want("g012")) {
  const id = "g012", D = dur(id), F = fg(id), M = dim(id);
  const BX = TX, BY = 250, BW = 150, BH = 88;
  const boxes = [...Array(10).keys()].map(i =>
    `<rect id="${id}-sq${i}" x="${TX + i * 40}" y="560" width="32" height="32" rx="5" fill="${F}" opacity="1"/>`).join("");
  // r1: ticks were ink-on-ink (F stroke over the F-filled survivor squares) and
  // vanished. C.bg ticks on the ink squares, same as the g001 suite chip.
  const ticks = [6, 7, 8, 9].map(i => CHECK(TX + i * 40 + 7, 568, 18, C.bg)).join("");
  const body = card(id, RX, 160, RW, 620, ``) +
    EYEBROW("DIJKSTRA STILL WINS", TX, 188, M) +
    `<svg style="position:absolute;left:0;top:0;width:1920px;height:1080px" viewBox="0 0 1920 1080">
      <g id="${id}-box" opacity="0"><path class="dr" id="${id}-win2" d="M${BX},${BY} h${BW} v${BH} h-${BW} Z" pathLength="1" fill="none" stroke="${F}" stroke-width="3"/>
      <path class="dr" id="${id}-bar2" d="M${BX},${BY + 18} h${BW}" pathLength="1" fill="none" stroke="${F}" stroke-width="2"/></g>
      <g id="${id}-sqs" opacity="0">${boxes}</g>
      <g id="${id}-tk" opacity="0">${ticks}</g>
      <!-- r1: the pin used to overlap the 3rd survivor square (teardrop at TX+300 sat
           on the row). Now it rises from BELOW the row, centred on the four survivors
           (x TX+316), tip 4px under the squares; "YOU. HUMAN REVIEW." sits under it. -->
      <g id="${id}-pin" opacity="0"><path d="M${TX + 316},600 c-14,22 -22,32 -22,44 a22,22 0 1 0 44,0 c0,-12 -8,-22 -22,-44 Z" fill="${F}" stroke="none"/>
        <circle cx="${TX + 316}" cy="644" r="8" fill="${C.bg}"/></g>
    </svg>` +
    T(`a high score means<br>nothing <span style="font-variation-settings:'wght' 900;color:${C.accent}">grossly</span> wrong`, TX + BW + 24, BY + 6, 30, { w: TW - BW - 24, weight: 700, color: F, lh: 1.25 }) +
    T("rule these out", TX, 524, 22, { weight: 500, color: M, id: `${id}-dimt` }) +
    T("YOU. HUMAN REVIEW.", TX + 150, 668, 24, { id: `${id}-hum`, weight: 900, color: F }) +
    `<div id="${id}-bug" style="position:absolute;left:${RX + 30}px;top:748px;width:13px;height:13px;border-radius:50%;background:${C.ink}"></div>`;
  let js = wipeUp(`#${id}`, 0, 0.3) +
    show(`#${id}-box`, cueIn(id, "dijkstra"), 0.01) + drawAll(`#${id}-win2`, cueIn(id, "dijkstra"), 0.6) + drawAll(`#${id}-bar2`, cueIn(id, "dijkstra") + 0.3, 0.3) +
    show(`#${id}-sqs`, cueIn(id, "rule out"), 0.3) + show(`#${id}-dimt`, cueIn(id, "rule out"), 0.3);
  [0, 1, 2, 3, 4, 5].forEach(i => { js += `tl.fromTo("#${id}-sq${i}",{opacity:1},{opacity:0.25,duration:0.4,ease:"power1.out",immediateRender:false},${f3(cueIn(id, "rule out") + 0.4 + i * 0.1)});\n`; });
  // r1: ticks land on the "60%" cue (after the dim completes), not behind the row.
  const tSixty = cueIn(id, "60%", 440);
  js += show(`#${id}-tk`, tSixty + 0.5, 0.01) + drawAll(`#${id}-tk path`, tSixty + 0.5, 0.3) +
    `tl.fromTo("#${id}-pin",{opacity:0,y:26},{opacity:0,y:26,duration:0.001,immediateRender:true},0);
tl.fromTo("#${id}-pin",{opacity:1,y:26},{opacity:1,y:0,duration:0.5,ease:"bounce.out",immediateRender:false},${f3(cueIn(id, "human review") - 0.5)});\n` +
    rowUp(`#${id}-hum`, cueIn(id, "human review"), 0.3) +
    `tl.fromTo("#${id}-bug",{x:0,opacity:0},{x:0,opacity:0,duration:0.001,immediateRender:true},0);
tl.fromTo("#${id}-bug",{x:0,opacity:1},{x:300,opacity:1,duration:2.2,ease:"sine.inOut",immediateRender:false},27.5);
tl.fromTo("#${id}-bug",{opacity:1},{opacity:0,duration:0.4,immediateRender:false},29.7);\n` +
    exitIfFree(id, D, [`#${id}`]);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ===================================================== g013-16 DEMO MARKS (zoom)
// Marks land on the plateau window of the FFmpeg-rendered punch-in (demo-spec.json),
// mapped through the SAME zoompan clamp as demo_scene.py via lib.mapZoom.
const chipOver = (id, chipId, x, y, w, txt, sub = "") =>
  `<div id="${chipId}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:18px 22px">
    ${T(txt, 0, 0, 30, { w: w - 44, weight: 700, color: fg(id), lh: 1.15 })}
    ${sub ? T(sub, 0, 46, 24, { w: w - 44, weight: 500, color: dim(id) }) : ""}</div>`
    .replace(`><div`, `> <div`).replace(/^<div (id="[^"]+" style="[^"]+")>/, '<div $1 class="' + panelClass(id) + '">');
if (want("g013")) {
  const id = "g013", D = dur(id), F = fg(id);
  const [p0] = plateau("z13", span(id)[0]);
  const [x0, y0, x1, y1] = mapZoom("z13", [1155, 94, 1378, 133]);
  // chip moved right of the box: it used to sit at 120,130 and cover the
  // "01_quality_scores.ipynb" tab title. 1120..1540 is empty VS Code chrome
  // in the zoomed tab band; the box butts against the chip's left edge.
  const body = `<div id="${id}-chip" class="${panelClass(id)}" style="position:absolute;left:1120px;top:74px;width:420px;padding:18px 24px">
      ${T("metrics.py. the six metrics", 0, 0, 30, { w: 372, weight: 700, color: F })}</div>` +
    markSVG(x0, y0, x1, y1, `<rect id="${id}-mk" x="${x0.toFixed(0)}" y="${y0.toFixed(0)}" width="${(x1 - x0).toFixed(0)}" height="${(y1 - y0).toFixed(0)}" fill="none" stroke="${F}" stroke-width="3" rx="6" pathLength="1" class="dr"/>`);
  let js = wipeUp(`#${id}-chip`, p0 + 0.35, 0.3) +
    drawAll(`#${id}-mk`, p0 + 0.15, 0.35);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}
if (want("g014")) {
  const id = "g014", D = dur(id), F = fg(id);
  const [p0] = plateau("z14", span(id)[0]);
  const [x0, y0, x1, y1] = mapZoom("z14", [753, 875, 1620, 959]);
  // raised 130 -> 100: at 130 the card's bottom edge clipped the "Which datasets"
  // heading (measured heading cap-top ~262 vs card bottom 248 + 6px border).
  // r1: direction's 28px label sits below the 40px canvas floor (raised; conflict
  // in ledger). The "run once, then cache" subline was MINE, not direction: the
  // leader line now points at the two download cells, so the sub is cut rather
  // than raised (40px sub would have pushed the card into the screen heading).
  const body = `<div id="${id}-chip" class="${panelClass(id)}" style="position:absolute;left:120px;top:100px;width:560px;height:110px;padding:18px 24px">
      ${T("2 community + 1 simulated dataset", 0, 0, 40, { w: 512, weight: 700, color: F, lh: 1.05 })}</div>` +
    markSVG(x0 - 12, y0 - 12, x1 + 12, y1 + 12,
      `<rect id="${id}-mk" x="${(x0 - 10).toFixed(0)}" y="${(y0 - 10).toFixed(0)}" width="${(x1 - x0 + 20).toFixed(0)}" height="${(y1 - y0 + 20).toFixed(0)}" fill="none" stroke="${F}" stroke-width="3" rx="8" stroke-dasharray="14 10"/>`);
    // r1 leader line: implemented, then pulled. At full zoom the vertical run
    // crossed the "Which datasets" heading and the "Download the datasets"
    // caption (frames/fix1/g014d__t3.0_leader.png); no clear corridor exists
    // between the chip and the box. Escalated in the ledger; the dashed box
    // alone marks the two hf download cells, the chip sits directly above it.
  let js = wipeUp(`#${id}-chip`, p0 + 0.35, 0.3) +
    drawAll(`#${id}-mk`, p0 + 0.15, 0.4);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}
if (want("g025")) {
  // right-column card over the demo scene (opaque), clear of the face inset
  // (inset top ~528). Names the head(10) dataframe columns the screen shows.
  const id = "g025", D = dur(id), F = fg(id), M = dim(id);
  const pills = [["idle_frac", "idle fraction"], ["jerk_norm", "jerk"], ["path_len", "path_len"]];
  let inner = "", js = wipeUp(`#${id}`, 0, 0.3);
  pills.forEach(([name, ph], i) => {
    const y = 236 + i * 64;
    inner += `<div id="${id}-p${i}" style="position:absolute;left:${TX}px;top:${y}px;width:${TW}px;height:54px;border:3px solid ${F};border-radius:10px">
      ${T(name, 22, 10, 28, { weight: 500, color: F })}</div>`;
    js += rowUp(`#${id}-p${i}`, cueIn(id, ph), 0.3);
  });
  const body = card(id, RX, 150, RW, 360, ``) +
    EYEBROW("THE SCORE INPUTS", TX, 182, M, "", 18, { w: TW, lh: 1.25 }) +
    inner +
    T("all normalized.", TX, 434, 26, { w: TW, weight: 500, color: M, id: `${id}-norm` }) +
    T("six metrics. one score.", TX, 470, 28, { w: TW, weight: 900, color: F, id: `${id}-close` });
  js += rowUp(`#${id}-norm`, cueIn(id, "everything normalized"), 0.3) +
    rowUp(`#${id}-close`, cueIn(id, "six quality metrics"), 0.35) +
    exitIfFree(id, D, [`#${id}`]);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}
if (want("g026")) {
  // Recap card for the 710.5-812 graphic-free stretch (human sign-off 2026-12-02,
  // ledger s4: add a ~t760 recap). Same right column as g025 over the demo scene
  // (opaque), above the face inset. Content mirrors his own words 740-770 on the
  // three score components; cues from the cut transcript, never typed.
  const id = "g026", D = dur(id), F = fg(id), M = dim(id);
  const rows = [
    ["smoothness", "jerk 0", "jerkiness"],
    ["noise", "5% jitter", "jitter"],
    ["integrity", "timing", "integrity"],
  ];
  let inner = "", js = wipeUp(`#${id}`, 0, 0.3);
  rows.forEach(([name, ph, cueWord], i) => {
    const y = 236 + i * 64;
    inner += `<div id="${id}-p${i}" style="position:absolute;left:${TX}px;top:${y}px;width:${TW}px;height:60px;border:3px solid ${F};border-radius:10px">
      ${T(name, 22, 7, 40, { weight: 700, color: F })}${T(ph, 176, 7, 40, { w: 198, align: "right", weight: 500, color: M })}</div>`;
    js += rowUp(`#${id}-p${i}`, cueIn(id, cueWord), 0.3);
  });
  const body = card(id, RX, 150, RW, 376, ``) +
    EYEBROW("THE SCORE MODEL", TX, 182, M, "", 20, { w: TW, lh: 1.25 }) +
    inner +
    T("weighted sum.", TX, 440, 40, { w: TW, weight: 900, color: F, id: `${id}-close` });
  js += rowUp(`#${id}-close`, cueIn(id, "final"), 0.35) +
    exitIfFree(id, D, [`#${id}`]);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}
if (want("g015")) {
  const id = "g015", D = dur(id), F = fg(id), M = dim(id);
  const [p0] = plateau("z15", span(id)[0]);
  const drift = zoomItem("z15").drift || 0;   // marks ride the same centred push
  // rows re-anchored 190/340/490 -> 373/493/613: the old stack floated ~100px above
  // the score table (the "97" card sat on the 98.2784 row). Row tops measured from
  // pvd-g015: 60.0 at y~397, 98.2784 at ~526, 97.871 at ~638; cards centred on them.
  // Sub copy for 97 named from the screen OCR: jackvial/so101_pickplace_success_120_v2.
  const rows = [["60", "the random-policy sim: noisy", "score of 60"], ["98", "community so101 data", "98"], ["97", "so101 pickplace v2", "97"]];
  let inner = "", js = "";
  rows.forEach(([n, sub, ph], i) => {
    const y = 363 + i * 116;
    inner += `<div id="${id}-c${i}" class="${panelClass(id)}" style="position:absolute;left:120px;top:${y}px;width:430px;height:106px;padding:20px 26px">
      ${T(n, 0, 0, 60, { weight: 900, color: F, id: `${id}-n${i}` })}
      ${T(sub, 96, 20, 26, { w: 300, weight: 500, color: M, lh: 1.15 })}</div>`;
    js += wipeUp(`#${id}-c${i}`, cueIn(id, ph), 0.3);
  });
  const wrap = `<div id="${id}-zoom" style="position:absolute;inset:0">${inner}</div>`;
  js += `tl.fromTo("#${id}-zoom",{scale:1,transformOrigin:"50% 50%"},{scale:${(1 + drift).toFixed(3)},duration:${f3(D)},ease:"none",immediateRender:true},0);\n`;
  emit(id, D, wrap, js);
}
if (want("g016")) {
  const id = "g016", D = dur(id), F = fg(id), M = dim(id);
  const [pa0] = plateau("z16a", span(id)[0]);
  const [pb0, pb1] = plateau("z16b", span(id)[0]);
  const body =
    `<div id="${id}-c0" class="${panelClass(id)}" style="position:absolute;left:120px;top:130px;width:560px;height:144px;padding:18px 24px">
      ${T("36 of 50 diffusion episodes land in the top 50", 0, 0, 40, { w: 512, weight: 700, color: F, lh: 1.15 })}</div>` +
    // r1: was "the random episodes. bottom of the table." (a fragment) at 30/24px,
    // landing on the episode_index column. Now a sentence at 40px with a 40px
    // subline (type floor; direction's 30px chip spec conflicts, noted in ledger),
    // moved RIGHT of the table (columns end ~canvas x1093, face inset starts y528)
    // so it sits beside the mk2 box instead of on top of the rows.
    `<div id="${id}-c1" class="${panelClass(id)}" style="position:absolute;left:1110px;top:130px;width:600px;height:200px;padding:18px 24px">
      ${T("The five random episodes sit at the bottom of the table", 0, 0, 40, { w: 552, weight: 700, color: F, lh: 1.15 })}
      ${T("episodes 5, 6, 9, 10, 55", 0, 104, 40, { w: 552, weight: 500, color: M })}</div>` +
    // mk (winner-row box) removed entirely: measured frames show the table had
    // already scrolled to the code cell by the "top 50" cue (886s), so the fixed
    // canvas rect landed on print() text, not the 97.32/97.43 rows. c0 states the
    // stat in words; c1 + mk2 carry the one mark that can actually be placed.
    // the five idle rows (70.000000) during the z16a plateau. Row ink bands measured
    // PERCENTILE-BAND SCAN on the native composited frame of THIS window
    // (frames/fix1 pull from previews-demo/g016__869-906.18.mp4 at mp4 t=31, native
    // 3840x2160, canvas = frame px / 2): row 3 340-365, row 5 390-416, row 6 436-466,
    // row 9 492-517, row 10 543-568, row 55 592-618, row 4 628-667, row 8 694-719.
    // The five idle rows 5,6,9,10,55 span 390..618; the box strokes go in the gutters:
    // top centred 374.5 (gaps 365/390), bottom centred 622.5 (gaps 618/628). Labels
    // start at x~8 (left stroke centred 4), quality_score digits end at x1175 (right
    // stroke centred 1183). TWO earlier passes failed differently: one used row centers
    // from the head-cam frame at cut t560, which sits 50px above the table in g016's
    // OWN window (the demo table is not at the same scroll as the head-cam frame), and
    // one clipped the trailing digits with the right stroke. Ruler + native band scans
    // on the actual composited window frame now (2026-12-02, r2).
    markSVG(0, 360, 1200, 640,
      `<rect id="${id}-mk2" class="dr" x="4" y="374.5" width="1179" height="248" fill="none" stroke="${F}" stroke-width="3" rx="8" pathLength="1"/>`);
  // c1 lands on "a bunch of random episodes" (894.32) while the rows are still on
  // screen; mk2 draws on "come down at the bottom" (897.90) and hides before the
  // z16b ramp (899.0). The old chain fired both at the "5, 6, 9, 10" cue (900.28),
  // by which time the table had scrolled away.
  // All z16a marks fade out as the z16b ramp starts (899.0): the table leaves the
  // frame with the ramp, and the old chain left c0 floating over "Expected zeros"
  // for a second (pv16 frames at 900.0 confirm).
  const tExit = zoomItem("z16b").start - span(id)[0];
  let js = wipeUp(`#${id}-c0`, cueIn(id, "top 50") - 1.0, 0.3) +
    hide(`#${id}-c0`, tExit) +
    wipeUp(`#${id}-c1`, cueIn(id, "random episodes"), 0.3) +
    drawAll(`#${id}-mk2`, cueIn(id, "come down"), 0.4) +
    hide(`#${id}-c1`, tExit) + hide(`#${id}-mk2`, tExit);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =================================================================== g017 THRESHOLD
if (want("g017")) {
  const id = "g017", D = dur(id), F = fg(id), M = dim(id);
  // opaque card ABOVE the demo inset (inset canvas rect x1368-1848 y528-1008)
  // Satoshi has no U+2265 glyph: "≥ 98" silently lost the ≥, and countUp overwrote
  // whatever prefix sat in the same textContent. The ≥ is a drawn stroke glyph now
  // (static, always visible), and countUp owns ONLY the digits.
  const ge = `<svg id="${id}-ge" style="position:absolute;left:${TX + 128}px;top:242px" width="64" height="86" viewBox="0 0 64 86">
      <path d="M6,10 L46,42 L6,74" fill="none" stroke="${F}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M6,80 H54" fill="none" stroke="${F}" stroke-width="11" stroke-linecap="round"/></svg>`;
  // r1: card + all its text divs live in ONE container so the late wipe hides
  // everything (wipeUp only holds the panel itself: the old code left "score" and
  // "train on these" orphaned over the screen 3s before the card arrived,
  // frames/fix1/g017d__t13.8_pre.png).
  const body = `<div id="${id}-all" style="position:absolute;inset:0">` +
    card(id, RX, 150, RW, 300, ``) +
    EYEBROW("THE THRESHOLD", TX, 176, M) +
    T("score", TX, 224, 40, { weight: 700, color: F }) +
    ge +
    T("98", TX + 212, 210, 120, { id: `${id}-n`, weight: 900, color: F }) +
    T("train on these", TX, 352, 30, { w: TW, weight: 500, color: M }) + `</div>`;
  const t = cueIn(id, "98", 930);
  // r1: the card used to wipe in at 0.4 and hold "score >= 0" for 16s until the
  // count cue. Now the whole card arrives on the cue: wipe at t-0.5, digits count
  // 90 -> 98 (settled 0.5s after the entrance). Nothing sits on screen reading zero.
  let js = wipeUp(`#${id}-all`, t - 0.5, 0.35) +
    `tl.fromTo("#${id}-ge",{opacity:0},{opacity:0,duration:0.001,immediateRender:true},0);
tl.fromTo("#${id}-ge",{opacity:0},{opacity:1,duration:0.001,immediateRender:false},${f3(t - 0.5)});
` +
    `document.querySelector("#${id}-n").textContent="90";\n` +
    `tl.fromTo("#${id}-n",{opacity:0},{opacity:0,duration:0.001,immediateRender:true},0);
tl.fromTo("#${id}-n",{opacity:0},{opacity:1,duration:0.001,immediateRender:false},${f3(t - 0.5)});\n` +
    countUp(`#${id}-n`, 90, 98, t - 0.5, 1.0) +
    breathe(`#${id}`, t + 1.4, D - 0.4, 1.02);
  emit(id, D, body, js);
}

// =================================================================== g019 CAVEATS
if (want("g019")) {
  const id = "g019", D = dur(id), F = fg(id), M = dim(id);
  const chipRow = (i, y, txt, sub) => `<div id="${id}-c${i}" class="${panelClass(id)}" style="position:absolute;left:${RX}px;top:${y}px;width:${RW}px;height:170px;padding:22px 30px">
    ${T(txt, 0, 0, 32, { w: RW - 60, weight: 700, color: F })}
    ${T(sub, 0, 56, 25, { w: RW - 60, weight: 500, color: M })}</div>`;
  // r1: the old sub echoed g011's "weight = what hurts training most" word for
  // word. Direction only asks for a "small $muted support phrase", so reworded.
  const body = chipRow(0, 230, "weights: picked by hand", "constants in the notebook. not learned.") +
    chipRow(1, 400, "relative, not absolute", "a score ranks datasets against each other");
  let js = wipeUp(`#${id}-c0`, cueIn(id, "the weights"), 0.35) +
    wipeUp(`#${id}-c1`, cueIn(id, "relative", 1044), 0.35) +
    exitIfFree(id, D, [`#${id}-c0`, `#${id}-c1`]);
  emit(id, D, body, js);
}

// =================================================================== g020 VERDICT
if (want("g020")) {
  const id = "g020", D = dur(id), F = fg(id), M = dim(id);
  const body = card(id, RX, 170, RW, 500, ``) +
    EYEBROW("SO WHAT DOES 98 MEAN?", TX, 196, M, "", 18) +
    // left:0 on these T() siblings landed the hero on the speaker (M2): right-column
    // text lives at TX. The 18px eyebrow now clears the bug dot at the card's right edge.
    T("98", TX, 246, 160, { id: `${id}-n`, w: TW, weight: 900, color: F, align: "center", lh: 1 }) +
    `<div id="${id}-cl" style="position:absolute;left:${TX}px;top:470px;width:${TW}px;text-align:center;opacity:0">
      <span style="font-family:Satoshi;font-variation-settings:'wght' 900;font-size:54px;color:${F};clip-path:inset(0 100% 0 0)" id="${id}-clw">clean</span>
      <svg style="position:absolute;left:${TW / 2 - 130}px;top:2px" width="260" height="76"><line id="${id}-sl" class="dr" pathLength="1" x1="20" y1="66" x2="240" y2="8" stroke="${C.accent}" stroke-width="6" stroke-linecap="round"/></svg>
    </div>` +
    T("a dataset still needs human testing", TX, 570, 28, { id: `${id}-sup`, w: TW, weight: 500, color: M, align: "center" }) +
    `<div id="${id}-bug" style="position:absolute;left:${RX + RW - 52}px;top:196px;width:12px;height:12px;border-radius:50%;background:${C.ink}"></div>`;
  const t98 = cueIn(id, "working dijkstra");
  const tcl = cueIn(id, "clean");
  let js = wipeUp(`#${id}`, 0, 0.3) +
    `document.querySelector("#${id}-n").textContent="0";
tl.fromTo("#${id}-n",{opacity:0},{opacity:0,duration:0.001,immediateRender:true},0);\n` +
    show(`#${id}-n`, t98, 0.05) + countUp(`#${id}-n`, 0, 98, t98, 1.1) +
    `tl.fromTo("#${id}-cl",{opacity:0},{opacity:0,duration:0.001,immediateRender:true},0);
tl.fromTo("#${id}-cl",{opacity:1},{opacity:1,duration:0.001},0);
tl.fromTo("#${id}-clw",{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:0.45,ease:"steps(5)"},${f3(tcl + 0.2)});
tl.fromTo("#${id}-sl",{opacity:0,strokeDashoffset:1},{opacity:1,strokeDashoffset:0,duration:0.3,ease:"power2.out"},${f3(tcl + 0.6)});\n` +
    show(`#${id}-sup`, cueIn(id, "human", 1070), 0.35) +
    exitIfFree(id, D, [`#${id}`]);
  emit(id, D, body, js);
}

// =================================================================== g021 LOWER THIRD
if (want("g021")) {
  const id = "g021", D = dur(id);
  const P = BRAND.presenter, CH = BRAND.channel;
  // r1: direction verbatim is 44/28/26; 28 and 26 sit below the 40px canvas type
  // floor (20px at the 1080p type-equivalent of the 4K delivery), and the name at
  // 44px wraps inside the 460px column (checker caught the wrap colliding with
  // the role line). All three lines set to the 40px floor: name 700, role/handle
  // 500. Brand strings verbatim; sizes conflict with the direction, escalated in
  // the ledger rather than silently overridden (rules 3 + 10).
  const body = `<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:${RX}px;top:660px;width:${RW}px;height:248px;padding:24px 26px">
    ${T(P.name, 0, 0, 40, { w: 408, weight: 700, color: fg(id), lh: 1.05, ls: "-0.01em" })}
    ${T(P.role, 0, 56, 40, { w: 408, weight: 500, color: dim(id), lh: 1.1 })}
    ${T(CH.handle, 0, 152, 40, { w: 408, weight: 500, color: dim(id) })}</div>`;
  let js = wipeUp(`#${id}`, cueIn(id, "data engineer"), 0.35);
  emit(id, D, body, js);
}

// =================================================================== g022 NEXT WEEK
if (want("g022")) {
  const id = "g022", D = dur(id), F = fg(id), M = dim(id);
  const steps = [["get more community datasets", "get some"], ["score + filter by threshold", "certain threshold"], ["train an ACT policy", "act policy"]];
  let connectors = "", chips = "", js = wipeUp(`#${id}`, 0, 0.3) + rowUp(`#${id}-eyebrow`, cueIn(id, "next week"), 0.3);
  steps.forEach(([txt, ph], i) => {
    const y = 288 + i * 130;
    // connector only BETWEEN chips; the last step's connector used to dangle 38px
    // below the final chip with nothing to join (visible stray node at 19.3s)
    if (i < steps.length - 1)
      connectors += `<g id="${id}-l${i}" opacity="0"><line x1="${TX + 14}" y1="${y + 40}" x2="${TX + 14}" y2="${y + 130}" stroke="${C.rule}" stroke-width="3"/></g>`;
    chips += `<div id="${id}-c${i}" class="${panelClass(id)}" style="position:absolute;left:${TX}px;top:${y}px;width:${TW}px;height:92px;padding:16px 22px;opacity:0">
      ${T(txt, 0, 0, 30, { w: TW - 44, weight: 700, color: F })}
      ${i === 2 ? `<div style="position:absolute;left:22px;top:74px;width:${TW - 44}px;height:3px;background:${C.accent}"></div>` : ""}</div>`;
    const t = cueIn(id, ph, 1112);
    js += rowUp(`#${id}-c${i}`, t, 0.35);
    if (i < steps.length - 1) js += show(`#${id}-l${i}`, Math.max(0, t - 0.1), 0.25);
  });
  const svg = `<svg style="position:absolute;left:0;top:0;width:1920px;height:1080px" viewBox="0 0 1920 1080">${connectors}</svg>`;
  // the eyebrow lives INSIDE the card div: canvas-absolute left:TX would position it
  // relative to the card, landing it off-canvas (why g022/g023 headers never showed).
  // Card-relative: left 32, top 26 (card top 210 -> canvas 236).
  const body = `<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:${RX}px;top:210px;width:${RW}px;height:580px">
    ${EYEBROW("NEXT WEEK", 32, 26, M, `${id}-eyebrow`)}</div>` + svg + chips;
  emit(id, D, `<style>${ART_CSS}</style>` + body, js + exitIfFree(id, D, [`#${id}`]));
}

// =================================================================== g023 CONNECT
if (want("g023")) {
  const id = "g023", D = dur(id), F = fg(id), M = dim(id);
  const L = BRAND.links;
  const rowFor = (lk, y, accentRule = false) => `<div id="${id}-r${lk.id}" style="position:absolute;left:${TX}px;top:${y}px;width:${TW}px;opacity:0">
    ${T(lk.label, 0, 0, 24, { weight: 500, color: M })}
    ${T(lk.channelName ? `<span style="font-variation-settings:'wght' 700;font-size:26px">${lk.channelName}</span><br><span style="font-variation-settings:'wght' 700;font-size:28px">${lk.value}</span>` : lk.value.replace("https://www.", "").replace("https://", ""), 0, 26, 30, { w: TW, weight: 700, color: F, lh: 1.15 })}
    ${accentRule ? `<div id="${id}-acc" style="position:absolute;left:0;top:88px;width:150px;height:3px;background:${C.accent};transform:scaleX(0);transform-origin:left center"></div>` : ""}</div>`;
  const rows = [rowFor(L.find(l => l.id === "youtube"), 210),
                rowFor(L.find(l => l.id === "linkedin"), 340, true),
                rowFor(L.find(l => l.id === "x"), 452),
                rowFor(L.find(l => l.id === "github"), 536),
                rowFor(L.find(l => l.id === "blog"), 618)];
  // CONNECT header inside the card div needs card-relative coords (32, 26): canvas
  // left:TX double-offsets it off the right of the stage (why it never rendered)
  const body = `<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:${RX}px;top:150px;width:${RW}px;height:720px">
    ${EYEBROW("CONNECT", 32, 26, M)}</div>` + rows.join("") + `
    <svg style="position:absolute;left:0;top:0;width:1920px;height:1080px"><g></g></svg>`;
  let js = wipeUp(`#${id}`, 0, 0.3);
  const t0 = cueIn(id, "keep following");
  ["youtube", "linkedin", "x", "github", "blog"].forEach((k, i) => {
    js += rowUp(`#${id}-r${k}`, t0 + i * 0.22, 0.3);
  });
  js += `tl.fromTo("#${id}-acc",{scaleX:0},{scaleX:1,duration:0.3,ease:"power2.out",immediateRender:false},${f3(t0 + 1.1)});\n`;
  emit(id, D, body, js);
}

// =================================================================== g024 TAKEOVER
// Powered-by full takeover over the held smile frame (human choice 2026-12-01).
// Carries the baked held-smile still at 8% under editorial paper, content drifts
// 1.00 -> 1.015 (never still), 3% grain, hard kill on the last frame.
if (want("g024")) {
  const id = "g024", D = dur(id), F = fg(id), M = dim(id);
  const L = BRAND.links;
  const tools = ["NVIDIA DGX Spark", "Qwen3.8 Flash Next FP4 (local)", "DeepSeek Harness",
                 "FFmpeg 9.0", "HyperFrames 0.8.3", "WhisperX 3.8.6", "Python + NumPy + Pillow"];
  // r1: tool rows were 32px and connect rows 22/30px, below the 40px canvas type
  // floor at 4K delivery. Direction's "30px rows" and "60% of g023" specs conflict
  // with the floor; raised to floor size, conflict noted in the ledger (rules 3+10).
  const toolRows = tools.map((t, i) =>
    `<div id="${id}-t${i}" style="position:absolute;left:120px;top:${470 + i * 80}px;width:820px;opacity:0">
      <div style="font-family:Satoshi;font-variation-settings:'wght' 700;font-size:40px;color:${C.ink};white-space:nowrap">${t}</div>
      <div style="position:absolute;left:0;top:56px;width:820px;height:2px;background:${C.rule}"></div></div>`).join("");
  const connectRows = [L.find(l => l.id === "youtube"), L.find(l => l.id === "linkedin"),
                       L.find(l => l.id === "x"), L.find(l => l.id === "github"),
                       L.find(l => l.id === "blog")].map((lk, i) =>
    `<div id="${id}-cn${i}" style="position:absolute;left:1160px;top:${260 + i * 120}px;width:640px;opacity:0">
      <div style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:40px;color:${M};letter-spacing:0.04em">${lk.label}</div>
      <div style="font-family:Satoshi;font-variation-settings:'wght' 700;font-size:40px;color:${C.ink};white-space:nowrap;margin-top:4px">${lk.id === "youtube" ? (lk.value || "") : (lk.channelName ? lk.channelName + " " : "") + (lk.value || "").replace("https://www.", "").replace("https://", "")}</div>
      ${lk.id === "linkedin" ? `<div style="width:170px;height:3px;background:${C.accent};margin-top:8px"></div>` : ""}</div>`).join("");
  // drift wrapper is explicit markup (not string surgery): everything except the
  // grain tile rides the 1.00 to 1.015 push
  const inner = `<img id="${id}-bg" src="assets/smile-hold.png" style="position:absolute;left:-40px;top:-24px;width:4040px;height:2279px;opacity:.08;filter:grayscale(1)"/>
      <div style="position:absolute;inset:0;background:${C.bg};opacity:.92"></div>
      ${EYEBROW("POWERED BY OPEN SOURCE", 120, 180, M, `${id}-eyebrow`, 28)}
      ${T("Edited end to end on open source.", 120, 224, 68, { id: `${id}-head`, w: 900, weight: 900, color: C.ink, lh: 1.08 })}
      ${toolRows}
      ${EYEBROW("CONNECT", 1160, 180, M, `${id}-cye`, 28)}
      ${T("AI for the Working Data Engineer", 1160, 210, 40, { id: `${id}-cyh`, w: 640, weight: 700, color: C.ink })}
      ${connectRows}`;
  const body = `<div style="position:absolute;inset:0;overflow:hidden">
      <div id="${id}-all" style="position:absolute;inset:0">${inner}</div>
      ${GRAIN_HTML}
    </div>`;
  let js = grainJS(D) +
    `tl.fromTo("#${id}-all",{scale:1,transformOrigin:"50% 50%"},{scale:1.015,duration:${f3(D)},ease:"power1.inOut",immediateRender:true},0);\n` +
    rowUp(`#${id}-eyebrow`, 0.1, 0.3) + rowUp(`#${id}-head`, 0.3, 0.4) + rowUp(`#${id}-cye`, 0.3, 0.3) + rowUp(`#${id}-cyh`, 0.45, 0.3);
  tools.forEach((_, i) => { js += rowUp(`#${id}-t${i}`, 0.8 + i * 0.25, 0.3); });
  [0, 1, 2, 3, 4].forEach(i => { js += rowUp(`#${id}-cn${i}`, 0.7 + i * 0.22, 0.3); });
  // no #root fade: the tail frames washed to 251 white over the last 3 frames
  // (measured 117-119). Composition review call: hold full opacity to the cut, hard kill.
  emit(id, D, body, js, ["grain.png", "smile-hold.png"]);
}

console.log("build done");
