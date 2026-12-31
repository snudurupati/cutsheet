// b18: g018-g023 (firmware card, apt pair, forward pointer, plan-vs-reality opener, plan blueprint, match-cut reality)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, paper, renderedTag, realTag, struck, strikeIn } from "../components/ctx.mjs";

export const SCENES = {};

// g018 instruction card: three firmware steps stagger in, progress bar crawls on the tail
SCENES.g018 = D => {
  let body = paper();
  const steps = ["Open DGX Dashboard", "Apply firmware", "Handle the reboots"];
  steps.forEach((t, k) => {
    body += K.el(`st18-${k}`, `left:440px;top:${300 + k * 150}px;width:1040px;height:110px;opacity:0`, `
      <div style="display:flex;align-items:center;gap:28px;height:100%">
        <div id="bub18-${k}" style="width:74px;height:74px;border-radius:50%;border:4px solid ${INK};font-family:SatoshiBold,Satoshi,sans-serif;font-size:34px;color:${INK};text-align:center;line-height:66px">${k + 1}</div>
        <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:56px;color:${INK}">${t}</div>
      </div>`);
  });
  // firmware progress bar (idle motion: creeps forward)
  body += K.el("bar18", "left:542px;top:820px;width:900px;height:16px;border:3px solid " + RULE + ";border-radius:8px",
    `<div id="bar18-f" style="width:34%;height:100%;background:${ACC};border-radius:5px"></div>`);
  let js = "";
  const c = k => q("g018", Math.min(k, last("g018")));
  steps.forEach((_, k) => { js += K.fadeUp(`#st18-${k}`, c(0) + k * 0.32, 0.4) + "\n"; });
  js += K.fadeIn("#bar18", c(0) + 1.2) + "\n";
  // per-beat step highlight (review 2026-12-30: step 2's bubble was PINNED
  // accent-soft from frame 0 — the card claimed a progress it never made).
  // Timings from the word track: "I did firmware through the DGX dashboard"
  // lands step 1 at ~4.0, "the path NVIDIA supports" step 2 at ~7.5, "it
  // handles the ordering and the reboots" step 3 at ~10.2. Earlier bubbles
  // return to ink, so one step is active at a time.
  const litAt = [4.04, 7.48, 10.22];
  litAt.forEach((t, k) => {
    // the number rides the fill: INK on ACCS is 1.55:1 and fails the gate, so
    // the active state uses the dark ONACC ink (2026-12-30 fix round)
    js += `tl.to("#bub18-${k}",{backgroundColor:${JSON.stringify(ACCS)},borderColor:${JSON.stringify(ACC)},color:${JSON.stringify(K.ONACC)},duration:0.3,immediateRender:false},${t});\n`;
    if (k > 0) js += `tl.to("#bub18-${k - 1}",{backgroundColor:${JSON.stringify(BG)},borderColor:${JSON.stringify(INK)},color:${JSON.stringify(INK)},duration:0.3,immediateRender:false},${t});\n`;
  });
  // idle: the bar creeps, current-step chip pulses (the 10.3s tail)
  js += `tl.to("#bar18-f",{width:"62%",duration:${(D - c(0) - 2).toFixed(1)},ease:"none",immediateRender:false},${(c(0) + 2).toFixed(2)});\n`;
  js += K.loop(D, "#bub18-2", 10.6, 1.5, { scale: 1.03 }, "sine.inOut");
  return { body, js };
};

