// b64: g064-g071 (maintenance ritual, recovery punchline, stack payoff, thesis contrast, limits, checklist, end card)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, paper, realTag, struck, strikeIn } from "../components/ctx.mjs";

export const SCENES = {};

// g064 maintenance ritual: calendar rings left, real ch11-weekly capture right
SCENES.g064 = D => {
  let body = paper();
  body += K.EYEBROW("ey64", "left:170px;top:110px", "the maintenance ritual");
  // week ring: 7 ticks (the accent once); month ring: 30 ticks
  const ring = (id, cx, cy, r, n, cls) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return `<line x1="${cx + (r - 14) * Math.cos(a)}" y1="${cy + (r - 14) * Math.sin(a)}" x2="${cx + r * Math.cos(a)}" y2="${cy + r * Math.sin(a)}" stroke="${cls}" stroke-width="7" stroke-linecap="round"/>`;
  }).join("");
  // Week ring lights on "once a week", month ring on "once a month": the ring
  // IS the cadence argument, so the two cues restage it in turn (review
  // 2026-12-30: it flashed once at 0.6s and then sat on a stuck "1/4" for 33s).
  // Centre reads the cadence word, swapped by two stacked texts (no textContent
  // tweens). nth-of-type counts only <line> children, so the tick groups split cleanly.
  body += K.svg("cal64", "left:170px;top:190px;width:480px;height:480px;color:" + INK, "0 0 480 480",
    K.CIRC("cal64-w", 240, 240, 130, 6) + ring("wk", 240, 240, 172, 7, RULE) +
    K.CIRC("cal64-m", 240, 240, 210, 4) + ring("mo", 240, 240, 232, 30, RULE) +
    `<text id="txt64-w" x="240" y="232" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="40" fill="${ACC}" opacity="0">WEEKLY</text>
     <text id="txt64-w2" x="240" y="280" text-anchor="middle" font-family="Satoshi,sans-serif" font-variation-settings="'wght' 500" font-size="30" fill="${MUT}" opacity="0">5 min</text>
     <text id="txt64-m" x="240" y="232" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="40" fill="${ACC}" opacity="0">MONTHLY</text>
     <text id="txt64-m2" x="240" y="280" text-anchor="middle" font-family="Satoshi,sans-serif" font-variation-settings="'wght' 500" font-size="30" fill="${MUT}" opacity="0">30 min</text>`);
  body += K.CAPTION("capW", "left:330px;top:690px;opacity:0", "every week, five minutes", 26);
  const t = K.terminal("wk64", { x: 740, y: 190, w: 990, h: 640, title: "the checklist run", chip: "real", fs: 24,
    lines: [
      { text: "$ uptime", t: 0.3 },
      { text: " 19:46:07 up 12 days, 13:42, 4 users, load average: 0.13", t: 0.6, dim: true },
      { text: "$ free -h | head -2", t: 0.9 },
      { text: "Mem: 121Gi total 103Gi used 16Gi free 195Mi shared 3.5Gi", t: 1.2, dim: true },
      { text: "$ docker ps --format 'table {{.Names}}\\t{{.Status}}'", t: 1.5 },
      { text: "vllm-spark-128gb-qwen38-flash-next   Up 9 days", t: 1.8, dim: true },
      { text: "$ journalctl -u tailscaled --since '-24 hours' | tail -3", t: 2.1 },
      { text: "-- No entries --", t: 2.4, dim: true },
    ] });
  body += t.body; let js = t.js;
  body += realTag("rt64", "ch11-weekly, Virinchi", "left:740px;top:870px");
  body += K.chipHTML("rb64", "left:740px;top:930px;opacity:0", "reboot once on purpose", { fs: 28 });
  body += K.svg("pw64", "left:1600px;top:922px;width:60px;height:60px;color:" + INK + ";opacity:0", "0 0 60 60",
    K.P("M22,14 C14,20 10,29 12,38 C15,50 26,56 36,54 C47,52 53,42 51,31 C49,23 44,17 38,14", 5) + K.P("M30,8 L30,30", 5));
  const c = k => q("g064", Math.min(k, last("g064")));
  js += K.fadeIn("#ey64", 0.15) + K.fadeIn("#cal64", 0.2, 0.4) + "\n";
  // week ring (lines 1-7) lights on "once a week", word swap with it
  js += `tl.to("#cal64 line:nth-of-type(-n+7)",{stroke:"${ACC}",duration:0.3,immediateRender:false,stagger:0.04},${c(0).toFixed(2)});\n`;
  js += K.fadeIn("#cal64-w", c(0) + 0.2, 0.25) + K.fadeIn("#txt64-w", c(0) + 0.3, 0.3) + K.fadeIn("#txt64-w2", c(0) + 0.4, 0.3) + "\n";
  // caption under the week ring (re-added: the restage patch dropped its fadeIn)
  js += K.fadeIn("#capW", c(0) + 0.4, 0.3) + `tl.to("#capW",{opacity:0,duration:0.3,immediateRender:false},${c(2).toFixed(2)});\n` + "\n";
  // month ring (lines 8-37) lights on "once a month", in ink: one accent zone (the
  // week ring) keeps the hierarchy, the month ring answers in the loud neutral.
  // The week label sits at the SAME x/y as the month label and never faded out,
  // so MONTHLY drew over WEEKLY (checker content_overlap, review 2026-12-30);
  // both week texts now exit as the month texts enter.
  js += `tl.to("#txt64-w",{opacity:0,duration:0.3,immediateRender:false},${c(2).toFixed(2)});
tl.to("#txt64-w2",{opacity:0,duration:0.3,immediateRender:false},${c(2).toFixed(2)});\n`;
  js += `tl.to("#cal64 line:nth-of-type(n+8)",{stroke:"${INK}",duration:0.3,immediateRender:false,stagger:0.02},${c(2).toFixed(2)});\n`;
  js += K.fadeIn("#cal64-m", c(2) + 0.2, 0.25) + K.fadeIn("#txt64-m", c(2) + 0.3, 0.3) + K.fadeIn("#txt64-m2", c(2) + 0.4, 0.3) + "\n";
  js += `tl.to("#cal64",{scale:1.04,svgOrigin:"240 240",duration:0.5,ease:"back.out(2)",immediateRender:false},${c(3).toFixed(2)});
tl.to("#cal64",{scale:1,duration:0.5,immediateRender:false},${(c(3) + 0.6).toFixed(2)});\n`;
  js += K.fadeIn("#rt64", c(0) + 1.0) + K.popIn("#rb64", c(3), 0.4) + K.fadeIn("#pw64", c(3) + 0.2, 0.3) + "\n";
  // power icon cycles (the reboot made motion) + outputs scroll gently: continuous
  js += K.loop(D, "#pw64 path", c(3) + 0.5, 1.4, { opacity: 0.3 }, "steps(2)");
  for (let k = 0; k < 4; k++)
    js += K.loop(D, `#wk64-l${1 + k * 2}`, c(0) + 1.5 + k * 0.4, 2.6, { x: -14 }, "sine.inOut");
  return { body, js };
};

