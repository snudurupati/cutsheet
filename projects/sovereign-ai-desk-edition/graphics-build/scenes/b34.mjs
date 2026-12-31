// b34: g034-g043 (fix chips, key-to-file, launcher payoff, verification trio, memory dots, uptime gag, audit restage, audit wins, ssh pair, ufw door)
import { K, q, qe, last, INK, BG, RULE, ACC, ACCS, MUT, paper, renderedTag, realTag } from "../components/ctx.mjs";

export const SCENES = {};

// g034 fix card: four chips, shield closes around them
SCENES.g034 = D => {
  let body = paper();
  const chips = ["detached", "restart=unless-stopped", "--network host", "cache mounted"];
  chips.forEach((t, k) => {
    body += K.chipHTML(`fc34-${k}`, `left:${300 + (k % 2) * 660}px;top:${300 + Math.floor(k / 2) * 190}px;opacity:0`, t, { fs: 40, mono: k === 1 });
  });
  body += K.svg("sh34", "left:230px;top:190px;width:1460px;height:520px;color:" + INK + ";opacity:0", "0 0 1460 520",
    K.P("M730,10 C1180,10 1420,90 1440,180 L1440,330 C1440,440 1140,505 730,510 C320,505 20,440 20,330 L20,180 C40,90 280,10 730,10 Z", 7));
  let js = "";
  const c = k => q("g034", Math.min(k, last("g034")));
  // chips land staggered across the beat (four chips, three cues + settle)
  for (let k = 0; k < 4; k++) js += K.popIn(`#fc34-${k}`, c(0) + 0.15 + k * 0.3, 0.35) + "\n";
  js += K.fadeIn("#sh34", c(2), 0.05) + K.draw("#sh34 path", c(2) + 0.05, 0.7) + "\n";
  // the shield is the one accent, once
  js += `tl.to("#sh34 path",{stroke:"${ACC}",duration:0.3,immediateRender:false},${(c(2) + 0.75).toFixed(2)});
tl.to("#sh34 path",{stroke:"currentColor",duration:0.6,immediateRender:false},${(c(2) + 1.4).toFixed(2)});\n`;
  js += K.loop(D, "#sh34", c(2) + 2.1, 1.8, { scale: 1.008 }, "sine.inOut");
  return { body, js };
};

