// b44: g044-g053 (publish bypass, honest rows, missed installs, garages tunnel, tailnet status, hang, timeout-vs-refused, verify trio, key expiry, hotspot)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, paper, renderedTag, realTag } from "../components/ctx.mjs";

export const SCENES = {};

// g044 two paths: -p publish bypasses the wall (muted, crossed), host networking goes through it (lit)
SCENES.g044 = D => {
  let body = paper();
  // the wall
  body += K.svg("wall44", "left:860px;top:180px;width:60px;height:720px;color:" + INK, "0 0 60 720",
    K.RECT(null, 8, 10, 44, 700, 6, 6));
  body += K.svg("app44", "left:220px;top:300px;width:230px;height:190px;color:" + INK, "0 0 230 190",
    K.RECT(null, 20, 20, 190, 150, 12, 5) + K.P("M60,80 L100,110 L170,60", 5));
  body += K.svg("net44", "left:1430px;top:320px;width:220px;height:160px;color:" + INK, "0 0 220 160",
    K.CIRC(null, 110, 80, 62, 5) + K.P("M48,80 L172,80", 3) + K.P("M110,18 C86,54 86,106 110,142", 3) + K.P("M110,18 C134,54 134,106 110,142", 3));
  // top path: -p publish, over the wall (muted), crossed once
  body += K.svg("pTop", "left:430px;top:200px;width:450px;height:170px;color:" + MUT, "0 0 450 170",
    K.P("M10,150 C160,150 180,20 440,20", 4));
  body += K.chipHTML("pub44", "left:470px;top:170px;opacity:0", "docker run -p 8000:8000", { fs: 24, mono: true });
  body += K.svg("x44", "left:830px;top:170px;width:120px;height:120px;color:" + MUT + ";opacity:0", "0 0 120 120",
    K.P("M20,20 L100,100", 7) + K.P("M100,20 L20,100", 7));
  // bottom path: host networking through ufw (solid), dots travel (the accent once)
  body += K.svg("pBot", "left:430px;top:560px;width:1020px;height:130px;color:" + INK, "0 0 1020 130",
    K.P("M10,70 L1010,70", 6) +
    `<circle id="pd44-0" cx="10" cy="70" r="11" fill="${ACC}"/><circle id="pd44-1" cx="10" cy="70" r="11" fill="${ACC}" opacity="0"/>`);
  body += K.chipHTML("host44", "left:470px;top:640px;opacity:0", "--network host: every packet meets ufw", { fs: 24, mono: true });
  // the three players named once (review: the globe never had a label)
  body += K.CAPTION("wlab44", "left:852px;top:906px;opacity:0", "the wall (ufw)", 26);
  body += K.CAPTION("glab44", "left:1420px;top:500px;opacity:0", "the whole LAN", 26);
  let js = K.draw("#app44 path, #app44 rect", 0.15, 0.4) + K.draw("#net44 path, #net44 circle", 0.35, 0.4) + K.draw("#wall44 rect", 0.3, 0.5) + "\n";
  const c = k => q("g044", Math.min(k, last("g044")));
  js += K.fadeIn("#wlab44", 0.7) + K.fadeIn("#glab44", 0.9) + "\n";
  js += K.fadeUp("#pTop", c(0) - 0.2, 0.35) + K.draw("#pTop path", c(0) - 0.2, 0.45) + K.popIn("#pub44", c(0) + 0.3) + "\n";
  js += K.fadeIn("#x44", c(1), 0.1) + K.draw("#x44 path", c(1), 0.35) + "\n";
  js += K.fadeUp("#pBot", c(0) + 0.2, 0.35) + K.draw("#pBot path", c(0) + 0.2, 0.5) + K.popIn("#host44", c(0) + 0.7) + "\n";
  // dots travel the lit path (accent once): continuous until the beat ends
  js += `tl.to("#pd44-1",{opacity:1,duration:0.01,immediateRender:false},${(c(2) + 0.2).toFixed(2)});\n`;
  js += K.loop(D, "#pd44-0", c(0) + 0.9, 1.7, { x: 990 }, "none");
  js += K.loop(D, "#pd44-1", c(2) + 0.3, 1.7, { x: 990 }, "none");
  return { body, js };
};

