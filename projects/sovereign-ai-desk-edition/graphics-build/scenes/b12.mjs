// b12: g012-g017 (tank analogy, three locks, photos, first boot, curtain, sync pair)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, paper, renderedTag } from "../components/ctx.mjs";

export const SCENES = {};

// g012 fuel tank analogy: one tank, two pipes (weights / cache), gauge to 128
SCENES.g012 = D => {
  let body = `<div style="position:absolute;inset:0;color:${INK}">`;
  body += K.svg("tank", "left:240px;top:250px;width:420px;height:480px", "0 0 420 480",
    K.P("M80,60 L340,60 L340,380 C340,400 320,420 300,420 L120,420 C100,420 80,400 80,380 Z", 5) +
    K.P("M80,140 L340,140", 3) +
    `<rect id="tank-fill" x="84" y="376" width="252" height="0" fill="${ACCS}" opacity="0"/>` +
    K.P("M120,60 L120,20", 4) + K.CIRC("tank-cap", 120, 14, 8, 3, BG));
  body += K.span("tank-lab", "left:300px;top:206px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:" + MUT + ";opacity:0", "context window");
  // two pipes from one tank: to brain (weights), to speech stack (cache)
  body += K.svg("pipe1", "left:660px;top:170px;width:420px;height:200px", "0 0 420 200", K.P("M0,180 C120,180 140,40 400,40", 5));
  body += K.svg("pipe2", "left:660px;top:420px;width:420px;height:200px", "0 0 420 200", K.P("M0,20 C120,20 140,160 400,160", 5));
  body += K.svg("brain12", "left:1060px;top:60px;width:200px;height:160px", "0 0 200 160",
    K.P("M40,120 C18,110 14,70 34,54 C30,30 58,16 78,26 C92,8 128,10 138,32 C162,36 172,68 156,88 C164,106 150,126 130,128 C122,142 96,146 82,136 C62,146 44,138 40,120 Z", 4) +
    K.P("M96,30 C92,64 104,96 96,130", 3));
  body += K.svg("cache12", "left:1080px;top:470px;width:210px;height:170px", "0 0 210 170",
    K.P("M20,40 L150,40 C158,40 162,44 162,52 L162,84 L52,84 L36,104 L36,52 C36,44 12,40 20,40 Z", 4) +
    K.P("M58,84 L180,84 C188,84 192,88 192,96 L192,128 L82,128 L66,148 L66,96", 4));
  body += K.span("c12-a", "left:1080px;top:226px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:" + MUT + ";opacity:0", "the weights");
  body += K.span("c12-b", "left:1112px;top:644px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:" + MUT + ";opacity:0", "the cache");
  // gauge: bigger tank frame, needle sweeps to 128
  body += K.svg("gauge", "left:1400px;top:240px;width:320px;height:230px", "0 0 320 230",
    K.P("M30,190 C30,80 290,80 290,190", 6) + [0, 1, 2, 3, 4, 5, 6].map(i => { const a = Math.PI - (i / 6) * Math.PI; return `<line x1="${160 + 132 * Math.cos(a)}" y1="${190 - 132 * Math.sin(a)}" x2="${160 + 150 * Math.cos(a)}" y2="${190 - 150 * Math.sin(a)}" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`; }).join("") +
    `<line id="needle" x1="160" y1="190" x2="160" y2="60" stroke="${ACC}" stroke-width="6" stroke-linecap="round" style="transform-origin:160px 190px;transform:rotate(-90deg)"/>` +
    `<text x="160" y="226" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="26" fill="${MUT}">128K</text>`);
  body += `</div>`;
  let js = "";
  const c = k => q("g012", Math.min(k, last("g012")));
  js += K.draw("#tank path, #tank circle", c(0), 0.8) + "\n";
  js += `tl.to("#tank-fill",{opacity:1,attr:{y:144,height:232},duration:1.3,ease:"power1.inOut",immediateRender:false},${c(0) + 0.5});\n`;
  js += K.fadeIn("#tank-lab", c(0) + 1.0) + "\n";
  js += K.draw("#pipe1 path", c(1), 0.7) + K.draw("#brain12 path", c(1) + 0.4, 0.6) + K.fadeIn("#c12-a", c(1) + 1.0) + "\n";
  js += K.draw("#pipe2 path", c(2), 0.7) + K.draw("#cache12 path", c(2) + 0.4, 0.6) + K.fadeIn("#c12-b", c(2) + 1.0) + "\n";
  js += K.draw("#gauge path", c(3), 0.6) + `tl.to("#needle",{rotate:38,svgOrigin:"160 190",duration:1.0,ease:"power4.out",immediateRender:false},${c(3) + 0.5});\n`;
  // accent once: the fill line of the tank glows at the sweep
  js += `tl.to("#tank",{attr:{stroke:"${ACC}"},duration:0.5,immediateRender:false},${c(3) + 0.4});
tl.to("#tank",{attr:{stroke:"currentColor"},duration:0.7,immediateRender:false},${c(3) + 1.1});\n`;
  js += K.loop(D, "#tank-fill", c(3) + 1.4, 1.9, { opacity: 0.8 }, "sine.inOut");
  return { body, js };
};

