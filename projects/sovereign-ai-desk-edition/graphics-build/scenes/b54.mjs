// b54: g054-g063 (harness session, settings card, model chips, curl five words, http-not-https, vault, obsidian, sync cloud, git-vs-sub, trust quote)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, paper, renderedTag, realTag } from "../components/ctx.mjs";

export const SCENES = {};

// g054 real DeepSeek Harness session (DSH2.png), slow drift. PRIVACY (review
// 2026-12-30): the capture carries /Users/snudurupati/... paths in the right
// rail and real workspace/session names in the left list, and the agent's
// message text is a private working plan. Those regions become placeholder
// bars IN THE PHOTO'S OWN WRAPPER (K.photo overlay), so they ride the Ken
// Burns scale and cannot slide off their text mid-drift. Cover colours are the
// capture's own sampled backgrounds (#232324 rail, #1B1B1C list, #151517 chat),
// so the bars read as redaction, not as stickers. Title bar, tabs, composer
// chrome and model chip stay: the shot argues "my tools, my machine", and the
// honest tag says so.
const barBlock = (x, y, w, h, bg, pitch, bar = 10) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};
   background-image:repeating-linear-gradient(to bottom,transparent 0 ${pitch - bar}px,rgba(247,245,241,.13) ${pitch - bar}px ${pitch}px);
   background-position:0 4px"></div>`;
SCENES.g054 = D => {
  // stage-local px in the 1440x760 wrapper (image 16:9 cover-cropped ~25px top and bottom)
  const overlay =
    barBlock(548, 20, 512, 448, "#151517", 17) +          // agent message blocks 1-4
    barBlock(786, 470, 274, 88, "#151517", 17) +          // the user's four-line reply
    barBlock(548, 573, 512, 182, "#151517", 17) +         // analysis + follow-up paragraph
    barBlock(1228, 27, 252, 400, "#232324", 15, 8) +      // right rail: Environment + job paths (runs past the wrapper edge so the 1.03 drift cannot expose path text at the crop)
    barBlock(-60, 145, 264, 275, "#1B1B1C", 15, 8);       // workspace/session name list (same slack on the left)
  // dy positive: a negative dy rode the titlebar up under the wrapper's crop
  // mid-drift (review g054a); panning down keeps the title and crops the
  // composer edge instead, which carries no copy
  const hero = K.photo("ph54", { src: "DSH2.png", x: 240, y: 130, w: 1440, h: 760, t: 0, d: D, s0: 1.0, s1: 1.03, dx: -20, dy: 12, overlay });
  let body = hero.body;
  // designed frame edge so the screenshot reads as placed, not pasted
  body += `<div style="position:absolute;left:240px;top:130px;width:1440px;height:760px;border:6px solid ${INK};border-radius:14px;pointer-events:none;box-shadow:0 16px 52px rgba(0,0,0,.3)"></div>`;
  body += K.chipHTML("mem54", "left:240px;top:920px;opacity:0", "memory lives in files", { fs: 26 });
  body += K.chipHTML("cl54", "left:560px;top:920px;opacity:0", "one client on the desk", { fs: 26 });
  // short string: the full "names and paths placeholdered" line ran off the
  // right edge of the stage (nowrap chip; frame check 2026-12-30)
  body += realTag("rt54", "harness session, paths masked", "left:1100px;top:920px");
  // feather icon = out of the way
  body += K.svg("fe54", "left:900px;top:910px;width:70px;height:70px;color:" + MUT + ";opacity:0", "0 0 70 70",
    K.P("M14,56 C22,30 40,14 60,10 C58,34 42,52 20,58 Z", 4) + K.P("M20,58 C30,44 42,30 54,16", 3));
  let js = hero.js;
  const c = k => q("g054", Math.min(k, last("g054")));
  js += K.popIn("#mem54", c(2) - 0.3, 0.35) + K.fadeIn("#fe54", c(2), 0.3) + "\n";
  js += K.popIn("#cl54", c(3), 0.35) + "\n";
  js += K.loop(D, "#fe54", c(2) + 0.8, 1.9, { rotate: 3 }, "sine.inOut");
  return { body, js, assets: ["DSH2.png"] };
};