// g045 the honest rows: bind + cmdline key, equal stamp weight to the wins
SCENES.g045 = D => {
  let body = paper();
  body += K.EYEBROW("ey45", "left:160px;top:120px", "two things still open");
  // row A: 0.0.0.0 bind with a socket fan
  body += K.el("rowA", "left:160px;top:230px;width:1600px;height:270px;border:5px solid " + INK + ";border-radius:14px;background:" + BG + ";opacity:0",
    `<div style="display:flex;align-items:center;gap:34px;padding:26px 40px;height:100%">
       <svg id="fan45" width="190" height="190" viewBox="0 0 190 190" style="width:190px;height:190px;overflow:visible;color:${INK}">
         ${K.CIRC(null, 95, 95, 26, 5)}
         ${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const r = a * Math.PI / 180; return `<line x1="${95 + 34 * Math.cos(r)}" y1="${95 + 34 * Math.sin(r)}" x2="${95 + 82 * Math.cos(r)}" y2="${95 + 82 * Math.sin(r)}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`; }).join("")}
       </svg>
       <div>
         <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:52px;color:${INK}">binds every interface</div>
         <div style="font-family:'PlexMono',monospace;font-size:30px;color:${MUT};margin-top:8px">0.0.0.0:8000</div>
       </div>
     </div>`);
  // row B: ps row mock (RENDERED), key REDACTED
  body += K.el("rowB", "left:160px;top:560px;width:1600px;height:270px;border:5px solid " + INK + ";border-radius:14px;background:" + BG + ";opacity:0",
    `<div style="display:flex;align-items:center;gap:34px;padding:26px 40px;height:100%">
       <svg id="key45b" width="190" height="190" viewBox="0 0 190 190" style="width:190px;height:190px;overflow:visible;color:${INK}">
         ${K.CIRC(null, 66, 95, 30, 5)}${K.P("M94,95 L168,95", 5)}${K.P("M132,95 L132,120", 5)}${K.P("M152,95 L152,116", 5)}
       </svg>
       <div>
         <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:52px;color:${INK}">the key sits in the command line</div>
         <div style="font-family:'PlexMono',monospace;font-size:28px;color:${MUT};margin-top:8px">ps aux | grep vllm   --api-key REDACTED</div>
       </div>
       <span style="margin-left:auto;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.1em;text-transform:uppercase;color:${K.ONACC};background:${ACCS};border:2px solid ${ACC};border-radius:999px;padding:4px 15px">rendered</span>
     </div>`);
  body += K.chipHTML("fix45", "left:160px;top:880px;opacity:0", "next patch: environment variable", { fs: 30, bg: INK, fg: BG, border: INK });
  let js = K.fadeIn("#ey45", 0.15);
  const c = k => q("g045", Math.min(k, last("g045")));
  // icon shapes wired to a draw: unwired .dr net-forced as a stray dash (review g045a)
  js += K.fadeUp("#rowA", c(1), 0.5) + K.draw("#fan45 circle, #fan45 path", c(1) + 0.5, 0.3) + "\n";
  js += K.fadeUp("#rowB", c(2), 0.5) + K.draw("#key45b circle, #key45b path", c(2) + 0.5, 0.4) + "\n";
  // the two row heads share one accent moment, equal to the win accents
  js += `tl.to("#rowA div > div > div",{color:"${ACC}",duration:0.3,immediateRender:false},${c(1).toFixed(2)});
tl.to("#rowA div > div > div",{color:"${INK}",duration:0.6,immediateRender:false},${(c(1) + 1.2).toFixed(2)});\n`;
  js += `tl.to("#rowB > div > div > div",{color:"${ACC}",duration:0.3,immediateRender:false},${c(2).toFixed(2)});
tl.to("#rowB > div > div > div",{color:"${INK}",duration:0.6,immediateRender:false},${(c(2) + 1.2).toFixed(2)});\n`;
  js += K.popIn("#fix45", c(4), 0.4) + "\n";
  // idle: the socket fan rotates (honest rows never sit frozen)
  js += K.loop(D, "#fan45 line", c(1) + 1.0, 2.6, { opacity: 0.55 }, "sine.inOut");
  js += `tl.to("#fan45",{rotation:90,svgOrigin:"95 95",duration:14,repeat:999,ease:"none",immediateRender:false},${(c(1) + 1.0).toFixed(2)});\n`;
  return { body, js };
};

// g046 two gray cards at the win type floor, ranking line
SCENES.g046 = D => {
  let body = paper();
  const cards = [["fail2ban", " ", "did not install"], ["unattended", "upgrades", "did not install"]];
  cards.forEach(([n, n2, t], k) => {
    body += K.el(`gc46-${k}`, `left:${210 + k * 780}px;top:210px;width:720px;height:520px;border:6px solid ${MUT};border-radius:18px;background:${BG};opacity:0`,
      `<div style="padding:44px 50px">
         <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:92px;color:${INK}">${n}</div>
         <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:52px;color:${INK};margin-top:-14px">${n2}</div>
         <div style="margin-top:34px"><span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};background:${BG};border:3px solid ${MUT};border-radius:999px;padding:9px 24px">${t}</span></div>
         <div style="font-family:'PlexMono',monospace;font-size:28px;color:${MUT};margin-top:36px">$ systemctl is-active ${n === "fail2ban" ? "fail2ban" : "unattended-upgrades"}<br/>inactive</div>
       </div>`);
  });
  body += K.el("rank46", "left:210px;top:800px;opacity:0",
    `<div style="position:relative;display:inline-block"><span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:40px;color:${INK}">last two priorities, not my first four</span><span id="rk46" style="position:absolute;left:0;right:0;bottom:-10px;height:6px;background:${ACC};border-radius:3px;opacity:0;transform-origin:left"></span></div>`);
  body += realTag("rt46", "systemctl is-active lines, Virinchi", "left:210px;top:880px");
  let js = "";
  const c = k => q("g046", Math.min(k, last("g046")));
  js += K.fadeUp("#gc46-0", c(1), 0.5) + "\n";
  js += K.fadeUp("#gc46-1", c(2), 0.5) + "\n";
  js += K.fadeIn("#rank46", c(3), 0.4) + `tl.fromTo("#rk46",{opacity:1,scaleX:0},{opacity:1,scaleX:1,duration:0.5,ease:"power2.out",immediateRender:false},${(c(3) + 0.4).toFixed(2)});\n`;
  js += K.fadeIn("#rt46", c(3) + 0.7) + "\n";
  // idle: cards sway a hair (never frozen), equal motion on both
  js += K.loop(D, "#gc46-0", c(2) + 1.0, 2.4, { y: -5 }, "sine.inOut");
  js += K.loop(D, "#gc46-1", c(2) + 1.6, 2.4, { y: -5 }, "sine.inOut");
  return { body, js };
};