// g013 three locks close in spoken order, brain sleeps inside
SCENES.g013 = D => {
  let body = `<div style="position:absolute;inset:0;color:${INK}">`;
  // house elevation: roof, wall, garden fence
  body += K.svg("house", "left:520px;top:170px;width:880px;height:700px", "0 0 880 700",
    K.P("M60,260 L440,60 L820,260", 6) + K.P("M110,260 L110,640 L770,640 L770,260", 6) +
    // fence: two rails and four pickets between them. The old one hung the
    // picket bottoms 80px below the only rail (review: "solar scribble with
    // dangling lines" at the gate, 2026-12-30).
    K.P("M0,520 L110,520", 4) + K.P("M0,580 L110,580", 4) +
    [8, 40, 72, 104].map(x => K.P(`M${x},500 L${x},610`, 3)).join("") +
    // gate panel (swings on its post)
    `<g id="gate13" style="transform-origin:0px 500px"><path class="dr" d="M4,504 L44,504 L44,636 L4,636 Z M96,504 L56,504 L56,636 L96,636 Z M4,570 L96,570" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    // front door + deadbolt
    K.RECT("door13", 360, 380, 160, 260, 8, 6) +
    `<g id="bolt13" style="transform-origin:520px 500px"><circle class="dr" cx="520" cy="500" r="26" pathLength="1" fill="none" stroke="currentColor" stroke-width="5"/><line id="bolt-pin" x1="520" y1="500" x2="520" y2="480" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></g>` +
    // bedroom window + safe
    K.RECT("win13", 600, 320, 120, 100, 6, 5) + K.P("M660,320 L660,420", 3) + K.P("M600,370 L720,370", 3) +
    `<g id="safe13"><rect x="612" y="332" width="36" height="30" rx="4" fill="${BG}" stroke="${INK}" stroke-width="4"/><line x1="630" y1="338" x2="630" y2="347" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`);
  // brain jar sleeping in the BEDROOM (under the safe/window). It sat at
  // left:820, which is over the front door: read as a tree scribbled on the
  // door (review 2026-12-30). Page coords: wall 630..1290, door 880..1040.
  body += K.svg("brain13", "left:1120px;top:600px;width:150px;height:120px;color:" + MUT + ";opacity:0", "0 0 150 120",
    K.P("M40,92 C22,84 18,52 34,40 C30,22 54,12 70,20 C82,6 110,8 118,26 C138,30 146,56 132,72 C138,86 126,100 110,102 C104,112 82,116 70,108 C56,116 42,108 40,92 Z", 4, "dr o") +
    K.P("M84,24 C80,52 90,78 84,104", 3, "dr o") +
    K.P("M116,10 C124,4 132,10 124,16 C132,22 124,30 116,24", 3, "dr o")); // zzz
  // three state chips at the top
  const chips = ["firewall", "key", "safe"];
  chips.forEach((t, k) => {
    body += K.el(`st13-${k}`, `left:${700 + k * 200}px;top:80px;width:170px;height:56px;border:3px solid ${RULE};border-radius:999px;opacity:0`,
      `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};text-align:center;line-height:52px">${t}</div>`);
  });
  body += `</div>`;
  let js = K.draw("#house path, #house rect, #house circle, #house line", 0.2, 1.2);
  const c0 = q("g013", 0), c1 = q("g013", 1), c2 = q("g013", 2);
  // gate swings shut on cue 1
  js += `tl.to("#gate13",{rotate:-84,svgOrigin:"0 560",duration:0.7,ease:"power3.in",immediateRender:false},${c0});\n`;
  js += K.fadeIn("#st13-0", c0 + 0.6) + `tl.set("#st13-0",{borderColor:"${INK}"},${(c0 + 0.6).toFixed(2)});\n`;
  // deadbolt turns on cue 2
  js += `tl.to("#bolt-pin",{rotate:90,svgOrigin:"520 500",duration:0.5,ease:"power2.inOut",immediateRender:false},${c1});\n`;
  js += K.fadeIn("#st13-1", c1 + 0.5) + `tl.set("#st13-1",{borderColor:"${INK}"},${(c1 + 0.5).toFixed(2)});\n`;
  // safe clicks on cue 3 (the last bolt: the accent once)
  js += `tl.to("#safe13 line",{rotate:180,svgOrigin:"630 342",duration:0.4,ease:"back.out(2)",immediateRender:false},${c2});\n`;
  js += K.fadeIn("#st13-2", c2 + 0.4) + `tl.set("#st13-2",{borderColor:"${ACC}"},${(c2 + 0.4).toFixed(2)});\n`;
  // brain sleeps inside after the locks
  js += K.fadeIn("#brain13", c2 + 0.8, 0.6) + "\n";
  js += K.loop(D, "#brain13", c2 + 1.2, 2.2, { opacity: 0.6, y: -4 }, "sine.inOut");
  return { body, js };
};

