// Group 7 build: chip1, chip2, chip3, l01, t01, c01.
//
// chip1/2/3, l01 and t01 sit OVER the screen-recording demo, so they take the
// measured OPAQUE treatment (panels.json: overScreen -> opaque) and live in the
// right-edge column anchor (canvas x1300-1880 y120-500) at least 20px inside it.
// The demo face inset starts at y528; nothing here reaches below canvas y400.
// c01 is the end card over the smile outro: the signed-off cutsheet box
// [1310,136,578,348], forced to the inverted opaque plate the plan asks for.
//
// Timing (GSAP contract, graphics skill):
//   * one paused master timeline per part on window.__timelines[id]
//   * absolute seconds, every entrance a fromTo, immediateRender:true on hidden
//     pre-cue states, svgOrigin for SVG rotation
//   * D = frames(id)/30 exactly, from cutsheet.json (lib.mjs span/frames)
//   * cue times are READ from the part's cues array (rel = t0 - start)
//   * wipeUp at 0, wipeDown at exitAt(D)
// Text budget: chip rows carry the robot names (spoken proper nouns) and numerals
// only; chip3 and t01 carry zero words; c01 carries the approved end-card copy
// (line breaks, no semicolons, no em-dashes).
// Layout is MEASURED at build time from the Satoshi advance tables captured with
// PIL (below): every chip row asserts its measured width fits the panel, so an
// overlap fails the BUILD, not the render.
import { C, emit, frames, panelClass, wipeUp, wipeDown, exitAt, fg, ART_CSS, SHADOW_PAD } from "./lib.mjs";
import { icClock, icGear, icStack, icAxes, icBook, noSlash, miniPanel, lossCurve } from "./kit.mjs";
import { humanoid, humArm, humReach } from "./hum.mjs";
import { so101 } from "./so101.mjs";
import { readFileSync } from "node:fs";

const CUT = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const part = id => { const p = CUT.parts.find(x => x.id === id); if (!p) throw new Error(`no part ${id}`); return p; };
const ONLY = process.argv[2] || "";
const want = id => !ONLY || ONLY.split(",").includes(id);
const f3 = v => (+v).toFixed(3);
const dur = id => frames(id) / 30;                    // whole frames / 30
const F = id => fg(id);                               // panel foreground (paper on opaque)
const INK = "#B9B2A8";                                // opaque-panel muted (head CSS)

// Satoshi advance tables, units per 100px em, measured with PIL
// (Satoshi-Variable.ttf, set_variation_by_axes) 2026-12-10. Build-time only.
const T900 = { "0":72,"1":44,"2":61,"3":57,"4":66,"5":61,"6":63,"7":57,"8":66,"9":63,",":30,"/":44,".":30,"K":71,"T":62,"~":66,"P":66,"S":60,"u":60,"h":61,"O":80," ":27,"-":46,"(":34,")":34,"a":57,"b":64,"c":57,"d":64,"e":57,"f":37,"g":63,"i":28,"l":27,"m":92,"n":61,"p":64,"r":43,"s":48,"t":37,"v":57,"y":57,"W":107,"Q":80,"D":77,"H":77,"N":79,"F":58,"G":81,"E":61,"L":56,"x":55,"o":61,"k":58,"X":72,"+":66,"M":91,":":32,";":32 };
const T700 = { "0":70,"1":39,"2":60,"3":57,"4":65,"5":60,"6":63,"7":55,"8":63,"9":63,",":29,"/":41,".":29,"K":67,"T":59,"~":66,"P":64,"S":59,"u":59,"h":59,"O":79," ":27,"-":44,"(":30,")":31,"a":55,"b":62,"c":55,"d":62,"e":56,"f":34,"g":61,"i":25,"l":25,"m":88,"n":59,"p":62,"r":39,"s":46,"t":34,"v":54,"y":53,"W":104,"Q":79,"D":74,"H":74,"N":75,"F":56,"G":79,"E":59,"L":54,"x":51,"o":59,"k":53,"X":68,"+":66,"M":88,":":31,";":31 };
const T500 = { "0":69,"1":36,"2":58,"3":57,"4":64,"5":59,"6":61,"7":53,"8":63,"9":61,",":28,"/":38,".":28,"K":64,"T":56,"~":66,"P":62,"S":57,"u":57,"h":58,"O":77," ":27,"-":43,"(":28,")":27,"a":53,"b":60,"c":54,"d":60,"e":55,"f":32,"g":60,"i":22,"l":23,"m":87,"n":58,"p":60,"r":37,"s":45,"t":32,"v":51,"y":50,"W":101,"Q":77,"D":72,"H":71,"N":73,"F":55,"G":77,"E":58,"L":52,"x":48,"o":59,"k":51,"X":65,"+":66,"M":85,":":30,";":30 };
const W = (s, T, px) => { let u = 0; for (const ch of s) u += (T[ch] ?? 55); return Math.ceil(u * px / 100); };