// g047 two garages + one bored tunnel + one door with a key
SCENES.g047 = D => {
  let body = paper();
  const garage = (id, x, lab) => K.svg(id, `left:${x}px;top:300px;width:470px;height:400px;color:` + INK, "0 0 470 400",
    K.P("M30,140 L235,30 L440,140", 6) + K.P("M60,140 L60,380 L410,380 L410,140", 6) +
    K.RECT(null, 150, 210, 170, 170, 8, 5) + `<text x="235" y="428" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="30" fill="currentColor">${lab}</text>`);
  body += garage("g47a", 170, "THE SPARK");
  body += garage("g47b", 1290, "MY DEVICES");
  // tunnel bore between them
  body += K.svg("tun47", "left:620px;top:420px;width:690px;height:150px;color:" + INK + ";opacity:0", "0 0 690 150",
    K.P("M20,120 C60,20 180,10 345,10 C510,10 630,20 670,120", 5) +
    K.P("M20,120 L20,140 L670,140 L670,120", 5));
  // the single door + key chip (accent once). One svg, hidden until its beat:
  // the old bare RECT + empty second svg shared one id and the door sat on the
  // sheet from t=0 as a stray dash (review g047a)
  body += K.svg("door47", "left:940px;top:470px;width:60px;height:90px;color:" + INK + ";opacity:0", "0 0 60 90",
    K.RECT(null, 5, 5, 50, 80, 6, 5));
  body += K.svg("key47", "left:1010px;top:486px;width:110px;height:70px;color:" + INK + ";opacity:0", "0 0 110 70",
    K.CIRC(null, 26, 35, 18, 5) + K.P("M43,35 L98,35", 5) + K.P("M80,35 L80,52", 5) + K.P("M94,35 L94,48", 5));
  // 100.x tags + lock + absent port-forward bracket
  body += K.chipHTML("t47a", "left:250px;top:236px;opacity:0", "100.x", { fs: 24, mono: true });
  body += K.chipHTML("t47b", "left:1370px;top:236px;opacity:0", "100.x", { fs: 24, mono: true });
  body += K.svg("lock47", "left:866px;top:250px;width:80px;height:100px;color:" + INK + ";opacity:0", "0 0 80 100",
    K.RECT(null, 12, 42, 56, 48, 8, 5) + K.P("M24,42 L24,26 C24,10 56,10 56,26 L56,42", 5));
  body += K.svg("pf47", "left:640px;top:140px;width:340px;height:110px;color:" + MUT + ";opacity:0", "0 0 340 110",
    K.P("M40,20 L14,20 L14,90 L40,90", 4) + K.P("M300,20 L326,20 L326,90 L300,90", 4) +
    `<text x="170" y="66" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="26" fill="currentColor">no port forward</text>`);
  let js = "";
  const c = k => q("g047", Math.min(k, last("g047")));
  js += K.draw("#g47b path, #g47b rect", c(1), 0.5) + K.draw("#g47a path, #g47a rect", c(1) + 0.3, 0.5) + "\n";
  js += K.fadeIn("#tun47", c(0), 0.05) + K.draw("#tun47 path", c(0), 0.7) + "\n";
  js += K.fadeUp("#door47", c(0) + 0.2, 0.3) + K.draw("#door47 rect, #door47 circle", c(0) + 0.4, 0.4) + K.popIn("#key47", c(0) + 0.5, 0.35) + K.draw("#key47 circle, #key47 path", c(0) + 0.65, 0.4) + "\n";
  js += `tl.to("#key47 circle, #key47 path",{stroke:"${ACC}",duration:0.3,immediateRender:false},${(c(0) + 0.7).toFixed(2)});
tl.to("#key47 circle, #key47 path",{stroke:"currentColor",duration:0.7,immediateRender:false},${(c(0) + 1.5).toFixed(2)});\n`;
  js += K.popIn("#t47a", c(2), 0.3) + K.popIn("#t47b", c(2) + 0.25, 0.3) + "\n";
  js += K.popIn("#lock47", c(3), 0.35) + K.draw("#lock47 path, #lock47 rect", c(3) + 0.2, 0.35) + "\n";
  js += K.fadeIn("#pf47", c(4), 0.5) + "\n";
  js += K.loop(D, "#key47", c(0) + 2.2, 2.0, { rotate: 5 }, "sine.inOut");
  return { body, js };
};

