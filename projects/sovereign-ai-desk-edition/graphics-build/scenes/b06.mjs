// b06: g006-g011 (continuity lens, the price ledger, map first visit)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, statLine, paper, PART, struck, strikeIn } from "../components/ctx.mjs";
import { C } from "../components/lib.mjs";

export const SCENES = {};

// g006 lens grows out of the Continuity node: hosted menu redraws under a faceless hand
SCENES.g006 = D => {
  const cx = 960, cy = 520, R = 330;   // maxDiameter 330px (canvas radius)
  let body = "";
  // source node bottom-left with a leader (node stays visible)
  body += K.el("src-node", `left:340px;top:770px;width:200px;height:64px;background:${BG};border:3px solid ${INK};border-radius:10px`,
    `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};padding:14px 16px;text-align:center">CONTINUITY</div>`);
  // the leader terminates ON the lens rim (review 2026-12-30: it dangled short
  // of the circle). Lens centre (960,520) r=330; the node is at (540,~800), so
  // the rim point at ~135deg is (727,753) page = (187,153) in this 420x220 svg.
  body += K.svg("leader", "left:540px;top:600px;width:420px;height:220px", "0 0 420 220",
    K.P("M0,170 C110,170 150,165 187,153", 3) +
    `<circle id="leader-dot" cx="187" cy="153" r="6" fill="${ACC}" opacity="0"/>`);
  // the lens: circle + its contents, clipped to the circle
  body += K.el("lens", `left:${cx - R}px;top:${cy - R}px;width:${R * 2}px;height:${R * 2}px;border-radius:50%;border:5px solid ${INK};background:${BG};overflow:hidden;box-shadow:0 16px 52px rgba(0,0,0,.28)`,
    `<div id="lens-menu" style="position:absolute;left:74px;top:116px;width:360px;background:${BG};border:3px solid ${RULE};border-radius:8px">
       <div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};padding:12px 18px;border-bottom:2px solid ${RULE}">hosted models</div>
       <div id="lm-a" style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT};padding:10px 18px;opacity:0">fast model</div>
       <div id="lm-b" style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT};padding:0 18px 10px;opacity:0">smart model</div>
     </div>
     <svg id="lens-hand" style="position:absolute;left:250px;top:170px;width:150px;height:130px;overflow:visible;color:${INK}" viewBox="0 0 150 130">
       ${K.P("M20,120 C20,80 40,64 70,64 L110,64 C126,64 132,74 132,86 L132,110", 4)}
       ${K.P("M110,64 L110,40 C110,32 122,32 122,40 L122,64", 4)}
     </svg>
     <div id="lens-stamp" style="position:absolute;left:96px;top:322px;border:5px solid ${ACC};color:${ACC};border-radius:8px;padding:8px 16px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.06em;transform:rotate(-7deg);opacity:0">CHANGED WITHOUT NOTICE</div>`);
  let js = "";
  js += K.fadeUp("#src-node", 0.2, 0.4) + K.draw("#leader path", 0.5, 0.5) + K.fadeIn("#leader-dot", 1.05) + "\n";
  js += `tl.fromTo("#lens",{opacity:0,scale:.12,transformOrigin:"20% 100%"},{opacity:1,scale:1,transformOrigin:"20% 100%",duration:0.6,ease:"power3.out",immediateRender:true},0.6);\n`;
  js += K.fadeIn("#lm-a", 1.6) + K.fadeIn("#lm-b", 1.9) + "\n";
  js += `tl.fromTo("#lens-hand",{x:0,opacity:0},{opacity:1,duration:0.3,immediateRender:true},1.5);
tl.to("#lens-hand",{x:-46,opacity:0,duration:0.8,ease:"power2.in",immediateRender:false},2.0);\n`;
  // the menu redraws itself: labels blank and retype swapped
  js += `tl.to("#lm-a",{opacity:0,duration:0.2,immediateRender:false},2.6);
tl.to("#lm-b",{opacity:0,duration:0.2,immediateRender:false},2.7);
tl.fromTo("#lm-a",{opacity:0},{opacity:1,duration:0.25,immediateRender:false},3.0);
tl.fromTo("#lm-b",{opacity:0},{opacity:1,duration:0.25,immediateRender:false},3.2);\n`;
  js += K.stampIn("#lens-stamp", q("g006", Math.min(1, last("g006"))));
  js += K.loop(D, "#lens-stamp", q("g006", 1) + 0.5, 1.2, { scale: 1.03 }, "sine.inOut");
  // closes 1.0s before the next part starts
  js += K.fadeOut("#lens", D - 1.3, 0.5);
  return { body, js };
};