// cue times RELATIVE to the part start, read from the cues array. A cue outside
// its own part throws (style: an out-of-part cue "renders nothing and errors nowhere").
const cuesRel = id => {
  const p = part(id);
  return p.cues.map(([t0]) => {
    if (t0 < p.start || t0 > p.end) throw new Error(`${id}: cue ${t0} outside ${p.start}-${p.end}`);
    return +(t0 - p.start).toFixed(3);
  });
};

// right-edge column anchor (cutsheet box [1300,120,580,380]), >=20px inside.
// 1320..1860 x 140..400: right inset exactly 20, bottom inset 100. The card
// border is 6px (box-sizing border-box), so the content box is 528 x 248.
const PNL = { x: 1320, y: 140, w: 540, h: 260 };
const CW = PNL.w - 12;                                // inner content width
const CH = PNL.h - 12;                                // inner content height

// ---------------------------------------------------------------- GSAP helpers
// Hidden-until-cue rule (R12): a pre-cue seek must show nothing. fromTo stamps
// the from state at creation (immediateRender), and SVG .dr paths carry
// opacity:0 in the from state because Chromium paints a round cap dot on a
// zero-length dash (a stray dot pre-draws without it).
const drawAll = (sel, t, d = 0.5) =>
  `tl.fromTo(${JSON.stringify(sel)},{strokeDashoffset:1,opacity:0},{strokeDashoffset:0,opacity:1,duration:${f3(d)},ease:"power2.out",immediateRender:true},${f3(t)});\n`;
const show = (sel, t, d = 0.3) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0},{opacity:1,duration:${f3(d)},ease:"power2.out"},${f3(t)});\n`;
const rowUp = (sel, t, d = 0.35) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0,y:14},{opacity:1,y:0,duration:${f3(d)},ease:"power3.out"},${f3(t)});\n`;
const clipIn = (sel, t, d = 0.3) =>
  `tl.fromTo(${JSON.stringify(sel)},{clipPath:"inset(0 100% 0 -8px)",opacity:1},{clipPath:"inset(0 -8px 0 -8px)",opacity:1,duration:${f3(d)},ease:"power2.out",immediateRender:true},${f3(t)});\n`;
const ruleInY = (sel, t, d = 0.4) =>
  `tl.fromTo(${JSON.stringify(sel)},{scaleY:0,transformOrigin:"center top"},{scaleY:1,duration:${f3(d)},ease:"power2.out",immediateRender:true},${f3(t)});\n`;
const ruleInX = (sel, t, d = 0.4) =>
  `tl.fromTo(${JSON.stringify(sel)},{scaleX:0,transformOrigin:"left center"},{scaleX:1,duration:${f3(d)},ease:"power2.out",immediateRender:true},${f3(t)});\n`;
const stamp = (sel, t) =>
  `tl.fromTo(${JSON.stringify(sel)},{opacity:0,scale:1.5,transformOrigin:"50% 50%"},{opacity:1,scale:1,duration:0.35,ease:"back.out(2)",immediateRender:false},${f3(t)});\n`;