// g014 real photos: oblique hero drift + foam insert cut on "5 minutes"
SCENES.g014 = D => {
  const cutT = q("g014", 1);
  // the foam insert covers ONLY "5 minutes" (cue 1 ends at 2.2): the review
  // (2026-12-30) found the macro foam held for the last 7s of the part while
  // the narration moved on to wiring the network. The hero carries the rest.
  const foamOut = q("g014", 1) + 1.4;
  const hero = K.photo("ph14", { src: "spark-oblique.jpg", x: 160, y: 130, w: 1600, h: 820, t: 0, d: D, s1: 1.03, dx: -26, dy: -10 });
  let body = hero.body;
  const foam = K.photo("ph14b", { src: "spark-foam.jpg", x: 160, y: 130, w: 1600, h: 820, t: cutT, d: foamOut - cutT, s0: 1.0, s1: 1.035, dx: 22, dy: -8 });
  body += `<div id="ph14b-wrap" style="position:absolute;left:0;top:0;width:1920px;height:1080px;opacity:0">` + foam.body + `</div>`;
  body += K.CAPTION("cap14", "left:170px;top:990px;font-size:28px;color:" + MUT + ";opacity:0", "DGX Spark, photos: Daniel Lu, CC BY-SA 4.0");
  let js = hero.js + `tl.to("#ph14b-wrap",{opacity:0,duration:0.01,immediateRender:true},0);\n` + foam.js +
    `tl.to("#ph14b-wrap",{opacity:1,duration:0.35,immediateRender:false},${cutT});\n` +
    `tl.to("#ph14b-wrap",{opacity:0,duration:0.35,immediateRender:false},${foamOut});\n` +
    K.fadeIn("#cap14", 0.5, 0.5);
  return { body, js, assets: ["spark-oblique.jpg", "spark-foam.jpg"] };
};