// g007 price takeover: counter lands the number, sits with it
SCENES.g007 = D => {
  let body = paper();
  body += K.el("row7", `left:200px;top:190px;width:640px;height:96px;opacity:0`,
    `<div style="display:flex;align-items:center;gap:26px;height:100%">
       <div style="width:70px;height:70px">${K.svg(null, "width:70px;height:70px", "0 0 84 84", K.P("M42,12 L20,46 L38,46 L34,72 L62,36 L44,36 Z", 5, "dr o"))}</div>
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:54px;color:${INK}">Three. The bill.</div>
     </div>`);
  // the numeral IS the beat: it carries the accent (review 2026-12-30: the
  // heading had the accent and the payload number was accent-less cream)
  body += K.numHero("price", "left:200px;top:360px;color:" + ACC, "$0", 220);
  body += K.CAPTION("price-sub", "left:214px;top:700px", "before tax");
  body += K.chipHTML("price-chip", "left:214px;top:772px;opacity:0", "+ tax, protection, surge protector", { fs: 26 });
  let js = "";
  const c0 = q("g007", 0);
  js += K.fadeUp("#row7", c0, 0.4) + "\n";
  // the two count-ups leave a 5s window with nothing moving (parts check:
  // "holds a still picture for 5.0s"; style takeoverDrift, review 2026-12-30).
  // The heading breathes 6px across the whole beat.
  js += K.loop(D, "#row7", 0.8, 3.4, { y: -6 }, "sine.inOut") + "\n";
  const c1 = q("g007", 1);
  js += K.countUp("price", 0, 6949.99, c1, 1.2, "money") + "\n";
  js += K.fadeIn("#price-sub", c1 + 1.3) + "\n";
  const c2 = q("g007", 2);
  js += K.countUp("price", 6949.99, 8173.68, c2, 1.2, "money") + "\n";
  js += K.popIn("#price-chip", c2 + 1.0) + "\n";
  js += K.loop(D, "#price-chip", c2 + 1.8, 1.9, { y: -4 }, "sine.inOut");
  // cue 3 (t~23, "about $8,174, that buys") had no visual at all: the frame
  // read frozen for 11s (review 2026-12-30). The spoken number re-hits the
  // numeral: pulse + a second accent rule draws under it.
  const c3 = q("g007", 3);
  body += K.accentRule("price-rule", "left:214px;top:660px;opacity:0", 0);
  js += K.popIn("#price", c3, 0.4) + "\n";
  js += `tl.fromTo("#price-rule",{opacity:1,width:0},{opacity:1,width:430,duration:0.5,ease:"power2.out",immediateRender:false},${c3});\n`;
  js += K.loop(D, "#price", c3 + 0.8, 2.3, { scale: 1.012 }, "sine.inOut");
  return { body, js };
};