// lib wipeDown starts its opacity fade at exactly the clip tween's end, and the
// layout linter reads that shared instant as a zero-width opacity overlap
// (overlapping_gsap_tweens on the plate). Same clip, but the fade gets a one
// frame gap, so nothing touches. The card is fully clipped by D-1/30 either way.
const wipeExit = (sel, D, d = 0.3) => {
  const te = exitAt(D, d);
  return `tl.fromTo(${JSON.stringify(sel)},{clipPath:"inset(${SHADOW_PAD})",opacity:1},{clipPath:"inset(100% 0px 0px 0px)",opacity:1,duration:${f3(d)},ease:"power2.in",immediateRender:false},${f3(te)});\n`
    + `tl.fromTo(${JSON.stringify(sel)},{opacity:1},{opacity:0,duration:0.2,immediateRender:false},${f3(te + d + 1 / 30)});\n`;
};
// one-shot numeric count that HOLDS (proxy tween + onUpdate textContent; onUpdate
// also fires on seek, so any frame shows the right number and the end holds)
const countUp = (sel, from, to, t0, d0, { dec = 0, prefix = "", suffix = "", sep = false } = {}) => `
(function(){ const el=document.querySelector(${JSON.stringify(sel)}); if(!el) throw new Error("countUp: no ${sel}");
  const o={v:${from}};
  const f=v=>${JSON.stringify(prefix)}+v.toFixed(${dec})${sep ? ".replace(/\\B(?=(\\d{3})+(?!\\d))/g,\",\")" : ""}+${JSON.stringify(suffix)};
  el.textContent=f(${from});
  tl.fromTo(o,{v:${from}},{v:${to},duration:${f3(d0)},ease:"power2.out",immediateRender:false,onUpdate:()=>{el.textContent=f(o.v);}},${f3(t0)});
})();\n`;
// light a dot: the OPACITY ATTRIBUTE tweens from the markup's 0.18 (GSAP writes
// it as an inline style, which outranks the presentation attribute)
const litDot = (sel, t) =>
  `tl.fromTo(${JSON.stringify(sel)},{attr:{opacity:0.18}},{attr:{opacity:1},duration:0.3,ease:"power2.out",immediateRender:false},${f3(t)});\n`;

// plateId defaults to the part id; l01 must override it because kit lossCurve(id)
// hardcodes its root <svg> to the passed id (duplicate ids hijack GSAP selectors).
const card = (id, x, y, w, h, inner, cls = panelClass(id), plateId = id) =>
  `<div id="${plateId}" class="${cls}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;overflow:hidden">${inner}</div>`;
const ic = (id, svg, size = 44, x = 0, y = 0, col = null) =>
  `<div id="${id}" style="position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;opacity:0;color:${col || F(id)}">${svg(id + "-svg")}</div>`;
const counter = (id, fs, color, init) =>
  `<div id="${id}" style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:${fs}px;line-height:1;color:${color};white-space:nowrap">${init}</div>`;
// kit miniPanel has no content slot; inject the counter into its flex centre
const miniWith = (id, x, y, w, h, inner) =>
  miniPanel(id, w, h).replace("position:absolute;", `position:absolute;left:${x}px;top:${y}px;`).replace("</div>", inner + "</div>");