// g035 key to file: hex stream blurs into ~/.vllm_api_key, lock + chmod 600
SCENES.g035 = D => {
  let body = paper();
  body += K.svg("key35", "left:260px;top:360px;width:180px;height:180px;color:" + INK, "0 0 180 180",
    K.CIRC(null, 62, 90, 34, 6) + K.P("M94,90 L166,90", 6) + K.P("M138,90 L138,116", 6) + K.P("M158,90 L158,112", 6));
  body += K.el("hex35", "left:520px;top:402px;width:520px;font-family:'PlexMono',monospace;font-size:30px;color:" + RULE + ";letter-spacing:2px;opacity:0;filter:blur(0px)", "9f2ac7e18b4d6f03d5a9e7c2b1f8046e...");
  body += K.el("file35", "left:1180px;top:330px;width:470px;opacity:0",
    `<div style="font-family:'PlexMono',monospace;font-size:30px;color:${INK};background:${BG};border:4px solid ${INK};border-radius:10px;padding:20px 26px">~/.vllm_api_key</div>`);
  body += K.chipHTML("lock35", "left:1180px;top:472px;opacity:0", "chmod 600", { fs: 26, mono: true });
  body += K.svg("lock35g", "left:1420px;top:316px;width:90px;height:110px;color:" + INK + ";opacity:0", "0 0 90 110",
    K.RECT(null, 14, 46, 62, 54, 8, 5) + `<path id="lk35-sh" class="dr" d="M28,46 L28,26 C28,10 62,10 62,26 L62,46" pathLength="1" fill="none" stroke="currentColor" stroke-width="6"/>`);
  // launcher arrow on "reads on startup"
  body += K.svg("arr35", "left:300px;top:600px;width:900px;height:120px;color:" + MUT + ";opacity:0", "0 0 900 120",
    K.P("M20,20 C300,110 620,110 870,40", 4) + K.P("M842,22 L872,40 L842,60", 4));
  // caption sits below the arrow's belly (curve dips to y682): was struck through at 640
  body += K.CAPTION("lch35", "left:300px;top:730px;opacity:0", "the launcher reads it on startup");
  let js = "";
  const c = k => q("g035", Math.min(k, last("g035")));
  js += K.draw("#key35 path, #key35 circle", c(0), 0.5) + "\n";
  js += K.fadeIn("#hex35", c(0) + 0.4, 0.2) + `tl.to("#hex35",{x:560,filter:"blur(4px)",opacity:0,duration:1.0,ease:"power1.in",immediateRender:false},${(c(1) + 0.1).toFixed(2)});\n`;
  js += K.fadeUp("#file35", c(1) + 0.7, 0.4) + K.popIn("#lock35", c(1) + 1.1) + "\n";
  // accent once: the lock snaps
  js += K.fadeIn("#lock35g", c(1) + 1.1, 0.15) + `tl.to("#lk35-sh",{stroke:"${ACC}",duration:0.01,immediateRender:false},${(c(1) + 1.3).toFixed(2)});
tl.to("#lk35-sh",{stroke:"currentColor",duration:0.5,immediateRender:false},${(c(1) + 1.8).toFixed(2)});\n`;
  js += K.fadeIn("#arr35", c(2), 0.3) + K.draw("#arr35 path", c(2) + 0.1, 0.5) + K.fadeIn("#lch35", c(2) + 0.4) + "\n";
  js += K.loop(D, "#key35", c(2) + 1.0, 1.7, { rotate: 4 }, "sine.inOut");
  return { body, js };
};

// g036 the launcher payoff: full script types in line by line, tokens highlight on cues
SCENES.g036 = D => {
  let body = paper();
  const lines = [
    { text: "docker run -d \\", t: 0.2, bold: true },
    { text: '  --name "vllm-spark-128gb-qwen38-flash-next" \\', t: 0.5, dim: true },
    { text: "  --restart unless-stopped \\", t: 0.9 },
    { text: "  --gpus all \\", t: 1.5 },
    { text: "  --ipc host \\", t: 1.65, dim: true },
    { text: "  --network host \\", t: 1.9 },
    { text: "  --shm-size=16g \\", t: 2.2, dim: true },
    { text: '  -v "$HF_CACHE_DIR:/root/.cache/huggingface" \\', t: 2.5 },
    { text: '  "$IMAGE" \\', t: 2.9, dim: true },
    { text: "  --model Qwen/Qwen3.8-Flash-Next-FP4", t: 3.1, dim: true },
  ];
  const t = K.terminal("lz36", { x: 240, y: 150, w: 1440, h: 700, title: "run-vllm.sh", chip: "real", fs: 30, lines });
  body += t.body; let js = t.js;
  body += realTag("rt36", "run-vllm.sh, Virinchi", "left:240px;top:880px");
  const c = k => q("g036", Math.min(k, last("g036")));
  // typed in line by line (t values above); cue highlights land on the tokens
  js += `tl.to("#lz36-l0",{color:"${ACC}",duration:0.2,immediateRender:false},${c(0).toFixed(2)});
tl.to("#lz36-l0",{color:"${BG}",duration:0.5,immediateRender:false},${(c(0) + 0.9).toFixed(2)});\n`;
  // the restart policy token is the one accent: boxed once on its cue
  js += `tl.to("#lz36-l2",{color:"${ACC}",fontWeight:500,duration:0.2,immediateRender:false},${c(1).toFixed(2)});
tl.to("#lz36-l2",{color:"${BG}",fontWeight:400,duration:0.6,immediateRender:false},${(c(1) + 1.4).toFixed(2)});\n`;
  js += `tl.to("#lz36-l5",{color:"${ACC}",duration:0.2,immediateRender:false},${c(2).toFixed(2)});
tl.to("#lz36-l5",{color:"${BG}",duration:0.5,immediateRender:false},${(c(2) + 0.9).toFixed(2)});\n`;
  js += `tl.to("#lz36-l3",{color:"${ACC}",duration:0.2,immediateRender:false},${c(3).toFixed(2)});
tl.to("#lz36-l3",{color:"${BG}",duration:0.5,immediateRender:false},${(c(3) + 0.9).toFixed(2)});\n`;
  js += `tl.to("#lz36-l7",{color:"${ACC}",duration:0.2,immediateRender:false},${c(4).toFixed(2)});
tl.to("#lz36-l7",{color:"${BG}",duration:0.5,immediateRender:false},${(c(4) + 0.9).toFixed(2)});\n`;
  js += K.fadeIn("#rt36", c(0) + 0.6) + "\n";
  js += K.loop(D, "#lz36-l9", c(4) + 1.4, 1.05, { opacity: 0.6 }, "steps(2)");
  return { body, js };
};