// g048 real tailnet status capture; 100 column is the single accent
SCENES.g048 = D => {
  let body = paper();
  const t = K.terminal("ts48", { x: 210, y: 180, w: 1420, h: 560, title: "tailscale status", chip: "Spark side real", fs: 27,
    lines: [
      { text: "$ ip -4 addr show tailscale0 | grep inet", t: 0.25 },
      { text: "    inet 100.98.x.x/32 scope global tailscale0", t: 0.7, bold: true },
      { text: "$ tailscale status", t: 1.1 },
      { text: "100.98.x.x  virinci       raghav.s@   linux  -", t: 1.5 },
      { text: "100.86.x.x  travel-mac    raghav.s@   macOS  idle", t: 1.9, dim: true },
      { text: "100.92.x.x  phone         raghav.s@   iOS    idle", t: 2.3, dim: true },
    ] });
  body += t.body; let js = t.js;
  body += realTag("rt48", "Spark side real; Mac-side peers styled to match", "left:210px;top:780px");
  const c = k => q("g048", Math.min(k, last("g048")));
  js += K.fadeIn("#rt48", c(0) + 1.0) + "\n";
  // install -> rules -> status -> 100 column (accent once: the 100s light together)
  js += `tl.to("#ts48-l4, #ts48-l5",{opacity:1,color:"${ACC}",duration:0.25,immediateRender:false},${c(3).toFixed(2)});
tl.to("#ts48-l1",{color:"${ACC}",duration:0.25,immediateRender:false},${c(3).toFixed(2)});\n`;
  js += K.loop(D, "#ts48-l5", c(3) + 0.7, 1.35, { opacity: 0.65 }, "steps(2)");
  return { body, js };
};