// ==================================================================== chip system
// ONE row anatomy for chip1/chip2 (a recurring chip system): name (a spoken
// proper noun), counter(s), unit ICONS (clock/gear/stack/axes), no unit words.
const NAME_FS = 28, CNT_FS = 44, IC = 44, GAP = 10;
function chipRow(id, ri, y, spec) {
  // spec: { cue, name?, items: [{ count?:{to,dur}, text?, prefix?, suffix?, sep?, icon?, size?, color? }] }
  let x = 26, inner = "";
  const top = (72 - CNT_FS * 1.15) / 2;
  if (spec.name) {
    inner += `<div style="position:absolute;left:${x}px;top:${(72 - NAME_FS * 1.15) / 2}px;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:${NAME_FS}px;line-height:1.15;color:${F(id)};letter-spacing:.06em">${spec.name}</div>`;
    x += W(spec.name, T700, NAME_FS) + Math.round(0.06 * NAME_FS * spec.name.length) + 22;
  }
  const slots = [];
  for (const it of spec.items) {
    if (it.count) {
      const str = (it.prefix ?? "") + "0" + (it.suffix ?? "");          // narrowest render state
      const full = (it.prefix ?? "") + String(it.count.to).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (it.suffix ?? "");
      const wdt = Math.max(W(str, T900, CNT_FS), W(full, T900, CNT_FS)) + 8;
      inner += `<div id="${id}-r${ri}-c${x}" style="position:absolute;left:${x}px;top:${top}px;white-space:nowrap;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:${CNT_FS}px;line-height:1.15;color:${it.color || F(id)}">${str}</div>`;
      slots.push({ sel: `#${id}-r${ri}-c${x}`, count: it.count, prefix: it.prefix || "", suffix: it.suffix || "", sep: !!it.sep, at: x });
      x += wdt + GAP;
    } else if (it.text) {                                                // static glyph (the "/" divider)
      inner += `<div style="position:absolute;left:${x}px;top:${top}px;white-space:nowrap;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:${CNT_FS}px;line-height:1.15;color:${it.color || F(id)}">${it.text}</div>`;
      x += W(it.text, T900, CNT_FS) + GAP + 4;
    }
    if (it.icon) {
      const isz = it.size || IC;
      inner += ic(`${id}-r${ri}-i${x}`, it.icon, isz, x, Math.round((72 - isz) / 2), F(id));
      slots.push({ icon: `#${id}-r${ri}-i${x}` });
      x += (it.size || IC) + GAP + 6;
    }
  }
  if (x - GAP > CW - 26) throw new Error(`${id} row ${ri} measured ${x - GAP}px > content ${CW - 26}px`);
  // row box is sized to the bordered CONTENT box (528), not PNL.w: a 540-wide row
  // spills 12px past the 6px-border container and layout check calls it overflow.
  return { html: `<div id="${id}-r${ri}" style="position:absolute;left:0;top:${y}px;width:${CW}px;height:72px;opacity:0">${inner}</div>`, slots };
}
function chipBuild(id, rows) {
  const cs = cuesRel(id);
  if (rows.length > cs.length) throw new Error(`${id}: ${rows.length} rows, only ${cs.length} cues`);
  // Panel height grows with the row count (chip2 carries four rows); 140 + h
  // stays >= 20px inside the anchor box bottom (y500), h <= 340.
  const ph = Math.min(340, 20 + rows.length * 80);
  if (ph > 340) throw new Error(`${id}: ${rows.length} rows overflow the anchor`);
  let body = "", js = wipeUp(`#${id}`, 0, 0.35) + "\n";
  rows.forEach((r, ri) => {
    const y = 8 + ri * 80;
    const { html, slots } = chipRow(id, ri, y, r);
    body += html;
    const t = cs[r.cue];
    js += rowUp(`#${id}-r${ri}`, t, 0.35);
    for (const s of slots) {
      if (s.count) js += countUp(s.sel, 0, s.count.to, t + 0.05, s.count.dur ?? 0.9,
                                 { prefix: s.prefix, suffix: s.suffix, sep: s.sep });
      if (s.icon) js += show(s.icon, t + 0.14, 0.28);
    }
    if (ri < rows.length - 1) {
      body += `<div id="${id}-rule${ri}" style="position:absolute;left:26px;top:${y + 74}px;width:${CW - 52}px;height:2px;background:${INK};opacity:.35;transform:scaleX(0);transform-origin:left center"></div>`;
      js += ruleInX(`#${id}-rule${ri}`, t + 0.1);
    }  });
  const D = dur(id);
  js += wipeExit(`#${id}`, D, 0.3) + "\n";
  emit(id, D, `<style>${ART_CSS}</style>` + card(id, PNL.x, PNL.y, PNL.w, ph, body), js);
}

// ==================================================================== chip1
// rows land ON the cues: Push-T 15 (min), SO101 90 (min), 50,000 / 21,000 steps.
// Robot names are the only words; numerals count up once and hold.
if (want("chip1")) {
  chipBuild("chip1", [
    { cue: 0, name: "Push-T", items: [{ count: { to: 15, dur: 0.8 } }, { icon: icClock }] },
    { cue: 1, name: "SO101", items: [{ count: { to: 90, dur: 0.9 } }, { icon: icClock }] },
    { cue: 2, items: [
        { count: { to: 50000, dur: 1.1 }, sep: true }, { text: "/" },
        { count: { to: 21000, dur: 1.1 }, sep: true }, { icon: icGear, size: 38 }] },
  ]);
}

// ==================================================================== chip2
if (want("chip2")) {
  chipBuild("chip2", [
    { cue: 0, name: "Push-T", items: [
        { count: { to: 185, dur: 0.9 }, suffix: "K" }, { icon: icStack },
        { count: { to: 15, dur: 0.8 } }, { icon: icClock }] },
    { cue: 1, name: "SO101", items: [{ count: { to: 6, dur: 0.7 } }, { icon: icAxes }] },
    { cue: 2, items: [{ count: { to: 80, dur: 0.8 }, prefix: "~", suffix: "K" }, { icon: icStack }] },
    { cue: 3, items: [{ count: { to: 21000, dur: 0.9 }, sep: true }, { icon: icGear, size: 38 }] },
  ]);
}