// g037 three verification rows, each a real mini capture, 401 zoom
SCENES.g037 = D => {
  let body = paper();
  // header lands early: the opener no longer plays to an empty frame
  body += K.EYEBROW("ey37", "left:200px;top:96px;opacity:0", "three checks, one claim");
  body += K.accentRule("er37", "left:200px;top:158px;opacity:0", 240);
  // right-rail check stamps: each row gets its tick as it lands (right half was dead)
  for (let k = 0; k < 3; k++)
    body += `<svg id="ck37-${k}" style="position:absolute;left:1700px;top:${300 + k * 210}px;width:68px;height:68px;overflow:visible;color:${ACC};opacity:0" viewBox="0 0 68 68"><path class="dr" d="M10,36 L27,53 L58,14" pathLength="1" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>`;
  const rows = [
    ["RestartPolicy: unless-stopped", "docker inspect", "ch06-restart-policy"],
    ["Model loading took 70.32 GiB ... 164.97s", "docker logs", "ch06-log-loading"],
    ["no key: 401   right key: 200", "curl", "ch09-curl"],
  ];
  rows.forEach(([out, cmd, sid], k) => {
    body += K.el(`v37-${k}`, `left:200px;top:${230 + k * 210}px;width:1300px;opacity:0`,
      `<div style="font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${MUT};margin-bottom:10px">${k + 1}. ${cmd}</div>
       <div style="font-family:'PlexMono',monospace;font-size:30px;color:${BG};background:${INK};border:4px solid ${INK};border-radius:10px;padding:16px 24px;display:inline-block">${out}</div>`);
  });
  body += realTag("rt37", "restart policy, logs, curl: Virinchi", "left:200px;top:900px");
  body += K.chipHTML("c401", "left:1440px;top:620px;opacity:0", "401: working as intended", { fs: 28, bg: INK, fg: BG, border: INK });
  let js = "";
  const c = k => q("g037", Math.min(k, last("g037")));
  js += K.fadeIn("#ey37", 0.15) + `tl.fromTo("#er37",{width:0},{width:240,duration:0.5,ease:"power2.out",immediateRender:false},0.3);\n`;
  for (let k = 0; k < 3; k++) {
    js += K.fadeUp(`#v37-${k}`, c(1 + k), 0.45) + "\n";
    js += K.fadeIn(`#ck37-${k}`, c(1 + k) + 0.35, 0.05) + K.draw(`#ck37-${k} path`, c(1 + k) + 0.4, 0.3) + "\n";
    // idle between rows: each mono line drifts a hair (thumbnail scroll feel)
    js += K.loop(D, `#v37-${k} div:nth-child(2)`, c(1 + k) + 0.8, 2.3, { x: -6 }, "sine.inOut");
  }
  js += K.fadeIn("#rt37", c(1)) + "\n";
  js += K.popIn("#c401", c(3), 0.4) + `tl.fromTo("#c401",{scale:1},{scale:1.08,duration:0.35,ease:"back.out(2)",immediateRender:false},${(c(3) + 0.45).toFixed(2)});
tl.to("#c401",{scale:1,duration:0.3,immediateRender:false},${(c(3) + 0.9).toFixed(2)});\n`;
  return { body, js };
};