// g019 rendered apt terminal (chip "rendered") + the real present-day apt tail counting up
SCENES.g019 = D => {
  let body = paper();
  const t1 = K.terminal("apt19r", {
    x: 200, y: 210, w: 1020, h: 560, title: "apt", chip: "rendered", fs: 25,
    lines: [
      { text: "$ apt list --upgradable", t: 0.3 },
      { text: "Listing...", t: 0.6, dim: true },
      { text: "cryptsetup-bin/noble-updates 2:2.7.0-1  arm64", t: 0.9, dim: true },
      { text: "openssl/noble-security  3.0.13-0ubuntu3  arm64", t: 1.1, dim: true },
      { text: "libssl3/noble-security  3.0.13-0ubuntu3  arm64", t: 1.3, dim: true },
      { text: "..." , t: 1.5, dim: true },
      { text: "~100 updates can be installed immediately", t: 1.8, bold: true },
    ],
  });
  body += t1.body; let js = t1.js;
  // the real present-day tail: chip card with count-up to 71. The ACCENT goes
  // on the REAL number (review 2026-12-30: it was on the rendered terminal's
  // ~100 line, so the admitted fake out-shouted the honest capture).
  body += K.el("apt19c", "left:1300px;top:290px;width:430px;background:" + BG + ";border:4px solid " + INK + ";border-radius:14px;opacity:0;box-shadow:0 16px 52px rgba(0,0,0,.22)",
    `<div style="padding:26px 30px">
       <div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.14em;text-transform:uppercase;color:${MUT}">today, real capture</div>
       <div style="display:flex;align-items:baseline;gap:14px;margin-top:12px">
         <span id="n71" style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:96px;color:${ACC}">0</span>
         <span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT}">to install today</span>
       </div>
     </div>`);
  body += realTag("rt19", "apt list output, Virinchi", "left:1300px;top:560px");
  let js2 = js + K.popIn("#apt19c", q("g019", 1), 0.4) + "\n";
  js2 += K.countUp("n71", 0, 71, q("g019", 1) + 0.3, 1.0, "int") + "\n";
  js2 += K.fadeIn("#rt19", q("g019", 1) + 0.8) + "\n";
  // idle: rendered terminal caret blinks
  js2 += K.loop(D, "#apt19r-l6", q("g019", 0) + 2.2, 1.05, { opacity: 0.55 }, "steps(2)");
  return { body, js: js2 };
};

// g020 forward pointer: server chip lit -> power arrow -> same chip dark; ch.6 pin
SCENES.g020 = D => {
  let body = paper();
  const srv = (id, x, on) => K.svg(id, `left:${x}px;top:390px;width:220px;height:250px;color:${on ? INK : RULE}`, "0 0 220 250",
    K.RECT(null, 30, 20, 160, 90, 8, 5) + K.RECT(null, 30, 130, 160, 90, 8, 5) +
    `<circle cx="60" cy="65" r="8" fill="${on ? ACC : RULE}"/>` + `<circle cx="60" cy="175" r="8" fill="${on ? ACC : RULE}"/>` +
    [95, 120, 145].map(o => `<line x1="110" y1="${o - 6}" x2="170" y2="${o - 6}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`).join(""));
  body += srv("srv-on", 380, true);
  body += srv("srv-off", 1240, false);
  // power-cycle arrow (lightning loop)
  body += K.svg("pcyc", "left:610px;top:430px;width:600px;height:160px;color:" + MUT + ";opacity:0", "0 0 600 160",
    K.P("M20,80 C160,10 420,10 560,80", 5) + K.P("M530,58 L562,82 L528,102", 5) +
    K.P("M300,60 L282,92 L302,92 L288,124", 5));
  body += K.chipHTML("cap20", "left:670px;top:680px;opacity:0", "stops on every reboot", { fs: 30 });
  // INK on ACCS is 1.55:1; the dark ONACC ink passes the gate (2026-12-30 fix round)
  body += K.el("pin20", "left:1560px;top:220px;width:150px;height:56px;border-radius:999px;background:" + ACCS + ";border:3px solid " + ACC + ";opacity:0",
    `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${K.ONACC};text-align:center;line-height:50px">ch. 6</div>`);
  let js = K.fadeIn("#srv-on", 0.15) + "\n";
  const c0 = q("g020", 0);
  js += K.fadeUp("#pcyc", c0, 0.4) + "\n";
  js += `tl.to("#srv-off",{opacity:1,duration:0.01},0);
tl.fromTo("#srv-off",{opacity:1},{opacity:1,duration:0.4,immediateRender:false},${c0 + 0.5});\n`;
  // the one clean state change: the lit circles drain as the arrow completes
  js += `tl.to("#srv-on circle",{fill:"${RULE}",duration:0.5,immediateRender:false},${c0 + 0.9});\n`;
  js += K.popIn("#cap20", c0 + 1.1) + K.stampIn("#pin20", q("g020", 1), -5) + "\n";
  js += K.loop(D, "#pcyc path:nth-of-type(3)", c0 + 1.4, 1.2, { opacity: 0.45 }, "steps(2)");
  return { body, js };
};