// g055 settings card, placeholders only, port stays fixed
SCENES.g055 = D => {
  let body = paper();
  body += K.el("card55", "left:340px;top:170px;width:1240px;height:640px;background:" + BG + ";border:6px solid " + INK + ";border-radius:16px;box-shadow:0 16px 52px rgba(0,0,0,.25)",
    `<div style="padding:26px 40px;border-bottom:4px solid ${RULE};font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;letter-spacing:.12em;color:${MUT}">CLIENT SETTINGS</div>
     <div id="f55a" style="position:absolute;left:70px;top:130px;width:1100px;opacity:0">
       <div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};letter-spacing:.1em">BASE URL</div>
       <div style="font-family:'PlexMono',monospace;font-size:40px;color:${INK};border:4px solid ${INK};border-radius:10px;padding:14px 24px;margin-top:10px">http://<span id="addr55">&lt;LAN-IP&gt;</span>:8000/v1</div>
     </div>
     <div id="f55b" style="position:absolute;left:70px;top:360px;width:1100px;opacity:0">
       <div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};letter-spacing:.1em">API KEY</div>
       <div style="font-family:'PlexMono',monospace;font-size:40px;color:${INK};border:4px solid ${INK};border-radius:10px;padding:14px 24px;margin-top:10px">Bearer $VLLM_KEY  <span style="color:${MUT};font-size:28px"># from &lt;key-file-path&gt;</span></div>
     </div>
     <div id="port55" style="position:absolute;right:-196px;top:150px;font-family:'PlexMono',monospace;font-size:40px;color:${INK};border:4px solid ${ACC};border-radius:10px;padding:14px 24px;opacity:0">:8000</div>`);
  // swap arrow on the travel clause: LAN -> 100
  // the band between the two fields (card-relative ~421-530): the old box
  // straddled the BASE URL input border with its labels (review g055)
  body += K.svg("sw55", "left:640px;top:428px;width:640px;height:96px;color:" + ACC + ";opacity:0", "0 0 640 96",
    K.P("M20,70 C200,10 420,10 600,58", 5) + K.P("M572,40 L604,60 L570,78", 5) +
    `<text x="70" y="94" font-family="PlexMono,monospace" font-size="26" fill="${MUT}">&lt;LAN-IP&gt;</text><text x="470" y="34" font-family="PlexMono,monospace" font-size="26" fill="${MUT}">&lt;100.x-IP&gt;</text>`);
  const c = k => q("g055", Math.min(k, last("g055")));
  let js = K.fadeUp("#card55", 0.15, 0.4);
  js += K.fadeIn("#f55a", c(1), 0.4) + "\n";
  js += K.fadeIn("#f55b", c(4), 0.4) + "\n";
  // the exchange on the travel clause, port constant stays stamped
  js += K.fadeIn("#sw55", c(2) - 0.2, 0.2) + K.draw("#sw55 path", c(2), 0.5) + "\n";
  js += `tl.to("#addr55",{opacity:0,duration:0.2,immediateRender:false},${c(2).toFixed(2)});
tl.call(function(){var e=document.getElementById("addr55");if(e)e.textContent="<100.x-IP>";},[],${c(2).toFixed(2)});
tl.to("#addr55",{opacity:1,duration:0.2,immediateRender:false},${(c(2) + 0.35).toFixed(2)});\n`;
  js += K.popIn("#port55", c(3), 0.4) + "\n";
  js += K.loop(D, "#port55", c(3) + 0.7, 1.6, { scale: 1.03 }, "sine.inOut");
  return { body, js };
};

