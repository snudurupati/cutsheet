// Builds all 71 part compositions from cutsheet.json + capture/captures.json.
// One scene function per part id; each returns { body, js, assets } authored in
// the 1920x1080 stage; emit() (components/lib.mjs) wraps, vendors fonts/gsap,
// and writes parts/<id>/index.html + hyperframes.json.
//
// Non-negotiables this file enforces at BUILD time (they throw, so they cannot
// ship broken and silent):
//  * every part registers its paused timeline (tail() does it; data-duration =
//    whole frames from the cutsheet, render.sh re-checks).
//  * parts >= 20s carry >= 1 continuous idle loop (idle count is asserted).
//  * cue times come from the cutsheet cue table (cue_gate.py vouched), relative
//    to the part start. q(k) = kth cue start.
//  * no em-dash characters anywhere in emitted copy.
import { readFileSync } from "node:fs";
import { readdirSync, existsSync } from "node:fs";
import { emit, frames, span, C, ART_CSS, grainJS, GRAIN_HTML, wipeUp, wipeDown, exitAt, struck, strikeIn } from "./components/lib.mjs";
import { humanoid, humArm, humHand, humReach, humWalk, humIdle } from "./components/hum.mjs";
import * as K from "./components/kit.mjs";

const CS = JSON.parse(readFileSync("cutsheet.json", "utf8"));
const CAP = JSON.parse(readFileSync("capture/captures.json", "utf8"));
const PART = Object.fromEntries(CS.parts.map(p => [p.id, p]));
const scene = CAP.scenes.reduce((m, s) => (m[s.id] = s, m), {});
const INK = K.INK, BG = K.BG, RULE = K.RULE, ACC = K.ACC, ACCS = K.ACCS, MUT = K.MUT;

// q(id,k) = start of the kth cutsheet cue of that part, relative to part start.
const q = (id, k) => { const [s] = span(id); return +(PART[id].cues[k][0] - s).toFixed(3); };
// qe(id,k) = end of the kth cue (for holds that last through the phrase)
const qe = (id, k) => { const [s] = span(id); return +(PART[id].cues[k][1] - s).toFixed(3); };
const last = id => PART[id].cues.length - 1;
// a terminal line set from a capture scene: cmd/echo pairs
const capLines = (sid, opts = {}) => (scene[sid]?.cmds || []).flatMap((c, i) => [
  { text: (opts.prompt ?? "virinchi@spark:~$ ") + c.cmd, t: (opts.t0 ?? 0.4) + i * (opts.step ?? 1.1), type: 0.7, ... (opts.map ? opts.map(c, i) : {}) },
  ...String(c.out).replace(/\n+$/, "").split("\n").slice(0, opts.maxOut ?? 24).map((ln, j) => ({ text: ln, t: (opts.t0 ?? 0.4) + i * (opts.step ?? 1.1) + 0.75 + j * 0.05, dim: true }))
]);

const S = {};   // id -> (D) => { body, js, assets }