// ==================================================================== chip3
// DATA QUALITY scoreboard: two facing 10-dot rows (the hopper scenes' dot key:
// filled discs, unlit opacity .18) and two counters. 68 GREY vs 98 GOLD. Zero
// words. The gold side reads clearly WINNING: accent, bigger counter, a lift.
if (want("chip3")) {
  const id = "chip3";
  const cs = cuesRel(id);
  const dotRow = (k, left, color, lit) => {
    let d = "";
    for (let i = 0; i < 10; i++)
      d += `<circle id="${id}-${k}d${i}" cx="${12 + i * 24}" cy="12" r="9" fill="${color}" stroke="none" opacity="0.18"/>`;
    return `<svg id="${id}-${k}row" style="position:absolute;left:${left}px;top:132px;overflow:visible" width="240" height="24" viewBox="0 0 240 24">${d}</svg>`;
  };
  const body =
    `<div id="${id}-div" style="position:absolute;left:268px;top:36px;width:3px;height:176px;background:${INK};opacity:.3;transform:scaleY(0);transform-origin:center top"></div>` +
    miniWith(`${id}-gmin`, 60, 36, 100, 72, counter(`${id}-gcnt`, 40, INK, "0")) +
    miniWith(`${id}-amin`, 355, 32, 110, 80, counter(`${id}-acnt`, 52, C.accent, "0")) +
    dotRow("g", 26, INK) + dotRow("a", 274, C.accent);
  let js = wipeUp(`#${id}`, 0, 0.35) + "\n";
  const t1 = cs[0], t2 = cs[1];
  js += rowUp(`#${id}-gmin`, t1, 0.3) + rowUp(`#${id}-grow`, t1, 0.35) + ruleInY(`#${id}-div`, t1 + 0.1, 0.4);
  for (let i = 0; i < 7; i++) js += litDot(`#${id}-gd${i}`, t1 + 0.25 + i * 0.05);
  js += countUp(`#${id}-gcnt`, 0, 68, t1 + 0.15, 1.0);
  js += rowUp(`#${id}-amin`, t2, 0.3) + rowUp(`#${id}-arow`, t2, 0.35);
  for (let i = 0; i < 10; i++) js += litDot(`#${id}-ad${i}`, t2 + 0.25 + i * 0.05);
  js += countUp(`#${id}-acnt`, 0, 98, t2 + 0.15, 1.2);
  // the gold side wins: a slight lift, one seek-safe tween that holds at 1.05
  js += `tl.fromTo("#${id}-arow",{scale:1,svgOrigin:"120 12"},{scale:1.05,svgOrigin:"120 12",duration:0.4,ease:"back.out(1.6)",immediateRender:false},${f3(t2 + 0.2)});\n`;
  const D = dur(id);
  js += wipeExit(`#${id}`, D, 0.3) + "\n";
  emit(id, D, `<style>${ART_CSS}</style>` + card(id, PNL.x, PNL.y, PNL.w, PNL.h, body), js);
}