// g056 model chip + two callback chips from the flags thumbnail
SCENES.g056 = D => {
  let body = paper();
  // flags terminal thumbnail (state callback to ch06)
  const t = K.terminal("th56", { x: 190, y: 250, w: 620, h: 400, title: "run-vllm.sh", chip: "real", fs: 21,
    lines: [
      { text: "docker run -d \\", t: 0.2, dim: true },
      { text: "  --model Qwen/...", t: 0.4, dim: true },
      { text: "  --enable-auto-tool-choice \\", t: 0.6 },
      { text: "  --tool-call-parser hermes \\", t: 0.8 },
      { text: "  --reasoning-parser qwen3", t: 1.0 },
    ] });
  body += t.body; let js = t.js;
  body += K.chipHTML("mod56", "left:940px;top:280px;opacity:0", "model: Qwen3.8-Flash-Next-FP4", { fs: 34, mono: true });
  body += K.chipHTML("tc56", "left:940px;top:430px;opacity:0", "--tool-call-parser hermes", { fs: 30, mono: true });
  body += K.chipHTML("rp56", "left:940px;top:580px;opacity:0", "--reasoning-parser qwen3", { fs: 30, mono: true });
  body += K.CAPTION("cap56", "left:940px;top:720px;opacity:0", "serves whatever vLLM serves");
  const c = k => q("g056", Math.min(k, last("g056")));
  js += K.fadeIn("#th56", 0.15, 0.3) + "\n";
  js += K.fadeUp("#mod56", c(1) - 0.2, 0.35) + "\n";
  // the two callback chips fly in FROM the thumbnail (recurring-object rule)
  js += `tl.fromTo("#tc56",{opacity:0,x:-560,y:-60},{opacity:1,x:0,y:0,duration:0.5,ease:"power3.out",immediateRender:false},${c(2).toFixed(2)});\n`;
  js += `tl.fromTo("#rp56",{opacity:0,x:-560,y:160},{opacity:1,x:0,y:0,duration:0.55,ease:"power3.out",immediateRender:false},${c(3).toFixed(2)});\n`;
  js += K.fadeIn("#cap56", c(3) + 0.8) + "\n";
  // idle: chips bob on settle
  js += K.loop(D, "#tc56", c(2) + 1.2, 1.8, { y: -6 }, "sine.inOut");
  js += K.loop(D, "#rp56", c(2) + 1.5, 2.1, { y: -6 }, "sine.inOut");
  return { body, js };
};

// g057 the curl payoff: five words type out, 401/200 recap stamps
SCENES.g057 = D => {
  let body = paper();
  const t = K.terminal("cu57", { x: 200, y: 210, w: 1520, h: 520, title: "virinci", chip: "real", fs: 28,
    lines: [
      { text: '$ curl -H "Authorization: Bearer $VLLM_KEY" http://localhost:8000/v1/chat/completions', t: 0.3 },
      { text: "", t: 0.5 },
      { text: "{ choices: [ { message: { content:", t: 0.9, dim: true },
      { text: '    "This response has five words"', t: 1.4, bold: true },
      { text: "} } ] }", t: 2.0, dim: true },
    ] });
  body += t.body; let js = t.js;
  body += realTag("rt57", "ch09-curl, Virinchi", "left:200px;top:770px");
  // recap stamps, small (they landed earlier; this is the recap)
  body += K.el("s401", "left:1150px;top:120px;opacity:0", `<div style="border:4px solid ${MUT};color:${MUT};border-radius:8px;padding:4px 14px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;transform:rotate(-4deg)">no key: 401</div>`);
  body += K.el("s200", "left:1450px;top:130px;opacity:0", `<div style="border:5px solid ${ACC};color:${ACC};border-radius:8px;padding:4px 14px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;transform:rotate(3deg)">right key: 200</div>`);
  const c = k => q("g057", Math.min(k, last("g057")));
  js += K.fadeIn("#s401", c(0), 0.25) + K.fadeIn("#s200", c(0) + 0.2, 0.25) + K.fadeIn("#rt57", c(0) + 0.5) + "\n";
  // hero: the five words, typed word by word on cue 3
  const words = ["This", "response", "has", "five", "words"];
  words.forEach((w, i) => {
    js += `tl.call(function(){var e=document.getElementById("w57-${i}");if(e)e.style.opacity=1;},[],${(c(2) + i * 0.16).toFixed(2)});\n`;
  });
  // build the five-word span by rewriting the content line with per-word spans
  js = js.replace('tl.fromTo("#cu57-l3"', 'tl.set("#cu57-l3",{innerHTML:\'    "<span id="w57-0" style="opacity:0">This</span> <span id="w57-1" style="opacity:0">response</span> <span id="w57-2" style="opacity:0">has</span> <span id="w57-3" style="opacity:0">five</span> <span id="w57-4" style="opacity:0">words</span>"\'},0);tl.fromTo("#cu57-l3"');
  body += K.chipHTML("w57c", "left:1560px;top:770px;opacity:0", "five words back", { fs: 24 });
  js += K.popIn("#w57c", c(2) + 1.0, 0.35) + "\n";
  js += K.loop(D, "#cu57-l3", c(2) + 1.2, 1.05, { opacity: 0.75 }, "steps(2)");
  return { body, js };
};