// ================================================================ g001 hook
S.g001 = D => {
  const t0 = 0.2;
  let body = GRAIN_HTML + `<div style="position:absolute;left:0;top:0;width:1920px;height:1080px;color:${INK}">`;
  body += humanoid("hum", 430, 330, 1.0, { fill: BG, stroke: "currentColor", visor: INK });
  // server cylinder right: shell + lid + intake slot + load bar
  body += K.svg("cyl", "left:1180px;top:360px;width:340px;height:430px", "0 0 340 430",
    K.P("M60,60 C60,32 280,32 280,60 L280,370 C280,398 60,398 60,370 Z", 5) +
    K.P("M60,60 C60,88 280,88 280,60", 5) +
    K.RECT("cyl-slot", 110, 92, 120, 14, 7, 3) +
    `<rect id="cyl-load" x="316" y="372" width="16" height="0" rx="8" fill="${ACC}" opacity="0"/>`);
  // prompt cards the humanoid carries and feeds (slugs only, never the hook line)
  const slugs = ["my notes", "client work", "daily log", "research", "the last one"];
  slugs.forEach((s, k) => {
    body += K.el(`card${k}`, `left:640px;top:560px;width:150px;height:64px;background:${k === 4 ? ACCS : BG};border:3px solid ${INK};border-radius:8px;opacity:0`,
      `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};padding:16px 12px;text-align:center">${s}</div>`);
  });
  body += `</div>`;
  let js = grainJS(D) + K.drift(D);
  // the cylinder shell was .dr o (draw-on pre-hidden) with no draw() call, so
  // the hero server never appeared (review 2026-12-30). It draws before the
  // humanoid finishes walking in, so there is a place to feed cards toward.
  js += K.draw("#cyl path, #cyl rect:not(#cyl-load)", 0.3, 0.9) + "\n";
  js += humWalk("hum", 180, 430, t0, 2.2, 1.0) + "\n";
  // walk cycle legs then settle: humIdle from 2.6s on
  js += humIdle("hum", 2.8, D, 3) + "\n";
  // carry both arms up holding the stack, then feed each card into the slot
  js += humArm("hum", "R", { a: -20, b: -10 }, { a: -74, b: -30 }, t0 + 2.2, 0.5) + "\n";
  js += humArm("hum", "L", { a: 20, b: 10 }, { a: 66, b: 24 }, t0 + 2.2, 0.5) + "\n";
  let t = t0 + 3.0;
  slugs.forEach((_, k) => {
    const ct = +(t + k * 1.55).toFixed(2);
    js += `tl.fromTo("#card${k}",{opacity:0,x:0,y:0,scale:.9},{opacity:1,x:0,y:0,scale:1,duration:0.3,immediateRender:true},${ct});\n`;
    js += `tl.to("#card${k}",{x:520,y:-160,scale:.8,opacity:1,duration:0.5,ease:"power2.in",immediateRender:false},${(+ct + 0.5).toFixed(2)});\n`;
    js += `tl.to("#card${k}",{opacity:0,scale:.5,duration:0.18,immediateRender:false},${(+ct + 1.0).toFixed(2)});\n`;
    js += humArm("hum", "R", { a: -74, b: -30 }, { a: -96, b: -18 }, +ct + 0.3, 0.3) + "\n";
    js += humArm("hum", "R", { a: -96, b: -18 }, { a: -74, b: -30 }, +ct + 0.85, 0.35) + "\n";
    // load bar climbs one notch per card, growing UP from the cylinder floor
    const hh = (k + 1) * 58, yy = 372 - hh;
    js += `tl.fromTo("#cyl-load",{opacity:1,attr:{y:372,height:0}},{opacity:1,attr:{y:${yy},height:${hh}},duration:0.25,immediateRender:false},${(+ct + 1.15).toFixed(2)});\n`;
  });
  js += humIdle("hum", t + slugs.length * 1.55, D, 5) + "\n"; // strained idle while pile grows
  // the accent once: last card (accent-soft fill already; glow tick)
  js += K.popIn("#card4", (t + 4 * 1.55).toFixed(2), 0.3);
  return { body, js };
};

