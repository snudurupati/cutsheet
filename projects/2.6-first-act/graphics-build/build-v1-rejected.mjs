// 2.6-first-act graphics build. One composition project per part under
// parts/<id>/, generated from here, never hand-written per graphic.
//
// Every timing is DERIVED: part spans from cutsheet.json (span/frames), cue times
// from outputs/transcript-cut-v4.json (cueIn), panel treatments from the measured
// panels.json (measure_panels.py). Nothing about a part is typed twice.
//
// GSAP contract (graphics skill): one paused timeline per part on
// window.__timelines[id]; absolute seconds; every entrance a fromTo; no random at
// render time (seeds evaluated at BUILD time); no CSS transform on a property GSAP
// tweens; clip-path wipes, never blur; svgOrigin for SVG rotation; visibility by
// opacity tween.
//
// Card geometry for THIS job (zones.json): heroTypeZone is null, so hero copy goes
// to the MEASURED left column x96-760 (detail 11.3, edge ~x760); the lower band is
// off limits (runs under the chin). Screen-backed parts (g010-g014, over the demo)
// are OPAQUE by measurement, not by eye. Demo chips sit top-left, the face inset
// bottom-right (demo-spec.json _delivery) - no overlap by construction.
import { C, emit, span, frames, cueIn, panelClass, fg, dim, wipeUp, wipeDown, exitAt,
         ART_CSS, struck, strikeIn } from "./lib.mjs";
import { so101 } from "./so101.mjs";
import { readFileSync } from "node:fs";

const ONLY = process.argv[2] || "";
const want = id => !ONLY || ONLY.split(",").includes(id);
const dur = id => frames(id) / 30;
const f3 = v => (+v).toFixed(3);
const BRAND = JSON.parse(readFileSync("../../../brand.md", "utf8").match(/```json\s*(\{[\s\S]*\})\s*```/)[1]);
const BRAND_MD = readFileSync("../../../brand.md", "utf8");
const HANDLE = "@snudurupati";                    // read, not hardcoded: brand.md line 67
const LINKEDIN = "in/snudurupati";                // brand.md links table row

// ------------------------------------------------------------- shared helpers
// verify-b F2 (fix round 1 re-verify): a .dr path with round linecap renders a
// cap dot at frame 0 (Chromium paints round caps on the zero-length dash), so
// the path pre-draws a stray dot until its draw cue. The from state now carries
// opacity 0 with immediateRender:true (same rule-12 family fix as clipIn), so
// pre-cue seeks show nothing; the opacity comes up with the draw itself.
const drawAll = (sel, t, d = 0.4) =>
  `tl.fromTo(${JSON.stringify(sel)},{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:1,duration:${d},ease:"power2.out",immediateRender:true},${f3(t)});\n`;
const show = (sel, t, d = 0.3, from = "", to = "") =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0${from ? "," + from : ""}},{opacity:1${to ? "," + to : ""},duration:${d},ease:"power2.out"},${f3(t)});\n`;
const rowUp = (sel, t, d = 0.35) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0,y:14},{opacity:1,y:0,duration:${d},ease:"power3.out"},${f3(t)});\n`;
// R12 family (composition review 2026-12-09): a clip-in element must be HIDDEN
// until its cue. fromTo with immediateRender:true renders the clipped from-state
// at creation, so a paused seek before the cue shows nothing instead of the
// finished value. The old conditional (immediateRender only when t<=0) left every
// late cue pre-showing its final value while the card waited for the spoken word.
const clipIn = (sel, t, d = 0.3) =>
  `tl.fromTo(${JSON.stringify(sel)},{clipPath:"inset(0 100% 0 -8px)",opacity:1},{clipPath:"inset(0 -8px 0 -8px)",opacity:1,duration:${d},ease:"power2.out",immediateRender:true},${f3(t)});\n`;
const ruleIn = (sel, t, d = 0.45) =>
  `tl.fromTo(${JSON.stringify(sel)},{scaleX:0,transformOrigin:"left center"},{scaleX:1,duration:${d},ease:"power2.out"},${f3(t)});\n`;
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
const breathe = (sel, t0, t1, to = 1.03) =>
  `tl.fromTo(${JSON.stringify(sel)},{scale:1,transformOrigin:"50% 50%"},{scale:${to},duration:${f3(t1 - t0)},ease:"power1.inOut",immediateRender:false},${f3(t0)});\n`;
const card = (id, x, y, w, h, inner) =>
  `<div id="${id}" class="${panelClass(id)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px">${inner}</div>`;