// g058 http not https, tunnel shield draws over it
SCENES.g058 = D => {
  let body = paper();
  body += K.el("url58", "left:480px;top:330px;opacity:0",
    `<div style="position:relative;font-family:'PlexMono',monospace;font-size:52px;color:${INK}"><span id="hs58" style="color:${MUT};border-bottom:4px solid ${MUT}">http://</span>100.98.x.x:8000<div id="hsx58" style="position:absolute;left:6px;top:58px;width:206px;height:5px;background:${MUT};border-radius:3px;opacity:0"></div></div>`);
  body += K.svg("shield58", "left:430px;top:230px;width:230px;height:270px;color:" + INK + ";opacity:0", "0 0 230 270",
    K.P("M115,16 C170,40 205,50 214,58 L214,150 C214,210 168,244 115,258 C62,244 16,210 16,150 L16,58 C25,50 60,40 115,16 Z", 6) +
    `<path id="sk58" class="dr" d="M70,130 L102,162 L162,96" pathLength="1" fill="none" stroke="${ACC}" stroke-width="10" stroke-linecap="round" opacity="0"/>`);
  body += K.CAPTION("quote58", "left:480px;top:560px;opacity:0", "Tailscale already encrypts the wire.", 30);
  const c = k => q("g058", Math.min(k, last("g058")));
  let js = K.fadeUp("#url58", c(0) - 0.2, 0.35);
  // honest glyph: http:// gets struck once, transform-free (a div overlay strike, no text reflow)
  js += `tl.to("#hs58",{color:"${INK}",borderBottomColor:"${ACC}",duration:0.25,immediateRender:false},${c(0).toFixed(2)});
tl.to("#hsx58",{opacity:1,duration:0.2,immediateRender:false},${(c(0) + 0.3).toFixed(2)});\n`;
  js += K.fadeIn("#shield58", c(1), 0.05) + K.draw("#shield58 path", c(1), 0.6) + "\n";
  js += `tl.to("#sk58",{opacity:1,duration:0.01,immediateRender:false},${(c(1) + 0.5).toFixed(2)});
tl.fromTo("#sk58",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.3,ease:"power2.out",immediateRender:false},${(c(1) + 0.5).toFixed(2)});\n`;
  js += K.fadeIn("#quote58", c(1) + 0.9) + "\n";
  js += K.loop(D, "#shield58", c(1) + 1.2, 1.7, { scale: 1.015 }, "sine.inOut");
  return { body, js };
};