// g049 the hung curl: spinner + clock, then the two causes, equal weight
SCENES.g049 = D => {
  let body = paper();
  const t = K.terminal("curl49", { x: 560, y: 150, w: 800, h: 300, title: "my mac", chip: "real feel", fs: 28,
    lines: [
      { text: "$ curl http://100.86.x.x:8000/v1/models", t: 0.25 },
      { text: "<hang>", t: 0.8, dim: true },
    ] });
  body += t.body; let js = t.js;
  // clear of the terminal card (x ends 1360, titlebar band 150-204): the old
  // position read as gray arcs sitting over the titlebar (review g049)
  body += K.el("spin49", "left:1420px;top:236px;width:40px;height:40px;opacity:0",
    `<svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="${MUT}" stroke-width="4" stroke-dasharray="24 70" stroke-linecap="round" style="transform-origin:20px 20px" id="sp49c"/></svg>`);
  body += K.svg("clk49", "left:1520px;top:216px;width:60px;height:60px;color:" + MUT + ";opacity:0", "0 0 60 60",
    K.CIRC(null, 30, 30, 24, 4) + `<line id="ch49" x1="30" y1="30" x2="30" y2="12" stroke="currentColor" stroke-width="4" stroke-linecap="round" style="transform-origin:30px 30px"/>`);
  // two cause cards, equal weight
  body += K.el("cA", "left:220px;top:540px;width:700px;height:330px;border:5px solid " + INK + ";border-radius:14px;background:" + BG + ";opacity:0",
    `<div style="padding:30px 38px">
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:40px;color:${INK}">the firewall row is missing</div>
       <svg width="620" height="150" viewBox="0 0 620 150" style="margin-top:20px;overflow:visible;color:${INK}">
         ${K.RECT(null, 10, 14, 600, 40, 6, 4)} ${K.RECT(null, 10, 96, 600, 40, 6, 4)}
         <rect x="10" y="55" width="600" height="40" rx="6" fill="none" stroke="${RULE}" stroke-width="4" stroke-dasharray="10 9"/>
         <text x="310" y="82" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="24" fill="${MUT}">no 8000 row</text>
       </svg>
     </div>`);
  body += K.el("cB", "left:1000px;top:540px;width:700px;height:330px;border:5px solid " + INK + ";border-radius:14px;background:" + BG + ";opacity:0",
    `<div style="padding:30px 38px">
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:40px;color:${INK}">the device is off the tailnet</div>
       <div style="display:flex;align-items:center;gap:26px;margin-top:30px">
         <span style="font-family:'PlexMono',monospace;font-size:28px;color:${MUT};border:3px dashed ${MUT};border-radius:999px;padding:8px 20px">100.?? (no tag)</span>
         <svg width="230" height="60" viewBox="0 0 230 60" style="overflow:visible"><line id="pk49" x1="6" y1="30" x2="150" y2="30" stroke="${MUT}" stroke-width="5" stroke-dasharray="12 10"/><circle id="pk49d" cx="150" cy="30" r="10" fill="${MUT}" opacity="0"/></svg>
       </div>
     </div>`);
  const c = k => q("g049", Math.min(k, last("g049")));
  let js2 = K.fadeIn("#spin49", c(1) - 0.4, 0.2) + K.fadeIn("#clk49", c(1) - 0.2, 0.2) + "\n";
  // the hang must feel real: spinner turns, clock crawls (continuous from "hung")
  js2 += `tl.to("#sp49c",{rotation:360,svgOrigin:"20 20",duration:1.1,repeat:999,ease:"none",immediateRender:false},${(c(1) - 0.3).toFixed(2)});
tl.to("#ch49",{rotation:360,svgOrigin:"30 30",duration:6,repeat:999,ease:"none",immediateRender:false},${(c(1) - 0.2).toFixed(2)});\n`;
  js2 += `tl.to("#curl49-l1",{opacity:1,duration:0.01,immediateRender:true},${(c(1) - 0.3).toFixed(2)});\n`;
  js2 += K.fadeUp("#cA", c(2), 0.5) + "\n";
  js2 += K.fadeUp("#cB", c(4), 0.5) + "\n";
  // packet fades mid-air on the off-tailnet card
  js2 += `tl.to("#pk49d",{opacity:1,duration:0.01,immediateRender:false},${(c(4) + 0.6).toFixed(2)});
tl.to("#pk49d",{x:60,opacity:0,duration:0.9,ease:"power1.in",immediateRender:false},${(c(4) + 0.7).toFixed(2)});\n`;
  js2 += K.loop(D, "#pk49", c(4) + 1.8, 1.6, { strokeDashoffset: -44 }, "none");
  js2 += K.drift(D);
  return { body, js: js2 };
};