// g015 line build: box + laptop + router, one cable draws, checklist taps in
SCENES.g015 = D => {
  let body = `<div style="position:absolute;inset:0;color:${INK}">`;
  body += K.svg("b15", "left:200px;top:420px;width:300px;height:230px", "0 0 300 230",
    K.P("M40,60 L220,60 L270,105 L270,190 C270,200 262,208 252,208 L58,208 C48,208 40,200 40,190 Z", 5) +
    K.P("M220,60 L220,105 L270,105", 4) + `<circle cx="238" cy="180" r="7" fill="${ACC}"/>`);
  body += K.svg("l15", "left:760px;top:380px;width:330px;height:250px", "0 0 330 250",
    K.P("M50,40 L280,40 C290,40 296,48 296,58 L296,176 L34,176 L34,58 C34,48 40,40 50,40 Z", 5) + K.P("M10,212 L320,212", 7));
  body += K.svg("r15", "left:1330px;top:470px;width:320px;height:200px", "0 0 320 200",
    K.P("M40,140 L280,140 L280,80 C280,64 268,52 252,52 L68,52 C52,52 40,64 40,80 Z", 5) +
    // the router's power LED (was M80,96 L80,96: a zero-length path, i.e. a
    // round linecap dot floating with no stroke, found by geomlint 2026-12-30)
    `<circle cx="80" cy="96" r="5" fill="${ACC}" opacity=".9"/>` + [90, 130, 170].map(x => K.P(`M${x},104 L${x + 26},104`, 4)).join("") +
    K.P("M160,52 L160,16", 4) + K.CIRC(null, 160, 10, 6, 3));
  // one cable: spark -> router (the cue line), link dot travels it
  body += K.svg("cable15", "left:490px;top:520px;width:850px;height:170px", "0 0 850 170",
    K.P("M10,60 C280,60 480,140 830,96", 5) + `<circle id="dot15" cx="10" cy="60" r="10" fill="${ACC}" opacity="0"/>`);
  // first-boot checklist chip, 3 rows pre-checked, taps in
  body += K.el("chk15", "left:820px;top:660px;width:360px;background:" + BG + ";border:3px solid " + INK + ";border-radius:10px;opacity:0;box-shadow:0 16px 52px rgba(0,0,0,.2)",
    ["power", "cable seated", "boot once"].map((t, k) =>
      `<div style="display:flex;align-items:center;gap:16px;padding:14px 22px;border-bottom:${k < 2 ? "2px solid " + RULE : "none"}">
        <svg width="30" height="30" viewBox="0 0 30 30" style="overflow:visible"><path id="chk15-t${k}" class="dr" d="M5,16 L12,23 L26,7" pathLength="1" fill="none" stroke="${ACC}" stroke-width="4.5" stroke-linecap="round"/></svg>
        <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK}">${t}</span></div>`).join(""));
  body += `</div>`;
  let js = "";
  const c = k => q("g015", Math.min(k, last("g015")));
  js += K.draw("#b15 path, #b15 circle", c(0), 0.5) + K.draw("#l15 path", c(0) + 0.3, 0.5) + K.draw("#r15 path, #r15 circle", c(0) + 0.6, 0.5) + "\n";
  // cable rides the WORDS: he says "one Ethernet cable" on cue 0, so the cable
  // draws there (review 2026-12-30: it was tied to cue 1, arriving near the end
  // of a 6.6s beat, so the beat read as box + laptop + router with no link)
  js += K.draw("#cable15 path", c(0) + 0.4, 0.9) + K.travel("dot15", c(0) + 1.3, 1.4, [[10, 60], [420, 96], [830, 96]], "sine.inOut") + "\n";
  // checklist rides "OS first boot setup" (cue 1)
  js += K.popIn("#chk15", c(1), 0.4) + "\n";
  for (let k = 0; k < 3; k++) js += K.draw(`#chk15-t${k}`, c(1) + 0.4 + k * 0.25, 0.25) + "\n";
  // idle: the link dot keeps travelling the cable (accent once = the dot)
  js += K.loop(D, "#dot15", c(1) + 1.4, 1.9, { x: 0, y: -6 }, "sine.inOut");
  return { body, js };
};

