// b24: g024-g033 (ufw+map, pull quote, advice list, speed bumps, model lens, recipe, launcher x2, speculative decode, disconnect demo)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, paper, renderedTag, realTag, capture, struck, strikeIn } from "../components/ctx.mjs";

export const SCENES = {};

const LAUNCH = capture("ch06-launcher");

// g024 real ufw table + flat-LAN mini-map, rows highlight per cue
SCENES.g024 = D => {
  let body = paper();
  const t = K.terminal("ufw24", {
    x: 170, y: 190, w: 1060, h: 620, title: "virinci", chip: "ufw status", fs: 27,
    lines: [
      { text: "$ sudo ufw status", t: 0.25 },
      { text: "Status: active", t: 0.7, bold: true },
      { text: "", t: 1.0 },
      { text: "     To                    Action      From", t: 1.2, dim: true },
      { text: "     --                    ------      ----", t: 1.3, dim: true },
      { text: "[ 1] 22/tcp                ALLOW IN    192.168.0.x/24", t: 1.6, id: "r1" },
      { text: "[ 2] 8000/tcp              ALLOW IN    192.168.0.x/24", t: 1.9, id: "r2" },
      { text: "[ 3] 8000/tcp on tailscale0 ALLOW IN    Anywhere", t: 2.2, id: "r3" },
      { text: "[ 4] 22/tcp on tailscale0   ALLOW IN    Anywhere", t: 2.5, id: "r4" },
    ],
  });
  body += t.body; let js = t.js;
  // flat-LAN mini-map right: wall line, inside devices, two arrow entries
  body += K.svg("map24", "left:1330px;top:210px;width:440px;height:560px;color:" + INK, "0 0 440 560",
    K.P("M40,60 L40,500", 6) +
    K.RECT(null, 150, 100, 210, 86, 8, 4) + `<text x="255" y="152" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="24" fill="currentColor">SPARK</text>` +
    K.RECT(null, 150, 250, 210, 86, 8, 4) + `<text x="255" y="302" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="24" fill="currentColor">LAN</text>` +
    K.P("M255,186 L255,250", 4) +
    // the two allowed doors
    K.CIRC("door8000", 40, 210, 26, 5, BG) + `<text x="40" y="218" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="17" fill="currentColor">8000</text>` +
    K.CIRC("door22", 40, 400, 26, 5, BG) + `<text x="40" y="408" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="20" fill="currentColor">22</text>` +
    // outside: a stranger arrow, blocked
    K.P("M110,210 L74,210", 4) + `<path id="deny24" class="dr" d="M130,192 L154,228 M154,192 L130,228" pathLength="1" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" opacity="0"/>`);
  body += realTag("rt24", "real ufw status, Virinchi", "left:170px;top:840px");
  const c = k => q("g024", Math.min(k, last("g024")));
  js += K.fadeUp("#map24", 0.4, 0.5) + K.fadeIn("#rt24", c(0) + 1.2) + "\n";
  // the stranger's X draws on "it denies everything coming in" (it had inline
  // opacity=0 and no tween, so it never appeared - frames sweep 2026-12-30)
  js += `tl.fromTo("#deny24",{opacity:0,strokeDashoffset:1},{opacity:1,strokeDashoffset:0,duration:0.35,ease:"power2.out",immediateRender:false},${c(1).toFixed(2)});\n` + "\n";
  // row highlights, once per cue: the table is dark-chrome, lit rows read at accent
  js += `tl.fromTo("#ufw24-l5",{color:"${BG}"},{color:"${ACC}",duration:0.25,immediateRender:false},${c(1).toFixed(2)});
tl.to("#ufw24-l5",{color:"${BG}",duration:0.6,immediateRender:false},${(c(1) + 1.1).toFixed(2)});\n`;
  js += `tl.fromTo("#ufw24-l6",{color:"${BG}"},{color:"${ACC}",duration:0.25,immediateRender:false},${c(2).toFixed(2)});
tl.to("#ufw24-l6",{color:"${BG}",duration:0.6,immediateRender:false},${(c(2) + 1.1).toFixed(2)});\n`;
  js += `tl.fromTo("#ufw24-l7",{opacity:1,color:"${BG}"},{opacity:1,color:"${ACC}",duration:0.25,immediateRender:false},${c(3).toFixed(2)});\n`;
  js += `tl.fromTo("#ufw24-l8",{opacity:1,color:"${BG}"},{opacity:1,color:"${ACC}",duration:0.25,immediateRender:false},${(c(3) + 0.2).toFixed(2)});\n`;
  // keep tailscale rows lit: they are the accent of this beat
  // idle: gentle terminal caret + door pulse on the highlighted pair
  js += K.loop(D, "#door8000", c(2) + 0.4, 1.3, { attr: { r: 29 } }, "sine.inOut");
  js += K.loop(D, "#map24", c(0) + 2, 2.1, { opacity: 0.88 }, "sine.inOut");
  return { body, js };
};