// g059 the vault: fog clears, four hanging folders, Buddhi nameplate (accent once)
SCENES.g059 = D => {
  let body = paper();
  // fog: drifting cloud outlines, they clear on cue 1
  body += K.svg("fog59", "left:120px;top:170px;width:1680px;height:700px;color:" + RULE + ";opacity:0", "0 0 1680 700",
    [0, 1, 2].map(r => [0, 1, 2, 3].map(k => `<path class="dr" d="M${140 + k * 420},${150 + r * 200} C${220 + k * 420},${90 + r * 200} ${330 + k * 420},${90 + r * 200} ${400 + k * 420},${150 + r * 200} C${470 + k * 420},${100 + r * 200} ${560 + k * 420},${130 + r * 200} ${580 + k * 420},${170 + r * 200}" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`).join("")).join(""));
  // the vault: strongbox body
  body += K.svg("vault59", "left:640px;top:200px;width:640px;height:600px;color:" + INK + ";opacity:0", "0 0 640 600",
    K.RECT(null, 30, 60, 580, 500, 18, 8) + K.RECT(null, 66, 96, 508, 428, 12, 4) +
    K.CIRC(null, 320, 310, 58, 6) + K.P("M320,310 L356,274", 6) +
    `<text x="320" y="44" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="26" fill="${MUT}">a model forgets everything</text>`);
  // four hanging folders
  const fl = ["Areas", "Projects", "Resources", "Archives"];
  fl.forEach((t, k) => {
    body += K.el(`fol59-${k}`, `left:${220 + k * 370}px;top:740px;width:300px;height:210px;opacity:0`,
      `<svg width="300" height="210" viewBox="0 0 300 210" style="overflow:visible;color:${INK}">
         ${K.P("M20,40 L110,40 L136,66 L280,66 L280,190 L20,190 Z", 5)}
         ${K.P("M20,40 L20,16", 4)}${K.P("M280,40 L280,16", 4)}
         <text x="150" y="150" text-anchor="middle" font-family="SatoshiBold,Satoshi,sans-serif" font-size="32" fill="currentColor">${t}</text>
       </svg>`);
  });
  // note glyphs settling into folders
  for (let k = 0; k < 4; k++)
    body += K.svg(`note59-${k}`, `left:${330 + k * 370}px;top:520px;width:54px;height:66px;color:${MUT};opacity:0`, "0 0 54 66",
      K.RECT(null, 6, 6, 42, 54, 4, 4) + K.P("M16,24 L38,24", 3) + K.P("M16,36 L38,36", 3) + K.P("M16,48 L30,48", 3));
  // Buddhi nameplate (the single accent)
  body += K.el("name59", "left:822px;top:110px;opacity:0",
    `<div style="border:6px solid ${ACC};color:${ACC};border-radius:10px;padding:10px 30px;font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:52px;letter-spacing:.06em">BUDDHI</div>`);
  const c = k => q("g059", Math.min(k, last("g059")));
  let js = K.fadeIn("#fog59", 0.1, 0.4) + K.draw("#fog59 path", 0.15, 0.8) + "\n";
  js += `tl.to("#fog59",{opacity:0,filter:"blur(3px)",duration:1.0,ease:"power1.in",immediateRender:false},${(c(0) + 0.3).toFixed(2)});\n`;
  js += K.fadeIn("#vault59", c(0) + 0.4, 0.05) + K.draw("#vault59 rect, #vault59 circle, #vault59 path", c(0) + 0.4, 0.8) + "\n";
  js += K.stampIn("#name59", c(2), -1) + "\n";
  for (let k = 0; k < 4; k++) {
    const t = c(3 + k);
    js += K.fadeUp(`#fol59-${k}`, t, 0.35) + "\n";
    js += K.fadeIn(`#note59-${k}`, t + 0.3, 0.1) + `tl.to("#note59-${k}",{y:120,rotation:6,duration:0.5,ease:"power2.in",immediateRender:false},${(t + 0.4).toFixed(2)});
tl.to("#note59-${k}",{opacity:0,duration:0.25,immediateRender:false},${(t + 0.9).toFixed(2)});\n`;
  }
  js += K.loop(D, "#vault59 circle", c(0) + 1.6, 2.4, { rotation: 26, svgOrigin: "320 310" }, "sine.inOut");
  return { body, js };
};

