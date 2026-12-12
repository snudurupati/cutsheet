// dgx-private-inference loop: composition emitter.
// Horizontal flow at 1920x1080: title left, MacBook Pro, tunnel with gates, DGX Spark right.
// Deterministic HyperFrames 0.8.3 build. Run: node build.mjs

import { writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

const C = {
  bg: "#F7F5F1", rule: "#DCD6CC", accent: "#E8542F", accentSoft: "#F7B9A5",
  ink: "#14110E", muted: "#6E665C", mesh: "#1e1e1f",
};
const D = 30, FPS = 30;

// geometry (precomputed constants, no runtime layout)
const TUN_Y = 560, TUN_X0 = 636, TUN_X1 = 1325;
const RINGS = [{ id: "fw", x: 850, label: "Firewall" }, { id: "key", x: 1080, label: "API key" }];
const LAP = { cx: 400, top: 420, w: 460, h: 292 };   // lid, 16:10 like the real Pro
const DGX = { cx: 1520, ty: 335, hw: 190, hd: 95, hgt: 105 }; // iso slab, 130:130:50 mm to scale

// seeded dust
let seed = 1337;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const dust = Array.from({ length: 16 }, (_, i) => {
  const x = 80 + rnd() * 1760, y = 140 + rnd() * 840, s = 2 + rnd() * 2.5;
  const dx = (rnd() - 0.5) * 46, dy = (rnd() - 0.5) * 34;
  return `<div id="dust${i}" style="position:absolute;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;border-radius:50%;background:${C.rule};opacity:0"></div>`;
}).join("\n");

// request tokens (stream right to left along the tunnel)
const tokens = Array.from({ length: 10 }, (_, i) =>
  `<div id="tok${i}" style="position:absolute;left:0;top:${528 + (i % 3) * 11}px;width:13px;height:13px;border-radius:3px;background:${i % 4 === 1 ? C.accent : C.ink};opacity:0"></div>`
).join("\n");

// laptop screen bars (coordinates inside #lscr)
const bars = Array.from({ length: 5 }, (_, i) =>
  `<div id="bar${i}" style="position:absolute;left:38px;top:${116 + i * 22}px;width:${[300, 370, 262, 388, 224][i]}px;height:13px;border-radius:7px;background:${C.accentSoft}"></div>`
).join("\n");

const ringHtml = RINGS.map(g => `
  <div id="ring-${g.id}" style="position:absolute;left:${g.x - 34}px;top:${TUN_Y - 34}px;width:68px;height:68px;border-radius:50%;border:3px solid ${C.ink};background:transparent;opacity:0"></div>
  <div id="pulse-${g.id}" style="position:absolute;left:${g.x - 46}px;top:${TUN_Y - 46}px;width:92px;height:92px;border-radius:50%;border:3px solid ${C.accent};background:transparent;opacity:0"></div>
  <span id="rlabel-${g.id}" style="position:absolute;left:${g.x - 90}px;top:${TUN_Y + 46}px;width:180px;text-align:center;font-size:30px;color:${C.ink};opacity:0" class="capt">${g.label}</span>
`).join("\n");

const CAPS = [
  { id: "c1", t: "Private mesh, zero open ports" },
  { id: "c2", t: "One request, straight to the GPU" },
  { id: "c3", t: "Tokens back. Nothing leaves the desk." },
  { id: "c4", t: "ufw, outbound only" },
  { id: "c5", t: "Keys, not passwords" },
  { id: "c6", t: "Served by vLLM, in Docker" },
  { id: "c7", t: "Everything stays on the desk." },
].map(c =>
  `<span id="${c.id}" style="position:absolute;left:360px;top:938px;width:1200px;text-align:center;font-size:34px;color:${C.ink};opacity:0" class="capt">${c.t}</span>`
).join("\n");

const html = `<!doctype html>
<html><head><meta charset="utf-8"/>
<style>
@font-face{font-family:"Satoshi";src:url("fonts/Satoshi-Variable.ttf") format("truetype-variations");font-weight:300 900;}
@font-face{font-family:"SatoshiBold";src:url("fonts/Satoshi-Bold.otf") format("opentype");font-weight:700;}
*{margin:0;padding:0;box-sizing:border-box;-webkit-font-smoothing:antialiased;}
.disp{font-family:"Satoshi","SatoshiBold",sans-serif;font-weight:900;}
.capt{font-family:"Satoshi","SatoshiBold",sans-serif;font-weight:700;}
.med{font-family:"Satoshi","SatoshiBold",sans-serif;font-weight:500;}
</style></head>
<body style="margin:0;background:${C.bg};overflow:hidden">
<div id="main" data-composition-id="main" data-start="0" data-width="1920" data-height="1080" data-duration="${D}" data-fps="${FPS}"
     style="position:relative;width:1920px;height:1080px;background:${C.bg};overflow:hidden">
<div id="content" style="position:absolute;inset:0;opacity:0">

<!-- title block, top left -->
<div id="t2" style="position:absolute;left:110px;top:118px;font-size:78px;line-height:90px;color:${C.ink};opacity:0;white-space:nowrap" class="disp">Frontier-class AI. Zero cloud.</div>
<div id="tbar" style="position:absolute;left:112px;top:214px;width:130px;height:7px;border-radius:4px;background:${C.accent}"></div>

<!-- ambient -->
<div id="glowbg" style="position:absolute;left:1180px;top:300px;width:680px;height:520px;border-radius:50%;background:radial-gradient(closest-side, ${C.accentSoft}, transparent 72%);opacity:0"></div>
${dust}

<!-- ================= MACBOOK PRO (left) ================= -->
${(() => {
  const { cx, top, w, h } = LAP;
  const y0 = top + h;               // hinge line
  const f = (n) => n.toFixed(1);
  let s = `<svg id="laptop" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;opacity:0">`;
  // lid with thin bezel
  s += `<rect x="${cx - w / 2}" y="${top}" width="${w}" height="${h}" rx="20" fill="${C.ink}"/>`;
  s += `<rect x="${cx - w / 2 + 13}" y="${top + 13}" width="${w - 26}" height="${h - 26}" rx="9" fill="${C.bg}"/>`;
  // notch hanging from the top bezel
  s += `<rect x="${cx - 46}" y="${top + 13}" width="92" height="16" rx="8" fill="${C.ink}"/>`;
  // window traffic lights inside the screen
  s += `<circle cx="${cx - w / 2 + 34}" cy="${top + 40}" r="5" fill="${C.muted}"/>`;
  s += `<circle cx="${cx - w / 2 + 54}" cy="${top + 40}" r="5" fill="${C.rule}"/>`;
  s += `<circle cx="${cx - w / 2 + 74}" cy="${top + 40}" r="5" fill="${C.rule}"/>`;
  // hinge
  s += `<rect x="${cx - w / 2 + 6}" y="${y0 - 3}" width="${w - 12}" height="7" rx="3.5" fill="#000000" opacity="0.85"/>`;
  // deck: trapezoid widening to the front edge
  s += `<path d="M ${f(cx - w / 2 + 6)} ${y0} L ${f(cx + w / 2 - 6)} ${y0} L ${f(cx + w / 2 + 42)} ${y0 + 52} Q ${f(cx + w / 2 + 46)} ${y0 + 60} ${f(cx + w / 2 + 36)} ${y0 + 60} L ${f(cx - w / 2 - 36)} ${y0 + 60} Q ${f(cx - w / 2 - 46)} ${y0 + 60} ${f(cx - w / 2 - 42)} ${y0 + 52} Z" fill="${C.ink}"/>`;
  // keyboard well
  s += `<path d="M ${f(cx - w / 2 + 40)} ${y0 + 9} L ${f(cx + w / 2 - 40)} ${y0 + 9} L ${f(cx + w / 2 - 22)} ${y0 + 36} L ${f(cx - w / 2 + 22)} ${y0 + 36} Z" fill="#0D0C0A" stroke="rgba(247,245,241,0.12)" stroke-width="1.5"/>`;
  // key rows: 3 rows of light keycap slivers
  for (let r = 0; r < 3; r++) {
    const ry = y0 + 12 + r * 8.5, half = w / 2 - 40 + (r + 1) * 5.5;
    const n = 13, kw = (2 * half - 12 * 4) / n;
    for (let k = 0; k < n; k++) {
      const kx = cx - half + k * (kw + 4);
      s += `<rect x="${f(kx)}" y="${f(ry)}" width="${f(kw)}" height="5" rx="2" fill="rgba(247,245,241,0.18)"/>`;
    }
  }
  // spacebar row
  s += `<rect x="${f(cx - 60)}" y="${f(y0 + 37.5)}" width="120" height="5" rx="2" fill="rgba(247,245,241,0.18)"/>`;
  // trackpad
  s += `<rect x="${cx - 85}" y="${y0 + 44}" width="170" height="12" rx="3" fill="rgba(247,245,241,0.07)" stroke="rgba(247,245,241,0.3)" stroke-width="1.5"/>`;
  s += `</svg>`;
  return s;
})()}
<!-- laptop screen content (html layer) -->
<div id="lscr" style="position:absolute;left:${LAP.cx - LAP.w / 2 + 13}px;top:${LAP.top + 13}px;width:${LAP.w - 26}px;height:${LAP.h - 26}px;opacity:0">
  <img src="assets/deepseek.svg" alt="" style="position:absolute;left:96px;top:26px;width:28px;height:28px;object-fit:contain"/>
  <span style="position:absolute;left:132px;top:26px;font-size:28px;color:${C.muted}" class="med">deepseek harness</span>
  <span style="position:absolute;left:38px;top:86px;font-size:28px;color:${C.accent}" class="capt">&gt;</span>
  <div id="cursor" style="position:absolute;left:70px;top:90px;width:44px;height:12px;border-radius:6px;background:${C.accent};opacity:0"></div>
  ${bars}