// g025 pull quote: verbatim, equal-weight house pair
SCENES.g025 = D => {
  let body = paper();
  body += K.DISPLAY("qt25", "left:230px;top:170px;width:1460px", "It is a neighbor,<br/>not a stranger.", 64);
  const quote = "If something is already inside my LAN, it is a neighbor, not a stranger. What it does is close every door to everyone outside.";
  body += K.el("ql25", "left:230px;top:330px;width:1460px;opacity:0",
    `<div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:40px;line-height:1.35;color:${INK}">${quote}</div>`);
  // two silhouettes, equal ink weight: door ajar vs wall closed
  body += K.svg("h25a", "left:330px;top:620px;width:330px;height:280px;color:" + INK, "0 0 330 280",
    K.P("M30,120 L165,20 L300,120", 5) + K.P("M60,120 L60,270 L270,270 L270,120", 5) +
    K.RECT("dr25", 130, 150, 70, 120, 4, 5) + K.CIRC(null, 190, 212, 5, 3));
  body += K.svg("h25b", "left:1180px;top:620px;width:330px;height:280px;color:" + INK, "0 0 330 280",
    K.P("M30,120 L165,20 L300,120", 5) + K.P("M60,120 L60,270 L270,270 L270,120", 5) +
    // wall hatch instead of a door (equal weight)
    [80, 110, 140, 170, 200, 230].map(x => `<path id="hz-${x}" class="dr" d="M${x},150 L${x + 26},255" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`).join("") +
    [110, 170, 230].map(x => `<path id="hz2-${x}" class="dr" d="M${x},150 L${x - 26},255" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`).join(""));
  body += K.CAPTION("cap25a", "left:400px;top:920px", "inside the LAN");
  body += K.CAPTION("cap25b", "left:1250px;top:920px", "outside, every door closed");
  let js = K.fadeUp("#qt25", 0.15, 0.5);
  const c0 = q("g025", 0);
  js += K.fadeUp("#ql25", c0, 0.6) + "\n";
  js += K.draw("#h25a path, #h25a rect, #h25a circle", q("g025", 1), 0.7) + K.draw("#h25b path, #h25b rect", q("g025", 1), 0.7) + "\n";
  const c2 = q("g025", 2);
  js += `tl.to("#dr25",{attr:{width:70},duration:0.01,immediateRender:false},${c2});tl.to("#dr25",{opacity:1,duration:0.01,immediateRender:false},${c2});\n`;
  js += K.fadeIn("#cap25a", q("g025", 1) + 0.9) + K.fadeIn("#cap25b", q("g025", 1) + 1.1) + "\n";
  // idle on the hold: hatching redraws stroke by stroke, quote breathes
  js += `tl.to("#h25b path",{strokeDashoffset:1,duration:0.01,immediateRender:false},${(c2 + 0.8).toFixed(2)});
tl.to("#h25b path",{strokeDashoffset:0,duration:1.3,stagger:0.09,ease:"power1.out",immediateRender:false},${(c2 + 1.0).toFixed(2)});\n`;
  // idle without layout reflow: a whole-width micro scale reads as a breath (rule: transforms only)
  js += K.loop(D, "#ql25", c0 + 1.4, 2.4, { scale: 1.004 }, "sine.inOut");
  return { body, js };
};

// g026 advice strike-list: six rows on cues, advice ribbon
SCENES.g026 = D => {
  const rows = [
    ["router mode", "bridge, not gateway"],
    ["WPA2, 20-char", "passphrase"],
    ["WPS off", "the easy door"],
    ["UPnP off", "no self-opens"],
    ["no port forwards", "nothing punched"],
    ["no DMZ, no remote admin", "no back panel"],
  ];
  let body = K.EYEBROW("ey26", "left:150px;top:120px", "the flat-LAN advice card");
  rows.forEach(([t, sub], k) => {
    body += K.el(`rw26-${k}`, `left:150px;top:${220 + k * 128}px;width:1120px;height:100px;opacity:0`, `
      <div style="display:flex;align-items:center;gap:24px;height:100%">
        <svg width="56" height="56" viewBox="0 0 56 56" style="overflow:visible;color:${MUT}"><path id="tk26-${k}" class="dr" d="M8,30 L22,44 L48,12" pathLength="1" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>
        <span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:44px;color:${INK}">${t}</span>
        <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT}">${sub}</span>
      </div>`);
  });
  body += K.span("rib26", "left:1380px;top:232px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.1em;color:" + K.ONACC + ";background:" + ACCS + ";border:2px solid " + ACC + ";border-radius:6px;padding:8px 18px;opacity:0", "ADVICE, NOT WHAT I DID");
  let js = K.fadeIn("#ey26", 0.15);
  for (let k = 0; k < 6; k++) {
    const t = q("g026", k);
    js += K.fadeUp(`#rw26-${k}`, t, 0.38) + K.draw(`#tk26-${k}`, t + 0.3, 0.3) + "\n";
  }
  const c5 = q("g026", 5);
  js += K.stampIn("#rib26", c5 + 0.4, -2.5) + "\n";
  // idle: ticks keep a soft settle so the rows are never frozen
  js += K.loop(D, `#tk26-5`, c5 + 0.8, 1.7, { scale: 1.08 }, "sine.inOut");
  js += K.loop(D, `#tk26-4`, c5 + 1.2, 2.1, { scale: 1.06 }, "sine.inOut");
  js += K.drift(D);
  return { body, js };
};