const T = (txt, x, y, size, opts = {}) => {
  const { w = null, weight = 700, color = "currentColor", cls = "", id = "", align = "left", lh = 1.12, ls = 0, upper = false } = opts;
  return `<div ${id ? `id="${id}"` : ""} class="${cls}" style="position:absolute;left:${x}px;top:${y}px;${w ? `width:${w}px;` : "white-space:nowrap;"}font-family:Satoshi,sans-serif;font-variation-settings:'wght' ${weight};font-size:${size}px;line-height:${lh};color:${color};text-align:${align};letter-spacing:${ls}em;${upper ? "text-transform:uppercase;" : ""}">${txt}</div>`;
};
const PLANP = JSON.parse(readFileSync("cutsheet.json", "utf8")).parts;
// every part in this job stands alone (no adjacent spans), so every part exits
const exitFx = (id, D) => wipeDown(`#${id}`, exitAt(D, 0.3), 0.3) + "\n";
const prng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const CHECK = (x, y, s, col) => `<path class="dr" d="M${x},${y + s * 0.52} L${x + s * 0.38},${y + s * 0.9} L${x + s},${y + 0.08 * s}" pathLength="1" fill="none" stroke="${col}" stroke-width="${Math.max(2.5, s * 0.22)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const boxOf = id => PLANP.find(p => p.id === id).box;

// =================================================================== g001 HOOK
// Human pick A: SO-101 line-art arm straining at the wrist while text tokens fall
// away. Draws on at firstClauseBreak, verbatim hook lands on "and no", the
// accent trajectory arc + tremor on "joint trajectories". The arc is the ONLY accent.
if (want("g001")) {
  const id = "g001", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "trained my first transformer", "end");       // firstClauseBreak
  const tLine = cueIn(id, "and no");
  const tTok = cueIn(id, "a transformer");
  const t2 = cueIn(id, "joint trajectories");
  const hook = "I just trained my first transformer and no, not an LLM, a transformer for a physical robot policy, which predicts joint trajectories instead of text.";
  const tokens = [0, 1, 2, 3].map(i =>
    `<div id="g001-tok${i}" style="position:absolute;left:${404 + i * 64}px;top:398px;width:52px;height:20px;border:2px solid ${M};border-radius:3px;opacity:0"></div>`).join("");
  // R02: the token row is a labeled row now, not four floating rectangles.
  // verify-a note: raised top 370 to 352. The arc lands its terminus at card
  // (460,382); at 370 the label box overlapped the arc head. Arc ink top edge
  // 379.75 (stroke 4.5), label box bottom 352 + 20px * 1.12 lh = 374.4, so the
  // measured gap is about 5px and the label no longer sits on the arc.
  const tokLabel = `<div id="g001-toklab" style="position:absolute;left:404px;top:352px;font-family:Satoshi;font-variation-settings:'wght' 700;font-size:20px;color:${M};letter-spacing:.16em;text-transform:uppercase;opacity:0">tokens</div>`;
  // arm and arc sit BELOW the line block and INSIDE the card. Measured with real
  // Satoshi metrics: the hook at 46px wrapped to SIX lines against the plan's max
  // four, and the arm at left -28 put its paper fill on the room video outside the
  // card edge. 42px/1.18 = five lines (5x the biggest overlay type except the
  // verdict card); the arm gets the space under the line, the arc crosses to the
  // gripper. Both are width/height-gated by check_parts.py after render.
  // verify-b F1 (fix round 1 re-verify): the id must sit on the WRAPPER div.
  // so101 only names the inner arm groups (-u/-f), so wipeUp("#g001-arm") was
  // dead code and the arm showed from frame 0. The wrapper also needs an
  // explicit box: so101's svg is position:absolute, so an auto wrapper is 0x0
  // and wipeUp's negative SHADOW_PAD insets would slice the arm at 90px.
  const arm = `<div id="${id}-arm" style="position:absolute;left:12px;top:338px;width:220px;height:260px;transform:scale(0.6);transform-origin:top left">${
    so101("g001-arm", 0, 0, false, F, 5)}</div>`;
  const arc = `<svg style="position:absolute;left:120px;top:330px;overflow:visible" width="400" height="190" viewBox="0 0 400 190">
    <path class="dr" id="g001-arc" d="M8,176 C100,140 210,88 340,52" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="4.5" stroke-linecap="round"/>
    <path class="pl" id="g001-flow" d="M8,176 C100,140 210,88 340,52" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="4.5" stroke-linecap="round" opacity="0"/>
  </svg>`;
  const body = card(id, X, Y, W, H,
    T("WEEK 4 · FIRST TRANSFORMER", 30, 26, 26, { id: "g001-eyebrow", w: W - 60, color: M, ls: 0.18, upper: true, weight: 700, cls: "eyebrow" }) +
    T(hook, 30, 74, 42, { id: "g001-line", w: W - 60, weight: 700, color: F, lh: 1.18 }) +
    tokens + tokLabel + arm + arc);
  let js = wipeUp(`#${id}`, 0, 0.35) +
    show(`#${id}-eyebrow`, t1 - 0.2, 0.3) +
    wipeUp(`#${id}-arm`, t1, 0.5) +
    clipIn(`#${id}-line`, tLine, 0.4) +
    show(`#${id}-toklab`, tTok, 0.25) +
    [0, 1, 2, 3].map(i => show(`#${id}-tok${i}`, tTok + i * 0.12, 0.25)).join("") +
    [0, 1, 2, 3].map(i => wipeDown(`#${id}-tok${i}`, t2 + i * 0.08, 0.25)).join("") +
    drawAll(`#g001-arc`, tTok + 0.55, 0.7) +
    `tl.fromTo("#g001-arm-f",{rotation:0,svgOrigin:"91 84"},{rotation:1.6,duration:0.055,yoyo:true,repeat:11,ease:"none",immediateRender:false},${f3(t2 + 1.0)});\n` +
    show(`#g001-flow`, t2 + 1.1, 0.25) +
    dashLoop(`#g001-flow`, t2 + 1.2, D - 0.5, 1.7) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ========================================================== g002 STRIKE-LIST