// g050 timeout (dropping) vs refused, rule-of-thumb stamp
SCENES.g050 = D => {
  let body = paper();
  const t1 = K.terminal("to50", { x: 170, y: 190, w: 760, h: 330, title: "firewall dropping", chip: "", fs: 27, dark: false,
    lines: [
      { text: "$ curl http://192.168.0.5:8000", t: 0.3 },
      { text: "Operation timed out after 122 seconds", t: 1.4, dim: true },
    ] });
  const t2 = K.terminal("rf50", { x: 990, y: 190, w: 760, h: 330, title: "nothing listening", chip: "", fs: 27, dark: false,
    lines: [
      { text: "$ curl http://100.98.x.x:8001", t: 0.3 },
      { text: "curl: (7) Connection refused", t: 0.7, bold: true },
    ] });
  body += t1.body + t2.body; let js = t1.js + "\n" + t2.js;
  // packets dissolving on the left
  // below the card bottom (520): the label used to sit on the card border (review g050b)
  body += K.svg("pk50", "left:250px;top:560px;width:600px;height:70px;color:" + MUT + ";opacity:0", "0 0 600 70",
    `<line x1="6" y1="35" x2="330" y2="35" stroke="currentColor" stroke-width="5" stroke-dasharray="12 10"/>` +
    `<circle id="pk50d" cx="330" cy="35" r="10" fill="currentColor"/>` +
    `<text x="360" y="42" font-family="SatoshiBold,Satoshi,sans-serif" font-size="24" fill="currentColor">dropping</text>`);
  // empty port glyph on the right: nothing behind the counter
  body += K.svg("port50", "left:1070px;top:460px;width:280px;height:100px;color:" + INK + ";opacity:0", "0 0 280 100",
    K.RECT(null, 20, 30, 120, 44, 8, 5) + K.P("M170,52 L250,52", 4) + K.P("M228,34 L252,52 L228,70", 4) +
    `<text x="205" y="24" font-family="SatoshiBold,Satoshi,sans-serif" font-size="22" fill="${MUT}">nobody home</text>`);
  body += K.el("stamp50", "left:620px;top:660px;opacity:0",
    `<div style="border:6px solid ${INK};border-radius:14px;padding:22px 40px;background:${BG};transform:rotate(-1.5deg)">
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:44px;color:${INK};text-align:center">hangs = firewall<br/>refused = nothing there</div>
     </div>`);
  body += K.chipHTML("tat50", "left:620px;top:890px;opacity:0", "check this before you re-read the config", { fs: 24 });
  const c = k => q("g050", Math.min(k, last("g050")));
  let js2 = "";
  js2 += `tl.to("#to50-l1",{opacity:1,clipPath:"inset(0 0% 0 0)",duration:0.01},0);tl.set("#to50-l1",{opacity:0},0);
tl.fromTo("#to50-l1",{opacity:1,clipPath:"inset(0 100% 0 0)"},{opacity:1,clipPath:"inset(0 0% 0 0)",duration:2.2,ease:"none",immediateRender:false},0.6);\n`;
  js2 += K.fadeIn("#pk50", c(1), 0.3) + K.loop(D, "#pk50d", c(1) + 0.2, 1.5, { opacity: 0.15 }, "sine.inOut") + "\n";
  js2 += K.fadeIn("#port50", c(2), 0.35) + "\n";
  js2 += K.stampIn("#stamp50", c(3), -1.5) + K.popIn("#tat50", c(3) + 0.5) + "\n";
  return { body, js: js2 };
};