// g027 real controls vs speed bumps
SCENES.g027 = D => {
  let body = paper();
  body += K.chipHTML("fw27", "left:190px;top:200px;opacity:0", "firewall ON THE BOX", { fs: 34, bg: INK, fg: BG, border: INK });
  body += K.el("strikerow", "left:190px;top:326px;width:760px;opacity:0",
    struck("st27", `<span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:30px;color:${MUT}">do the real settings first</span>`, INK, 4));
  // wall glyph
  body += K.svg("wall27", "left:190px;top:470px;width:760px;height:190px;color:" + INK, "0 0 760 190",
    K.P("M0,40 L760,40", 6) + K.P("M0,150 L760,150", 6) +
    [60, 180, 300, 420, 540, 660].map(x => K.P(`M${x},40 L${x},150`, 4)).join("") +
    [120, 240, 360, 480, 600, 720].map(x => K.P(`M${x},40 L${x},150`, 4)).join(""));
  // three speed-bump icons, dim to gray
  const bumps = [["SSID", "hide SSID"], ["PING", "WAN pings"], ["MAC", "allowlist"]];
  bumps.forEach(([g, t], k) => {
    // boxed, not floating words: the right half read dead (review 2026-12-30).
    // Each bump is a card; the ✕ stamps in when the narration calls them bumps.
    body += K.el(`bmp27-${k}`, `left:${1010 + k * 280}px;top:330px;width:250px;height:230px;border:4px solid ${RULE};border-radius:12px;opacity:0`, `
      <div style="text-align:center;padding-top:38px">
        <div class="bmp27g" style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:40px;color:${INK};letter-spacing:.06em">${g}</div>
        <div class="bmp27g" style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};margin-top:10px">${t}</div>
        <svg id="bx27-${k}" class="dr" style="position:absolute;left:98px;top:120px;width:56px;height:56px;overflow:visible" viewBox="0 0 56 56"><path d="M8,8 L48,48 M48,8 L8,48" pathLength="1" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/></svg>
      </div>`);
  });
  body += K.el("bhd27", "left:1010px;top:256px;width:780px;opacity:0", `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.14em;text-transform:uppercase;color:${MUT}">what the forums sold as security</div>`);
  // the wall earns a label: it is the counter-argument, it was unlabeled
  body += K.CAPTION("wlab27", "left:190px;top:690px;opacity:0", "closed to everyone outside");
  body += K.chipHTML("spoof27", "left:1130px;top:600px;opacity:0", "spoofable", { fs: 26 });
  // packet ticks knocking and bouncing off the wall
  for (let k = 0; k < 3; k++)
    body += K.el(`pkt27-${k}`, `left:250px;top:180px;width:34px;height:34px;opacity:0`,
      `<svg width="34" height="34" viewBox="0 0 34 34" style="overflow:visible"><path class="dr" d="M5,17 L13,25 L29,9" pathLength="1" fill="none" stroke="${MUT}" stroke-width="5" stroke-linecap="round"/></svg>`);
  let js = K.popIn("#fw27", q("g027", 0), 0.4) + K.fadeIn("#strikerow", q("g027", 0) + 0.5) + strikeIn("st27", q("g027", 0) + 1.0, 0.35) + "\n";
  const c = k => q("g027", Math.min(k, last("g027")));
  js += K.fadeIn("#bhd27", c(1), 0.3) + "\n";
  for (let k = 0; k < 3; k++) js += K.fadeUp(`#bmp27-${k}`, c(k + 1), 0.35) + "\n";
  js += K.fadeIn("#wlab27", q("g027", 0) + 1.4, 0.4) + "\n";
  // speed bumps dim to gray on "speed bumps"
  js += `tl.to("#bmp27-0 .bmp27g, #bmp27-1 .bmp27g, #bmp27-2 .bmp27g",{color:"${MUT}",opacity:.55,duration:0.5,immediateRender:false},${c(4).toFixed(2)});
tl.to("#bmp27-0, #bmp27-1, #bmp27-2",{borderColor:${JSON.stringify(RULE)},opacity:.8,duration:0.5,immediateRender:false},${c(4).toFixed(2)});\n`;
  for (let k = 0; k < 3; k++) js += K.draw(`#bx27-${k} path`, c(4) + 0.15 + k * 0.18, 0.3) + "\n";
  js += K.popIn("#spoof27", c(4) + 0.4) + "\n";
  // idle tail: packets knock and bounce
  js += `tl.set("#wall27 path",{strokeDashoffset:0},0);\n`;
  for (let k = 0; k < 3; k++) {
    const t0 = c(5) + 0.6 + k * 0.7;
    js += K.fadeIn(`#pkt27-${k}`, t0, 0.15) + `tl.fromTo("#pkt27-${k}",{y:0},{y:250,duration:0.4,ease:"power2.in",immediateRender:false},${(t0 + 0.2).toFixed(2)});
tl.to("#pkt27-${k}",{y:226,rotation:14,duration:0.3,ease:"power1.out",immediateRender:false},${(t0 + 0.62).toFixed(2)});
tl.to("#pkt27-${k}",{opacity:0,duration:0.3,immediateRender:false},${(t0 + 1.0).toFixed(2)});\n`;
  }
  js += K.loop(D, "#fw27", c(5) + 1.8, 1.5, { scale: 1.025 }, "sine.inOut");
  js += K.drift(D);
  return { body, js };
};