// g038 121 memory dots, free -h strip, nvidia-smi N/A gag
SCENES.g038 = D => {
  let body = paper();
  const gx = 360, gy = 150, cell = 64; // 11 x 11 grid inside safe margins
  for (let i = 0; i < 121; i++) {
    const r = Math.floor(i / 11), cix = i % 11;
    body += `<div id="d38-${i}" style="position:absolute;left:${gx + cix * cell}px;top:${gy + r * cell}px;width:44px;height:44px;border:3px solid ${RULE};border-radius:50%"></div>`;
  }
  body += K.CAPTION("key38", `left:${gx}px;top:${gy + 11 * cell + 16}px`, "1 dot = 1 GiB", 24);
  body += K.numHero("n38", "left:1400px;top:190px", "0", 200);
  body += K.CAPTION("of121", "left:1416px;top:460px", "of 121 GiB, one pool", 28);
  // real free -h strip
  body += K.el("free38", "left:360px;top:930px;width:1300px;font-family:'PlexMono',monospace;font-size:28px;color:" + MUT + ";opacity:0",
    "Mem:  121Gi total   103Gi used   16Gi free   195Mi shared   3.5Gi buff/cache");
  body += realTag("rt38", "free -h, Virinchi", "left:360px;top:986px");
  // nvidia-smi N/A stamp fades after
  body += K.el("smi38", "left:1400px;top:560px;opacity:0",
    `<div style="font-family:'PlexMono',monospace;font-size:28px;color:${INK};border:4px solid ${INK};border-radius:10px;padding:14px 22px;transform:rotate(-3deg)">nvidia-smi: N/A</div>`);
  let js = "";
  const c = k => q("g038", Math.min(k, last("g038")));
  // grid appears with the pool idea; clusters light on "103 of 121"
  js += K.fadeIn("#n38", 0.1) + K.fadeIn("#of121", 0.3) + "\n";
  const lit = new Set([...Array(71).keys()]);   // weights cluster
  for (let i = 71; i < 103; i++) lit.add(i);    // cache cluster (contiguous tail for clean two-cluster read)
  for (let i = 0; i < 121; i++)
    js += `tl.to("#d38-${i}",{opacity:1,duration:0.01,immediateRender:false},${(0.2 + i * 0.004).toFixed(3)});\n`;
  for (let i = 0; i < 121; i++) {
    if (!lit.has(i)) continue;
    const fill = i < 71 ? INK : ACCS;
    js += `tl.to("#d38-${i}",{background:"${fill}",borderColor:"${fill === INK ? INK : ACC}",duration:0.08,immediateRender:false},${(c(3) + i * 0.011).toFixed(2)});\n`;
  }
  js += K.countUp("n38", 0, 103, c(3), 1.1, "int") + "\n";
  js += K.fadeIn("#free38", c(1), 0.3) + K.fadeIn("#rt38", c(1) + 0.4) + "\n";
  // the honest-check gag
  js += K.stampIn("#smi38", c(2), -3) + `tl.to("#smi38",{opacity:0,duration:0.4,immediateRender:false},${(c(2) + 2.4).toFixed(2)});\n`;
  // idle: a few unlit dots flicker like allocation churn
  [104, 111, 117, 108, 114, 120].forEach((i, k) => { js += K.loop(D, `#d38-${i}`, c(3) + 1.5 + k * 0.33, 1.6, { borderColor: MUT }, "steps(2)"); });
  return { body, js };
};