// g065 the punchline: hope muted, plan ink, accent underline under plan
SCENES.g065 = D => {
  let body = paper();
  body += K.el("ql65", "left:0;top:360px;width:1920px;text-align:center",
    `<div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:110px;line-height:1.25;color:${INK}">
       <div>A recovery you have never tested</div>
       <div>is a <span style="color:${MUT}">hope</span>, not a <span style="color:${INK}">plan</span>.</div>
     </div>`);
  body += `<div id="u65" style="position:absolute;left:1246px;top:610px;width:190px;height:10px;background:${ACC};border-radius:5px;opacity:0;transform-origin:left"></div>`;
  const c = k => q("g065", Math.min(k, last("g065")));
  let js = K.fadeUp("#ql65", c(0) - 0.2, 0.45, 34);
  js += K.fadeIn("#u65", c(1), 0.05) + `tl.fromTo("#u65",{scaleX:0},{scaleX:1,duration:0.3,ease:"power2.out",immediateRender:false},${c(1).toFixed(2)});\n`;
  js += K.loop(D, "#ql65", c(1) + 0.5, 1.6, { y: -6 }, "sine.inOut");
  return { body, js };
};

// g066 MAP payoff: the same five-layer stack, every node lit in turn
SCENES.g066 = D => {
  let body = paper();
  body += K.EYEBROW("ey66", "left:360px;top:80px", "the same stack, now all lit");
  let r = K.stackNodes("map66");
  body += r.body; let js = r.js;
  js += K.fadeIn("#ey66", 0.15);
  const cueT = [0, 1, 2, 3, 4].map(k => q("g066", k));
  // each node lights on its semantic cue: server=answers, hardware=own, gate=locks, harness=editor
  const nodeCue = [2, 0, 1, 3, 4]; // node index -> cue index (layers: hw, srv, model, gate, harness)
  // payoff: nodes light IN TURN, brighter than visit 1 (opacity .28 -> 1 + lit dot)
  for (let k = 0; k < 5; k++) {
    const t = cueT[nodeCue[k]];
    js += K.nodeLight("map66", k, t, 0.5) + "\n";
    js += `tl.to("#map66-lab${k}",{color:"${INK}",duration:0.3,immediateRender:false},${t.toFixed(2)});\n`;
  }
  // the vault node (gate layer) opens an editor window on cue 5. The stack
  // spans x 360-1560 (STACK.x/w), so the window starts clear of it at 1600
  // (review 2026-12-30: at 1360 it overlapped the stack by 200px).
  // fs 28 mono wrapped the three bullets to six rows and the third hung below
  // the card (checker text_box_overflow; review 2026-12-30). One line each now.
  body += K.el("ed66", "left:1570px;top:560px;width:320px;height:270px;background:" + BG + ";border:5px solid " + INK + ";border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.25);opacity:0",
    `<div style="padding:12px 18px;border-bottom:3px solid ${RULE};font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.08em;color:${MUT}">BUDHI / note.md</div>
     <div style="padding:16px 18px;font-family:'PlexMono',monospace;font-size:24px;line-height:1.5;color:${INK}">- serve one model<br/>- lock the doors<br/>- keep the keys<span id="ct66">|</span></div>`);
  js += K.fadeUp("#ed66", cueT[4] + 0.5, 0.4) + K.loop(D, "#ct66", cueT[4] + 0.9, 0.8, { opacity: 0.2 }, "steps(2)") + "\n";
  // the fully lit stack is the single accent: all lit dots pulse together once
  js += `tl.to("#map66-lit0,#map66-lit1,#map66-lit2,#map66-lit3,#map66-lit4",{scale:1.6,transformOrigin:"50% 50%",duration:0.35,ease:"back.out(3)",immediateRender:false},${(cueT[4] + 0.2).toFixed(2)});
tl.to("#map66-lit0,#map66-lit1,#map66-lit2,#map66-lit3,#map66-lit4",{scale:1,duration:0.3,immediateRender:false},${(cueT[4] + 0.65).toFixed(2)});\n`;
  // idle: link dots run every edge (same motion vocabulary as visit 1)
  // idle: link dots run every edge (same motion vocabulary as visit 1; edge starts when the upper node lands)
  for (let k = 0; k < 4; k++) js += K.dotLoop("map66", k, cueT[nodeCue[k + 1]] + 0.9, 1.5) + "\n";
  return { body, js };
};