// g028 lens from the Model node (same stack geometry as g011)
SCENES.g028 = D => {
  // Rows were narrowed to 1000 (kit opts.w) so the lens has a lane at the
  // right. At cx=1140,cy=520,R=300 the lens sat ON the middle rows (review
  // 2026-12-30: "the lens covers the row text"). Now rows span 360..1360 and
  // the lens sits beside the lit Model row (row 2 centre y=536).
  const r = K.stackNodes("st28", { w: 1000 });
  let body = r.body; let js = r.js;
  // node 2 (Model) lit this visit; leader from it
  js += K.nodeLight("st28", 2, 0.1, 0.4) + "\n";
  const cx = 1650, cy = 536, R = 250;
  body += K.svg("lead28", "left:1362px;top:516px;width:66px;height:34px", "0 0 66 34", K.P("M0,20 C24,20 40,16 58,16", 3));
  body += K.el("lens28", `left:${cx - R}px;top:${cy - R}px;width:${R * 2}px;height:${R * 2}px;border-radius:50%;border:5px solid ${INK};background:${BG};overflow:hidden;box-shadow:0 16px 52px rgba(0,0,0,.28)`,
    `<svg style="position:absolute;left:36px;top:70px;width:190px;height:220px;overflow:visible;color:${INK}" viewBox="0 0 190 220">
       ${K.P("M30,40 L160,40 L160,190 C160,200 152,208 142,208 L48,208 C38,208 30,200 30,190 Z", 5)}
       ${K.P("M30,40 L30,16 L160,16 L160,40", 4)}
       <rect id="ld28" x="34" y="200" width="122" height="0" fill="${ACCS}"/>
     </svg>
     <svg style="position:absolute;left:250px;top:110px;width:190px;height:170px;overflow:visible;color:${INK}" viewBox="0 0 190 170">
       ${K.P("M46,132 C28,124 24,92 40,80 C36,62 60,52 76,60 C88,46 116,48 124,66 C144,70 152,96 138,112 C144,126 132,140 116,142 C110,152 88,156 76,148 C62,156 48,148 46,132 Z", 4)}
       ${K.P("M94,64 C90,92 100,118 94,144", 3)}
     </svg>
     <svg id="api28" style="position:absolute;left:120px;top:330px;width:340px;height:90px;overflow:visible;color:${MUT}" viewBox="0 0 340 90">
       ${K.P("M10,20 L250,20 L320,70", 4)}
       <text x="150" y="80" font-family="PlexMono,monospace" font-size="22" fill="currentColor">/v1/chat</text>
     </svg>`);
  js += `tl.fromTo("#lens28",{opacity:0,scale:.14,transformOrigin:"0% 50%"},{opacity:1,scale:1,transformOrigin:"0% 50%",duration:0.55,ease:"power3.out",immediateRender:true},0.12);
tl.fromTo("#lead28 path",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.35,immediateRender:false},0.12);\n`;
  // engine cylinder loads: fill climbs on "engine"
  js += `tl.to("#ld28",{attr:{height:156,y:44},duration:${(q("g028", 1) + 0.8).toFixed(2)},ease:"power1.inOut",immediateRender:false},0.35);\n`;
  // the four edge dots must run (they ship opacity:0 and nothing referenced
  // them - frames sweep 2026-12-30): requests keep flowing between layers
  for (let k = 0; k < 4; k++) js += K.dotLoop("st28", k, 0.6 + k * 0.35, 1.5) + "\n";
  js += K.draw("#api28 path", q("g028", 2), 0.5) + `tl.fromTo("#api28 text",{opacity:0},{opacity:1,duration:0.3,immediateRender:false},${(q("g028", 2) + 0.4).toFixed(2)});\n`;
  js += K.fadeOut("#lens28", D - 0.9, 0.45) + K.fadeOut("#lead28", D - 0.9, 0.45);
  return { body, js };
};