// g021 chapter title: blueprint corner (muted dashed) vs sketch corner (ink solid), simultaneous draw
SCENES.g021 = D => {
  let body = paper();
  // center hairline, equal weight
  body += `<div style="position:absolute;left:958px;top:170px;width:4px;height:740px;background:${RULE}"></div>`;
  body += K.svg("plan21", "left:160px;top:220px;width:680px;height:600px;color:" + MUT, "0 0 680 600",
    K.P("M80,120 L600,120 L600,470 L80,470 Z", 5) +
    [200, 320, 440].map(x => K.P(`M${x},120 L${x},470`, 3)).join("") +
    [230, 340].map(y => K.P(`M80,${y} L600,${y}`, 3)).join("") +
    K.RECT(null, 250, 260, 180, 110, 6, 4) +
    `<text x="340" y="560" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="40" fill="${MUT}" letter-spacing="6">PLAN</text>`);
  body += K.svg("real21", "left:1080px;top:220px;width:680px;height:600px;color:" + INK, "0 0 680 600",
    K.P("M100,140 C240,100 460,110 580,150 L560,460 C420,500 240,494 120,450 Z", 6) +
    K.P("M220,230 C260,214 320,216 350,236", 5) + K.P("M230,300 L470,296", 5) + K.P("M420,360 C460,344 500,350 520,370", 5) +
    K.P("M300,380 L330,420 L380,370", 5) +
    `<text x="340" y="560" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="40" fill="${INK}" letter-spacing="6">REALITY</text>`);
  // one accent: the chapter rule under REALITY (review 2026-12-30: it sat at
  // bottom-centre drawn at c1=2.8, so the part opened with zero accent; and
  // t3-11 read frozen). It lands with cue 0 ("the router,") instead.
  body += K.accentRule("ch21", "left:1330px;top:812px;width:0", 180);
  let js = "";
  const c0 = q("g021", 0);
  js += `tl.set("#plan21 path, #plan21 rect",{strokeDasharray:"14 12"},0);\n`;
  js += K.draw("#plan21 path, #plan21 rect", 0.15, 1.6) + K.draw("#real21 path", 0.15, 1.6) + "\n";
  js += `tl.set("#plan21 rect",{strokeDasharray:"none"},1.8);\n`;
  js += K.draw("#ch21", c0, 0.5) + "\n";
  // blueprint dashes march afterward (idle, deterministic)
  js += K.loop(D, "#plan21", 2.0, 2.4, { opacity: 0.88 }, "sine.inOut");
  // idle on the reality side too: it breathes (the frozen half the review saw
  // at t=4 and t=8 was exactly this side, ink on cream, nothing moving)
  js += K.drift(D, "#real21", 1.022, 2.2);
  return { body, js };
};

// g022 the plan blueprint: lonely travel router in its own subnet, three denial stamps
SCENES.g022 = D => {
  let body = paper();
  body += K.EYEBROW("ey22", "left:150px;top:130px", "the plan, on paper");
  body += K.svg("net22", "left:460px;top:230px;width:1000px;height:520px;color:" + MUT, "0 0 1000 520",
    // dashed subnet boundary (marching dashes idle)
    `<rect x="140" y="30" width="720" height="440" rx="18" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="16 14"/>` +
    // travel router hero box
    K.RECT("rt22", 400, 210, 200, 100, 8, 5) + K.P("M440,260 L480,260", 4) + K.P("M500,260 L540,260", 4) +
    K.P("M500,210 L500,170", 4) + K.CIRC(null, 500, 162, 7, 3, BG) +
    // WAN port, empty, with a question of space
    K.RECT("wan22", 620, 238, 40, 44, 4, 4) +
    // spark inside the subnet
    K.P("M240,360 L330,360 L356,386 L356,420 L240,420 Z", 5) + `<circle cx="336" cy="408" r="6" fill="currentColor"/>` +
    K.P("M356,392 L398,320", 4) +
    // no-traffic arcs out of the subnet
    K.P("M860,120 C920,160 920,220 860,260", 4) + K.P("M884,150 L862,166 L886,182", 4));
  // three denial stamps (ink X-chips, red-free) land on the three no cues
  const stamps = ["no traffic in", "no traffic out", "no way in at all"];
  stamps.forEach((t, k) => {
    body += K.el(`den22-${k}`, `left:${240 + k * 540}px;top:${820}px;opacity:0`, `
      <div style="display:flex;align-items:center;gap:14px;border:4px solid ${INK};border-radius:10px;padding:10px 22px;background:${BG};transform:rotate(${k % 2 ? 1.6 : -1.8}deg)">
        <svg width="34" height="34" viewBox="0 0 34 34" style="overflow:visible"><path id="den22-x${k}" class="dr" d="M7,7 L27,27 M27,7 L7,27" pathLength="1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></svg>
        <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK}">${t}</span>
      </div>`);
  });
  let js = K.fadeIn("#ey22", 0.15);
  const c0 = q("g022", 0);
  js += K.draw("#net22 rect, #net22 path, #net22 circle", c0, 1.6) + "\n";
  // marching dashes: deterministic dash crawl across the whole beat
  js += `tl.fromTo("#net22 rect",{strokeDashoffset:0},{strokeDashoffset:-300,duration:${(D - c0 - 2).toFixed(1)},repeat:999,ease:"none",immediateRender:false},${(c0 + 1.8).toFixed(2)});\n`;
  // arcs shimmer (idle)
  js += K.loop(D, "#net22", c0 + 2, 2.2, { opacity: 0.85 }, "sine.inOut");
  // three denial stamps on the three no cues (cues 1..3)
  for (let k = 1; k <= 3; k++) {
    const t = q("g022", Math.min(k, last("g022")));
    js += K.stampIn(`#den22-${k - 1}`, t, k % 2 ? 2 : -2) + K.draw(`#den22-x${k - 1}`, t + 0.18, 0.3) + "\n";
  }
  return { body, js };
};