// g051 the verify trio: two RENDERED steps then the real 200 stamp (wins loud)
SCENES.g051 = D => {
  let body = paper();
  body += K.EYEBROW("ey51", "left:230px;top:120px", "verify in order, top to bottom");
  const st = (id, y, cmd, out, done) => K.el(id, `left:230px;top:${y}px;width:1120px;height:150px;border:5px solid ${INK};border-radius:12px;background:${BG};opacity:0`,
    `<div style="display:flex;align-items:center;gap:26px;padding:18px 30px;height:100%">
       <svg id="${id}-tick" width="52" height="52" viewBox="0 0 52 52" style="overflow:visible;color:${INK};opacity:0"><path class="dr" d="M8,28 L20,40 L44,12" pathLength="1" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg>
       <div><div style="font-family:'PlexMono',monospace;font-size:28px;color:${INK}">${cmd}</div>
       <div style="font-family:'PlexMono',monospace;font-size:28px;color:${MUT};margin-top:6px">${out}</div></div>
     </div>`);
  body += st("s1", 210, "$ ip -4 addr show tailscale0 | grep inet", "inet 100.98.x.x/32 scope global tailscale0");
  body += st("s2", 390, "$ tailscale ping 100.98.x.x", "pong from virinci via 100.98.x.x in 9ms");
  body += st("s3", 570, '$ curl -H "Authorization: Bearer $VLLM_KEY" :8000/v1/models', "via tailnet: 200");
  // right rail, one annotation per row, none overlapping (checker: capR ran
  // under tagR2; review 2026-12-30). Rows sit at 210/390/570.
  body += renderedTag("tagR", "left:1400px;top:210px");
  body += K.CAPTION("capR", "left:1412px;top:280px;max-width:340px", "Mac tailscale CLI unavailable for the demo; line drawn from the real Spark-side address", 21);
  body += renderedTag("tagR2", "left:1400px;top:450px");
  // the chip is nowrap and ran off the right edge (frame check 2026-12-30)
  body += realTag("realR", "curl on the Spark", "left:1400px;top:780px");
  // the 200 stamp: full-size win
  body += K.el("stmp51", "left:1370px;top:590px;opacity:0",
    `<div style="border:8px solid ${ACC};color:${ACC};border-radius:16px;padding:14px 30px;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:74px;transform:rotate(-6deg)">200</div>`);
  const c = k => q("g051", Math.min(k, last("g051")));
  let js = K.fadeIn("#ey51", 0.15);
  // rows land IN ORDER on their own cues (review 2026-12-30: curl popped at
  // cue 1 before the ping row existed, so the list read ping-last)
  js += K.fadeUp("#s1", c(1) - 0.2, 0.4) + "\n";
  js += K.fadeUp("#s2", c(2) - 0.2, 0.4) + "\n";
  js += K.fadeUp("#s3", c(3) - 0.55, 0.4) + "\n";
  // steps check off top-down on their cues. Ticks are INK: the one accent of
  // this beat is the 200 stamp (reviewer: three orange zones diluted the win)
  js += K.fadeIn("#s1-tick", c(1), 0.05) + K.draw("#s1-tick path", c(1), 0.3) + "\n";
  js += K.fadeIn("#s2-tick", c(2), 0.05) + K.draw("#s2-tick path", c(2), 0.3) + "\n";
  // the 200 is the loud win: full-size stamp on cue 4
  js += K.stampIn("#stmp51", c(3) + 0.5, -6) + "\n";
  js += K.fadeIn("#s3-tick", c(3) + 0.8, 0.05) + K.draw("#s3-tick path", c(3) + 0.8, 0.3) + "\n";
  js += K.fadeIn("#tagR", c(1) + 0.5) + K.fadeIn("#capR", c(1) + 0.7) + K.fadeIn("#tagR2", c(2) + 0.5) + K.fadeIn("#realR", c(3) + 1.0) + "\n";
  js += K.loop(D, "#stmp51", c(3) + 1.1, 1.15, { scale: 1.045 }, "sine.inOut");
  return { body, js };
};

// g052 rendered admin console: key-expiry toggle off, silent-calendar trap
SCENES.g052 = D => {
  let body = paper();
  // RULE fill: a BG card on the BG sheet read as no card at all (review g052a)
  body += K.el("cons52", "left:320px;top:170px;width:1280px;height:640px;background:" + RULE + ";border:5px solid " + INK + ";border-radius:14px;box-shadow:0 16px 52px rgba(0,0,0,.25);overflow:hidden",
    `<div style="padding:18px 30px;border-bottom:3px solid ${INK};display:flex;gap:14px;align-items:center">
       <span style="width:15px;height:15px;border-radius:50%;background:${MUT}"></span><span style="width:15px;height:15px;border-radius:50%;background:${MUT};opacity:.6"></span><span style="width:15px;height:15px;border-radius:50%;background:${MUT};opacity:.35"></span>
       <span style="margin-left:12px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.1em;color:${MUT}">ACCOUNT / API KEYS</span>
     </div>
     <div style="position:absolute;left:60px;top:150px;opacity:0" id="cal52">
       <svg width="360" height="330" viewBox="0 0 360 330" style="overflow:visible;color:${INK}">
         ${K.RECT(null, 30, 40, 300, 260, 14, 6)}
         ${K.P("M30,110 L330,110", 6)}
         ${K.P("M100,40 L100,12", 6)}${K.P("M260,40 L260,12", 6)}
         ${K.P("M110,180 L160,230 L260,130", 8)}
       </svg>
     </div>
     <div id="row52" style="position:absolute;left:110px;top:230px;width:1060px;display:flex;align-items:center;gap:26px;opacity:0">
       <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:32px;color:${INK}">API key expiry</span>
       <div id="tgl52" style="width:120px;height:56px;border-radius:999px;background:${ACC};position:relative;border:3px solid ${INK}">
         <div id="knob52" style="position:absolute;left:70px;top:5px;width:40px;height:40px;border-radius:50%;background:${BG};border:3px solid ${INK}"></div>
       </div>
       <span id="exp52" style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};opacity:0">expires never</span>
     </div>
     <div style="position:absolute;left:110px;top:340px;font-family:'PlexMono',monospace;font-size:28px;color:${MUT}">key: <span style="color:${BG};background:${INK};padding:2px 10px;border-radius:6px">REDACTED</span>   created: <span id="caret52">2026-12-01</span></div>
     <div id="cur52" style="position:absolute;left:980px;top:250px;width:0;height:0;border-left:26px solid ${INK};border-top:8px solid transparent;border-bottom:26px solid transparent;opacity:0"></div>`);
  body += renderedTag("tag52", "left:1470px;top:140px");
  const c = k => q("g052", Math.min(k, last("g052")));
  let js = K.fadeUp("#cons52", 0.15, 0.45) + K.fadeIn("#tag52", 0.5) + "\n";
  js += K.fadeIn("#row52", c(1), 0.4) + "\n";
  // cursor flips the toggle on cue 3 (the one accent: the toggle)
  js += K.fadeIn("#cur52", c(2) - 0.3, 0.15) + `tl.to("#cur52",{x:-260,y:-8,duration:0.4,ease:"power2.inOut",immediateRender:false},${(c(2) - 0.2).toFixed(2)});
tl.to("#knob52",{x:-64,duration:0.25,ease:"power2.out",immediateRender:false},${(c(2) + 0.3).toFixed(2)});
tl.to("#tgl52",{background:"${RULE}",duration:0.25,immediateRender:false},${(c(2) + 0.3).toFixed(2)});
tl.to("#exp52",{opacity:1,duration:0.25,immediateRender:false},${(c(2) + 0.55).toFixed(2)});\n`;
  // the trap made visible on cue 4: the calendar shapes are .dr, so they need a
  // draw (an opacity tween alone left them net-hidden, review g052b)
  js += K.draw("#cal52 path, #cal52 rect", c(3), 0.6) + `tl.to("#cal52",{opacity:0.55,duration:0.8,immediateRender:false},${c(3).toFixed(2)});\n`;
  // idle: caret pulses
  js += K.loop(D, "#caret52", c(1) + 1.2, 1.0, { opacity: 0.35 }, "steps(2)");
  js += K.drift(D);
  return { body, js };
};