// g029 rendered recipe page
SCENES.g029 = D => {
  let body = paper();
  body += K.el("page29", "left:300px;top:150px;width:1320px;height:760px;background:" + BG + ";border:5px solid " + INK + ";border-radius:14px;box-shadow:0 16px 52px rgba(0,0,0,.25);overflow:hidden",
    `<div style="padding:24px 40px;border-bottom:3px solid ${RULE}">
       <div id="url29" style="font-family:'PlexMono',monospace;font-size:28px;color:${INK};background:${BG};border:2px solid ${RULE};border-radius:999px;padding:10px 26px;display:inline-block;opacity:0">build.nvidia.com/spark/vllm/advanced</div>
     </div>
     <div style="padding:40px 56px">
       <div id="h29" style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:58px;color:${INK};opacity:0">Run vLLM on DGX Spark</div>
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT};margin-top:14px;opacity:0" id="h29s">the published recipe for this exact box</div>
       <svg id="whale29" style="margin-top:34px;width:110px;height:78px;overflow:visible;color:${INK};opacity:0" viewBox="0 0 110 78">
         ${K.P("M8,40 C20,18 60,10 84,20 C96,24 102,32 102,40 C102,54 84,64 56,64 C30,64 8,54 8,40 Z", 4)}
         ${K.P("M84,26 L100,14 M100,14 L100,30 M100,14 L86,10", 3)}
         ${[30, 46, 62].map(x => `<circle cx="${x}" cy="40" r="3.4" fill="currentColor"/>`).join("")}
       </svg>
       <div id="pull29" style="margin-top:30px;font-family:'PlexMono',monospace;font-size:28px;color:${INK};opacity:0">docker pull nvcr.io/nvidia/vllm:25.12-py3</div>
     </div>`);
  body += renderedTag("tag29", "left:1480px;top:120px");
  let js = K.fadeUp("#page29", 0.15, 0.45);
  const c = k => q("g029", Math.min(k, last("g029")));
  js += K.fadeIn("#h29", 0.6) + K.fadeIn("#h29s", 0.85) + "\n";
  js += K.fadeIn("#whale29", c(0) + 0.1, 0.3) + "\n";
  // URL legible for 2s on cue 2: ring it once
  js += K.fadeIn("#url29", c(1) - 0.3, 0.25) + `tl.fromTo("#url29",{borderColor:"${RULE}"},{borderColor:"${ACC}",duration:0.25,immediateRender:false},${c(1).toFixed(2)});
tl.to("#url29",{borderColor:"${RULE}",duration:0.4,immediateRender:false},${(c(1) + 2.0).toFixed(2)});\n`;
  js += K.draw("#whale29 path", c(1) + 0.3, 0.5) + "\n";
  js += K.fadeIn("#pull29", c(2), 0.1) + `tl.fromTo("#pull29",{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:0.9,ease:"none",immediateRender:false},${(c(2) + 0.1).toFixed(2)});\n`;
  js += K.loop(D, "#whale29", c(2) + 1.2, 1.7, { y: -5 }, "sine.inOut");
  return { body, js };
};

// shared launcher terminal (lines verbatim from the capture; KEY never expanded)
function launcherLines() {
  return [
    { text: "#!/usr/bin/env bash", t: 0.2, dim: true },
    { text: "set -euo pipefail", t: 0.32, dim: true },
    { text: 'NAME="vllm-spark-128gb-qwen38-flash-next"', t: 0.5 },
    { text: "PORT=8000", t: 0.62, dim: true },
    { text: 'API_KEY_FILE="$HOME/.vllm_api_key"', t: 0.74, dim: true },
    { text: 'API_KEY="$(<"${API_KEY_FILE}")"   # REDACTED', t: 0.86, dim: true },
    { text: "docker run -d \\", t: 1.1, bold: true },
    { text: '  --name "${NAME}" \\', t: 1.3, dim: true },
    { text: "  --max-model-len 262144 \\", t: 1.55 },
    { text: "  --kv-cache-dtype fp8 \\", t: 1.8 },
    { text: "  --gpu-memory-utilization 0.8 \\", t: 2.05 },
    { text: "  --max-num-seqs 8", t: 2.3 },
  ];
}