// g039 docker ps + clock sweeping 20min, Up 9 days highlight
SCENES.g039 = D => {
  let body = paper();
  const t = K.terminal("ps39", { x: 420, y: 170, w: 1080, h: 470, title: "docker ps", chip: "real", fs: 30,
    lines: [
      { text: "$ docker ps", t: 0.25 },
      { text: "NAMES                            STATUS", t: 0.6, dim: true },
      { text: "vllm-spark-128gb-qwen38-flash-next   Up 9 days", t: 1.0 },
    ] });
  body += t.body; let js = t.js;
  body += realTag("rt39", "docker ps, Virinchi", "left:420px;top:680px");
  // clock overlay sweeping
  body += K.svg("clk39", "left:1500px;top:200px;width:250px;height:250px;color:" + INK + ";opacity:0", "0 0 250 250",
    K.CIRC(null, 125, 125, 100, 5) +
    `<path id="mk39" class="dr" d="M125,125 L125,55" pathLength="1" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>` +
    `<line id="ch39" x1="125" y1="125" x2="125" y2="42" stroke="${ACC}" stroke-width="6" stroke-linecap="round" style="transform-origin:125px 125px"/>`);
  body += K.CAPTION("cap39", "left:1550px;top:470px;opacity:0", "20 minutes", 26);
  const c = k => q("g039", Math.min(k, last("g039")));
  js += K.fadeIn("#clk39", c(0) + 0.2, 0.3) + K.draw("#mk39", c(0) + 0.5, 0.3) + K.fadeIn("#cap39", c(0) + 0.6) + "\n";
  // hand keeps sweeping (idle + the 20min gag)
  js += `tl.fromTo("#ch39",{rotation:0},{rotation:360,duration:4.2,repeat:999,ease:"none",immediateRender:false},${(c(0) + 0.4).toFixed(2)});\n`;
  // the understatement: Up 9 days highlights on "still up" (the one accent)
  js += `tl.to("#ps39-l2",{color:"${ACC}",fontWeight:500,duration:0.25,immediateRender:false},${c(1).toFixed(2)});\n`;
  return { body, js };
};

// g040 audit clipboard restage: three commands typed onto a sheet, real thumbnails
SCENES.g040 = D => {
  let body = paper();
  body += K.svg("clip40", "left:300px;top:130px;width:1100px;height:820px;color:" + INK + ";opacity:0", "0 0 1100 820",
    K.RECT(null, 60, 50, 980, 720, 14, 5) +
    K.RECT("clip40-clip", 470, 16, 160, 64, 12, 6) +
    `<path id="cl40-rule" class="dr" d="M120,150 L980,150" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`);
  const cmds = [
    ["$ last -n 4", "snudurup pts/0  192.168.0.x  Tue Dec 29 16:01 still logged in", "who had logged in"],
    ["$ ss -tln", "LISTEN 127.0.0.53:53   ...:8000 (vllm)", "what was listening"],
    ["$ cat /tmp/ufw-status.txt", "Status: active   [1]-[4] ALLOW IN", "what the firewall said"],
  ];
  cmds.forEach(([cmd, out, lab], k) => {
    body += K.el(`cmd40-${k}`, `left:410px;top:${230 + k * 240}px;width:880px;opacity:0`,
      `<div style="font-family:'PlexMono',monospace;font-size:29px;color:${INK}">${cmd}</div>
       <div id="out40-${k}" style="font-family:'PlexMono',monospace;font-size:28px;color:${MUT};margin-top:8px;opacity:0">${out}</div>`);
  });
  body += K.chipHTML("lab40", "left:1360px;top:700px;opacity:0", "audit before you harden", { fs: 28 });
  let js = K.fadeUp("#clip40", 0.1, 0.4);
  const c = k => q("g040", Math.min(k, last("g040")));
  // one label on the sheet at the open. The narration says "I audited it
  // before I trusted it" while the first command only lands at ~6.2s, and the
  // sheet was a blank clipboard until then (review g040 opener)
  body += K.EYEBROW("ey40", "left:430px;top:196px;opacity:0", "the audit");
  js += K.fadeIn("#ey40", 0.35) + "\n";
  // the rule under the clip: drawn, not a stray "-" sitting on the sheet from t=0
  js += K.draw("#cl40-rule", 0.55, 0.5) + "\n";
  for (let k = 0; k < 3; k++) {
    js += K.fadeIn(`#cmd40-${k}`, c(1 + k), 0.15) + `tl.fromTo("#cmd40-${k} div",{clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:0.5,ease:"none",immediateRender:false},${(c(1 + k) + 0.1).toFixed(2)});\n`;
    js += K.fadeIn(`#out40-${k}`, c(1 + k) + 0.6, 0.25) + "\n";
    // gentle scroll on the output while the beat runs
    js += K.loop(D, `#out40-${k}`, c(1 + k) + 1.0, 2.2, { x: -10 }, "sine.inOut");
  }
  js += K.popIn("#lab40", c(3), 0.4);
  return { body, js };
};