// g067 the thesis contrast: thought -> corporate db vs thought -> locked desk
SCENES.g067 = D => {
  let body = paper();
  body += `<div style="position:absolute;left:958px;top:150px;width:4px;height:760px;background:${RULE}"></div>`;
  const thought = (id, x) => K.el(id, `left:${x}px;top:300px;width:380px;height:130px;border:5px solid ${INK};border-radius:12px;background:${BG};opacity:0`,
    `<div style="padding:18px 26px;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:30px;color:${INK}">&ldquo;a thought, mid-sentence&rdquo;</div>`);
  body += thought("th67L", 200) + thought("th67R", 1180);
  // left world: database cylinder + three orbit chips (same line quality)
  body += K.svg("db67", "left:420px;top:570px;width:240px;height:220px;color:" + INK + ";opacity:0", "0 0 240 220",
    K.CIRC(null, 120, 46, 92, 6) + K.P("M28,46 L28,174 C28,196 69,212 120,212 C171,212 212,196 212,174 L212,46", 6) + K.P("M28,104 C28,126 69,142 120,142 C171,142 212,126 212,104", 4));
  body += `<div id="orb67" style="position:absolute;left:400px;top:540px;width:280px;height:280px">
    ${["their policies", "their breach", "their price"].map((t, k) => `<span id="och67-${k}" style="position:absolute;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};background:${BG};border:2px solid ${RULE};border-radius:999px;padding:6px 16px;white-space:nowrap;opacity:0;${k === 0 ? "left:-150px;top:250px" : k === 1 ? "left:280px;top:110px" : "left:60px;top:250px"}">${t}</span>`).join("")}</div>`;
  // right world: desk box (same box geometry as the stack) + lock closes (accent once)
  body += K.el("desk67", "left:1330px;top:570px;width:380px;height:170px;border:5px solid " + INK + ";border-radius:12px;background:" + BG + ";opacity:0",
    `<div style="position:absolute;left:20px;top:50%;transform:translateY(-50%);width:76px;height:76px">
       <svg viewBox="0 0 80 80" width="80" height="80" style="overflow:visible;color:${INK}">${K.P("M14,22 L66,22 C70,22 72,25 72,28 L72,58 C72,61 70,64 66,64 L14,64 C10,64 8,61 8,58 L8,28 C8,25 10,22 14,22 Z", 4)}${K.P("M20,34 L60,34", 3)}</svg>
     </div>
     <span style="position:absolute;left:120px;top:62px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:32px;letter-spacing:.12em;color:${INK}">MY DESK</span>`);
  body += K.svg("lk67", "left:1540px;top:480px;width:120px;height:140px;color:" + INK + ";opacity:0", "0 0 120 140",
    K.RECT(null, 20, 58, 80, 66, 10, 6) + `<path id="lk67-sh" class="dr" d="M38,74 L38,32 C38,12 82,12 82,32 L82,74" pathLength="1" fill="none" stroke="currentColor" stroke-width="7"/>`);
  const c = k => q("g067", Math.min(k, last("g067")));
  let js = K.fadeUp("#th67L", c(0) - 0.1, 0.4) + K.fadeUp("#th67R", c(0) + 0.25, 0.4) + "\n";
  // left: the thought drifts toward the database, chips land (equal craft, no jokes)
  js += `tl.to("#th67L",{x:170,y:190,duration:1.1,ease:"power1.inOut",immediateRender:false},${c(1).toFixed(2)});\n`;
  js += K.fadeIn("#db67", c(2), 0.05) + K.draw("#db67 path, #db67 circle", c(2), 0.7) + "\n";
  for (let k = 0; k < 3; k++) js += K.popIn(`#och67-${k}`, c(2) + 0.6 + k * 0.28, 0.3) + "\n";
  // right: settles ON the desk rim, not into it (review 2026-12-30: the card
  // landed y510-640 directly over the desk box and its MY DESK label), the
  // lock closes (the single accent)
  js += `tl.to("#th67R",{y:120,duration:0.7,ease:"power2.out",immediateRender:false},${c(3).toFixed(2)});\n`;
  js += K.fadeUp("#desk67", c(3) + 0.4, 0.4) + K.fadeIn("#lk67", c(4) - 0.2, 0.1) + "\n";
  // the body rect is .dr too: it was never drawn, so the lock read as a bare
  // floating shackle (same pre-hidden class, no draw() call)
  js += K.draw("#lk67 rect", c(4) - 0.1, 0.25) + "\n";
  js += `tl.fromTo("#lk67-sh",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.4,ease:"power3.out",immediateRender:false},${c(4).toFixed(2)});
tl.to("#lk67-sh",{stroke:"${ACC}",duration:0.2,immediateRender:false},${(c(4) + 0.45).toFixed(2)});
tl.to("#lk67-sh",{stroke:"currentColor",duration:0.6,immediateRender:false},${(c(4) + 1.1).toFixed(2)});\n`;
  // idle: chips keep orbiting (each on its own slow circle), shackle settles
  for (let k = 0; k < 3; k++)
    js += K.loop(D, `#och67-${k}`, c(2) + 1.6 + k * 0.5, 2.4, { y: k % 2 ? -10 : 10 }, "sine.inOut");
  js += K.loop(D, "#lk67", c(4) + 1.8, 1.9, { y: -4 }, "sine.inOut");
  return { body, js };
};