// g030 launcher flags + memory split bar
SCENES.g030 = D => {
  let body = paper();
  const t = K.terminal("lz30", { x: 150, y: 160, w: 1160, h: 700, title: "run-vllm.sh", chip: "real", fs: 26, lines: launcherLines() });
  body += t.body; let js = t.js;
  // the chip sat at top:830 inside the card's bottom border (y=860) and over
  // the --max-num-seqs line (review 2026-12-30). It belongs under the card.
  body += realTag("rt30", "run-vllm.sh on screen, Virinchi", "left:150px;top:884px");
  // memory split bar: weights / cache / OS slack to 121
  body += K.el("mbar30", "left:1390px;top:230px;width:380px;opacity:0",
    `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};letter-spacing:.1em;margin-bottom:16px">121 GiB, ONE POOL</div>
     <div style="display:flex;height:320px;border:4px solid ${INK};border-radius:10px;overflow:hidden">
       <div id="seg30-w" style="width:0%;background:${INK}"></div>
       <div id="seg30-c" style="width:0%;background:${ACCS};border-left:3px solid ${INK}"></div>
        <div id="seg30-o" style="width:0%;background:${RULE}"></div>
     </div>
     <div style="display:flex;gap:18px;margin-top:14px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT}">
       <span><span style="display:inline-block;width:14px;height:14px;background:${INK};border-radius:3px;margin-right:6px;vertical-align:-1px"></span>weights</span>
       <span><span style="display:inline-block;width:14px;height:14px;background:${ACCS};border:2px solid ${ACC};border-radius:3px;margin-right:6px;vertical-align:-1px"></span>cache</span>
        <span><span style="display:inline-block;width:14px;height:14px;background:${RULE};border:2px solid ${MUT};border-radius:3px;margin-right:6px;vertical-align:-1px"></span>OS slack</span></div>`);
  const c = k => q("g030", Math.min(k, last("g030")));
  js += K.fadeUp("#mbar30", c(0), 0.5) + K.fadeIn("#rt30", c(0) + 0.8) + "\n";
  // flags highlight once on their cues
  js += `tl.to("#lz30-l8",{color:"${ACC}",duration:0.2,immediateRender:false},${c(1).toFixed(2)});
tl.to("#lz30-l8",{color:"${BG}",duration:0.5,immediateRender:false},${(c(1) + 1.0).toFixed(2)});\n`;
  js += `tl.to("#lz30-l9, #lz30-l10",{color:"${ACC}",duration:0.2,immediateRender:false},${c(3).toFixed(2)});
tl.to("#lz30-l9, #lz30-l10",{color:"${BG}",duration:0.5,immediateRender:false},${(c(3) + 1.1).toFixed(2)});\n`;
  // split fills: 70/29/2-ish to match 70.32 GiB weights of the real log
  js += `tl.to("#seg30-w",{width:"58%",duration:0.8,ease:"power2.out",immediateRender:false},${(c(2) + 0.2).toFixed(2)});
tl.to("#seg30-c",{width:"27%",duration:0.7,ease:"power2.out",immediateRender:false},${(c(3) + 0.3).toFixed(2)});
tl.to("#seg30-o",{width:"15%",duration:0.5,ease:"power2.out",immediateRender:false},${(c(4) + 0.3).toFixed(2)});\n`;
  // idle: boundary breathes + gentle output scroll illusion via caret flicker on last line
  js += K.loop(D, "#seg30-c", c(4) + 1.2, 1.9, { width: "28%" }, "sine.inOut");
  js += K.loop(D, "#lz30-l11", c(4) + 1.5, 1.05, { opacity: 0.65 }, "steps(2)");
  js += K.drift(D);
  return { body, js };
};