// g016 teaser: a curtain half drawn with "ch. 5" pinned, edge drifts
SCENES.g016 = D => {
  let body = `<div style="position:absolute;inset:0;color:${INK}">`;
  body += K.svg("curtain", "left:640px;top:140px;width:640px;height:800px", "0 0 640 800",
    K.P("M20,40 L620,40", 7) +
    K.P("M20,40 L330,40 C330,300 300,560 330,780 L20,780 Z", 5) +
    [80, 150, 220].map(x => K.P(`M${x},60 C${x - 14},300 ${x + 14},540 ${x},760`, 3)).join(""));
  // text on the soft accent must be the dark ONACC ink; INK on ACCS is 1.55:1
  // and the contrast gate fails it (2026-12-30 fix round)
  body += K.el("pin16", `left:930px;top:360px;width:150px;height:56px;border-radius:999px;background:${ACCS};border:3px solid ${ACC};opacity:0`,
    `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${K.ONACC};text-align:center;line-height:50px">ch. 5</div>`);
  body += K.EYEBROW("ey16", "left:640px;top:64px", "next: the plan meets the network");
  // the right half was empty for the whole 10.5s (review 2026-12-30). The line
  // promises Chapter 5, so the chapters sit there as a rail and ch. 5 gets the
  // pin. The rail lands before the pin so the pin has something to point at.
  const chs = ["1 the plan", "2 the network", "3 the models", "4 the agent", "5 where isolation broke"];
  chs.forEach((t, k) => {
    body += K.el(`ch16-${k}`, `left:1340px;top:${300 + k * 96}px;width:420px;height:70px;opacity:0`,
      `<div style="display:flex;align-items:center;gap:18px;height:100%">
         <div style="width:46px;height:46px;border-radius:50%;border:3px solid ${k === 4 ? ACC : RULE};font-family:SatoshiBold,Satoshi,sans-serif;font-size:24px;color:${k === 4 ? ACC : MUT};text-align:center;line-height:42px">${k + 1}</div>
         <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' ${k === 4 ? 900 : 500};font-size:30px;color:${k === 4 ? INK : MUT}">${t.slice(t.indexOf(" ") + 1)}</div>
       </div>`);
  });
  body += `</div>`;
  let js = K.draw("#curtain path", 0.2, 1.3) + K.fadeIn("#ey16", 0.2) + K.popIn("#pin16", q("g016", 0) + 0.3) + "\n";
  for (let k = 0; k < 5; k++) js += K.fadeIn(`#ch16-${k}`, 0.5 + k * 0.18, 0.3) + "\n";
  // the pin slides to its row once the rail is up (it overlapped the notebook
  // before: it sat mid-canvas with nothing to attach to)
  // pin starts over the curtain, then slides to its row (ch.5 line at top 684;
  // the pin's own top is 360, so +324). The bob loop must start AFTER the slide
  // and oscillate around the slid y (324->319): a repeat:999 yoyo tween writes y
  // for the rest of the part, so two writers on y fight (one would win, flat).
  js += `tl.to("#pin16",{x:230,y:324,duration:0.5,ease:"power2.inOut",immediateRender:false},2.0);\n`;
  js += K.loop(D, "#curtain", 0.5, 2.3, { rotate: 0.35 }, "sine.inOut");   // curtain edge drift (idle)
  js += K.loop(D, "#pin16", Math.max(q("g016", 0) + 0.8, 2.6), 1.7, { y: 319 }, "sine.inOut");
  return { body, js };
};

