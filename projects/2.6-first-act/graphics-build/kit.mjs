// Recurring objects for 2.6-first-act, ONE definition each (recurringObjects rule:
// an object that returns must be the same drawing, not a re-impression).
// Every path strokes currentColor and carries pathLength="1" where a .dr draw-on
// is expected. Deterministic: any "random" scatter is seeded at BUILD time here,
// never at render time.
//
// Convention: every helper returns an <svg> string. The caller places it with an
// absolutely positioned wrapper div at canvas px. viewBox sizes are documented on
// each helper; scale by width/height, keep the aspect.

const P = (d, extra = "") =>
  `<path d="${d}" pathLength="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const C = (cx, cy, r, extra = "") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="currentColor" stroke-width="4" ${extra}/>`;

// deterministic pseudo-random (build-time only)
function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// ---------------------------------------------------------------- dot grids
// n x n dot matrix. cells class "cell" for lighting in scan order; give each an
// id `${id}-c<row><col>` with row/col 0-based. cell: filled disc, r = cell*0.30.
export const dotGrid = (id, n, cell, opts = {}) => {
  const { r } = { r: cell * 0.3, ...opts };
  let out = "";
  for (let row = 0; row < n; row++)
    for (let col = 0; col < n; col++)
      out += `<circle id="${id}-c${row}${col}" class="cell" cx="${cell / 2 + col * cell}" cy="${cell / 2 + row * cell}" r="${r.toFixed(1)}" fill="currentColor" stroke="none" opacity="0.18"/>`;
  const S = n * cell;
  return `<svg id="${id}-grid" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" style="overflow:visible">${out}</svg>`;
};

// pouring stream of dots falling into a hopper mouth. Returns <g> pieces as one
// svg; each dot id `${id}-d<i>` so a builder can stagger opacity/position.
// seed fixed; dots fall along the funnel centre with a small x scatter.
export const pourDots = (id, n, w, drop, seed = 7, r = 7) => {
  const rnd = rng(seed);
  let out = "";
  for (let i = 0; i < n; i++) {
    const x = w / 2 + (rnd() - 0.5) * w * 0.7;
    const y = -((i * drop) / n) - rnd() * 6;
    out += `<circle id="${id}-d${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="currentColor" stroke="none"/>`;
  }
  return `<svg id="${id}-pour" viewBox="0 0 ${w} ${drop + 40}" width="${w}" height="${drop + 40}" style="position:absolute;overflow:visible">${out}</svg>`;
};

// ---------------------------------------------------------------- THE HOPPER
// The data-hopper, introduced in d01 and paid off at hero scale in G01. ONE
// geometry. viewBox 0 0 360 320. Parts (id-prefixed, animate by id):
//   #id-mouth      funnel body (trapezoid) + legs
//   #id-arm-upper  output arm, rotates about [206,238] (svgOrigin)
//   #id-arm-fore   forearm, rotates about its own tip (use the joint point passed)
//   #id-grip       gripper at the forearm end
//   #id-flag       flag + pole at the right, #id-flag-cloth triangle
//   #id-broken     broken dashed scribbles near the flag (grey run)
//   #id-clean      one smooth arc onto the flag (gold run)
export const hopper = (id) => `
<svg id="${id}" viewBox="0 0 360 320" style="overflow:visible">
  <g id="${id}-mouth" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round">
    ${P("M60 40 L300 40 L232 140 L128 140 Z")}
    ${P("M128 140 L120 196 M232 140 L240 196")}
    ${P("M96 196 L264 196", 'stroke-width="6"')}
  </g>
  <g id="${id}-arm">
    <g id="${id}-arm-upper"><line x1="206" y1="238" x2="270" y2="196" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
      <g id="${id}-arm-fore"><line x1="270" y1="196" x2="304" y2="150" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
        <g id="${id}-grip"><path d="M304 150 l-9 -8 M304 150 l11 -3" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/></g>
      </g>
    </g>
  </g>
  <g id="${id}-flag" stroke="currentColor" stroke-width="5" fill="none" stroke-linecap="round">
    <line x1="330" y1="120" x2="330" y2="205"/>
    <path id="${id}-flag-cloth" d="M330 120 l26 9 l-26 9 z" fill="currentColor" stroke="none"/>
  </g>
  <g id="${id}-broken" opacity="0">${P("M250 120 q18 -14 34 2 q14 12 30 -2 M262 150 q14 -10 26 4 q10 10 24 -4", 'stroke-dasharray="8 8"')}</g>
  <g id="${id}-clean" opacity="0">${P("M210 210 Q268 96 322 132")}</g>
</svg>`;