// g041 real last(1) capture with ticks on cue (wins as loud as misses)
SCENES.g041 = D => {
  let body = paper();
  const t = K.terminal("last41", { x: 300, y: 160, w: 1320, h: 560, title: "last", chip: "real", fs: 28,
    lines: [
      { text: "$ last -n 4", t: 0.25 },
      { text: "snudurup pts/0  192.168.0.x  Dec 29 16:01  still logged in", t: 0.7 },
      { text: "snudurup pts/0  192.168.0.x  Dec 29 16:00 - 16:00 (00:00)", t: 1.0 },
      { text: "snudurup pts/0  100.122.x.x  Dec 23 13:08 - 15:26 (02:17)", t: 1.3 },
      { text: "snudurup pts/0  192.168.0.x  Dec 20 07:20 - 08:55 (01:35)", t: 1.6 },
    ] });
  body += t.body; let js = t.js;
  for (let k = 0; k < 4; k++)
    body += `<svg id="tick41-${k}" style="position:absolute;left:1500px;top:${325 + k * 62}px;width:44px;height:44px;overflow:visible;color:${ACC};opacity:0" viewBox="0 0 44 44"><path class="dr" d="M6,24 L17,35 L38,9" pathLength="1" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>`;
  body += realTag("rt41", "real last(1), Virinchi", "left:300px;top:760px");
  const c = k => q("g041", Math.min(k, last("g041")));
  js += K.fadeIn("#rt41", c(0) + 0.4) + "\n";
  // ticks land on the "good news" cue (accent once: the ticks)
  for (let k = 0; k < 4; k++)
    js += K.fadeIn(`#tick41-${k}`, c(0) + 0.3 + k * 0.1, 0.05) + K.draw(`#tick41-${k} path`, c(0) + 0.3 + k * 0.1, 0.25) + "\n";
  js += `tl.to("#last41-l1, #last41-l3",{color:"${BG}",duration:0.01,immediateRender:false},${(c(1) + 0.1).toFixed(2)});\n`;
  js += K.loop(D, "#tick41-3", c(1) + 0.6, 1.4, { scale: 1.1 }, "sine.inOut");
  return { body, js };
};

// g042 the ssh pair: keys-only grep + client refusal, denied stamp equal weight
SCENES.g042 = D => {
  let body = paper();
  const t1 = K.terminal("k42", { x: 160, y: 210, w: 810, h: 380, title: "sshd config", chip: "real", fs: 27,
    lines: [
      { text: "$ grep -RhiE 'PasswordAuth...' /etc/ssh", t: 0.3, dim: true },
      { text: "PasswordAuthentication no", t: 0.8, bold: true },
      { text: "from 00-hardening.conf", t: 1.2, dim: true },
    ] });
  const t2 = K.terminal("r42", { x: 1010, y: 210, w: 810, h: 380, title: "my mac", chip: "real", fs: 27,
    lines: [
      { text: "$ ssh -o PreferredAuthentications=password \\", t: 0.5, dim: true },
      { text: "  virinchi", t: 0.9, dim: true },
      { text: "Permission denied (publickey).", t: 1.6, bold: true },
    ] });
  body += t1.body + t2.body; let js = t1.js + "\n" + t2.js;
  body += realTag("rt42a", "keys-only grep, Virinchi", "left:160px;top:640px");
  body += realTag("rt42b", "client refusal, my Mac", "left:1010px;top:640px");
  body += K.el("den42", "left:1180px;top:470px;opacity:0",
    `<div style="border:5px solid ${INK};border-radius:10px;padding:8px 20px;font-family:SatoshiBold,Satoshi,sans-serif;font-size:28px;color:${INK};transform:rotate(-4deg);background:${BG}">REFUSED</div>`);
  const c = k => q("g042", Math.min(k, last("g042")));
  js += K.fadeIn("#rt42a", c(0) + 1.4) + K.fadeIn("#rt42b", c(2) + 0.8) + "\n";
  js += `tl.to("#k42-l1",{color:"${ACC}",duration:0.2,immediateRender:false},${c(0).toFixed(2)});
tl.to("#k42-l1",{color:"${BG}",duration:0.6,immediateRender:false},${(c(0) + 1.2).toFixed(2)});\n`;
  js += `tl.to("#k42-l2",{opacity:1,color:"${ACC}",duration:0.25,immediateRender:false},${c(1).toFixed(2)});
 tl.to("#k42-l2",{color:${JSON.stringify(K.DIMCREAM)},duration:0.5,immediateRender:false},${(c(1) + 1.2).toFixed(2)});\n`;
  js += K.stampIn("#den42", c(2) + 0.2, -4);
  js += K.loop(D, "#r42-l2", c(2) + 0.8, 1.9, { opacity: 0.72 }, "steps(2)");
  return { body, js };
};