// ==================================================================== l01
// THE BITTER LESSON DISPROVED. The SAME lossCurve object as e02 (kit.mjs),
// rendered ONCE: #l01-c1 draws down-flat in paper, then #l01-c2 draws the SAME
// path (kit guarantees the identical d) in accent OVER it while the step counter
// climbs 50,000 past 70,000 and the tail REFUSES to bend. On the Sutton cue a
// no-slash stamps over the book.
if (want("l01")) {
  const id = "l01";
  const cs = cuesRel(id);
  const Fp = F(id);
  // kit lossCurve(id) hardcodes its root <svg> to the passed id, so it gets its
  // OWN id (l01-lc); the plate stays the only plate element and "#l01" never
  // resolves to a path svg. c1/c2 derive from it: #l01-lc-c1 / #l01-lc-c2.
  const LC = `${id}-lc`;
  const PLATE = `${id}-plate`;
  const body =
    `<style>#${LC}-c2{stroke:${C.accent};stroke-width:6}</style>` +
    `<div style="position:absolute;left:14px;top:14px;width:350px;height:227px;color:${Fp}">${lossCurve(LC)}</div>` +
    miniWith(`${id}-cmin`, 316, 16, 208, 76, counter(`${id}-cnt`, 46, Fp, "50,000")) +
    `<div id="${id}-book" style="position:absolute;left:372px;top:128px;width:72px;height:72px;color:${Fp}">${icBook(id + "-bk")}</div>` +
    `<div id="${id}-slash" style="position:absolute;left:360px;top:116px;width:96px;height:96px;color:${C.accent};opacity:0">${noSlash(id + "-ns", 96)}</div>`;
  let js = wipeUp(`#${PLATE}`, 0, 0.35) + "\n";
  js += drawAll(`#${LC}-c1`, cs[0], 1.6);
  js += show(`#${id}-book`, cs[0] + 0.6, 0.3);
  // counter reads 50,000 from the card's entrance; it climbs to 70,000 DURING the
  // spoken "70,000 more steps" (cue 1 window 1276.81-1279.06, word at 1278.13)
  // and HOLDS; the flat accent tail draws on cue 2
  js += drawAll(`#${LC}-c2`, cs[1], 3.4);
  js += countUp(`#${id}-cnt`, 50000, 70000, cs[0] + 0.1, 1.5, { sep: true });
  js += stamp(`#${id}-slash`, cs[2]);
  const D = dur(id);
  js += wipeExit(`#${PLATE}`, D, 0.3) + "\n";
  emit(id, D, `<style>${ART_CSS}</style>` + card(id, PNL.x, PNL.y, PNL.w, PNL.h, body, panelClass(id), PLATE), js);
}