// g060 real Obsidian capture: shared cursors on one line, caret + list idle.
// PRIVACY (review 2026-12-30): the file tree names real client projects and
// people, the tab names a real plan file, and the note body is a private
// working plan with vendor names and prices. All three regions are covered by
// placeholder bars inside the photo wrapper (K.photo overlay) so they ride the
// Ken Burns drift. Bars are the capture's own sampled backgrounds (#181824
// sidebar, #1E1E2D editor), reading as redaction rather than as stickers.
SCENES.g060 = D => {
  let body = paper();
  const overlay =
    barBlock(232, 52, 218, 322, "#181824", 16, 9) +       // file tree: real project + person names
    barBlock(248, 8, 340, 30, "#181824", 16, 9) +         // breadcrumb: Projects / Applied AI / <plan>.md
    barBlock(398, 8, 250, 30, "#181824", 16, 9) +         // open tab: the plan file name
    barBlock(640, 40, 840, 760, "#1E1E2D", 19, 10);       // note body: private plan text
  const hero = K.photo("ph60", { src: "Obsidian.png", x: 220, y: 120, w: 1480, h: 800, t: 0, d: D, s0: 1.0, s1: 1.022, dx: -14, dy: -8, overlay });
  body += hero.body;
  body += `<div style="position:absolute;left:220px;top:120px;width:1480px;height:800px;border:6px solid ${INK};border-radius:14px;pointer-events:none"></div>`;
  // two cursor chips on one line (you + harness) — the shared cursor: one accent
  body += K.el("cur-you", "left:900px;top:430px;width:0;height:0;border-left:22px solid " + INK + ";border-top:7px solid transparent;border-bottom:22px solid transparent;opacity:0", "");
  body += K.el("lab-you", "left:880px;top:388px;opacity:0", `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${BG};background:${INK};border-radius:6px;padding:3px 12px">you</div>`);
  body += K.el("cur-ha", "left:1120px;top:470px;width:0;height:0;border-left:22px solid " + ACC + ";border-top:7px solid transparent;border-bottom:22px solid transparent;opacity:0", "");
  body += K.el("lab-ha", "left:1100px;top:428px;opacity:0", `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${K.ONACC};background:${ACCS};border:2px solid ${ACC};border-radius:6px;padding:3px 12px">harness</div>`);
  body += K.el("pencil60", "left:1500px;top:400px;opacity:0",
    `<svg width="70" height="70" viewBox="0 0 70 70" style="overflow:visible;color:${INK}"><path class="dr" d="M10,58 L14,44 L50,8 L62,20 L26,56 Z" pathLength="1" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"/><path class="dr" d="M18,60 L56,60" pathLength="1" fill="none" stroke="${ACC}" stroke-width="5" stroke-linecap="round"/></svg>`);
  body += realTag("rt60", "Obsidian vault, titles placeholdered", "left:220px;top:950px");
  let js = hero.js;
  const c = k => q("g060", Math.min(k, last("g060")));
  js += K.fadeIn("#rt60", 0.5) + "\n";
  js += K.fadeIn("#cur-you", c(1) + 0.2, 0.1) + K.fadeIn("#lab-you", c(1) + 0.2, 0.1) + "\n";
  // both cursors land together on "harness reads and writes": one file, two writers
  js += K.fadeIn("#cur-ha", c(2) + 0.15, 0.1) + K.fadeIn("#lab-ha", c(2) + 0.15, 0.1) + "\n";
  js += K.fadeIn("#pencil60", c(3), 0.2) + K.draw("#pencil60 path", c(3) + 0.1, 0.4) + "\n";
  // idle: both carets blink out of phase (the shared-file idea keeps breathing)
  js += K.loop(D, "#cur-you", c(2) + 0.5, 0.85, { opacity: 0.15 }, "steps(2)");
  js += K.loop(D, "#cur-ha", c(2) + 0.95, 0.85, { opacity: 0.15 }, "steps(2)");
  return { body, js, assets: ["Obsidian.png"] };
};

// g061 the sync compromise: three chips + small honest vendor cloud
SCENES.g061 = D => {
  let body = paper();
  const chip = (id, x, t, extra) => K.el(id, `left:${x}px;top:430px;opacity:0`,
    `<div style="text-align:center;width:340px">
       <svg width="150" height="120" viewBox="0 0 150 120" style="overflow:visible;color:${INK}">${extra}</svg>
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:32px;color:${INK};margin-top:14px">${t}</div>
     </div>`);
  body += chip("dA", 180, "phone", K.P("M45,14 L105,14 C111,14 114,18 114,23 L114,97 C114,102 111,106 105,106 L45,106 C39,106 36,102 36,97 L36,23 C36,18 39,14 45,14 Z", 4));
  body += chip("dB", 790, "laptop", K.P("M30,26 L120,26 L120,82 L30,82 Z", 4) + K.P("M14,98 L136,98", 5));
  body += chip("dC", 1400, "the spark", K.P("M30,30 L100,30 L120,50 L120,94 L30,94 Z", 4) + `<circle cx="108" cy="84" r="4.4" fill="currentColor"/>`);
  // the small cloud (vendor mark placeholder, labeled honestly)
  body += K.svg("cloud61", "left:790px;top:190px;width:150px;height:90px;color:" + MUT + ";opacity:0", "0 0 150 90",
    K.P("M36,70 C16,70 10,50 26,42 C24,24 46,14 60,24 C70,8 100,10 106,28 C128,26 138,48 122,60 C130,72 118,80 106,78 Z", 4));
  body += K.span("vl61", "left:700px;top:296px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:" + MUT + ";opacity:0", "Obsidian Sync (vendor, not local)");
  // sync arrows pulse through the cloud
  body += K.svg("ar61", "left:330px;top:250px;width:1240px;height:120px;color:" + MUT + ";opacity:0", "0 0 1240 120",
    K.P("M60,90 C240,10 420,10 560,42", 4) + K.P("M680,42 C820,10 1000,10 1180,90", 4) +
    K.P("M536,30 L564,44 L534,58", 4) + K.P("M1156,76 L1184,90 L1154,104", 4));
  body += K.chipHTML("sub61", "left:1400px;top:130px;opacity:0", "one paid subscription", { fs: 26 });
  body += K.chipHTML("ver61", "left:180px;top:130px;opacity:0", "version history", { fs: 26 });
  const c = k => q("g061", Math.min(k, last("g061")));
  let js = K.fadeUp("#dA", 0.15, 0.3) + K.fadeUp("#dB", 0.3, 0.3) + K.fadeUp("#dC", 0.45, 0.3) + "\n";
  js += K.popIn("#sub61", c(0), 0.35) + "\n";
  js += K.fadeIn("#cloud61", c(1), 0.3) + K.fadeIn("#vl61", c(1) + 0.3) + K.fadeIn("#ar61", c(2), 0.3) + K.draw("#ar61 path", c(2), 0.5) + "\n";
  js += K.popIn("#ver61", c(3), 0.35) + "\n";
  // idle: arrows shimmer (the carries pulse)
  js += K.loop(D, "#ar61 path", c(2) + 0.8, 1.7, { opacity: 0.45 }, "sine.inOut");
  return { body, js };
};