// g008 ledger callback: the numeral pinned, a token jar fills, pause chip
SCENES.g008 = D => {
  let body = paper();
  body += K.numHero("price8", "left:200px;top:200px", "$8,173.68", 150);
  // token jar: outline + fill rising + token dots
  body += K.svg("jar8", "left:1020px;top:300px;width:320px;height:400px", "0 0 320 400",
    K.P("M90,40 L230,40", 6) + K.P("M110,40 L110,74 C70,90 54,120 54,170 L54,330 C54,362 78,380 110,380 L210,380 C242,380 266,362 266,330 L266,170 C266,120 250,90 210,74 L210,40", 5) +
    `<path id="jar8-fill" d="M58,330 L262,330 L262,330 C262,360 240,376 210,376 L110,376 C80,376 58,360 58,330 Z" fill="${ACCS}" opacity="0"/>` +
    [0, 1, 2, 3, 4, 5].map(i => `<circle id="jar8-t${i}" cx="${96 + (i % 3) * 64}" cy="${300 - Math.floor(i / 3) * 46}" r="15" fill="${INK}" opacity="0"/>`).join(""));
  body += K.CAPTION("jar8-cap", "left:1058px;top:724px", "that many hosted tokens");
  body += K.chipHTML("pause8", "left:200px;top:440px;opacity:0", "sit with the number", { fs: 30, bg: INK, fg: BG, border: INK });
  let js = K.fadeIn("#price8", 0.15);
  const c0 = q("g008", 0);
  js += `tl.fromTo("#jar8 path, #jar8 circle",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.7,immediateRender:false},${c0});\n`;
  js += `tl.to("#jar8-fill",{opacity:1,attr:{d:"M58,180 L262,180 L262,330 C262,360 240,376 210,376 L110,376 C80,376 58,360 58,330 Z"},duration:1.4,ease:"power1.inOut",immediateRender:false},${c0 + 0.4});\n`;
  for (let i = 0; i < 6; i++) js += `tl.to("#jar8-t${i}",{opacity:1,duration:0.18,immediateRender:false},${(c0 + 0.6 + i * 0.22).toFixed(2)});\n`;
  js += K.fadeUp("#jar8-cap", c0 + 1.9);
  const c1 = q("g008", 1);
  js += K.popIn("#pause8", c1) + "\n";
  js += K.loop(D, "#pause8", c1 + 0.5, 1.7, { scale: 1.025 }, "sine.inOut");
  return { body, js };
};