// g017 rendered macOS Sync window: two device chips link on cue (RENDERED chip)
SCENES.g017 = D => {
  let body = paper();
  body += K.el("sync17", "left:400px;top:180px;width:1120px;height:640px;background:" + BG + ";border:5px solid " + INK + ";border-radius:14px;box-shadow:0 16px 52px rgba(0,0,0,.3)",
    `<div style="display:flex;align-items:center;gap:12px;padding:18px 26px;border-bottom:3px solid ${RULE}">
       <span style="width:16px;height:16px;border-radius:50%;background:${MUT}"></span>
       <span style="width:16px;height:16px;border-radius:50%;background:${MUT};opacity:.6"></span>
       <span style="width:16px;height:16px;border-radius:50%;background:${MUT};opacity:.35"></span>
       <span style="margin-left:14px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.1em;color:${MUT}">SYNC</span>
     </div>
     <div style="padding:56px 70px">
       <div id="devA" style="display:flex;align-items:center;gap:22px;opacity:0">
         <svg width="76" height="76" viewBox="0 0 84 84" style="overflow:visible;color:${INK}">${K.P("M18,22 L66,22 C70,22 72,25 72,28 L72,56 C72,59 70,62 66,62 L18,62 C14,62 12,59 12,56 L12,28 C12,25 14,22 18,22 Z", 4)}${K.P("M4,70 L80,70", 5)}</svg>
         <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:30px;color:${INK}">DEVICE-A</span>
         <span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT}">this laptop</span>
       </div>
       <svg id="link17" style="position:absolute;left:48px;top:187px;width:120px;height:96px;overflow:visible;color:${MUT}" viewBox="0 0 120 96">${K.P("M60,2 L60,94", 4)}${K.CIRC(null, 60, 48, 16, 4, BG)}</svg>
       <div id="devB" style="display:flex;align-items:center;gap:22px;margin-top:96px;opacity:0">
         <svg width="76" height="76" viewBox="0 0 84 84" style="overflow:visible;color:${INK}">${K.P("M24,12 L60,12 C66,12 70,16 70,22 L70,62 C70,68 66,72 60,72 L24,72 C18,72 14,68 14,62 L14,22 C14,16 18,12 24,12 Z", 4)}${K.CIRC(null, 42, 62, 4, 3)}</svg>
         <span style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:30px;color:${INK}">DEVICE-B</span>
         <span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT}">the other machine</span>
       </div>
     </div>`);
  body += renderedTag("tag17", "left:1424px;top:150px");
  body += K.chipHTML("key17", "left:440px;top:880px;opacity:0", "ssh key exchanged", { fs: 25 });
  body += K.chipHTML("port17", "left:760px;top:880px;opacity:0", "port 8000", { fs: 25 });
  let js = K.fadeUp("#sync17", 0.2, 0.5);
  const c = k => q("g017", Math.min(k, last("g017")));
  js += K.fadeUp("#devA", c(0), 0.4) + K.fadeUp("#devB", c(0) + 0.35, 0.4) + "\n";
  js += K.draw("#link17 path, #link17 circle", c(1), 0.5) + "\n";
  // the link dot: pulse in the middle of the connector once paired
  js += K.loop(D, "#link17 circle", c(1) + 0.5, 1.1, { attr: { r: 20 }, opacity: 0.55 }, "sine.inOut");
  // chips ride their own words: "SSH keys" cue gets the key chip, the
  // "port forwarding" cue gets the port chip (review 2026-12-30: both chips
  // used to pop on the last cue together, so the key chip arrived a beat late)
  js += K.popIn("#key17", c(1) + 0.1) + K.popIn("#port17", c(2) + 0.1) + "\n";
  return { body, js };
};