// ================================================================ g002 wireframe
S.g002 = D => {
  let body = `<div style="position:absolute;inset:0;color:${INK}">`;
  // the box (hero, drawn solid ink) with 150mm callout
  body += K.svg("wf-box", "left:180px;top:330px;width:430px;height:340px", "0 0 430 340",
    K.P("M60,80 L300,80 L370,140 L370,290 C370,300 362,308 352,308 L88,308 C78,308 70,300 70,290 L70,140 Z", 6) +
    K.P("M300,80 L300,140 L370,140", 4) +
    `<rect id="wf-boxfill" x="72" y="142" width="226" height="146" fill="${INK}" opacity="0"/>` +
    K.P("M120,308 L120,268", 4) + K.P("M320,308 L320,268", 4));
  body += K.span("wf-mm", "left:250px;top:252px;font-family:'PlexMono',monospace;font-size:30px;color:${BG};opacity:0", "150 mm");
  // server node (262,000 counts up at 160px), firewall tick, tunnel arc, laptop+harness chip
  body += K.svg("wf-srv", "left:740px;top:180px;width:250px;height:210px", "0 0 250 210",
    K.RECT(null, 20, 20, 210, 80, 10) + K.RECT(null, 20, 112, 210, 80, 10) +
    K.CIRC(null, 52, 60, 8, 3) + K.CIRC(null, 52, 152, 8, 3));
  body += K.numHero("wf-count", "left:740px;top:412px;font-size:160px", "0", 160);
  body += K.CAPTION("wf-countsub", "left:760px;top:624px;color:${MUT}", "parameter count");
  body += K.svg("wf-fw", "left:1120px;top:250px;width:190px;height:190px", "0 0 190 190",
    K.P("M30,170 L30,80 C30,40 70,20 95,20 C120,20 160,40 160,80 L160,170", 5) +
    K.RECT("fw-body", 55, 170, 80, 0, 8, 0));
  body += K.svg("wf-fw2", "left:1120px;top:250px;width:190px;height:190px", "0 0 190 190",
    K.P("M60,110 L90,140 L140,80", 8));
  body += K.svg("wf-arc", "left:640px;top:640px;width:640px;height:230px", "0 0 640 230",
    K.P("M40,200 C40,60 600,60 600,200", 5) + `<circle id="wf-dot" cx="40" cy="200" r="10" fill="${ACC}" opacity="0"/>`);
  body += K.svg("wf-lap", "left:1350px;top:520px;width:360px;height:250px", "0 0 360 250",
    K.P("M60,40 L300,40 C310,40 316,48 316,56 L316,170 L44,170 L44,56 C44,48 50,40 60,40 Z", 5) +
    K.P("M20,196 L340,196", 7) +
    K.RECT("wf-hchip", 96, 84, 168, 48, 24, 3));
  body += K.span("wf-hchip-t", "left:1446px;top:614px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};opacity:0", "harness");
  body += K.EYEBROW("wf-eyebrow", "left:180px;top:140px", "the desk, wired");
  body += `</div>`;
  let js = "";
  const c = k => q("g002", Math.min(k, last("g002")));
  js += K.draw("#wf-box path", c(0), 0.7) + `tl.to("#wf-boxfill",{opacity:1,duration:0.5,immediateRender:false},${c(0) + 0.5});
tl.fromTo("#wf-mm",{opacity:0},{opacity:1,duration:0.3,immediateRender:false},${c(0) + 0.8});\n`;
  js += K.draw("#wf-srv path, #wf-srv circle", c(1), 0.7) + K.countUp("wf-count", 0, 262000, c(1) + 0.3, 1.2) + "\n";
  js += K.draw("#wf-fw path", c(2), 0.6) +
    `tl.to("#fw-body",{attr:{height:46,fill:"currentColor"},duration:0.4,immediateRender:false},${(c(2) + 0.4).toFixed(2)});\n` +
    K.draw("#wf-fw2 path", c(2) + 0.5, 0.4) + "\n";
  js += K.draw("#wf-arc path", c(3), 0.9) + K.travel("wf-dot", c(3) + 0.6, 2.2, [[40, 200], [320, 74], [600, 200]], "sine.inOut") + "\n";
  js += K.draw("#wf-lap path", c(4), 0.8) + K.draw("#wf-hchip", c(4) + 0.5, 0.4) +
    `tl.fromTo("#wf-hchip-t",{opacity:0},{opacity:1,duration:0.3,immediateRender:false},${c(4) + 0.9});\n`;
  js += K.fadeIn("#wf-eyebrow", 0.2) + K.fadeUp("#wf-countsub", c(1) + 1.4);
  // idle: link dot keeps travelling the arc after landing
  js += K.loop(D, "#wf-dot", c(3) + 3.0, 2.6, { x: -540 }, "sine.inOut");
  js += K.drift(D);
  return { body, js };
};