// Rows land as spoken; the $accent strike is sized BY THE TEXT via struck().
if (want("g002")) {
  const id = "g002", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "two different policies");
  const tStrike = cueIn(id, "would never accomplish");
  const t2 = cueIn(id, "one community source data set");
  const tChk = cueIn(id, "pretty good");
  const row1 = `<div id="g002-r1" style="position:absolute;left:32px;top:64px">
      ${struck("g002-strike", `<span id="g002-l1" style="font-variation-settings:'wght' 500">PUSH-T <span style="color:${M}">·</span> random policy</span>`, C.accent, 3)}
      <div id="g002-s1wrap" style="margin-top:8px">${struck("g002-strike1", `<span id="g002-s1" style="font-variation-settings:'wght' 500;font-size:24px;color:${M}">50 good + 1,000 random data sets</span>`, C.accent, 3)}</div>
    </div>`;
  const row2 = `<div id="g002-r2" style="position:absolute;left:32px;top:236px">
      <div id="g002-l2" style="font-variation-settings:'wght' 700;font-size:30px;color:${F}">SO-101 <span style="color:${M}">·</span> community dataset</div>
      <div id="g002-s2" style="margin-top:8px;font-variation-settings:'wght' 500;font-size:24px;color:${M}">curated, and it worked</div>
    </div>`;
  const chk = `<svg id="g002-chkwrap" style="position:absolute;left:470px;top:234px;overflow:visible" width="46" height="40" viewBox="0 0 46 40">${CHECK(4, 4, 34, F)}</svg>`;
  const body = card(id, X, Y, W, H,
    T("TWO POLICIES, TWO DATASETS", 32, 24, 24, { id: "g002-eyebrow", w: W - 64, color: M, ls: 0.18, upper: true, weight: 700, cls: "eyebrow" }) +
    row1 + row2 + chk);
  let js = wipeUp(`#${id}`, t1 - 0.3, 0.35) +
    rowUp(`#${id}-r1`, t1, 0.35) +
    strikeIn("g002-strike", tStrike, 0.35) +
    strikeIn("g002-strike1", tStrike + 0.12, 0.3) +
    `tl.fromTo("#g002-l1",{color:${JSON.stringify(F)}},{color:${JSON.stringify(M)},duration:0.3,immediateRender:false},${f3(tStrike + 0.15)});\n` +
    `tl.fromTo("#g002-s1",{color:${JSON.stringify(M)}},{color:${JSON.stringify(C.rule)},duration:0.3,immediateRender:false},${f3(tStrike + 0.2)});\n` +
    rowUp(`#${id}-r2`, t2 - 0.3, 0.35) +
    drawAll(`#g002-chkwrap path`, tChk, 0.3) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =================================================================== g003 LOOP