// g062 git receipts vs merge knot vs the paid card
SCENES.g062 = D => {
  let body = paper();
  body += contrast();
  // left: receipt printing with stamps
  body += K.el("rec62", "left:170px;top:230px;width:700px;background:" + BG + ";border:5px solid " + INK + ";border-radius:12px;opacity:0",
    `<div style="padding:26px 36px;font-family:'PlexMono',monospace;font-size:28px;color:${INK}">
       <div>$ git init</div>
       <div>$ git add .</div>
       <div>$ git commit -m "notes"</div>
       <div>$ git push</div>
     </div>
     <div style="border-top:3px dashed ${RULE};padding:14px 36px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT}">receipts and history, free</div>`);
  for (let k = 0; k < 4; k++)
    body += K.el(`stm62-${k}`, `left:${440 + (k % 2) * 150}px;top:${250 + k * 74}px;opacity:0`, `<div style="border:5px solid ${INK};border-radius:6px;padding:2px 10px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};transform:rotate(${-6 + k * 4}deg)">OK</div>`);
  // right: merge-conflict knot that tightens
  body += K.svg("knot62", "left:1090px;top:250px;width:640px;height:420px;color:" + INK + ";opacity:0", "0 0 640 420",
    K.P("M40,60 C240,60 300,200 420,200 C540,200 560,120 610,120", 6) +
    K.P("M40,360 C240,360 300,220 420,220 C540,220 560,300 610,300", 6) +
    `<path id="k62x" class="dr" d="M300,160 L420,260 M420,160 L300,260" pathLength="1" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" opacity="0"/>`);
  body += K.chipHTML("conf62", "left:1240px;top:700px;opacity:0", "merge conflict", { fs: 30 });
  // the paid card slides over the knot on the final cue
  body += K.el("pay62", "left:1090px;top:180px;width:640px;height:480px;background:" + BG + ";border:6px solid " + INK + ";border-radius:16px;box-shadow:0 16px 52px rgba(0,0,0,.28);opacity:0",
    `<div style="padding:34px 42px;text-align:center">
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:54px;color:${INK}">$4<span style="font-size:30px;color:${MUT}">/month</span></div>
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 500;font-size:28px;color:${MUT};margin-top:16px">what the subscription is for:</div>
       <div style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 900;font-size:36px;color:${INK};margin-top:10px">never untangling that knot</div>
     </div>`);
  function contrast() { return `<div style="position:absolute;left:958px;top:170px;width:4px;height:740px;background:${RULE}"></div>`; }
  const c = k => q("g062", Math.min(k, last("g062")));
  let js = K.fadeUp("#rec62", c(0) - 0.2, 0.4);
  for (let k = 0; k < 4; k++) js += K.stampIn(`#stm62-${k}`, c(1) + k * 0.18, -6 + k * 4) + "\n";
  js += K.fadeIn("#knot62", c(1) + 0.4, 0.3) + K.draw("#knot62 path", c(1) + 0.4, 0.7) + "\n";
  // the knot tightens on cue 3
  js += `tl.to("#knot62",{scale:0.9,svgOrigin:"320 210",duration:0.6,ease:"power2.in",immediateRender:false},${c(2).toFixed(2)});
tl.to("#k62x",{opacity:1,duration:0.01,immediateRender:false},${c(2).toFixed(2)});
tl.fromTo("#k62x",{strokeDashoffset:1},{strokeDashoffset:0,duration:0.3,immediateRender:false},${(c(2) + 0.1).toFixed(2)});\n`;
  js += K.popIn("#conf62", c(2) + 0.5, 0.3) + "\n";
  // the trade made visible, not a dunk: card slides over the knot's right side
  // and leaves its left tangle peeking out (review 2026-12-30: full cover hid
  // the very knot the price is answering), receipt stays lit
  js += `tl.fromTo("#pay62",{opacity:0,x:240},{opacity:1,x:150,duration:0.6,ease:"power3.out",immediateRender:false},${c(3).toFixed(2)});\n`;
  js += K.loop(D, "#pay62", c(3) + 0.9, 1.9, { y: -5 }, "sine.inOut");
  return { body, js };
};