// g068 the plain claim: pipe still flows, guest list decides (accent: decide hand)
SCENES.g068 = D => {
  let body = paper();
  body += K.DISPLAY("qt68", "left:230px;top:190px;width:1460px", "Connected is not the same<br/>as <span style=\"color:" + ACC + "\">decided</span>.", 96);
  // the pipe stays drawn and flowing (not disconnected)
  body += K.svg("pipe68", "left:230px;top:520px;width:820px;height:120px;color:" + INK, "0 0 820 120",
    K.P("M20,40 L800,40", 5) + K.P("M20,80 L800,80", 5) +
    `<circle id="pk68-0" cx="40" cy="60" r="10" fill="${MUT}"/><circle id="pk68-1" cx="40" cy="60" r="10" fill="${MUT}" opacity="0"/>`);
  body += K.CAPTION("pl68", "left:230px;top:660px;opacity:0", "the internet is on, all day", 26);
  // guest list + deciding hand
  body += K.el("gl68", "left:1200px;top:520px;width:540px;background:" + BG + ";border:5px solid " + INK + ";border-radius:14px;opacity:0",
    `<div style="padding:14px 24px;border-bottom:3px solid ${RULE};font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.1em;color:${MUT}">GUEST LIST</div>
     <div style="padding:16px 24px;font-family:'PlexMono',monospace;font-size:28px;color:${INK}">tailscale0<br/>192.168.0.0/24</div>`);
  body += K.svg("hand68", "left:1750px;top:500px;width:100px;height:130px;color:" + INK + ";opacity:0", "0 0 100 130",
    K.P("M30,120 L30,54 C30,46 44,46 44,54 L44,44 C44,36 58,36 58,44 L58,50 C58,42 72,42 72,50 L72,58 C72,50 84,50 84,58 L84,92 C84,110 70,122 52,122 L30,122", 5));
  const c = k => q("g068", Math.min(k, last("g068")));
  let js = K.fadeUp("#qt68", c(0) - 0.1, 0.45, 30);
  js += K.draw("#pipe68 path", 0.4, 0.5) + "\n";
  js += K.loop(D, "#pk68-0", 0.9, 1.6, { x: 750 }, "none");
  js += K.loop(D, "#pk68-1", 1.7, 1.6, { x: 750 }, "none");
  js += K.fadeIn("#pl68", c(1), 0.3) + "\n";
  js += K.popIn("#gl68", c(3) - 0.15, 0.4) + K.fadeUp("#hand68", c(2), 0.35, 20) + "\n";
  js += K.loop(D, "#pk68-0", c(1) + 0.5, 1.5, { opacity: 0.5 }, "steps(2)");
  return { body, js };
};