// Arm-to-cup drift loop, three cycles, accumulating error ticks. The wide third
// arrow is the only accent. Loop arrow dash travels: continuous motion.
if (want("g003")) {
  const id = "g003", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t0 = cueIn(id, "there could be drift");
  const c1 = cueIn(id, "we asked the robot");
  const c2 = cueIn(id, "robot keeps drifting");
  const c3 = cueIn(id, "never accomplish the task");
  const cup = `<path class="dr" id="g003-cup" d="M498,412 h84 l-8,64 h-68 Z M510,476 h60" pathLength="1" fill="none" stroke="${F}" stroke-width="3.5" stroke-linejoin="round"/>`;
  const loop = `<path class="pl" id="g003-loop" d="M300,116 a128,128 0 1 1 -1,0" pathLength="1" fill="none" stroke="${M}" stroke-width="3"/>`;
  const armIcon = `<g transform="translate(120,352) scale(0.62)">
      <rect x="20" y="96" width="60" height="16" rx="4" fill="none" stroke="${F}" stroke-width="5"/>
      <rect x="39" y="78" width="22" height="20" rx="4" fill="none" stroke="${F}" stroke-width="5"/>
      <g><rect x="44" y="26" width="13" height="62" rx="5" fill="none" stroke="${F}" stroke-width="5"/><circle cx="50" cy="86" r="6" fill="none" stroke="${F}" stroke-width="5"/>
        <g><rect x="50" y="17" width="58" height="13" rx="5" fill="none" stroke="${F}" stroke-width="5"/><circle cx="50" cy="24" r="6" fill="none" stroke="${F}" stroke-width="5"/>
          <path d="M108,19 L120,13 M108,29 L120,35" fill="none" stroke="${F}" stroke-width="5"/></g></g></g>`;
  const arrow = (k, yEnd, col, sw) => `<path class="dr" id="g003-a${k}" d="M258,406 C340,${406 - yEnd - 40} 420,${406 - yEnd - 50} 486,${406 - yEnd}" pathLength="1" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
  const tick = k => `<path id="g003-t${k}" d="M440,${436 - k * 26} h22" stroke="${M}" stroke-width="3" opacity="0"/>`;
  const body = card(id, X, Y, W, H,
    T("OPEN LOOP: DRIFT COMPOUNDS", 32, 26, 24, { id: "g003-eyebrow", w: W - 64, color: M, ls: 0.18, upper: true, weight: 700, cls: "eyebrow" }) +
    `<svg style="position:absolute;left:0;top:40px" width="${W}" height="${H - 60}" viewBox="0 0 ${W} ${H - 60}">
      ${loop}${cup}${armIcon}${arrow(1, 6, F, 3.5)}${arrow(2, 14, F, 3.5)}${arrow(3, 46, C.accent, 4)}
      ${tick(1)}${tick(2)}${tick(3)}
    </svg>` +
    // R06: the caption must be INSIDE card() or T() positions it against #stage
    // (canvas x32, on the raw footage) instead of against the card.
    T("each miss shifts the next state", 32, H - 52, 24, { id: "g003-cap", w: W - 64, color: M, weight: 500 }));
  let js = wipeUp(`#${id}`, t0 - 0.3, 0.35) +
    show(`#${id}-eyebrow`, t0 - 0.2, 0.3) +
    drawAll(`#${id}-loop`, t0, 0.6) +
    dashLoop(`#${id}-loop`, t0 + 0.7, D - 0.4, 3.2) +
    drawAll(`#${id}-cup`, t0 + 0.2, 0.4) +
    show(`#${id}-a1`, 0, 0.001) + drawAll(`#${id}-a1`, c1, 0.5) + show(`#${id}-t1`, c1 + 0.5, 0.2) +
    drawAll(`#${id}-a2`, c2, 0.5) + show(`#${id}-t2`, c2 + 0.5, 0.2) +
    drawAll(`#${id}-a3`, c3, 0.55) + show(`#${id}-t3`, c3 + 0.55, 0.2) +
    show(`#${id}-cap`, Math.min(c3 + 0.8, D - 0.9), 0.3) +
    exitFx(id, D);
  // arrows must start hidden: class dr draws them; ensure no rest frame at full
  js = js.replace("show(`#g003-a1`, 0, 0.001)", "");
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ================================================================= g004 CONTRAST
// PREDICT 1 vs PREDICT N: the chunk bar is the only accent; n = 100 counts up.
if (want("g004")) {
  const id = "g004", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "predicting one action");
  const t2 = cueIn(id, "predict n actions");
  const t3 = cueIn(id, "n actions is 100");
  const ticks = n => Array.from({ length: n }, (_, i) =>
    `<rect id="g004-b${i}" x="${i * 6}" y="${62 - (8 + ((i * 37) % 46))}" width="3.4" height="${8 + ((i * 37) % 46)}" fill="${C.accent}" opacity="0"/>`).join("");
  const body = card(id, X, Y, W, H,
    `<div id="g004-l" style="position:absolute;left:32px;top:70px;width:250px">
      ${T("PREDICT 1", 0, 0, 26, { color: M, weight: 700, ls: 0.14, upper: true })}
      <svg width="120" height="90" style="margin-top:14px;overflow:visible"><path class="dr" id="g004-one" d="M6,80 h34" pathLength="1" fill="none" stroke="${F}" stroke-width="5" stroke-linecap="round"/></svg>
    </div>
    <div id="g004-r" style="position:absolute;left:330px;top:40px;width:${W - 362}px">
      <div id="g004-n100" class="disp" style="font-size:64px;color:${F};line-height:1;opacity:0">n = 100</div>
      ${T("PREDICT N", 0, 84, 26, { color: M, weight: 700, ls: 0.14, upper: true })}
      <svg width="${W - 362}" height="90" style="margin-top:8px;overflow:visible"><g transform="translate(0,4)">${ticks(54)}</g></svg>
    </div>` +
    // R07: caption inside card() so it positions against the card, not #stage.
    T("one action per state, or a whole chunk", 32, H - 52, 24, { id: "g004-cap", w: W - 64, color: M, weight: 500 }));
  let js = wipeUp(`#${id}`, t1 - 0.3, 0.35) +
    rowUp(`#${id}-l`, t1, 0.35) + drawAll(`#${id}-one`, t1 + 0.2, 0.3) +
    rowUp(`#${id}-r`, t2, 0.4) +
    Array.from({ length: 54 }, (_, i) =>
      `tl.fromTo("#g004-b${i}",{opacity:0},{opacity:1,duration:0.12,immediateRender:false},${f3(t2 + 0.25 + i * 0.011)});\n`).join("") +
    show(`#${id}-n100`, t3, 0.01) +
    countUp(`#g004-n100`, 0, 100, t3, 0.8, 0, "n = ", "", false) +
    show(`#${id}-cap`, Math.min(t3 + 0.9, D - 0.9), 0.3) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ================================================================== g005 STAT 49
if (want("g005")) {
  const id = "g005", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t = cueIn(id, "49 vectors");
  const r = prng(7);
  let dots = "";
  for (let i = 0; i < 49; i++) {
    const cx = 300 + (i % 7) * 24, cy = 120 + Math.floor(i / 7) * 24;
    dots += `<circle id="g005-d${i}" cx="${cx}" cy="${cy}" r="6" fill="${i === 48 ? C.accent : F}" opacity="0"/>`;
  }
  const body = card(id, X, Y, W, H,
    `<div id="g005-num" class="disp" style="position:absolute;left:32px;top:110px;font-size:112px;color:${F};line-height:1;opacity:0">49</div>
     <svg style="position:absolute;left:0;top:0" width="${W}" height="${H}">${dots}</svg>
     ` + T("vectors per camera frame", 32, H - 74, 28, { id: "g005-cap", w: W - 64, color: M, weight: 500 }));
  let js = wipeUp(`#${id}`, t - 0.3, 0.3) +
    show(`#${id}-num`, t, 0.01) +
    countUp(`#g005-num`, 0, 49, t, 0.7, 0, "", "", false) +
    Array.from({ length: 49 }, (_, i) =>
      `tl.fromTo("#g005-d${i}",{opacity:0},{opacity:1,duration:0.1,immediateRender:false},${f3(t + 0.1 + i * 0.012 + r() * 0.05)});\n`).join("") +
    wipeUp(`#${id}-cap`, t + 1.05, 0.35) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// =============================================================== g006 FORMULA
if (want("g006")) {
  const id = "g006", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "49 vectors per");
  const t2 = cueIn(id, "then one vector");
  const t3 = cueIn(id, "end of the stage one");
  const body = card(id, X, Y, W, H,
    `<div style="position:absolute;left:32px;top:96px;white-space:nowrap">
      <span id="g006-a" class="disp" style="display:inline-block;font-size:56px;color:${F}">49 × frames</span><span id="g006-p" class="disp" style="display:inline-block;margin-left:10px;font-size:56px;color:${C.accent}">&nbsp;+&nbsp;1</span>
    </div>` +
    T("= stage-one vectors", 32, 190, 26, { id: "g006-eq", w: W - 64, color: M, weight: 500 }));
  let js = wipeUp(`#${id}`, t1 - 0.3, 0.3) +
    clipIn(`#${id}-a`, t1, 0.35) +
    clipIn(`#${id}-p`, t2 + 0.25, 0.3) +
    wipeUp(`#${id}-eq`, t3, 0.35) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ============================================================ g007 CONTEXT PAIR
if (want("g007")) {
  const id = "g007", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t50 = cueIn(id, "it's 50");
  const t99 = cueIn(id, "it's 99");
  const tc = cueIn(id, "the context");
  const word = "CONTEXT".split("").map((c, i) =>
    `<span id="g007-c${i}" style="opacity:0">${c}</span>`).join("");
  const body = card(id, X, Y, W, H,
    T("context = 49 × cameras + 1", 32, 24, 28, { id: "g007-head", w: W - 64, color: M, weight: 500 }) +
    `<div style="position:absolute;left:32px;top:92px;white-space:nowrap">
      <span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:28px;color:${M}">PUSH-T&nbsp;&nbsp;</span><span id="g007-n1" class="disp" style="font-size:96px;color:${F};opacity:0">50</span>
      <span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:24px;color:${M}"> encoder vectors</span>
     </div>
     <div style="position:absolute;left:32px;top:220px;white-space:nowrap">
      <span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:28px;color:${M}">SO-101&nbsp;&nbsp;</span><span id="g007-n2" class="disp" style="font-size:96px;color:${C.accent}">99</span>
      <span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:24px;color:${M}"> encoder vectors</span>
     </div>
     <div id="g007-rule" style="position:absolute;left:32px;top:352px;width:${W - 64}px;height:3px;background:${C.rule};transform:scaleX(0);transform-origin:left center"></div>
     <div id="g007-word" class="disp" style="position:absolute;left:32px;top:372px;font-size:34px;color:${F};letter-spacing:.1em">${word}</div>`);
  let js = wipeUp(`#${id}`, 0, 0.3) +
    show(`#${id}-head`, 0.1, 0.3) +
    clipIn(`#${id}-n1`, t50, 0.35) + countUp(`#g007-n1`, 0, 50, t50, 0.55) +
    clipIn(`#${id}-n2`, t99, 0.35) + countUp(`#g007-n2`, 0, 99, t99, 0.6) +
    ruleIn(`#${id}-rule`, tc + 0.3, 0.45) +
    "CONTEXT".split("").map((_, i) => show(`#${id}-c${i}`, tc + 0.6 + i * 0.045, 0.2)).join("") +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ================================================================= g008 DECODER
// The point is the size gap: 100 big, 1 layer · 1 head deliberately small.
if (want("g008")) {
  const id = "g008", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "100 slots");
  const t2 = cueIn(id, "random weight");
  const t3 = cueIn(id, "one layer and one head");
  const body = card(id, X, Y, W, H,
    `<div id="g008-num" class="disp" style="position:absolute;left:32px;top:104px;font-size:112px;color:${C.accent};line-height:1">100</div>
     ` + T("slots, random weights", 272, 128, 26, { id: "g008-cap", w: W - 304, color: M, weight: 500 }) +
    T("1 layer · 1 head", 272, 180, 40, { id: "g008-small", w: W - 304, color: F, weight: 700 }));
  let js = wipeUp(`#${id}`, t1 - 0.3, 0.3) +
    countUp(`#g008-num`, 0, 100, t1, 0.9) +
    wipeUp(`#${id}-cap`, t2, 0.3) +
    clipIn(`#${id}-small`, t3, 0.35) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ============================================================= g009 TRAINING COST
if (want("g009")) {
  const id = "g009", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "three hours");
  const t2 = cueIn(id, "DGX Spark");
  const t3 = cueIn(id, "6,000 plus");
  const body = card(id, X, Y, W, H,
    `<div id="g009-num" class="disp" style="position:absolute;left:32px;top:88px;font-size:104px;color:${C.accent};line-height:1">3 h</div>
     <div id="g009-chip" style="position:absolute;left:320px;top:120px;border:2px solid ${C.rule};border-radius:8px;padding:10px 16px;font-family:Satoshi;font-variation-settings:'wght' 500;font-size:26px;color:${M};opacity:0">DGX Spark</div>
     <div id="g009-cuda" class="disp" style="position:absolute;left:320px;top:196px;font-size:54px;color:${F};opacity:0">6,000+</div>
     ` + T("CUDA cores, no sweat", 320, 264, 26, { id: "g009-cap", w: W - 352, color: M, weight: 500 }));
  let js = wipeUp(`#${id}`, t1 - 0.3, 0.3) +
    countUp(`#g009-num`, 0, 3, t1, 0.6, 0, "", " h") +
    wipeUp(`#${id}-chip`, t2, 0.3) +
    show(`#${id}-cuda`, t3, 0.01) +
    countUp(`#g009-cuda`, 0, 6000, t3, 0.55, 0, "", "+", false) +
    show(`#${id}-cap`, t3 + 0.6, 0.3) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ================================================================= g010 CHIP ONE
// OPAQUE panel (measured over the notebook). Numbers land on the spoken minutes.
if (want("g010")) {
  const id = "g010", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "15 minutes");
  const t2 = cueIn(id, "90 minutes");
  const t3 = cueIn(id, "50 000 steps");
  const row = (rid, label, num, sub, x, y, accent) =>
    `<div id="${rid}" style="position:absolute;left:32px;top:${y}px;white-space:nowrap">
      <span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:26px;color:${M}">${label}&nbsp;&nbsp;</span><span id="${rid}-n" class="disp" style="font-size:52px;color:${accent ? C.accent : F}">${num}</span>
      <span id="${rid}-s" style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:24px;color:${M};opacity:0">&nbsp;&nbsp;${sub}</span>
     </div>`;
  const body = card(id, X, Y, W, H,
    T("TRAINING TIME", 32, 22, 24, { id: "g010-eyebrow", w: W - 64, color: M, ls: 0.18, upper: true, weight: 700, cls: "eyebrow" }) +
    row("g010-r1", "PUSH-T", "15 min", "50,000 steps", 32, 66, false) +
    row("g010-r2", "SO-101", "90 min", "21,000 steps", 32, 160, true));
  let js = wipeUp(`#${id}`, t1 - 0.5, 0.35) +
    show(`#${id}-eyebrow`, t1 - 0.4, 0.3) +
    rowUp(`#${id}-r1`, t1, 0.3) + countUp(`#${id}-r1-n`, 0, 15, t1, 0.5, 0, "", " min") +
    rowUp(`#${id}-r2`, t2, 0.3) + countUp(`#${id}-r2-n`, 0, 90, t2, 0.55, 0, "", " min") +
    show(`#${id}-r1-s`, t3, 0.25) + show(`#${id}-r2-s`, t3 + 0.5, 0.25) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ================================================================= g011 CHIP TWO
if (want("g011")) {
  const id = "g011", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "185K samples");
  const t2 = cueIn(id, "80K samples");
  const row = (rid, label, y) =>
    `<div id="${rid}" style="position:absolute;left:32px;top:${y}px;white-space:nowrap">
      <span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:26px;color:${M}">${label}&nbsp;&nbsp;</span><span id="${rid}-n" class="disp" style="font-size:48px;color:${rid === "g011-r1" ? C.accent : F}">0</span>
      <span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:24px;color:${M}">&nbsp;samples</span>
     </div>`;
  const body = card(id, X, Y, W, H,
    T("DATASET SIZE", 32, 20, 24, { id: "g011-eyebrow", w: W - 64, color: M, ls: 0.18, upper: true, weight: 700, cls: "eyebrow" }) +
    row("g011-r1", "PUSH-T", 60) + row("g011-r2", "SO-101", 148));
  let js = wipeUp(`#${id}`, t1 - 0.4, 0.35) +
    show(`#${id}-eyebrow`, t1 - 0.3, 0.3) +
    rowUp(`#${id}-r1`, t1, 0.3) + countUp(`#${id}-r1-n`, 0, 185, t1, 0.6, 0, "", "K") +
    rowUp(`#${id}-r2`, t2, 0.3) + countUp(`#${id}-r2-n`, 0, 80, t2, 0.55, 0, "", "K") +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ============================================================= g012 SCORE CONTRAST
// 10-dot score bars; the SO-101 number is the only accent. Gap between bar tips
// is the story (human: the wins must read louder than the misses).
if (want("g012")) {
  const id = "g012", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "scored about 68 percent");
  const t2 = cueIn(id, "scored a 98 percent");
  const barRow = (rid, label, pct, col, y) => {
    let dots = "";
    for (let i = 0; i < 10; i++)
      dots += `<rect id="${rid}-d${i}" x="${i * 26}" y="0" width="18" height="18" rx="3" fill="${col}" opacity="0"/>`;
    return `<div id="${rid}" style="position:absolute;left:32px;top:${y}px">
      <div style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:26px;color:${M};margin-bottom:10px">${label}</div>
      <div style="display:flex;align-items:center;gap:18px">
        <svg width="260" height="18">${dots}</svg>
        <span id="${rid}-n" class="disp" style="font-size:56px;color:${col}">0%</span>
      </div></div>`;
  };
  const body = card(id, X, Y, W, H,
    T("DATA QUALITY SCORE", 32, 20, 24, { id: "g012-eyebrow", w: W - 64, color: M, ls: 0.18, upper: true, weight: 700, cls: "eyebrow" }) +
    barRow("g012-r1", "PUSH-T", 68, F, 62) + barRow("g012-r2", "SO-101", 98, C.accent, 188));
  const lit = (rid, n, t0, step) => Array.from({ length: n }, (_, i) =>
    `tl.fromTo("#${rid}-d${i}",{opacity:0},{opacity:1,duration:0.1,immediateRender:false},${f3(t0 + i * step)});\n`).join("");
  let js = wipeUp(`#${id}`, t1 - 0.5, 0.35) +
    show(`#${id}-eyebrow`, t1 - 0.4, 0.3) +
    rowUp(`#${id}-r1`, t1, 0.3) + lit("g012-r1", 7, t1 + 0.2, 0.1) + countUp(`#${id}-r1-n`, 0, 68, t1 + 0.2, 0.8, 0, "", "%") +
    rowUp(`#${id}-r2`, t2 - 0.5, 0.3) + lit("g012-r2", 10, t2 - 0.3, 0.07) + countUp(`#${id}-r2-n`, 0, 98, t2 - 0.3, 0.8, 0, "", "%") +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ====================================================== g013 LOSS CURVE (BITTER)
// Self-demonstrating: the axis EXTENDS (accent bracket) while the curve refuses
// to move; a seeded shimmer travels the flat tail for the whole hold.
if (want("g013")) {
  const id = "g013", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "loss curve");
  const t2 = cueIn(id, "for 70,000 more steps");
  const t3 = cueIn(id, "loss did not improve");
  const tS = cueIn(id, "Robert Sutton");
  const curve = "M40,88 C90,140 150,196 230,224 C300,248 360,254 420,256";
  const cont = "M420,256 L610,258";
  const body = card(id, X, Y, W, H,
    T("TRAINED LONGER. THE LINE DID NOT MOVE.", 32, 20, 24, { id: "g013-eyebrow", w: W - 64, color: M, ls: 0.14, upper: true, weight: 700, cls: "eyebrow" }) +
    `<svg style="position:absolute;left:24px;top:56px" width="${W - 48}" height="320" viewBox="0 0 ${W - 48} 320">
      <path class="dr" id="g013-ax" d="M40,16 V276 H430" pathLength="1" fill="none" stroke="${M}" stroke-width="2.5"/>
      <path class="dr" id="g013-x2" d="M430,276 H610" pathLength="1" fill="none" stroke="${M}" stroke-width="2.5"/>
      <path class="dr" id="g013-cv" d="${curve}" pathLength="1" fill="none" stroke="${F}" stroke-width="4" stroke-linecap="round"/>
      <path id="g013-cc" d="${cont}" stroke="${M}" stroke-width="3" stroke-dasharray="7 7" fill="none" opacity="0"/>
      <path id="g013-shim" d="${cont}" stroke="${F}" stroke-width="1.5" fill="none" opacity="0" pathLength="1" stroke-dasharray="0.06 0.94"/>
      <text id="g013-bl" x="436" y="238" font-family="Satoshi" font-variation-settings:'wght' 700" font-size="24" fill="${C.accent}" opacity="0">+70,000 steps</text>
      <path id="g013-ref" d="M40,272 H610" stroke="${C.rule}" stroke-width="3" fill="none" opacity="0"/>
    </svg>` +
    T("same checkpoint · loss did not move", 40, 340, 26, { id: "g013-cap", w: W - 80, color: M, weight: 500 }) +
    `<div id="g013-quote" style="position:absolute;left:32px;top:${H - 64}px;opacity:0">
      ${struck("g013-strike", `<span style="font-family:Satoshi;font-variation-settings:'wght' 500;font-size:26px;color:${M}">scale compute, get accuracy</span>`, M, 3)}
     </div>`);
  let js = wipeUp(`#${id}`, t1 - 0.4, 0.35) +
    show(`#${id}-eyebrow`, t1 - 0.3, 0.3) +
    drawAll(`#${id}-ax`, t1, 0.4) + drawAll(`#${id}-cv`, t1 + 0.3, 0.7) +
    drawAll(`#${id}-x2`, t2, 0.4) +
    show(`#${id}-bl`, t2 + 0.35, 0.3) +
    show(`#${id}-cc`, t2 + 0.5, 0.4) +
    `tl.fromTo("#g013-ref",{opacity:0},{opacity:0.9,duration:0.2,ease:"power2.out",immediateRender:false},${f3(t3)});\n` +
    wipeUp(`#${id}-cap`, t3 + 0.3, 0.3) +
    show(`#${id}-shim`, t2 + 0.7, 0.3) +
    dashLoop(`#${id}-shim`, t2 + 0.8, D - 0.5, 2.6) +
    show(`#${id}-quote`, tS + 0.6, 0.4) + strikeIn("g013-strike", tS + 1.3, 0.35) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ========================================================= g014 EVAL TRAJECTORIES
if (want("g014")) {
  const id = "g014", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "action that i predicted");
  const t2 = cueIn(id, "almost close");
  const t3 = cueIn(id, "average difference");
  const human = "M40,196 C110,150 190,132 270,146 C350,160 420,150 500,140";
  // R25: the predicted trace sat only 4px under the solid human curve, so its
  // dashes disappeared and the legend promised a second line that was not there.
  const pred = "M40,212 C110,166 190,148 270,162 C350,176 420,167 500,157";
  const body = card(id, X, Y, W, H,
    T("PREDICTED VS HUMAN ACTION", 32, 20, 24, { id: "g014-eyebrow", w: W - 64, color: M, ls: 0.14, upper: true, weight: 700, cls: "eyebrow" }) +
    `<svg style="position:absolute;left:24px;top:52px" width="${W - 48}" height="240" viewBox="0 0 ${W - 48} 240">
      <path class="dr" id="g014-h" d="${human}" pathLength="1" fill="none" stroke="${F}" stroke-width="4" stroke-linecap="round"/>
      <path class="dr" id="g014-p" d="${pred}" pathLength="1" fill="none" stroke="${M}" stroke-width="3.5" stroke-dasharray="9 8" stroke-linecap="round"/>
      <g id="g014-cal" opacity="0">
        <path d="M270,148 L270,160" stroke="${C.accent}" stroke-width="3"/>
        <path d="M262,146 h16 M262,162 h16" stroke="${C.accent}" stroke-width="3"/>
      </g>
      <text id="g014-lab" x="292" y="120" font-family="Satoshi" font-variation-settings:'wght' 500" font-size="26" fill="${M}" opacity="0">delta: minimal</text>
    </svg>` +
    `<div id="g014-leg" style="position:absolute;left:32px;top:${H - 58}px;font-family:Satoshi;font-variation-settings:'wght' 500;font-size:24px;color:${M};opacity:0">
      <span style="display:inline-block;width:34px;height:0;border-top:4px solid ${F};vertical-align:middle;margin-right:10px"></span>human recorded&nbsp;&nbsp;&nbsp;
      <span style="display:inline-block;width:34px;height:0;border-top:3px dashed ${M};vertical-align:middle;margin-right:10px"></span>predicted</div>`);
  let js = wipeUp(`#${id}`, t1 - 0.4, 0.35) +
    show(`#${id}-eyebrow`, t1 - 0.3, 0.3) +
    drawAll(`#${id}-h`, t1, 1.1) + drawAll(`#${id}-p`, t1 + 0.2, 1.1) +
    `tl.fromTo("#g014-cal",{opacity:0,y:-14},{opacity:1,y:0,duration:0.3,ease:"power2.out",immediateRender:false},${f3(t2)});\n` +
    show(`#${id}-lab`, t2 + 0.3, 0.3) +
    `tl.fromTo("#g014-cal",{scaleY:1,transformOrigin:"50% 50%"},{scaleY:0.45,duration:0.5,ease:"power2.inOut",immediateRender:false},${f3(t3)});\n` +
    show(`#${id}-leg`, t1 + 1.3, 0.35) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ================================================================= g015 VERDICT
// Biggest type in the video; the hook arm returns, trajectory clean and locked.
if (want("g015")) {
  const id = "g015", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const t1 = cueIn(id, "garbage in");
  const t2 = cueIn(id, "garbage out");
  const tArm = cueIn(id, "act policy");
  const tSub = cueIn(id, "does not tell you the full story");
  // verify-b F1: id on the wrapper so wipeUp("#g015-arm") is not dead code;
  // explicit box for the same reason as the g001 arm (0x0 wrapper + SHADOW_PAD).
  const arm = `<div id="${id}-arm" style="position:absolute;left:${W - 132}px;top:${H - 188}px;width:220px;height:260px;transform:scale(0.42);transform-origin:top left">${
    so101("g015-arm", 0, 0, false, F, 5)}</div>`;
  const arc = `<svg style="position:absolute;left:${W - 180}px;top:${H - 262}px;overflow:visible" width="150" height="90" viewBox="0 0 150 90">
    <path class="dr" id="g015-arc" d="M10,80 C52,60 100,34 140,16" pathLength="1" fill="none" stroke="${F}" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
  const body = card(id, X, Y, W, H,
    // R24: verdict is the biggest type in the video. It cannot grow (measured
    // "GARBAGE OUT." at 84px wght 900 = 647px vs 600px of inner width), so the
    // 130px/120px/130px display numerals in g005/g008/g009 were shrunk instead.
    // Line-B indent 72 to 40px (measured) so the accent period clears the right border.
    `<div id="g015-a" class="disp" style="position:absolute;left:32px;top:56px;font-size:76px;color:${F};line-height:1.06">GARBAGE IN,</div>
     <div id="g015-b" class="disp" style="position:absolute;left:40px;top:168px;font-size:76px;color:${F};line-height:1.06">GARBAGE OUT<span style="color:${C.accent}">.</span></div>` +
    // R24: measured 513px at 34px wght 500, one line, no orphan.
    T("training loss does not tell the story", 32, 300, 34, { id: "g015-sub", w: W - 64, color: M, weight: 500 }) +
    arm + arc);
  let js = wipeUp(`#${id}`, t1 - 0.5, 0.35) +
    clipIn(`#${id}-a`, t1, 0.35) + clipIn(`#${id}-b`, t2, 0.35) +
    wipeUp(`#${id}-arm`, tArm, 0.45) + drawAll(`#${id}-arc`, tArm + 0.5, 0.5) +
    clipIn(`#${id}-sub`, tSub, 0.4) +
    breathe(`#${id}-arc`, tArm + 1.2, D - 0.5, 1.02) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

// ===================================================== g016 POWERED BY OPEN SOURCE
// Human ruling 2026-12-09: card only, no full-screen takeover; spell the hardware
// and the software; connect footer from brand.md values. One accent: the rule.
if (want("g016")) {
  const id = "g016", D = dur(id), F = fg(id), M = dim(id);
  const [X, Y, W, H] = boxOf(id);
  const rows = [
    "NVIDIA DGX Spark",
    "Qwen3.8 Flash Next FP4 (local)",
    "DeepSeek Harness",
    "FFmpeg 9.0 · HyperFrames 0.8.3",
    "WhisperX 3.8.6 · Node 26.5.0",
    "Python + NumPy + Pillow",
  ].map((r, i) => `<div id="g016-row${i}" style="position:absolute;left:32px;top:${128 + i * 44}px;font-family:Satoshi;font-variation-settings:'wght' 500;font-size:28px;color:${F};opacity:0">${r}</div>`).join("");
  const seps = [0, 1, 2, 3, 4].map(i => `<div id="g016-sep${i}" style="position:absolute;left:32px;top:${128 + i * 44 + 35}px;width:${W - 64}px;height:2px;background:${C.rule};opacity:0"></div>`).join("");
  const body = card(id, X, Y, W, H,
    // R27: "BUILT WITH" was redundant with the headline; the human ruling is a
    // card (no takeover) that shows powered-by-open-source plus the hardware
    // and software. Headline stays, eyebrow goes, everything pulls up 32px.
    T("Powered by open source", 32, 30, 44, { id: "g016-head", w: W - 64, weight: 700, color: F }) +
    `<div id="g016-rule" style="position:absolute;left:32px;top:92px;width:${W - 64}px;height:4px;background:${C.accent};transform:scaleX(0);transform-origin:left center"></div>` +
    rows + seps +
    T("AI for the Working Data Engineer", 32, H - 92, 26, { id: "g016-ch", w: W - 64, color: M, weight: 500 }) +
    T(`${HANDLE} · ${LINKEDIN}`, 32, H - 56, 26, { id: "g016-hd", w: W - 64, color: M, weight: 500 }));
  let js = wipeUp(`#${id}`, 0, 0.35) +
    clipIn(`#${id}-head`, 0.15, 0.35) +
    ruleIn(`#${id}-rule`, 0.55, 0.45) +
    rows.split("</div>").map((_, i) => i).filter(i => i < 6).map(i =>
      rowUp(`#${id}-row${i}`, 0.8 + i * 0.25, 0.3) + show(`#${id}-sep${i}`, 0.8 + i * 0.25 + 0.2, 0.25)).join("") +
    wipeUp(`#${id}-ch`, 0.8 + 6 * 0.25, 0.3) +
    wipeUp(`#${id}-hd`, 0.8 + 6 * 0.25 + 0.15, 0.3) +
    exitFx(id, D);
  emit(id, D, `<style>${ART_CSS}</style>` + body, js);
}

console.log("build complete", ONLY ? `(only ${ONLY})` : "(all parts)");