</div>
<!-- laptop nameplate -->
<div id="lapnp" style="position:absolute;left:210px;top:792px;width:380px;height:110px;opacity:0">
  <span style="position:absolute;left:0;top:0;width:340px;text-align:center;font-size:40px;color:${C.ink}" class="disp">MacBook Pro</span>
  <svg style="position:absolute;left:28px;top:58px;width:32px;height:32px" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><path id="path" d="M27.501 8.46875C27.249 8.3457 27.1406 8.58008 26.9932 8.69922C26.9434 8.73828 26.9004 8.78906 26.8584 8.83398C26.4902 9.22852 26.0605 9.48633 25.5 9.45508C24.6787 9.41016 23.9785 9.66797 23.3594 10.2969C23.2275 9.52148 22.79 9.05859 22.125 8.76172C21.7764 8.60742 21.4238 8.45312 21.1807 8.11719C21.0098 7.87891 20.9639 7.61328 20.8779 7.35156C20.8242 7.19336 20.7695 7.03125 20.5879 7.00391C20.3906 6.97266 20.3135 7.13867 20.2363 7.27734C19.9258 7.84375 19.8066 8.46875 19.8174 9.10156C19.8447 10.5234 20.4453 11.6562 21.6367 12.4629C21.7725 12.5547 21.8076 12.6484 21.7646 12.7832C21.6836 13.0605 21.5869 13.3301 21.501 13.6074C21.4473 13.7852 21.3662 13.8242 21.1768 13.7461C20.5225 13.4727 19.957 13.0684 19.458 12.5781C18.6104 11.7578 17.8438 10.8516 16.8877 10.1426C16.6631 9.97656 16.4395 9.82227 16.207 9.67578C15.2314 8.72656 16.335 7.94727 16.5898 7.85547C16.8574 7.75977 16.6826 7.42773 15.8193 7.43164C14.957 7.43555 14.167 7.72461 13.1611 8.10938C13.0137 8.16797 12.8594 8.21094 12.7002 8.24414C11.7871 8.07227 10.8389 8.0332 9.84766 8.14453C7.98242 8.35352 6.49219 9.23633 5.39648 10.7441C4.08105 12.5547 3.77148 14.6133 4.15039 16.7617C4.54883 19.0234 5.70215 20.8984 7.47559 22.3633C9.31348 23.8809 11.4307 24.625 13.8457 24.4824C15.3125 24.3984 16.9463 24.2012 18.7881 22.6406C19.2529 22.8711 19.7402 22.9629 20.5498 23.0332C21.1729 23.0918 21.7725 23.002 22.2373 22.9062C22.9648 22.752 22.9141 22.0781 22.6514 21.9531C20.5186 20.959 20.9863 21.3633 20.5605 21.0371C21.6445 19.752 23.2783 18.418 23.917 14.0977C23.9668 13.7539 23.9238 13.5391 23.917 13.2598C23.9131 13.0918 23.9512 13.0254 24.1445 13.0059C24.6787 12.9453 25.1973 12.7988 25.6738 12.5352C27.0557 11.7793 27.6123 10.5391 27.7441 9.05078C27.7637 8.82422 27.7402 8.58789 27.501 8.46875ZM15.46 21.8613C13.3926 20.2344 12.3906 19.6992 11.9766 19.7227C11.5898 19.7441 11.6592 20.1875 11.7441 20.4766C11.833 20.7617 11.9492 20.959 12.1123 21.209C12.2246 21.375 12.3018 21.623 12 21.8066C11.334 22.2207 10.1768 21.668 10.1221 21.6406C8.77539 20.8477 7.64941 19.7988 6.85547 18.3652C6.08984 16.9844 5.64453 15.5039 5.57129 13.9238C5.55176 13.541 5.66406 13.4062 6.04297 13.3379C6.54199 13.2461 7.05762 13.2266 7.55664 13.2988C9.66602 13.6074 11.4619 14.5527 12.9668 16.0469C13.8262 16.9004 14.4766 17.918 15.1465 18.9121C15.8584 19.9688 16.625 20.9746 17.6006 21.7988C17.9443 22.0879 18.2197 22.3086 18.4824 22.4707C17.6895 22.5586 16.3652 22.5781 15.46 21.8613ZM16.4502 15.4805C16.4502 15.3105 16.5859 15.1758 16.7568 15.1758C16.7949 15.1758 16.8301 15.1836 16.8613 15.1953C16.9033 15.2109 16.9424 15.2344 16.9727 15.2695C17.0273 15.3223 17.0586 15.4004 17.0586 15.4805C17.0586 15.6504 16.9229 15.7852 16.7529 15.7852C16.582 15.7852 16.4502 15.6504 16.4502 15.4805ZM19.5273 17.0625C19.3301 17.1426 19.1328 17.2129 18.9434 17.2207C18.6494 17.2344 18.3281 17.1152 18.1533 16.9688C17.8828 16.7422 17.6895 16.6152 17.6074 16.2168C17.5732 16.0469 17.5928 15.7852 17.623 15.6348C17.6934 15.3105 17.6152 15.1035 17.3877 14.9141C17.2012 14.7598 16.9658 14.7188 16.7061 14.7188C16.6094 14.7188 16.5205 14.6758 16.4541 14.6406C16.3457 14.5859 16.2568 14.4512 16.3418 14.2852C16.3691 14.2324 16.501 14.1016 16.5322 14.0781C16.8838 13.877 17.29 13.9434 17.666 14.0938C18.0146 14.2363 18.2773 14.498 18.6562 14.8672C19.0439 15.3145 19.1133 15.4395 19.334 15.7734C19.5078 16.0371 19.667 16.3066 19.7754 16.6152C19.8408 16.8066 19.7559 16.9648 19.5273 17.0625Z" fill-rule="nonzero" fill="#4D6BFE"></path></svg>
  <span style="position:absolute;left:68px;top:60px;width:300px;text-align:left;white-space:nowrap;font-size:32px;color:${C.ink}" class="capt">DeepSeek Harness</span>