// ==================================================================== t01
// EVAL DELTA, OWNERSHIP BY CHARACTER (zero words). LEFT: the series humanoid,
// cropped so only arm + gripper show, draws the ACCENT trajectory (its own arm
// IK-solved along the path at build time). RIGHT: the SO-101 gripper draws the
// PAPER trajectory, a parallel copy offset right. A delta bracket (bar, two end
// ticks, small "=" gap marker) collapses to ~4px and the paper path closes onto
// the accent one on the "minimal" cue. demo_scene clips the marks at 1512.0; the
// final state holds, and the exit wipe still completes before D.
if (want("t01")) {
  const id = "t01";
  const cs = cuesRel(id);
  const Fp = F(id);
  const HS = 1, HX = -78, HY = -64;                    // shoulder lands at panel (90,70)
  const CROP = { x: 100, y: 36, w: 162, h: 212 };      // arm + gripper only; bottom sits on the content box (248)
  const S01 = { x: 252, y: 0 };                         // so101 on the panel floor; its pedestal is cropped by the plate
  const bez = (p, t) => { const u = 1 - t;
    return [u*u*u*p.x0 + 3*u*u*t*p.c1x + 3*u*t*t*p.c2x + t*t*t*p.x1,
            u*u*u*p.y0 + 3*u*u*t*p.c1y + 3*u*t*t*p.c2y + t*t*t*p.y1]; };
  const arcD = p => `M${p.x0},${p.y0} C${p.c1x},${p.c1y} ${p.c2x},${p.c2y} ${p.x1},${p.y1}`;
  // accent trajectory: within the humanoid arm's annulus about shoulder (90,70)
  const LA = { x0: 106, y0: 116, c1x: 140, c1y: 116, c2x: 178, c2y: 148, x1: 214, y1: 172 };
  // paper trajectory: the same chord slope, offset right (roughly parallel)
  const RA = { x0: LA.x0 + 190, y0: LA.y0 + 6, c1x: LA.c1x + 190, c1y: LA.c1y + 6,
               c2x: LA.c2x + 190, c2y: LA.c2y + 6, x1: LA.x1 + 190, y1: LA.y1 + 6 };
  const toUser = ([x, y]) => [(x - HX) / HS, (y - HY) / HS];
  // build-time IK: the fingertip follows the accent path while it draws
  const segs = []; let prevPose = null;
  for (let i = 1; i <= 4; i++) {
    const P = toUser(bez(LA, i / 4));
    const [px, py] = bez(LA, i / 4);
    if (px < CROP.x + 8 || px > CROP.x + CROP.w - 4 || py < CROP.y + 8 || py > CROP.y + CROP.h - 4)
      throw new Error(`t01: accent point ${px},${py} outside the crop`);
    const pose = humReach("R", P, prevPose || { a: -70, b: 60 });
    segs.push({ from: prevPose || pose, to: pose });
    prevPose = pose;
  }
  // build-time IK for the so101 tip along the paper path
  const rotP = (p, o, d) => { const r = d * Math.PI / 180, x = p[0] - o[0], y = p[1] - o[1];
    return [o[0] + x * Math.cos(r) - y * Math.sin(r), o[1] + x * Math.sin(r) + y * Math.cos(r)]; };
  const tip101 = (u, f) => rotP(rotP([206, 83], [91, 84], f), [91, 188], u);
  const pose101 = (tx, ty) => { let best = null;
    for (let u = -80; u <= 80; u++) for (let f = -160; f <= 160; f++) {
      const t = tip101(u, f), e = Math.hypot(t[0] + S01.x - tx, t[1] + S01.y - ty);
      const c = e + 0.01 * (Math.abs(u) + Math.abs(f));
      if (!best || c < best.c) best = { u, f, e, c }; }
    if (best.e > 3) throw new Error(`t01: so101 tip cannot reach ${tx},${ty} (miss ${best.e.toFixed(1)})`);
    return best; };
  const p1 = pose101(RA.x0, RA.y0), p2 = pose101(RA.x1, RA.y1);
  const HUM_CLIP = `left:${CROP.x}px;top:${CROP.y}px;width:${CROP.w}px;height:${CROP.h}px`;
  const body =
    `<div style="position:absolute;${HUM_CLIP};overflow:hidden"><div id="${id}-hum" style="position:absolute;left:${HX - CROP.x}px;top:${HY - CROP.y}px">` +
    humanoid(id + "-h", 0, 0, HS, { fill: C.ink, stroke: Fp, visor: C.ink }) + `</div></div>` +
    `<div id="${id}-arm101" style="position:absolute;left:${S01.x}px;top:${S01.y}px;width:220px;height:260px;color:${Fp};opacity:0">` +
    so101(id + "-s", 0, 0, true, Fp, 4) + `</div>` +
    `<svg style="position:absolute;left:0;top:0;overflow:visible" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}">` +
      `<path id="${id}-la" class="dr" d="${arcD(LA)}" pathLength="1" fill="none" stroke="${C.accent}" stroke-width="5" stroke-linecap="round"/>` +
    `</svg>` +
    `<svg style="position:absolute;left:0;top:0;overflow:visible" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}">` +
      `<path id="${id}-ra" class="dr" d="${arcD(RA)}" pathLength="1" fill="none" stroke="${Fp}" stroke-width="5" stroke-linecap="round"/>` +
    `</svg>` +
    `<svg id="${id}-bracket" style="position:absolute;left:222px;top:128px;opacity:0;color:${Fp}" width="80" height="44" viewBox="0 0 80 44">` +
      `<g id="${id}-bkg">` +
        `<line x1="6" y1="6" x2="6" y2="38" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>` +
        `<line x1="74" y1="6" x2="74" y2="38" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>` +
        `<line x1="6" y1="22" x2="74" y2="22" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>` +
        `<line x1="30" y1="16" x2="50" y2="16" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>` +
        `<line x1="30" y1="28" x2="50" y2="28" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>` +
      `</g></svg>`;
  let js = wipeUp(`#${id}`, 0, 0.35) + "\n";
  const tA = cs[0], tM = cs[1];
  // LEFT: the humanoid arrives on the first cue and its gripper draws the accent
  js += show(`#${id}-hum`, tA, 0.25);
  const dt = 0.325;
  segs.forEach((s, i) => { js += humArm(id + "-h", "R", s.from, s.to, tA + i * dt, dt, "none"); });
  js += drawAll(`#${id}-la`, tA + 0.02, 1.3);
  // RIGHT: the so101 draws the paper trajectory just after (the hook pairing)
  js += show(`#${id}-arm101`, tA + 1.4, 0.3);
  js += `tl.fromTo("#${id}-s-u",{rotation:${p1.u},svgOrigin:"91 188"},{rotation:${p2.u},svgOrigin:"91 188",duration:1.3,ease:"power1.inOut",immediateRender:false},${f3(tA + 1.45)});\n`;
  js += `tl.fromTo("#${id}-s-f",{rotation:${p1.f},svgOrigin:"91 84"},{rotation:${p2.f},svgOrigin:"91 84",duration:1.3,ease:"power1.inOut",immediateRender:false},${f3(tA + 1.45)});\n`;
  js += drawAll(`#${id}-ra`, tA + 1.45, 1.3);
  // the "minimal" cue: the bracket stamps in, collapses to a ~4px sliver, and
  // the paper path closes onto the accent one (the difference was minimal)
  js += show(`#${id}-bracket`, tM, 0.25);
  js += `tl.fromTo("#${id}-bkg",{scaleX:1,svgOrigin:"40 22"},{scaleX:0.05,svgOrigin:"40 22",duration:0.7,ease:"power3.in",immediateRender:false},${f3(tM + 0.15)});\n`;
  js += `tl.fromTo("#${id}-ra",{x:0},{x:-52,duration:0.55,ease:"power2.inOut",immediateRender:false},${f3(tM + 0.15)});\n`;
  const D = dur(id);
  js += wipeExit(`#${id}`, D, 0.3) + "\n";
  emit(id, D, `<style>${ART_CSS}</style>` + card(id, PNL.x, PNL.y, PNL.w, PNL.h, body), js);
}