// g043 full ufw table takeover-sized, door outline around it, tailscale rows accent once
SCENES.g043 = D => {
  let body = paper();
  const t = K.terminal("ufw43", { x: 300, y: 190, w: 1320, h: 620, title: "virinci", chip: "real", fs: 30,
    lines: [
      { text: "$ sudo ufw status", t: 0.25 },
      { text: "Status: active", t: 0.7, bold: true },
      { text: "     To                 Action      From", t: 1.0, dim: true },
      { text: "[ 1] 22/tcp            ALLOW IN    192.168.0.x/24", t: 1.3 },
      { text: "[ 2] 8000/tcp          ALLOW IN    192.168.0.x/24", t: 1.6 },
      { text: "[ 3] 8000/tcp tailscale0 ALLOW IN  Anywhere", t: 1.9 },
      { text: "[ 4] 22/tcp  tailscale0 ALLOW IN   Anywhere", t: 2.2 },
    ] });
  body += t.body; let js = t.js;
  // door outline drawn around the table (six rules = the whole door)
  body += K.svg("door43", "left:230px;top:130px;width:1460px;height:760px;color:" + INK + ";opacity:0", "0 0 1460 760",
    K.P("M120,40 L1340,40 C1380,40 1400,60 1400,100 L1400,660 C1400,710 1360,740 1310,740 L150,740 C100,740 60,710 60,660 L60,100 C60,60 80,40 120,40 Z", 6) +
    K.RECT(null, 1316, 380, 28, 44, 6, 4));
  body += realTag("rt43", "real ufw status, Virinchi", "left:240px;top:910px");
  const c = k => q("g043", Math.min(k, last("g043")));
  js += K.fadeIn("#door43", c(1) - 0.2, 0.05) + K.draw("#door43 path, #door43 rect", c(1), 0.9) + "\n";
  js += K.fadeIn("#rt43", c(0) + 1.0) + "\n";
  // subnet pair lights on cue 3, tailscale pair is the single accent on cue 4
  js += `tl.fromTo("#ufw43-l3, #ufw43-l4",{color:"${BG}"},{color:"${INK}",duration:0.25,immediateRender:false},${c(2).toFixed(2)});
tl.to("#ufw43-l3, #ufw43-l4",{color:"${BG}",duration:0.6,immediateRender:false},${(c(2) + 1.1).toFixed(2)});\n`;
  js += `tl.fromTo("#ufw43-l5, #ufw43-l6",{color:"${BG}"},{color:"${ACC}",duration:0.25,immediateRender:false},${c(3).toFixed(2)});\n`;
  js += K.loop(D, "#ufw43-l5", c(3) + 0.6, 1.3, { opacity: 0.7 }, "steps(2)");
  return { body, js };
};