// ================================================================ g003 title lockup
S.g003 = D => {
  let body = "";
  body += K.EYEBROW("ttl-eyebrow", "left:472px;top:270px", "DGX Spark, sovereign");
  body += K.DISPLAY("ttl-line1", "left:470px;top:400px", "My local AI,<br/>on my desk.", 132);
  body += K.accentRule("ttl-rule", "left:474px;top:716px;width:0", 620);
  let js = "";
  js += K.fadeUp("#ttl-eyebrow", 0.15, 0.4) + K.fadeUp("#ttl-line1", 0.42, 0.42) +
    `tl.to("#ttl-rule",{width:620,duration:0.5,ease:"power3.out"},0.78);\n`;
  js += K.drift(D); // held beat: takeoverDrift, never frozen
  return { body, js };
};

// ================================================================ g004 contrast kitchen/restaurant
S.g004 = D => {
  let body = `<div style="position:absolute;inset:0;color:${INK}">`;
  // centre hairline dividing the two equal worlds
  body += `<div style="position:absolute;left:958px;top:150px;width:4px;height:780px;background:${RULE}"></div>`;
  // LEFT kitchen: counter, pot, steam lines (idle), a window
  body += K.svg("k1", "left:120px;top:260px;width:680px;height:560px", "0 0 680 560",
    K.P("M30,430 L650,430", 6) + K.P("M60,430 L60,540", 5) + K.P("M620,430 L620,540", 5) +
    K.P("M180,300 C180,270 380,270 380,300 L380,428 L180,428 Z", 5) +
    K.P("M150,300 L410,300", 6) +
    K.RECT("k1-win", 470, 120, 150, 120, 8) + K.P("M470,180 L620,180", 3) + K.P("M545,120 L545,240", 3) +
    K.CIRC(null, 545, 180, 34, 3) +
    // the ONE accent of this beat sits on the kitchen side: the pot flame. The
    // kitchen is the side the video argues for; it must not read quieter than
    // the restaurant (rule 10: wins styled softer than misses undercuts the
    // argument). Tickets stay neutral ink.
    `<circle id="flame4" cx="280" cy="452" r="10" fill="${ACC}"/>`);
  // the steam is its own layer so the idle loop moves something the eye can see
  body += K.svg("k1-steam", `left:356px;top:448px;width:200px;height:120px;color:${MUT}`, "0 0 200 120",
    K.P("M40,92 C32,64 48,52 40,28", 4, "o") + K.P("M90,92 C82,60 98,48 90,20", 4, "o") + K.P("M140,92 C132,64 148,52 140,28", 4, "o"));
  // RIGHT pass counter: order tickets on pins; tickets pile up on cues
  body += K.svg("k2", "left:1110px;top:260px;width:680px;height:560px", "0 0 680 560",
    K.P("M30,430 L650,430", 6) + K.P("M60,430 L60,540", 5) + K.P("M620,430 L620,540", 5) +
    K.P("M30,140 L650,140", 5) +
    // faceless org mark: chef cap over an anonymous bust
    K.P("M470,210 C470,170 500,158 530,158 C560,158 590,170 590,210", 4) +
    K.P("M460,210 L600,210", 5) + K.P("M488,252 C488,232 572,232 572,252 C572,276 488,276 488,252 Z", 4));
  const ticketWords = ["your prompt", "the context", "the whole thread", "every follow-up", "again, all of it"];
  ticketWords.forEach((w, k) => {
    body += K.el(`tk${k}`, `left:${1150 + (k % 3) * 210}px;top:${410 + Math.floor(k / 3) * 150}px;width:186px;height:126px;background:${BG};border:5px solid ${INK};border-radius:6px;opacity:0`,
      `<div style="width:14px;height:14px;border-radius:50%;background:${MUT};margin:12px auto 4px"></div>
       <div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};text-align:center;padding:0 10px">${w}</div>`);
  });
  body += `</div>`;
  let js = "";
  js += K.draw("#k1 path, #k1 rect, #k1 circle", 0.25, 1.1) + K.draw("#k2 path", 0.25, 1.1) + "\n";
  for (let k = 0; k < ticketWords.length; k++) {
    // tickets pile up on the three "the" clauses (direction), not on the
    // intro: "your order" cue gets the first two, "menu changes" and "prices"
    // the rest (review 2026-12-30: they all popped in the first two seconds)
    const cq = Math.min(2 + Math.floor(k * 3 / ticketWords.length), last("g004"));
    js += K.popIn(`#tk${k}`, q("g004", cq) + (k % 2) * 0.35, 0.32) + "\n";
  }
  // idle motion policy: steam waves + newest ticket flutters, whole beat
  js += K.loop(D, "#k1-steam", 0.5, 1.7, { y: -14, opacity: 0.55 }, "sine.inOut");
  js += K.loop(D, "#tk4", q("g004", last("g004")) + 0.6, 0.9, { rotate: 1.6, y: -3 }, "sine.inOut");
  return { body, js };
};