</div>

<!-- ================= TUNNEL (middle) ================= -->
<svg id="tunsvg" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0">
  <defs>
    <linearGradient id="tg" gradientUnits="userSpaceOnUse" x1="${TUN_X0}" y1="${TUN_Y}" x2="${TUN_X1}" y2="${TUN_Y}">
      <stop offset="0" stop-color="${C.rule}"/><stop offset="0.5" stop-color="${C.accent}"/><stop offset="1" stop-color="${C.accent}"/>
    </linearGradient>
  </defs>
  <path id="trunk" d="M ${TUN_X0} ${TUN_Y} L ${TUN_X1} ${TUN_Y}" stroke="url(#tg)" stroke-width="6" fill="none" stroke-linecap="round" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1"/>
  <path id="pulse" d="M ${TUN_X0} ${TUN_Y} L ${TUN_X1} ${TUN_Y}" stroke="${C.accent}" stroke-width="10" fill="none" stroke-linecap="round" pathLength="1" style="stroke-dasharray:0.05 0.95;stroke-dashoffset:0;opacity:0"/>
</svg>
<div id="tunlbl" style="position:absolute;left:790px;top:464px;width:340px;text-align:center;white-space:nowrap;font-size:30px;color:${C.muted};opacity:0" class="med"><img src="assets/tailscale.svg" alt="" style="width:30px;height:30px;vertical-align:-7px;object-fit:contain"/> Tailscale mesh + SSH</div>
<!-- encrypted chip -->
<div id="lockchip" style="position:absolute;left:1142px;top:467px;width:180px;height:54px;background:${C.bg};border:2px solid ${C.rule};border-radius:12px;opacity:0">
  <svg width="20" height="22" viewBox="0 0 22 24" style="position:absolute;left:12px;top:15px"><rect x="1" y="9" width="20" height="14" rx="3" fill="${C.ink}"/><path d="M 5 9 V 6 a 6 6 0 0 1 12 0 v 3" stroke="${C.ink}" stroke-width="3" fill="none"/></svg>
  <span style="position:absolute;left:38px;top:10px;width:138px;font-size:28px;color:${C.ink}" class="capt">Encrypted</span>