// g031 speculative decode: brain drafts ghosts, verifier ticks 3 + redraws 1
SCENES.g031 = D => {
  let body = paper();
  body += K.svg("brain31", "left:200px;top:330px;width:300px;height:250px;color:" + INK, "0 0 300 250",
    K.P("M80,190 C46,176 40,112 68,90 C60,50 108,32 136,46 C160,16 216,20 232,56 C272,64 286,112 260,144 C272,172 248,204 216,208 C204,228 164,236 140,222 C112,236 88,224 80,190 Z", 5) +
    K.P("M150,50 C142,102 162,152 150,208", 3));
  // four ghost token slots
  for (let k = 0; k < 4; k++)
    body += K.el(`g31-${k}`, `left:${640 + k * 170}px;top:360px;width:130px;height:96px;border:4px dashed ${MUT};border-radius:10px;opacity:0`,
      `<div id="gt31-${k}" style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:34px;color:${MUT};text-align:center;line-height:88px">?</div>`);
  // verifier: tick frame
  body += K.svg("v31", "left:1400px;top:300px;width:300px;height:220px;color:" + INK, "0 0 300 220",
    K.RECT(null, 30, 20, 240, 180, 12, 5) + `<path id="vt31" class="dr" d="M80,116 L130,166 L230,64" pathLength="1" fill="none" stroke="${ACC}" stroke-width="10" stroke-linecap="round" opacity="0"/>`);
  // speed arrow lengthens
  body += K.svg("sp31", "left:220px;top:700px;width:90px;height:70px;color:" + MUT, "0 0 90 70", K.P("M10,36 L70,36", 6) + K.P("M52,18 L74,36 L52,54", 6));
  body += K.el("speed31", "left:330px;top:718px;width:0px;height:12px;border-radius:6px;background:" + INK + ";opacity:0", "");
  body += K.CAPTION("cap31", "left:330px;top:760px;opacity:0", "the speedup");
  let js = K.draw("#brain31 path", 0.15, 0.7);
  const c0 = q("g031", 0);
  for (let k = 0; k < 4; k++) js += K.fadeUp(`#g31-${k}`, c0 + 0.15 + k * 0.16, 0.25) + "\n";
  const c1 = q("g031", 1);
  js += K.draw("#v31 rect", c1, 0.35) + `tl.to("#vt31",{opacity:1,duration:0.01,immediateRender:false},${(c1 + 0.3).toFixed(2)});
tl.fromTo("#vt31",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.4,ease:"power2.out",immediateRender:false},${(c1 + 0.3).toFixed(2)});\n`;
  // three accepted, one redrawn (ghost 3 blanks and refills once)
  for (let k = 0; k < 3; k++) js += `tl.to("#gt31-${k}",{color:"${INK}",duration:0.01,immediateRender:false},${(c1 + 0.5 + k * 0.12).toFixed(2)});tl.to("#g31-${k}",{borderColor:"${INK}",duration:0.01,immediateRender:false},${(c1 + 0.5 + k * 0.12).toFixed(2)});\n`;
  js += `tl.to("#gt31-3",{opacity:0,duration:0.15,immediateRender:false},${(c1 + 0.8).toFixed(2)});
tl.fromTo("#gt31-3",{opacity:0},{opacity:1,duration:0.2,immediateRender:false},${(c1 + 1.1).toFixed(2)});\n`;
  // accent once: the accepted run — arrow grows on cue 3
  const c2 = q("g031", 2);
  js += K.fadeIn("#speed31", c2, 0.1) + K.fadeIn("#cap31", c2 + 0.5) + `tl.to("#speed31",{width:620,duration:0.9,ease:"power3.out",immediateRender:false},${c2.toFixed(2)});\n`;
  // the loop: whole cycle repeats once (ghosts blank, verifier rechecks)
  const L0 = c2 + 1.4, cyc = (D - L0 - 0.8) / 2;
  js += `tl.to("#g31-0,#g31-1,#g31-2,#g31-3",{opacity:0,duration:0.25,immediateRender:false},${L0.toFixed(2)});
tl.to("#g31-0,#g31-1,#g31-2,#g31-3",{opacity:1,duration:0.3,stagger:0.08,immediateRender:false},${(L0 + cyc * 0.45).toFixed(2)});
tl.to("#vt31",{opacity:0,duration:0.2,immediateRender:false},${L0.toFixed(2)});
tl.to("#vt31",{opacity:1,duration:0.2,immediateRender:false},${(L0 + cyc * 0.6).toFixed(2)});
tl.to("#g31-0,#g31-1,#g31-2,#g31-3",{opacity:0,duration:0.25,immediateRender:false},${(L0 + cyc).toFixed(2)});
tl.to("#g31-0,#g31-1,#g31-2,#g31-3",{opacity:1,duration:0.3,stagger:0.08,immediateRender:false},${(L0 + cyc * 1.45).toFixed(2)});
tl.to("#vt31",{opacity:0,duration:0.2,immediateRender:false},${(L0 + cyc).toFixed(2)});
tl.to("#vt31",{opacity:1,duration:0.2,immediateRender:false},${(L0 + cyc * 1.6).toFixed(2)});\n`;
  return { body, js };
};

// g032 launcher again + 8-slot queue bar
SCENES.g032 = D => {
  let body = paper();
  const t = K.terminal("lz32", { x: 150, y: 110, w: 1160, h: 700, title: "run-vllm.sh", chip: "real", fs: 25, lines: launcherLines() });
  body += t.body; let js = t.js;
  // eight request slots. The launcher card runs 110-810, so the row lives under
  // it (was top:770: the MUT label sat on the cream card, 1.93:1, gate fail;
  // review 2026-12-30)
  body += K.el("q32", "left:150px;top:850px;width:1600px;opacity:0",
    `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};letter-spacing:.1em;margin-bottom:14px">CONCURRENT REQUESTS</div>
     <div style="display:flex;gap:34px">${Array.from({ length: 8 }, (_, i) => `<div id="slot32-${i}" style="width:92px;height:92px;border:4px solid ${MUT};border-radius:50%"></div>`).join("")}</div>`);
  const c = k => q("g032", Math.min(k, last("g032")));
  js += `tl.to("#lz32-l11",{color:"${ACC}",duration:0.2,immediateRender:false},${c(2).toFixed(2)});
tl.to("#lz32-l11",{color:"${BG}",duration:0.5,immediateRender:false},${(c(2) + 1.0).toFixed(2)});\n`;
  js += K.fadeUp("#q32", c(3) - 0.4, 0.4) + "\n";
  for (let i = 0; i < 8; i++)
    js += `tl.to("#slot32-${i}",{background:"${ACC}",borderColor:"${ACC}",duration:0.14,immediateRender:false},${(c(3) + 0.2 + i * 0.1).toFixed(2)});\n`;
  // idle: lit slots tick over like a served queue (one dims/refills in rotation)
  const t0 = c(3) + 1.4;
  for (let i = 0; i < 8; i++)
    js += K.loop(D, `#slot32-${i}`, t0 + i * 0.35, 1.4, { boxShadow: "0 0 0 6px " + ACCS }, "sine.inOut");
  return { body, js };
};