// ---------------------------------------------------------------- unit icons
// line-art icons replacing unit WORDS (graphics.textBudget). 64x64 unless noted.
export const icClock = (id) => `<svg id="${id}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="5"/><path d="M32 32 V18 M32 32 l11 7" stroke="currentColor" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`;
export const icGear = (id) => `<svg id="${id}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="8" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="32" cy="32" r="19" fill="none" stroke="currentColor" stroke-width="7"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r1 = 21, r2 = 27, t = (a * Math.PI) / 180; return `<line x1="${(32 + r1 * Math.cos(t)).toFixed(1)}" y1="${(32 + r1 * Math.sin(t)).toFixed(1)}" x2="${(32 + r2 * Math.cos(t)).toFixed(1)}" y2="${(32 + r2 * Math.sin(t)).toFixed(1)}" stroke="currentColor" stroke-width="8" stroke-linecap="butt"/>`; }).join("")}</svg>`;
export const icStack = (id) => `<svg id="${id}" viewBox="0 0 64 64">${[0, 1, 2].map((i) => `<ellipse cx="32" cy="${46 - i * 12}" rx="20" ry="7" fill="none" stroke="currentColor" stroke-width="5"/>`).join("")}${P("M12 22 L12 46 M52 22 L52 46", 'stroke-width="5"')}</svg>`;
export const icAxes = (id) => `<svg id="${id}" viewBox="0 0 64 64">${P("M12 52 L52 52 M12 52 L12 12", 'stroke-width="5"')}${P("M12 52 L46 30 M12 52 L40 16 M12 52 L26 12", 'stroke-width="4" stroke-dasharray="6 6"')}</svg>`;
export const icFlag = (id) => `<svg id="${id}" viewBox="0 0 64 64">${P("M18 8 L18 56", 'stroke-width="5"')}<path d="M18 10 h28 l-8 9 l8 9 h-28 z" fill="currentColor" stroke="none"/></svg>`;
export const icBook = (id) => `<svg id="${id}" viewBox="0 0 64 64">${P("M32 16 C24 10 14 10 10 12 V50 C16 47 26 47 32 52 C38 47 48 47 54 50 V12 C50 10 40 10 32 16 Z", 'stroke-width="4"')}${P("M32 16 V52", 'stroke-width="3"')}</svg>`;
export const icCamera = (id) => `<svg id="${id}" viewBox="0 0 64 64">${P("M8 20 h30 v26 h-30 z", 'stroke-width="5"')}${P("M38 30 L56 20 V46 L38 38", 'stroke-width="5"')}</svg>`;
export const icPeople = (id) => `<svg id="${id}" viewBox="0 0 72 48">${[[16, 0], [36, -4], [56, 0]].map(([cx, dy]) => `<circle cx="${cx}" cy="${16 + dy}" r="7" fill="none" stroke="currentColor" stroke-width="4"/>${P(`M${cx - 11} 40 q0 -13 11 -13 q11 0 11 13`, 'stroke-width="4"')}`).join("")}</svg>`;
export const icRig = (id) => `<svg id="${id}" viewBox="0 0 72 56">${P("M8 8 L64 8 M20 8 L20 26 M52 8 L52 26", 'stroke-width="4"')}${P("M20 26 L36 40 L52 26", 'stroke-width="4"')}<circle cx="36" cy="44" r="6" fill="none" stroke="currentColor" stroke-width="4"/></svg>`;
export const icBracket = (id) => `<svg id="${id}" viewBox="0 0 64 64">${P("M18 8 C10 8 10 56 18 56 M46 8 C54 8 54 56 46 56", 'stroke-width="5"')}</svg>`;

// ---------------------------------------------------------------- loss curve
// e02 draws it, l01 pays it off: the SAME object. viewBox 0 0 340 220.
//   #id-axes  L axes; #id-c1 the first run (pathLength 1, draws down-flat);
//   #id-c2    the second run, drawn in accent by the caller, overlapping perfectly.
const CURVE = "M20 40 C60 150 110 186 170 192 C220 197 280 198 320 198";
export const lossCurve = (id) => `<svg id="${id}" viewBox="0 0 340 220" style="overflow:visible">
  ${P("M20 12 L20 198 L320 198", 'stroke-width="5" opacity="0.9"')}
  <path id="${id}-c1" class="dr" d="${CURVE}" pathLength="1" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
  <path id="${id}-c2" class="dr" d="${CURVE}" pathLength="1" fill="none" stroke-width="5" stroke-linecap="round" opacity="0"/>
</svg>`;

// ---------------------------------------------------------------- misc marks
// a no-slash circle over an element the caller places beneath it
export const noSlash = (id, size = 88) => `<svg id="${id}" viewBox="0 0 88 88" width="${size}" height="${size}" style="position:absolute"><circle cx="44" cy="44" r="34" fill="none" stroke="currentColor" stroke-width="7"/><line x1="20" y1="68" x2="68" y2="20" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg>`;

// a mini inverted panel behind a counter (style: a counter sits on its own mini panel)
export const miniPanel = (id, w, h) => `<div id="${id}" style="position:absolute;background:#14110E;border:4px solid #F7F5F1;border-radius:4px;width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center"></div>`;