// ==================================================================== c01
// END CARD over the smile outro: the signed-off right-zone plate (cutsheet box
// [1310,136,578,348], furniture-clear by measurement; the plan raised the plate
// bottom to y484 so the drop shadow stays off the bulb halo; the speaker's face
// is left of the plate). Inverted opaque plate (panels.json still says
// lightReinforced for c01; the plan asks for the inverted plate, and this is the
// end card over the outro, so the opaque treatment the other over-screen parts
// use is applied here and the mismatch is reported upward). Heading + the
// approved credits, plain line breaks (no semicolons, no em-dashes), a 4px left
// accent bar, no lower third, no logo art.
if (want("c01")) {
  const id = "c01";
  const cs = cuesRel(id);
  const X = 1310, Y = 136, Wd = 578, H = 348;
  const Fp = C.bg;                                      // paper on the forced opaque plate
  const LINES = [
    "NVIDIA DGX Spark",
    "Qwen3.8 Flash Next FP4 (local)",
    "DeepSeek Harness",
    "FFmpeg 9.0",
    "HyperFrames 0.8.3",
    "WhisperX 3.8.6",
    "Node 26.5.0",
    "Python + NumPy + Pillow",
  ];
  // build-time fit gate: every credit fits its column at 28px (spec 28-30px)
  LINES.forEach(r => { const w = W(r, T500, 28); if (w > 500) throw new Error(`c01: "${r}" measures ${w}px`); });
  const headW = W("Powered by open source", T700, 44);
  if (headW > 512) throw new Error(`c01: heading measures ${headW}px`);
  const rows = LINES.map((r, i) =>
    `<div id="${id}-row${i}" style="position:absolute;left:28px;top:${92 + i * 30}px;white-space:nowrap;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;line-height:1.05;color:${Fp};opacity:0">${r}</div>`).join("");
  const body =
    `<div id="${id}-bar" style="position:absolute;left:0;top:6px;width:4px;height:${H - 18}px;background:${C.accent};transform:scaleY(0);transform-origin:center top"></div>` +
    `<div id="${id}-head" style="position:absolute;left:28px;top:18px;width:520px;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:44px;line-height:1.12;color:${Fp}">Powered by open source</div>` +
    rows;
  let js = wipeUp(`#${id}`, 0, 0.35) + "\n";
  js += clipIn(`#${id}-head`, cs[0], 0.35);
  js += ruleInY(`#${id}-bar`, cs[0] + 0.1, 0.45);
  // the first three lines land one per cue, the rest settle fast behind them
  const times = [cs[0] + 0.15, cs[1], cs[2], cs[2] + 0.14, cs[2] + 0.28, cs[2] + 0.42, cs[2] + 0.56, cs[2] + 0.70];
  times.forEach((t, i) => { js += rowUp(`#${id}-row${i}`, t, 0.3); });
  const D = dur(id);
  // no exit wipe: this is the final part of the video (tail review 2026-12-11:
  // the wipe faded the card 0.3s before the last frame, so the closing beat was
  // a bare smile). Hold the full card through the last frame.
  emit(id, D, `<style>${ART_CSS}</style>` + card(id, X, Y, Wd, H, body, "opaque"), js);
}

console.log("grp7 build complete", ONLY ? `(only ${ONLY})` : "(chip1, chip2, chip3, l01, t01, c01)");