</div>
${ringHtml}
<!-- request chip -->
<div id="req" style="position:absolute;left:620px;top:${TUN_Y - 26}px;width:160px;height:52px;background:${C.ink};border-radius:12px;opacity:0">
  <span style="position:absolute;left:0;top:9px;width:160px;text-align:center;font-size:30px;color:${C.bg}" class="capt">request</span>
</div>
${tokens}

<!-- ================= DGX SPARK (right) ================= -->
${(() => {
  const { cx, ty, hw, hd, hgt } = DGX;
  // faces parametrised: L(u,v) left face, R(u,v) right face, u along width, v down
  const L = (u, v) => [cx - hw + hw * u, ty + hd + hd * u + hgt * v];
  const R = (u, v) => [cx + hw * u, ty + 2 * hd - hd * u + hgt * v];
  const f = (n) => n.toFixed(1);
  let s = `<svg id="dgx" width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;opacity:0">`;
  s += `<ellipse cx="${cx}" cy="${ty + 2 * hd + hgt + 24}" rx="170" ry="18" fill="${C.rule}" opacity="0.55"/>`;
  // three faces: anodised true black, top catches a touch of light
  s += `<polygon points="${f(cx)},${ty} ${f(cx + hw)},${f(ty + hd)} ${f(cx)},${f(ty + 2 * hd)} ${f(cx - hw)},${f(ty + hd)}" fill="#1C1B19" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<polygon points="${f(cx - hw)},${f(ty + hd)} ${f(cx)},${f(ty + 2 * hd)} ${f(cx)},${f(ty + 2 * hd + hgt)} ${f(cx - hw)},${f(ty + hd + hgt)}" fill="#0B0A09" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<polygon points="${f(cx)},${f(ty + 2 * hd)} ${f(cx + hw)},${f(ty + hd)} ${f(cx + hw)},${f(ty + hd + hgt)} ${f(cx)},${f(ty + 2 * hd + hgt)}" fill="#131211" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`;
  // GPU chip diamond, dead centre of the top face
  const VC = [cx, ty + hd], CW = 46, CH = 25;
  const cv = [[0, -CH], [CW, 0], [0, CH], [-CW, 0]];
  s += `<g id="gpuchip">`;
  for (let e = 0; e < 4; e++) {
    const a = cv[e], b = cv[(e + 1) % 4];
    const ex = b[0] - a[0], ey = b[1] - a[1], len = Math.hypot(ex, ey);
    const nx = -ey / len * 6, ny = ex / len * 6;
    for (let i = 1; i < 5; i++) {
      const k = i / 5, px = VC[0] + a[0] + ex * k, py = VC[1] + a[1] + ey * k;
      s += `<line class="pin" x1="${f(px)}" y1="${f(py)}" x2="${f(px + nx)}" y2="${f(py + ny)}" stroke="rgba(247,245,241,0.65)" stroke-width="2.5"/>`;
    }
  }
  s += `<polygon class="chipbody" points="${cv.map(p => f(VC[0] + p[0]) + "," + f(VC[1] + p[1])).join(" ")}" fill="#3B3936" stroke="rgba(247,245,241,0.85)" stroke-width="3" stroke-linejoin="round"/>`;
  s += `</g>`;
  // fine machined seam around the top face
  {
    const m = 14;
    s += `<polygon points="${f(cx)},${f(ty + m * 0.5)} ${f(cx + hw - m)},${f(ty + hd)} ${f(cx)},${f(ty + 2 * hd - m * 0.5)} ${f(cx - hw + m)},${f(ty + hd)}" fill="none" stroke="rgba(247,245,241,0.10)" stroke-width="2"/>`;
  }
  // mesh intake band on the right face: dot grid + two handle cutouts
  for (let r = 0; r < 6; r++) for (let c = 0; c < 14; c++) {
    const [x, y] = R(0.05 + c * 0.068, 0.1 + r * 0.13);
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="2.4" fill="rgba(247,245,241,0.16)"/>`;
  }
  // signature mesh band handles: bronze plates with black cutouts
  for (const uc of [0.16, 0.66]) {
    const p1 = R(uc, 0.14), p2 = R(uc + 0.13, 0.095), p3 = R(uc + 0.13, 0.86), p4 = R(uc, 0.905);
    s += `<polygon points="${p1.map(f).join(",")} ${p2.map(f).join(",")} ${p3.map(f).join(",")} ${p4.map(f).join(",")}" fill="#B8874A" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/>`;
    const q1 = R(uc + 0.03, 0.3), q2 = R(uc + 0.1, 0.265), q3 = R(uc + 0.1, 0.68), q4 = R(uc + 0.03, 0.715);
    s += `<polygon points="${q1.map(f).join(",")} ${q2.map(f).join(",")} ${q3.map(f).join(",")} ${q4.map(f).join(",")}" fill="#000000" stroke="rgba(0,0,0,0.6)" stroke-width="1.5" stroke-linejoin="round"/>`;
  }
  // green nvidia eye on the rear handle plate
  {
    const [ex, ey] = R(0.225, 0.8);
    s += `<circle cx="${f(ex)}" cy="${f(ey)}" r="5" fill="#76B900"/>`;
  }
  // power LED near the top front edge of the right face
  {
    const [px, py] = R(0.93, 0.18);
    s += `<circle cx="${f(px)}" cy="${f(py)}" r="4.5" fill="#76B900"/>`;
  }
  // usb-c ports on the left (rear) face lower band
  for (let i = 0; i < 5; i++) {
    const [x, y] = L(0.14 + i * 0.11, 0.62);
    s += `<rect x="${f(x)}" y="${f(y)}" width="16" height="7" rx="3.5" fill="rgba(247,245,241,0.75)" transform="rotate(26.6 ${f(x)} ${f(y)})"/>`;
  }
  s += `</svg>`;
  return s;
})()}
<!-- gpu glow -->
<div id="gpuglow" style="position:absolute;left:${DGX.cx - 80}px;top:${DGX.ty + DGX.hd - 70}px;width:160px;height:140px;border-radius:50%;background:radial-gradient(closest-side, ${C.accent}, transparent 70%);opacity:0"></div>
<!-- dgx nameplate + quiet specs -->
<div id="dgxnp" style="position:absolute;left:1280px;top:700px;width:480px;height:52px;opacity:0">
  <img src="assets/nvidia.svg" alt="" style="position:absolute;left:45px;top:11px;width:44px;height:30px;object-fit:contain"/>
  <span style="position:absolute;left:97px;top:0;width:390px;line-height:52px;text-align:left;white-space:nowrap;font-size:40px;color:${C.ink}" class="disp">NVIDIA DGX Spark</span>
</div>
<span id="spec1" style="position:absolute;left:1160px;top:786px;width:720px;text-align:center;font-size:30px;color:${C.muted};opacity:0" class="med">GB10 Grace Blackwell · 128 GB unified memory</span>
<span id="srvln" style="position:absolute;left:1160px;top:826px;width:720px;text-align:center;font-size:30px;color:${C.muted};opacity:0" class="med"><img src="assets/docker.svg" alt="" style="width:30px;height:30px;vertical-align:-6px;object-fit:contain"/> Docker · <img src="assets/vllm-knock.png" alt="" style="width:30px;height:30px;vertical-align:-6px;object-fit:contain"/> vLLM</span>

${CAPS}
</div>
</div>
<script src="vendor/gsap.min.js"></script>
<script>
(function () {
  const tl = gsap.timeline({ paused: true });

  tl.to("#content", { opacity: 1, duration: 0.6, ease: "power1.out" }, 0);
  tl.to("#t2", { opacity: 1, duration: 0.55 }, 0.5);
  tl.fromTo("#tbar", { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.5, ease: "power2.out" }, 1.2);

  // devices in
  tl.to("#laptop", { opacity: 1, duration: 0.5 }, 1.5);
  tl.fromTo("#laptop", { y: 14 }, { y: 0, duration: 0.5, ease: "power2.out" }, 1.5);
  tl.to("#lscr", { opacity: 1, duration: 0.4 }, 1.8);
  tl.to("#lapnp", { opacity: 1, duration: 0.5 }, 2.0);
  tl.to("#dgx", { opacity: 1, duration: 0.5 }, 2.3);
  tl.fromTo("#dgx", { y: 14 }, { y: 0, duration: 0.5, ease: "power2.out" }, 2.3);
  tl.to("#dgxnp", { opacity: 1, duration: 0.5 }, 2.7);
  tl.to("#cursor", { opacity: 1, duration: 0.3 }, 2.2);
  tl.to("#cursor", { opacity: 0.15, duration: 0.5, yoyo: true, repeat: 15 }, 2.6);

  // tunnel draws
  tl.to("#trunk", { strokeDashoffset: 0, duration: 1.5, ease: "power1.inOut" }, 4.5);
  tl.to("#tunlbl", { opacity: 1, duration: 0.4 }, 5.2);
  tl.to("#c1", { opacity: 1, duration: 0.4 }, 5.7);
  tl.to("#c1", { opacity: 0, duration: 0.4 }, 9.4);
  tl.to("#lockchip", { opacity: 1, duration: 0.4 }, 6.4);
  tl.to("#ring-fw", { opacity: 1, duration: 0.35 }, 6.7);
  tl.to("#rlabel-fw", { opacity: 1, duration: 0.35 }, 6.9);
  tl.to("#ring-key", { opacity: 1, duration: 0.35 }, 7.4);
  tl.to("#rlabel-key", { opacity: 1, duration: 0.35 }, 7.6);

  // ambient packet bursts on the trunk
  const burst = (t) => {
    tl.to("#pulse", { opacity: 0.85, duration: 0.01 }, t);
    tl.fromTo("#pulse", { strokeDashoffset: 0 }, { strokeDashoffset: -1, duration: 1.1, ease: "none" }, t);
    tl.to("#pulse", { opacity: 0, duration: 0.25 }, t + 0.85);
  };
  [6.8, 8.05, 9.3].forEach(burst);

  // request travels
  tl.to("#req", { opacity: 1, duration: 0.3 }, 10.2);
  tl.to("#req", { x: 620, duration: 3.1, ease: "power1.inOut" }, 10.35);
  tl.to("#c2", { opacity: 1, duration: 0.4 }, 10.2);
  tl.to("#c2", { opacity: 0, duration: 0.4 }, 13.8);
  const lit = (id, t) => {
    tl.to("#ring-" + id, { borderColor: "${C.accent}", duration: 0.2 }, t);
    tl.fromTo("#pulse-" + id, { scale: 0.6, opacity: 0.9 }, { scale: 1.35, opacity: 0, duration: 0.7, ease: "power2.out", transformBox: "fill-box", transformOrigin: "center", immediateRender: false }, t);
  };
  lit("fw", 11.45); lit("key", 12.5);
  tl.to("#req", { opacity: 0, duration: 0.3 }, 13.2);
  tl.to("#gpuchip polygon", { fill: "${C.accent}", stroke: "${C.accent}", duration: 0.35 }, 13.45);
  tl.to("#gpuglow", { opacity: 0.6, duration: 0.5 }, 13.45);
  tl.to("#glowbg", { opacity: 0.1, duration: 0.8 }, 13.45);

  // tokens stream back
  tl.to("#c3", { opacity: 1, duration: 0.4 }, 14.6);
  tl.to("#c3", { opacity: 0, duration: 0.4 }, 18.4);
  for (let i = 0; i < 10; i++) {
    const t = 14.45 + i * 0.26;
    tl.to("#tok" + i, { opacity: 1, duration: 0.15 }, t);
    tl.fromTo("#tok" + i, { x: 1276 }, { x: 668, duration: 2.3, ease: "power1.in" }, t);
    tl.to("#tok" + i, { opacity: 0, duration: 0.3 }, t + 2.0);
  }
  for (let i = 0; i < 5; i++) tl.fromTo("#bar" + i, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.45, ease: "power2.out" }, 14.9 + i * 0.3);

  // security layers, one by one, quiet
  const beat = (capId, t) => {
    tl.to("#" + capId, { opacity: 1, duration: 0.35 }, t);
    tl.to("#" + capId, { opacity: 0, duration: 0.35 }, t + 1.75);
  };
  beat("c4", 19.7);
  tl.fromTo("#pulse-fw", { scale: 0.6, opacity: 0.9 }, { scale: 1.35, opacity: 0, duration: 0.7, ease: "power2.out", transformBox: "fill-box", transformOrigin: "center", immediateRender: false }, 19.7);
  beat("c5", 21.6);
  tl.fromTo("#pulse-key", { scale: 0.6, opacity: 0.9 }, { scale: 1.35, opacity: 0, duration: 0.7, ease: "power2.out", transformBox: "fill-box", transformOrigin: "center", immediateRender: false }, 21.6);
  beat("c6", 23.5);
  tl.to("#spec1", { opacity: 1, duration: 0.6 }, 20.1);
  tl.to("#srvln", { opacity: 1, duration: 0.6 }, 22.2);
  tl.to("#c7", { opacity: 1, duration: 0.5 }, 25.4);

  // hold ambience
  [26.1, 27.1, 28.1].forEach(burst);
  tl.to("#gpuglow", { opacity: 0.34, duration: 1.4, yoyo: true, repeat: 1, ease: "sine.inOut" }, 24.4);

  // seamless loop out

  // ambient dust drift, periods complete inside 30s
  for (let i = 0; i < 16; i++) {
    const dx = (i % 2 ? 1 : -1) * (16 + (i * 7) % 12), dy = (i % 3 ? 1 : -1) * (9 + (i * 5) % 8);
    tl.to("#dust" + i, { opacity: 0.75, duration: 1.2 }, 0.4 + (i % 8) * 0.12);
    tl.fromTo("#dust" + i, { x: 0, y: 0 }, { x: dx, y: dy, duration: 15, ease: "sine.inOut" }, 0);
    tl.to("#dust" + i, { x: 0, y: 0, duration: 15, ease: "sine.inOut" }, 15);
  }

  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = tl;
})();
</script>
</body></html>`;

writeFileSync(HERE + "/index.html", html);
writeFileSync(HERE + "/hyperframes.json", JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", media: { autoProxy: false } }));
console.log("wrote index.html", Buffer.byteLength(html), "bytes");