// g069 limits stated plainly: three rows, struck, same weight as any win
SCENES.g069 = D => {
  let body = paper();
  body += K.EYEBROW("ey69", "left:180px;top:110px", "the limits, stated plainly");
  const rows = [
    ["audited by me", "not a security professional"],
    ["reviewed by me", "not a penetration test"],
    ["the model that works", "not the best one"],
  ];
  rows.forEach(([ok, lim], k) => {
    body += K.el(`row69-${k}`, `left:180px;top:${220 + k * 190}px;width:1180px;height:150px;border:5px solid ${INK};border-radius:14px;background:${BG};opacity:0`,
      `<div style="display:flex;align-items:center;gap:34px;padding:0 40px;height:100%">
         <span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:40px;color:${INK};white-space:nowrap">${ok}</span>
         <span style="width:4px;height:80px;background:${RULE};border-radius:2px"></span>
         ${struck(`st69-${k}`, `<span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:40px;color:${INK}">${lim}</span>`, INK, 6)}
       </div>`);
  });
  // the GitHub row: copy this, watch what breaks
  body += K.chipHTML("gh69", "left:180px;top:810px;opacity:0", "the config lives on GitHub: copy it, watch what breaks", { fs: 28, mono: true });
  body += K.svg("link69", "left:1110px;top:806px;width:110px;height:60px;color:" + INK + ";opacity:0", "0 0 110 60",
    K.P("M42,30 L68,30", 5) + K.P("M58,14 C72,14 84,22 84,30 C84,38 72,46 58,46", 5) + K.P("M52,14 C38,14 26,22 26,30 C26,38 38,46 52,46", 5));
  const c = k => q("g069", Math.min(k, last("g069")));
  let js = K.fadeIn("#ey69", 0.15);
  for (let k = 0; k < 3; k++) {
    const t = c(k + 1) - 0.2;
    js += K.fadeUp(`#row69-${k}`, t, 0.45) + strikeIn(`st69-${k}`, t + 0.55, 0.35) + "\n";
    // idle: rows breathe after settling (never frozen, never dimmer)
    js += K.loop(D, `#row69-${k}`, t + 1.1, 2.3, { y: -4 }, "sine.inOut");
  }
  js += K.popIn("#gh69", c(4), 0.4) + K.fadeIn("#link69", c(4) + 0.25, 0.3) + K.draw("#link69 path", c(4) + 0.3, 0.4) + "\n";
  return { body, js };
};

// g070 the durable checklist: 12 rows, ripple-lit, never faded, repo pinned
SCENES.g070 = D => {
  let body = paper();
  const items = [
    "write down what changed, and why",
    "one model, one port, one box",
    "detached, with a restart policy",
    "cache mounted, so restarts stay cheap",
    "the key in a file, readable by me alone",
    "deny by default, then open exactly four doors",
    "no published ports: host networking plus ufw",
    "join the tailnet, verify the 100 address",
    "password logins off, keys only",
    "the client points at one address at a time",
    "audit weekly: last, ss, uptime, free",
    "test the recovery before you need it",
  ];
  body += K.EYEBROW("ey70", "left:170px;top:80px", "the checklist");
  items.forEach((t, k) => {
    const y = 140 + k * 64;
    body += `<div id="row70-${k}" style="position:absolute;left:170px;top:${y}px;width:1250px;height:54px;border-radius:8px;opacity:0">
      <div id="lit70-${k}" style="position:absolute;left:0;top:0;right:0;bottom:0;border-radius:8px;background:${ACCS};opacity:0;pointer-events:none"></div>
      <div style="position:absolute;left:0;top:50%;transform:translateY(-50%);width:34px;height:34px;border:4px solid ${INK};border-radius:6px"></div>
      <span style="position:absolute;left:60px;top:2px;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:31px;color:${INK};white-space:nowrap">${k + 1}. ${t}</span></div>`;
  });
  body += K.chipHTML("c70", "left:1470px;top:150px;opacity:0", "12 items, read top to bottom", { fs: 24 });
  body += K.el("repo70", "left:1470px;top:230px;opacity:0",
    `<div style="font-family:'PlexMono',monospace;font-size:28px;color:${INK};border:4px solid ${INK};border-radius:10px;padding:14px 22px;background:${BG}">github.com/<br/>snudurupati</div>`);
  body += K.CAPTION("pin70", "left:1482px;top:400px;max-width:300px", "pinned there for you to copy", 22);
  const c = k => q("g070", Math.min(k, last("g070")));
  let js = K.fadeIn("#ey70", 0.1);
  // rows appear quickly (all legible early), then the ripple lights top to bottom, stays lit
  for (let k = 0; k < 12; k++) js += K.fadeIn(`#row70-${k}`, 0.2 + k * 0.06, 0.12) + "\n";
  js += K.fadeIn("#c70", c(2), 0.35) + K.fadeUp("#repo70", c(3), 0.4) + K.fadeIn("#pin70", c(3) + 0.5) + "\n";
  // the ripple: sweep 1 lights 0..5 on cues, sweep 2 lights 6..11; lit stays lit (never fades)
  // wash sits BEHIND the row text (DOM order) and peaks at 0.5: at 0.55 over
  // accent-soft the ink rows read gray (review 2026-12-30)
  const litAt = (k, t) => `tl.to("#lit70-${k}",{opacity:0.5,duration:0.18,immediateRender:false},${t.toFixed(2)});tl.to("#lit70-${k}",{opacity:0,duration:0.5,immediateRender:false},${(t + 0.68).toFixed(2)});\n`;
  for (let k = 0; k < 12; k++) js += litAt(k, c(0) + 0.4 + k * 0.24);
  // second ripple pass on the back half of the beat keeps motion continuous (rule 20s: this is 17.9s; keep motion through the hold)
  for (let k = 0; k < 12; k++) js += litAt(k, c(4) + 0.3 + k * 0.14);
  return { body, js };
};

// g071 end card: the director's own clip assets/g071V2.mp4 (3840x2160 30fps
// 13.0s, supplied 2026-12-30) IS the end card: confetti burst, HAPPY NEW YEAR
// 2027, a Powered-by-open-source credits card, then a CONNECT card holding every
// handle. The HyperFrames layer adds only what the clip lacks. Measured from the
// clip's own frames: its centred card spans stage x 441-1473, y 46-1036 from
// 4.7s (credits) and 8.6s (connect), card text starts at x 518 and ends ~915 in
// y, so the bottom band x 40-440 / y 870-1040 and the top-right corner are free.
// bell + subscribe chip ride the Subscribe cue bottom-left, the repo chip rides
// the sign-off cue top-right, and the attribution ledger line (cutsheet rule:
// the Spark photos credit rides the end card) lands on the connect card's empty
// lower padding and holds to the last frame. No New Year banner is redrawn: the
// clip owns it, two would fight. No grain: mix-blend multiply over a finished
// clip is fog, and grain is for full-frame graphics only (style.md Texture).
SCENES.g071 = D => {
  let body = `<video id="vid71" class="clip" src="assets/g071V2.mp4" data-start="0" data-duration="13" muted playsinline style="width:100%;height:100%;object-fit:cover"></video>`;
  body += K.svg("bell71", "left:70px;top:876px;width:90px;height:100px;color:" + INK + ";opacity:0", "0 0 90 100",
    K.P("M18,72 C18,40 26,20 45,20 C64,20 72,40 72,72 L18,72 Z", 5) + K.P("M10,72 L80,72", 5) + K.CIRC(null, 45, 12, 6, 4) + K.P("M38,82 C38,90 52,90 52,82", 4));
  body += K.chipHTML("sub71", "left:170px;top:896px;opacity:0", "subscribe", { fs: 30, fg: BG, bg: INK, border: INK });
  body += K.chipHTML("gh71", "left:1500px;top:70px;opacity:0", "github.com/snudurupati", { fs: 30, mono: true, fg: BG, bg: INK, border: INK });
  body += K.CAPTION("attr71", "left:40px;top:994px", "Spark photos: Daniel Lu, CC BY-SA 4.0", 32);
  const c = k => q("g071", Math.min(k, last("g071")));
  let js = K.draw("#bell71 path, #bell71 circle", c(0) - 0.15, 0.4) + K.popIn("#sub71", c(0), 0.3) + "\n";
  js += `tl.to("#bell71",{rotation:12,svgOrigin:"45 12",duration:0.18,yoyo:true,repeat:3,ease:"power1.inOut",immediateRender:false},${(c(0) + 0.8).toFixed(2)});\n`;
  js += K.popIn("#gh71", c(1), 0.35) + "\n";
  // attribution: no exit. It must be legible on the clip's final frame.
  js += K.fadeIn("#attr71", c(1) + 0.3) + "\n";
  return { body, js, assets: ["g071V2.mp4"] };
};