// g033 self-demonstrating disconnect demo (rendered chip; this IS the demo)
SCENES.g033 = D => {
  let body = paper();
  body += renderedTag("tag33", "left:1560px;top:110px");
  // Sync panel mock
  body += K.el("sync33", "left:180px;top:200px;width:700px;height:330px;background:" + BG + ";border:5px solid " + INK + ";border-radius:14px;box-shadow:0 16px 52px rgba(0,0,0,.25)",
    `<div style="padding:16px 26px;border-bottom:3px solid ${RULE};font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.12em;color:${MUT}">SYNC</div>
     <div style="display:flex;align-items:center;gap:30px;padding:44px 46px">
       <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:30px;color:${INK}">DEVICE-A</span>
       <svg id="lnk33" width="180" height="60" viewBox="0 0 180 60" style="overflow:visible"><path id="lnk33-p" class="dr" d="M4,30 L176,30" pathLength="1" fill="none" stroke="${ACC}" stroke-width="6" stroke-linecap="round"/><circle id="lnk33-d" cx="90" cy="30" r="10" fill="${ACC}"/></svg>
       <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:30px;color:${INK}">DEVICE-B</span>
     </div>
     <div id="d33" style="position:absolute;left:46px;bottom:26px;border:4px solid ${INK};border-radius:8px;padding:6px 18px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};transform:rotate(-3deg);opacity:0">DISCONNECTED</div>`);
  // docker ps panel that redraws empty. K.terminal returns {body, js}: the old
  // `body += K.terminal(...)` stringified the object ([object Object] in the
  // built part, panel invisible) and dropped its line-reveal JS (tweenlint
  // GHOST on ps33-l2/l3, 2026-12-30 fix round).
  const t33 = K.terminal("ps33", { x: 1000, y: 200, w: 760, h: 330, title: "docker ps", chip: "rendered", fs: 25, dark: false,
    lines: [
      { text: "$ docker ps", t: 0.4 },
      { text: "NAMES                      STATUS", t: 0.8, dim: true },
      { text: "vllm-spark-128gb-...       Up 9 days", t: 1.2, id: "row" },
      { text: "(no containers running)", t: 900, hi: true, bold: true },
    ] });
  body += t33.body;
  body += `<div id="ps33-x" style="position:absolute;left:1040px;top:402px;width:660px;height:4px;background:${INK};border-radius:2px;opacity:0"></div>`;
  // coffin timer card
  body += K.svg("cof33", "left:820px;top:600px;width:300px;height:290px;color:" + INK + ";opacity:0", "0 0 300 290",
    K.P("M60,40 L150,10 L240,40 L240,250 L60,250 Z", 5) +
    K.P("M150,90 L150,170", 5) + K.P("M110,120 L190,120", 5) +
    `<line id="sec33" x1="150" y1="170" x2="150" y2="216" stroke="${ACC}" stroke-width="5" stroke-linecap="round" style="transform-origin:150px 170px"/>`);
  body += K.CAPTION("cap33", "left:1170px;top:690px;opacity:0", "session life expectancy");
  let js = t33.js + "\n" + K.fadeUp("#sync33", 0.2, 0.45) + K.draw("#lnk33-p", 0.5, 0.3) + "\n";
  const c = k => q("g033", Math.min(k, last("g033")));
  // link dot lives, then dies on cue
  js += K.loop(D, "#lnk33-d", 0.7, 0.8, { attr: { r: 13 } }, "sine.inOut");
  js += `tl.to("#lnk33-d",{opacity:0,duration:0.25,immediateRender:false},${c(0).toFixed(2)});
tl.to("#lnk33-p",{stroke:"${RULE}",duration:0.3,immediateRender:false},${c(0).toFixed(2)});\n`;
  js += K.stampIn("#d33", c(0) + 0.3, -3) + "\n";
  // docker ps row struck on "not there"
  js += `tl.fromTo("#ps33-x",{opacity:1,clipPath:"inset(0 100% 0 0)"},{opacity:1,clipPath:"inset(0 0% 0 0)",duration:0.3,ease:"power2.in",immediateRender:false},${c(1).toFixed(2)});
tl.to("#ps33-l2",{opacity:0,duration:0.3,immediateRender:false},${(c(1) + 0.45).toFixed(2)});\n`;
  // the empty row is the one accent
  js += `tl.fromTo("#ps33-l3",{opacity:0},{opacity:1,duration:0.25,immediateRender:false},${(c(1) + 0.8).toFixed(2)});\n`;
  // coffin in on cue 3, second hand ticks (idle)
  js += K.fadeUp("#cof33", c(2), 0.5) + K.fadeIn("#cap33", c(2) + 0.4) + "\n";
  js += K.loop(D, "#sec33", c(2) + 0.6, 1.0, { rotate: 360, svgOrigin: "150 170" }, "steps(12)");
  js += K.drift(D);
  return { body, js };
};