// g053 hotspot ssh: phone waves, ssh types, hostname echo stamp
SCENES.g053 = D => {
  let body = paper();
  body += K.svg("ph53", "left:250px;top:300px;width:200px;height:330px;color:" + INK, "0 0 200 330",
    K.RECT(null, 40, 20, 120, 290, 18, 5) + K.P("M85,50 L115,50", 4) + K.CIRC(null, 100, 282, 8, 4));
  body += K.svg("wav53", "left:330px;top:250px;width:190px;height:130px;color:" + MUT + ";opacity:0", "0 0 190 130",
    K.P("M20,110 C50,60 110,40 170,40", 4) + K.P("M40,120 C66,84 108,68 150,66", 4));
  // cellular bars (not wifi)
  body += K.svg("cell53", "left:470px;top:270px;width:120px;height:80px;color:" + INK + ";opacity:0", "0 0 120 80",
    [0, 1, 2, 3].map(i => `<rect x="${8 + i * 28}" y="${64 - (i + 1) * 14}" width="18" height="${(i + 1) * 14}" fill="currentColor"/>`).join(""));
  const t = K.terminal("ssh53", { x: 640, y: 330, w: 900, h: 250, title: "my mac, on hotspot", chip: "real feel", fs: 28,
    lines: [
      { text: "$ ssh snudurupati@100.98.x.x", t: 0.3 },
      { text: "$ hostname", t: 1.4 },
    ] });
  body += t.body; let js = t.js;
  body += K.el("echo53", "left:1560px;top:400px;opacity:0",
    `<div style="border:5px solid ${ACC};color:${ACC};border-radius:10px;padding:6px 18px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;transform:rotate(-3deg)">virinci</div>`);
  body += K.CAPTION("tag53", "left:250px;top:200px", "away from home");
  const c = k => q("g053", Math.min(k, last("g053")));
  // the phone body is .dr shapes: drawn at the beat, not net-forced (review g053a)
  js += K.draw("#ph53 path, #ph53 rect, #ph53 circle", 0.25, 0.5) + "\n";
  js += K.fadeIn("#cell53", c(0), 0.3) + K.fadeIn("#wav53", c(0) + 0.15, 0.3) + K.fadeIn("#tag53", 0.2) + "\n";
  js += `tl.to("#ssh53-l1",{opacity:1,clipPath:"inset(0 0% 0 0)",duration:0.6,ease:"none",immediateRender:false},${(c(1) + 0.1).toFixed(2)});\n`;
  js += K.stampIn("#echo53", c(2), -3);
  js += K.loop(D, "#wav53 path", c(0) + 0.8, 1.4, { opacity: 0.4 }, "sine.inOut");
  return { body, js };
};