// g063 trust quote: three state chips, fork to Git, escape door (accent once: the lock)
SCENES.g063 = D => {
  let body = paper();
  body += K.DISPLAY("qt63", "left:230px;top:160px;width:1460px", "Trusting a small company's<br/>cryptography.", 64);
  const chips = [
    ["Obsidian keeps servers", ""],
    ["end to end encrypted", "lock"],
    ["keys split, my half local", ""],
  ];
  chips.forEach(([t, ic], k) => {
    body += K.el(`ch63-${k}`, `left:230px;top:${440 + k * 120}px;opacity:0`, `
      <div style="display:flex;align-items:center;gap:20px">
        ${ic ? `<svg id="lk63" width="60" height="72" viewBox="0 0 60 72" style="overflow:visible;color:${ACC}"><rect x="8" y="30" width="44" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="5"/><path class="dr" d="M18,30 L18,18 C18,6 42,6 42,18 L42,30" pathLength="1" fill="none" stroke="currentColor" stroke-width="5"/></svg>` : `<span style="width:60px"></span>`}
        <span style="font-family:Satoshi,sans-serif;font-variation-settings:'wght' 700;font-size:42px;color:${INK}">${t}</span>
      </div>`);
  });
  // fork glyph branches to a folder chip
  body += K.svg("fork63", "left:1180px;top:470px;width:420px;height:230px;color:" + INK + ";opacity:0", "0 0 420 230",
    K.CIRC(null, 40, 40, 14, 5) + K.CIRC(null, 120, 120, 14, 5) + K.CIRC(null, 40, 200, 14, 5) +
    K.P("M40,54 C40,100 70,120 106,120", 4) + K.P("M40,54 L40,186", 4) +
    K.RECT(null, 250, 90, 150, 90, 8, 5) + K.P("M250,110 L280,110 L296,126 L400,126 L400,180 L250,180 Z", 4));
  body += K.span("git63", "left:1290px;top:724px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:" + MUT + ";opacity:0", "Git still works");
  // escape-hatch door, dims in bottom-right (always there). RULE on the dark
  // plate is about 1.2:1, invisible: on a dark surface MUT is the dim tone.
  body += K.svg("door63", "left:1660px;top:880px;width:110px;height:150px;color:" + MUT + ";opacity:0", "0 0 110 150",
    K.RECT(null, 14, 10, 82, 130, 8, 5) + K.CIRC(null, 80, 78, 6, 4));
  const c = k => q("g063", Math.min(k, last("g063")));
  let js = K.fadeUp("#qt63", 0.15, 0.5);
  for (let k = 0; k < 3; k++) js += K.fadeUp(`#ch63-${k}`, c(k), 0.4) + "\n";
  js += K.draw("#ch63-1 path", c(1) + 0.4, 0.35) + "\n";
  js += K.fadeIn("#fork63", c(5) - 0.2, 0.2) + K.draw("#fork63 path, #fork63 circle, #fork63 rect", c(5), 0.6) + K.fadeIn("#git63", c(5) + 0.6) + "\n";
  // door arrives with the Git-still-works line: both are the escape hatch beat
  js += K.fadeIn("#door63", c(5), 0.5) + "\n";
  js += K.loop(D, "#door63", c(5) + 1.0, 2.0, { x: -4 }, "sine.inOut");
  js += K.drift(D);
  return { body, js };
};