// ================================================================ g005 strike list one
S.g005 = D => {
  const rows = [["lock", "No continuity"], ["clock", "No history"], ["bolt", "Rate limits"], ["dial", "No control"]];
  let body = `<div style="position:absolute;inset:0;color:${INK}">`;
  body += K.EYEBROW("sl5-eyebrow", "left:150px;top:170px", "what you give up");
  rows.forEach(([icon, label], k) => {
    const y = 280 + k * 170;
    body += K.el(`row5-${k}`, `left:150px;top:${y}px;width:560px;height:120px;opacity:0`, `
      <div style="display:flex;align-items:center;gap:26px;height:100%">
        <div style="width:84px;height:84px">${K.svg(null, "width:84px;height:84px", "0 0 84 84", rowIcon(icon))}</div>
        <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:52px;color:${INK}">${struck(`st5-${k}`, `${["One", "Two", "Three", "Four"][k]}. ${label}`, INK)}</div>
      </div>`);
  });
  // right two-thirds: the kitchen of g004 stays lit, dims toward this beat
  body += `<div id="dim-kitchen" style="position:absolute;left:1120px;top:170px;width:660px;height:560px;color:${MUT};opacity:.75">` +
    K.svg(null, "width:660px;height:560px", "0 0 680 560",
      K.P("M30,430 L650,430", 6) + K.P("M180,300 C180,270 380,270 380,300 L380,428 L180,428 Z", 5) +
      K.P("M150,300 L410,300", 6) + K.CIRC(null, 545, 200, 60, 4)) + `</div>`;
  body += `</div>`;
  let js = K.fadeIn("#sl5-eyebrow", 0.2);
  rows.forEach((_, k) => {
    const t = q("g005", Math.min(k, last("g005")));
    js += K.fadeUp(`#row5-${k}`, t, 0.4) + "\n";
  });
  // rows One..Three land struck as the beat continues: strike bars draw on
  for (let k = 0; k < 3; k++) js += strikeIn(`st5-${k}`, q("g005", Math.min(k + 1, last("g005"))) + 0.9);
  js += K.fadeOut("#dim-kitchen", D - 3.2, 2.4);
  js += K.loop(D, "#dim-kitchen", 1.0, 3.1, { opacity: 0.55 }, "sine.inOut");
  js += K.drift(D);
  return { body, js };
};
function rowIcon(kind) {
  if (kind === "lock") return K.P("M26,40 L26,26 C26,14 58,14 58,26 L58,40", 4) + K.RECT(null, 18, 40, 48, 32, 6);
  if (kind === "clock") return K.CIRC(null, 42, 42, 26, 4) + K.P("M42,42 L42,26", 4) + K.P("M42,42 L54,48", 4);
  if (kind === "bolt") return K.P("M46,12 L24,46 L40,46 L36,72 L60,36 L44,36 Z", 4);
  if (kind === "dial") return K.CIRC(null, 42, 42, 26, 4) + K.P("M42,42 L56,28", 5);
  if (kind === "eye") return K.P("M14,42 C26,24 58,24 70,42 C58,60 26,60 14,42 Z", 4) + K.CIRC(null, 42, 42, 9, 4);
  if (kind === "key") return K.CIRC(null, 32, 32, 14, 4) + K.P("M42,42 L66,66", 5) + K.P("M58,58 L66,50", 4);
  if (kind === "wifi") return K.P("M16,36 C30,22 54,22 68,36", 4) + K.P("M26,48 C34,40 50,40 58,48", 4) + `<circle cx="42" cy="60" r="5" fill="currentColor"/>`;
  return K.CIRC(null, 42, 42, 26, 4);
}
// strike bar over a label row (reuses struck() semantics: wrapper span already has position:relative)