// g023 match-cut: plan shrinks to a thumbnail, reality draws solid beside it (equal weights)
SCENES.g023 = D => {
  let body = paper();
  // plan thumbnail keeps its frame (advice, not a joke)
  body += K.el("thumb", "left:140px;top:150px;width:420px;height:300px;border:4px solid " + MUT + ";border-radius:12px;background:" + BG + ";overflow:hidden",
    K.svg(null, "width:100%;height:100%", "0 0 420 300",
      `<rect x="40" y="30" width="340" height="210" rx="12" fill="none" stroke="${MUT}" stroke-width="3" stroke-dasharray="10 9"/>` +
      // K.CIRC's 6th arg is FILL: null here emitted fill="null" (invalid, and
      // the geomlint sweep caught it). The status LED reads as a filled dot.
      K.RECT(null, 170, 120, 84, 44, 5, 3, MUT) + K.CIRC(null, 212, 100, 4, 2, MUT)));
  body += K.span("th23", "left:140px;top:464px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.12em;color:" + MUT + ";opacity:0", "the plan, kept for reference");
  // reality side, solid ink
  body += K.EYEBROW("ey23", "left:700px;top:170px;color:" + INK, "the desk, in reality");
  body += K.svg("main23", "left:720px;top:260px;width:340px;height:200px;color:" + INK, "0 0 340 200",
    K.RECT(null, 60, 60, 220, 100, 8, 6) + K.P("M110,110 L160,110", 5) + K.P("M180,110 L230,110", 5) +
    K.P("M170,60 L170,18", 5) + K.CIRC(null, 170, 12, 7, 3, BG) +
    [100, 130, 160].map(x => K.P(`M${x},88 L${x + 16},88`, 3)).join(""));
  body += K.svg("spark23", "left:1260px;top:330px;width:300px;height:190px;color:" + INK, "0 0 300 190",
    K.P("M40,40 L200,40 L236,76 L236,150 L40,150 Z", 6) + K.CIRC(null, 216, 132, 7, 3, BG));
  // one cable draws on cue
  body += K.svg("cbl23", "left:1040px;top:340px;width:240px;height:110px;color:" + INK, "0 0 240 110",
    K.P("M6,26 C110,26 130,78 232,84", 5) + `<circle id="cbl23-dot" cx="6" cy="26" r="9" fill="${ACC}" opacity="0"/>`);
  // two chips
  body += K.chipHTML("ch23a", "left:760px;top:620px;opacity:0", "1 subnet", { fs: 28 });
  body += K.chipHTML("ch23b", "left:1020px;top:620px;opacity:0", "1 address", { fs: 28 });
  let js = "";
  const c0 = q("g023", 0);
  js += `tl.fromTo("#thumb",{x:520,y:180,scale:1.9,opacity:0},{x:0,y:0,scale:1,opacity:1,duration:0.7,ease:"power3.out",immediateRender:true},0.05);\n`;
  js += K.fadeIn("#th23", 0.8) + K.fadeIn("#ey23", c0, 0.3) + "\n";
  js += K.draw("#main23 path, #main23 rect, #main23 circle", c0 + 0.1, 0.7) + K.draw("#spark23 path, #spark23 circle", c0 + 0.5, 0.6) + "\n";
  const c1 = q("g023", 1);
  js += K.draw("#cbl23 path", c1, 0.6) + "\n";
  const c2 = q("g023", 2);
  js += K.popIn("#ch23a", c2, 0.35) + K.popIn("#ch23b", c2 + 0.3, 0.35) + "\n";
  // idle: link dot travels the cable after landing (accent once)
  js += K.travel("cbl23-dot", c1 + 0.8, 1.5, [[6, 26], [232, 84]], "sine.inOut") + "\n";
  js += K.loop(D, "#cbl23-dot", c1 + 2.4, 1.8, { y: -4 }, "sine.inOut");
  return { body, js };
};