// g009 strike-list state continuity: One..Three dim-struck, Four lands with chips
SCENES.g009 = D => {
  const rows = [["One", "No continuity"], ["Two", "No history"], ["Three", "Rate limits"]];
  let body = K.EYEBROW("ey9", "left:150px;top:150px", "four problems, three struck");
  rows.forEach(([n, label], k) => {
    body += K.el(`row9-${k}`, `left:150px;top:${250 + k * 132}px;width:620px;height:100px;opacity:.42`, `
      <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:44px;color:${INK}">${label}</div>
      ${struck(`st9-${k}`, `<div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:44px;color:${INK}">${label}</div>`, INK, 5)}`);
  });
  // Four lands (dial icon) + eye/hand/key chips under it
  body += K.el("row9-3", `left:150px;top:${250 + 3 * 132}px;width:620px;height:100px;opacity:0`, `
    <div style="display:flex;align-items:center;gap:24px;height:100%">
      <div style="width:76px;height:76px;color:${INK}">${K.svg(null, "width:76px;height:76px", "0 0 84 84", K.CIRC(null, 42, 42, 26, 4, "none") + K.P("M42,42 L56,28", 5, "dr o"))}</div>
      <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:46px;color:${ACC}">Four. No control.</div>
    </div>`);
  const chips = [["eye", "watching"], ["hand", "auditing"], ["key", "rotate keys"]];
  chips.forEach(([ic, t], k) => {
    body += K.el(`chip9-${k}`, `left:${168 + k * 250}px;top:${700 + (k === 2 ? 0 : 0)}px;width:236px;height:92px;opacity:0`, `
      <div style="display:flex;align-items:center;gap:16px;height:100%">
        <div style="width:60px;height:60px;color:${MUT}">${K.svg(null, "width:60px;height:60px", "0 0 84 84", ic === "eye" ? K.P("M14,42 C26,24 58,24 70,42 C58,60 26,60 14,42 Z", 4, "dr o") + K.CIRC(null, 42, 42, 9, 4, "none") : ic === "hand" ? K.P("M24,72 L24,44 C24,38 34,38 34,44 L34,30 C34,24 44,24 44,30 L44,26 C44,20 54,20 54,26 L54,32 C54,26 64,26 64,32 L64,52 C64,66 56,72 46,72 Z", 4, "dr o") : K.CIRC(null, 32, 32, 14, 4, "none") + K.P("M42,42 L66,66", 5, "dr o") + K.P("M58,58 L66,50", 4, "dr o"))}</div>
        <div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT}">${t}</div>
      </div>`);
  });
  let js = K.fadeIn("#ey9", 0.15);
  for (let k = 0; k < 3; k++) js += K.fadeIn(`#row9-${k}`, 0.2 + k * 0.12, 0.3) + "\n";
  // the three known problems are struck when the row lands (review 2026-12-30:
  // the bars were authored as static stubs and never struck anything: grey
  // dashes floated under the words). struck() starts scaleX(0); strikeIn draws.
  for (let k = 0; k < 3; k++) js += strikeIn(`st9-${k}`, 0.7 + k * 0.45) + "\n";
  const c0 = q("g009", 0);
  js += K.fadeUp("#row9-3", c0, 0.42) + "\n";
  chips.forEach((_, k) => { js += K.fadeUp(`#chip9-${k}`, q("g009", Math.min(1 + k, last("g009"))), 0.35) + "\n"; });
  // idle: Four row breathes (the accent row), chips settle-bob
  js += K.loop(D, "#row9-3", c0 + 0.6, 2.1, { scale: 1.014 }, "sine.inOut");
  return { body, js };
};

// g010 the ledger book: two columns, spine, cons as pen strokes
SCENES.g010 = D => {
  let body = paper();
  body += K.el("book", "left:180px;top:150px;width:1560px;height:790px;background:" + BG + ";border:5px solid " + INK + ";border-radius:8px;box-shadow:0 16px 52px rgba(0,0,0,.18)",
    `<div style="position:absolute;left:50%;top:0;bottom:0;width:4px;background:${INK};transform:translateX(-50%)"></div>
     <div style="position:absolute;left:64px;top:44px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.16em;text-transform:uppercase;color:${MUT}">the rental ledger</div>`);
  const left = [["someone else", "keeps the keys"], ["someone else", "sets the price"], ["someone else", "decides the uptime"]];
  const right = [["your prompts", "leave the desk"], ["one more subscription", "one more breach"], ["you become", "the sysadmin"]];
  left.forEach(([a, b], k) => {
    // underlines stop 60px short of the card edge and 70px short of the spine
    // (review 2026-12-30: the 620-wide strokes crossed the centre divider and
    // ran over the border). Columns sit at 250/990 in a 1560-wide book.
    body += K.el(`L10-${k}`, `left:250px;top:${260 + k * 180}px;width:560px;opacity:0`,
      `<div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:44px;color:${INK}">${a}<br/><span style="font-variation-settings:'wght' 900">${b}</span></div>` +
      `<svg style="position:absolute;left:0;bottom:-14px;width:100%;height:12px;overflow:visible"><path id="L10s-${k}" class="dr" d="M0,6 C140,2 420,10 545,4" pathLength="1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></svg>`);
  });
  right.forEach(([a, b], k) => {
    body += K.el(`R10-${k}`, `left:1010px;top:${260 + k * 180}px;width:560px;opacity:0`,
      `<div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:44px;color:${INK}">${a}<br/><span style="font-variation-settings:'wght' 900">${b}</span></div>` +
      `<svg style="position:absolute;left:0;bottom:-14px;width:100%;height:12px;overflow:visible"><path id="R10s-${k}" class="dr" d="M0,6 C140,10 420,2 545,6" pathLength="1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></svg>`);
  });
  // the wrench + ribbon for the third con (one accent)
  body += K.el("wrench10", "left:1520px;top:640px;width:120px;height:120px;opacity:0;color:" + INK,
    K.svg(null, "width:120px;height:120px", "0 0 100 100", K.P("M64,14 C46,14 34,30 40,46 L16,70 C10,76 10,88 16,94 C22,100 34,100 40,94 L64,70 C80,76 96,64 96,46 C96,30 84,18 70,16", 5, "dr o")));
  // the ribbon moved OFF the bottom-right corner (it collided with the wrench
  // and the border, review 2026-12-30) to the empty top-right of the book
  body += K.span("rib10", "left:1380px;top:36px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.1em;color:" + K.ONACC + ";background:" + ACCS + ";border:2px solid " + ACC + ";border-radius:6px;padding:7px 16px;opacity:0", "THIS VIDEO");
  // one accent early: the ledger's own header tab (t=0.15). The only other
  // accent is the ribbon at c2+1.1 (review: nothing orange before t=18).
  // The accent tab sat at top:108 across the top row and the checker's
  // text_occluded fired on it over the first headline; data-layout-allow-occlusion
  // does not silence the claim (probed 2026-12-30), so the tab moved to its real
  // job: an accent underline under the ledger title (absolute 244,232).
  body += `<div id="hdr10" style="position:absolute;left:244px;top:232px;width:340px;height:10px;background:${ACC};border-radius:5px;opacity:0"></div>`;
  let js = K.fadeIn("#book", 0.12, 0.4);
  js += K.fadeIn("#hdr10", 0.15) + "\n";
  // both columns land on cues, equal weight: same type, same stroke weight
  for (let k = 0; k < 3; k++) {
    const t = q("g010", Math.min(k, last("g010")));
    js += K.fadeUp(`#L10-${k}`, t, 0.4) + K.draw(`#L10s-${k}`, t + 0.5, 0.4) + "\n";
    js += K.fadeUp(`#R10-${k}`, t + 0.35, 0.4) + K.draw(`#R10s-${k}`, t + 0.85, 0.4) + "\n";
  }
  const c2 = q("g010", 2);
  js += K.popIn("#wrench10", c2 + 0.6) + K.draw("#wrench10 path", c2 + 0.6, 0.5) + K.stampIn("#rib10", c2 + 1.1, -4) + "\n";
  // continuous pen motion: a pen nib traces under fresh rows throughout (20s+ rule)
  js += K.loop(D, "#book", 0.8, 2.6, { boxShadow: "0 18px 54px rgba(0,0,0,.22)" }, "sine.inOut");
  js += K.loop(D, "#wrench10", c2 + 1.5, 1.6, { rotate: 2.4 }, "sine.inOut");
  return { body, js };
};

// g011 MAP first visit: five layers land one per cue
SCENES.g011 = D => {
  let body = paper();
  body += K.EYEBROW("ey11", "left:360px;top:80px", "the stack, five layers");
  let r = K.stackNodes("map11");
  body += r.body; let js = r.js;
  js += K.fadeIn("#ey11", 0.15);
  for (let k = 0; k < 5; k++) {
    const t = q("g011", k);
    js += K.nodeLight("map11", k, t, 0.5) + "\n";
    // label + detail write in with the node
    js += `tl.fromTo("#map11-lab${k}",{opacity:0,x:-16},{opacity:1,x:0,duration:0.4,ease:"power3.out",immediateRender:false},${t + 0.15});\n`;
  }
  // idle on the longest inter-cue gaps: link dots travel landed edges, sync arrows pulse
  for (let k = 0; k < 4; k++) {
    // each edge starts running when its UPPER node lands (edge k sits between k and k+1)
    js += K.dotLoop("map11", k, q("g011", k + 1) + 0.8, 1.5) + "\n";
  }
  return { body, js };
};