// ================================================================ scene loader
// Bespoke scenes live here (g001-g005, the hook family); the rest are authored in
// scenes/bNN.mjs modules (SCENES = { id: (D) => ({ body, js, assets }) }) against
// the SAME kit + ctx contract, so the whole build is one node run.
const S_ALL = { ...S };
const BATCHES = existsSync("scenes") ? readdirSync("scenes").filter(f => /^b\d+.*\.mjs$/.test(f)).sort() : [];
for (const f of BATCHES) {
  const m = await import(`./scenes/${f}`);
  for (const [id, fn] of Object.entries(m.SCENES)) {
    if (S_ALL[id]) throw new Error(`scene ${id} defined twice`);
    S_ALL[id] = fn;
  }
}

// ---------------------------------------------------------------- build gates
const DASH = /[—–]/; // em/en dash: house style forbids both in any emitted text
const ONLY = (process.env.ONLY || "").split(",").filter(Boolean);
let errs = 0;
let built = 0;
for (const p of CS.parts) {
  if (ONLY.length && !ONLY.includes(p.id)) continue;
  const fn = S_ALL[p.id];
  if (!fn) { console.error(`MISSING scene fn for ${p.id}`); errs++; continue; }
  const D = +( (p.endFrame - p.startFrame) / 30 ).toFixed(6);
  let r;
  try { r = fn(D); } catch (e) { console.error(`${p.id}: scene fn threw: ${e.message}`); errs++; continue; }
  const all = (r.body || "") + (r.js || "");
  const dm = all.match(DASH);
  if (dm) { console.error(`${p.id}: em/en dash (U+${dm[0].charCodeAt(0).toString(16)}) in emitted copy`); errs++; }
  const idles = (r.js.match(/repeat:\d+/g) || []).filter(s => +s.split(":")[1] > 0).length;
  if (D >= 20 && idles === 0) { console.error(`${p.id}: ${D}s beat with NO continuous idle loop (>=20s rule)`); errs++; }
  built++;
  // grain.png ships with every part (the renderer serves only the part dir; a 404
  // asset fails the check, which fails the render). 12KB of insurance.
  emit(p.id, D, r.body, r.js, [...new Set(["grain.png", ...(r.assets || [])])]);
}
// The checkpoint build is ONLY-free and must produce all 71. ONLY is an explicit
// dev shortcut (early render validation); it warns loudly and stays OUT of the chain.
if (ONLY.length && built !== CS.parts.length) console.warn(`!! dev build: ${built}/${CS.parts.length} parts (ONLY mode; not a checkpoint build)`);
else if (built !== CS.parts.length) { console.error(`BUILD FAILED: built ${built} of ${CS.parts.length} parts`); process.exit(1); }
if (errs) { console.error(`BUILD FAILED: ${errs} problem(s)`); process.exit(1); }
console.log(`built ${built} parts`);
